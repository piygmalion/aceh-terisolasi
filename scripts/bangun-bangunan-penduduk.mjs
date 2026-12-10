#!/usr/bin/env node
// Bangun data/bangunan-publik.geojson dan data/penduduk-terisolasi.json dari unduhan mentah.
//
//   node scripts/bangun-bangunan-penduduk.mjs <folder-unduhan-mentah>
//
// Isi folder (cara mengunduh: lihat data/SUMBER-bangunan-penduduk.md):
//   sekolah-all.tsv                 Kemendikdasmen, API cari-sekolah-by-location (npsn, nama, bentuk, status, lintang, bujur, kecamatan, kabupaten, dusun, alamat)
//   osm-publik-aceh.json            Overpass API, bangunan publik di kotak batas wilayah
//   fasilitas_ibadah-4kab.json      data-bencana-aceh, inventaris fasilitas ibadah (4 kabupaten)
//   fasilitas_kesehatan-4kab.json   data-bencana-aceh, inventaris fasilitas kesehatan
//   fasilitas_pemerintahan-4kab.json data-bencana-aceh, inventaris fasilitas pemerintahan
//   sarana_pendidikan-4kab.json     data-bencana-aceh, inventaris sarana pendidikan
//   profil-desa-35.json             data-bencana-aceh, profil desa (demografi) untuk desa terisolasi
//   desa-p3ke-35.json               data-bencana-aceh, demografi P3KE dari Geoportal Aceh (Titik_Desa)
// Folder mentah tidak dikomit (berisi nomor telepon dan foto dari inventaris).
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { bacaJson, tulisJson } from "../lib/berkas.mjs";
import { cocokkanDesa, golongkan, normal, validasiBangunan, validasiPenduduk } from "../lib/bangunan.mjs";

const DIPERBARUI = "2026-12-09T17:45:00+07:00";
const TGL_AKSES = "2026-12-09";

const SUMBER = {
  dapodik: (npsn) => ({ nama: `Kemendikdasmen, Data Sekolah (NPSN ${npsn})`, url: `https://referensi.data.kemendikdasmen.go.id/pendidikan/npsn/${encodeURIComponent(npsn)}`, tanggal_terbit: TGL_AKSES }),
  osm: (type, id) => ({ nama: `OpenStreetMap (${type}/${id})`, url: `https://www.openstreetmap.org/${type}/${id}`, tanggal_terbit: TGL_AKSES }),
};

const LABEL_OSM = { masjid: "Tempat ibadah", lainnya: "Shelter", sekolah: "Sekolah", puskesmas: "Fasilitas kesehatan", kantor_desa: "Kantor" };

const bacaMentah = async (dir, nama) => JSON.parse((await readFile(join(dir, nama), "utf8")).replace(/^﻿/, ""));

function sumberInventaris(meta) {
  return { nama: meta.sumber, url: meta.sumber_url, tanggal_terbit: meta.terakhir_diperbarui };
}

export async function bangun(dir) {
  const [areas, batas] = await Promise.all([bacaJson("data/daerah-terisolasi.geojson"), bacaJson("data/rujukan/batas-desa-terisolasi.geojson")]);
  const titikDesa = new Map(areas.features.map((f) => [f.properties.id, f.geometry.coordinates]));
  const kabDesa = new Map(areas.features.map((f) => [f.properties.id, f.properties.kabupaten]));
  const fitur = [];
  // Kunci gabung untuk membuang duplikat antarsumber: area + nama dinormalkan.
  const sudah = new Map();

  function tambah({ id, nama, jenis, subjenis, area, lng, lat, presisi, sumber, keterangan, osm_id }) {
    const kunci = `${area.id}|${normal(nama)}`;
    const lama = sudah.get(kunci);
    if (lama && normal(nama)) {
      lama.properties.sumber.push(...sumber);
      if (keterangan) lama.properties.keterangan = [lama.properties.keterangan, keterangan].filter(Boolean).join(" ");
      return;
    }
    const f = {
      type: "Feature",
      geometry: { type: "Point", coordinates: [Number(lng.toFixed(6)), Number(lat.toFixed(6))] },
      properties: {
        id, nama, jenis, subjenis: subjenis || null, area_id: area.id, kabupaten: area.kabupaten, kecamatan: area.kecamatan,
        presisi_lokasi: presisi, ...(osm_id ? { osm_id } : {}), keterangan: keterangan || null, sumber, diperbarui: DIPERBARUI,
      },
    };
    fitur.push(f);
    if (normal(nama)) sudah.set(kunci, f);
  }

  // 1. Sekolah Kemendikdasmen (koordinat dari Dapodik).
  const tsv = (await readFile(join(dir, "sekolah-all.tsv"), "utf8")).replace(/^﻿/, "");
  for (const baris of tsv.split(/\r?\n/).filter(Boolean)) {
    const [npsn, nama, bentuk, status, lat, lng, kec] = baris.split("\t");
    const area = cocokkanDesa(+lng, +lat, batas, kec);
    if (!area) continue;
    tambah({ id: `sekolah/${npsn}`, nama, jenis: "sekolah", subjenis: `${bentuk} ${status.toLowerCase()}`, area, lng: +lng, lat: +lat, presisi: "titik_sumber", sumber: [SUMBER.dapodik(npsn)] });
  }

  // 2. Inventaris data-bencana-aceh (pendataan pascabencana 2025). Koordinat dari sumber; tanpa
  //    koordinat hanya dipakai bila nama desa dan kecamatan sumber sama persis dengan desa terisolasi.
  const desaPerNama = new Map(batas.features.map((f) => [`${normal(f.properties.kecamatan)}|${normal(f.properties.nama)}`, f.properties]));
  for (const [berkas, kolom, awalan] of [
    ["sarana_pendidikan-4kab.json", "jenjang", "inv-pendidikan"],
    ["fasilitas_kesehatan-4kab.json", "jenis_fasilitas", "inv-kesehatan"],
    ["fasilitas_ibadah-4kab.json", "jenis_fasilitas", "inv-ibadah"],
    ["fasilitas_pemerintahan-4kab.json", "jenis_fasilitas", "inv-pemerintahan"],
  ]) {
    const doc = await bacaMentah(dir, berkas);
    const src = sumberInventaris(doc.metadata);
    for (const r of doc.data) {
      const l = r.lokasi ?? {};
      const adaTitik = Number.isFinite(l.latitude) && Number.isFinite(l.longitude);
      let area = adaTitik ? cocokkanDesa(l.longitude, l.latitude, batas, l.kecamatan) : null;
      let presisi = "titik_sumber";
      if (!adaTitik) {
        area = desaPerNama.get(`${normal(l.kecamatan)}|${normal(l.desa)}`) ?? null;
        presisi = "desa";
      }
      if (!area) continue;
      const jenisSumber = r[kolom]?.kode ?? "";
      const jenis = awalan === "inv-pendidikan" ? "sekolah" : awalan === "inv-pemerintahan" ? (jenisSumber === "kelurahan_kantor_desa" ? "kantor_desa" : "lainnya") : golongkan({ nama: r.nama, jenisSumber });
      const [lng, lat] = adaTitik ? [l.longitude, l.latitude] : titikDesa.get(area.id);
      const kondisi = [r.kondisi?.skala_kerusakan, r.operasional?.status_operasional].filter((x) => x && !/tidak ada informasi/i.test(x));
      const ket = [
        l.desa && normal(l.desa) !== normal(area.nama) ? `Sumber menyebut desa ${l.desa}; titiknya berada di batas desa ${area.nama}.` : "",
        kondisi.length ? `Kondisi saat pendataan pascabencana 2025: ${kondisi.join(", ")}.` : "",
        presisi === "desa" ? "Sumber tidak memberi koordinat; titik diletakkan di pusat desa." : "",
      ].filter(Boolean).join(" ");
      tambah({ id: `${awalan}/${r.id}`, nama: r.nama.trim(), jenis, subjenis: r[kolom]?.nama ?? null, area, lng, lat, presisi, sumber: [src], keterangan: ket });
    }
  }

  // 3. OpenStreetMap. Hanya bangunan yang jenisnya jelas dari tag.
  const osm = await bacaMentah(dir, "osm-publik-aceh.json");
  const tsOsm = osm.osm3s?.timestamp_osm_base?.slice(0, 10) ?? TGL_AKSES;
  for (const e of osm.elements) {
    const lat = e.lat ?? e.center?.lat;
    const lng = e.lon ?? e.center?.lon;
    const area = cocokkanDesa(lng, lat, batas, null);
    if (!area) continue;
    const t = e.tags ?? {};
    let jenis = golongkan({ nama: t.name, jenisSumber: t.amenity || t.healthcare || t.office || "" });
    let subjenis = t.amenity || t.healthcare || t.office || t.building || null;
    let ket = "";
    if (jenis === "lainnya" && t.religion === "muslim") {
      jenis = "masjid";
      ket = `Tag OSM building=${t.building}, religion=muslim; dianggap tempat ibadah muslim.`;
    }
    if (t.amenity === "shelter") ket = "Tag OSM amenity=shelter tanpa keterangan jenis (bisa pondok atau halte). Perlu dicek di lapangan.";
    tambah({
      id: `osm/${e.type}/${e.id}`, nama: t.name || t["name:id"] || `${LABEL_OSM[jenis] ?? "Bangunan"} tanpa nama (OSM)`, jenis, subjenis, area, lng, lat,
      presisi: "titik_sumber", osm_id: `${e.type}/${e.id}`, sumber: [{ ...SUMBER.osm(e.type, e.id), tanggal_terbit: tsOsm }], keterangan: ket,
    });
  }

  fitur.sort((a, b) => a.properties.area_id.localeCompare(b.properties.area_id) || a.properties.jenis.localeCompare(b.properties.jenis) || a.properties.nama.localeCompare(b.properties.nama));
  const bangunan = {
    type: "FeatureCollection",
    metadata: {
      judul: "Bangunan publik di desa terisolasi, Aceh Tengah–Tenggara, Desember 2026",
      diperbarui: DIPERBARUI,
      jumlah: fitur.length,
      catatan: "Hanya bangunan yang tercatat di sumber. Daftar ini BELUM lengkap: OpenStreetMap hampir kosong di desa-desa ini, dan inventaris data-bencana-aceh hanya mencatat fasilitas yang didata pascabencana 2025. Bangunan dicocokkan ke desa lewat batas indikatif Geoportal Aceh dan kecamatan sumber. Lihat data/SUMBER-bangunan-penduduk.md.",
    },
    features: fitur,
  };

  // Penduduk: estimasi dari profil desa (jiwa, KK, kelompok rentan) dengan pembanding P3KE.
  const profil = await bacaMentah(dir, "profil-desa-35.json");
  const p3ke = await bacaMentah(dir, "desa-p3ke-35.json");
  const P3 = new Map(p3ke.data.map((d) => [d.kode_wilayah, d]));
  const PR = new Map(profil.data.map((d) => [d.kode_desa_kelurahan, d]));
  const area = [];
  // Angka warga terisolasi dari BPBD diisi tangan (bukan dari unduhan mentah); jangan hilang saat dibangun ulang.
  const lama = new Map(((await bacaJson("data/penduduk-terisolasi.json", null))?.area ?? []).filter((a) => a.terisolasi).map((a) => [a.area_id, a.terisolasi]));
  for (const f of areas.features) {
    const p = f.properties;
    if (p.jenis !== "desa") continue;
    // Profil desa dicocokkan lewat kode, tetapi namanya harus sama. Di Kec. Bukit kode profil
    // tidak sama dengan kode Kepmendagri (contoh: profil memberi Pilar Jaya kode 1117052029,
    // Kepmendagri 1117052032). Bila nama berbeda, pakai baris profil bernama sama di kecamatan
    // yang sama, dan lewati P3KE karena kode P3KE tidak bisa dipastikan.
    let pr = PR.get(p.kode_wilayah);
    let q = P3.get(p.kode_wilayah);
    let lewatNama = false;
    if (!pr || normal(pr.desa_kelurahan) !== normal(p.nama)) {
      pr = profil.data.find((r) => normal(r.desa_kelurahan) === normal(p.nama) && normal(r.lokasi?.kecamatan) === normal(p.kecamatan));
      q = null;
      lewatNama = Boolean(pr);
    }
    if (!pr?.demografi?.jumlah_populasi) continue;
    const d = pr.demografi;
    const jiwaP3ke = q?.demografi?.jumlah_penduduk ?? null;
    const rentang = [d.jumlah_populasi, jiwaP3ke].filter(Number.isInteger);
    area.push({
      area_id: p.id,
      nama: p.nama,
      kabupaten: p.kabupaten,
      jiwa: d.jumlah_populasi,
      kk: d.jumlah_kk ?? null,
      ...(lama.has(p.id) ? { terisolasi: lama.get(p.id) } : {}),
      rentang_jiwa: rentang.length > 1 ? { min: Math.min(...rentang), max: Math.max(...rentang) } : null,
      kelompok_rentan: {
        bayi_0_1: d.bayi_0_1 ?? null,
        balita_1_4: d.balita_1_4 ?? null,
        anak_5_12: d.anak_5_12 ?? null,
        lansia_60_plus: d.lansia_60_plus ?? null,
        penyandang_disabilitas: d.penyandang_disabilitas ?? null,
      },
      jiwa_p3ke: jiwaP3ke,
      penduduk_desil_1_2_p3ke: q?.demografi?.penduduk_desil_1_2 ?? null,
      tahun_data: Number(profil.metadata.terakhir_diperbarui.slice(0, 4)),
      metode: "estimasi dari profil desa pascabencana (bukan hitungan warga saat ini)",
      keterangan: (lewatNama ? `Kode profil desa untuk ${p.nama} (${pr.kode_desa_kelurahan}) berbeda dengan kode Kepmendagri (${p.kode_wilayah}), jadi baris profil dicocokkan lewat nama desa dan kecamatan. Pembanding P3KE tidak dipakai. ` : "") + `Angka penduduk terdaftar di profil desa, bukan jumlah orang yang saat ini berada di desa. ${jiwaP3ke != null ? `Pembanding P3KE (Geoportal Aceh) ${jiwaP3ke} jiwa; P3KE hanya mencakup keluarga di basis data kesejahteraan sehingga biasanya lebih rendah. ` : ""}Pakai rentang untuk perencanaan logistik sampai BPBD merilis angka warga terisolasi.`,
      sumber: [
        { nama: "Profil desa/kelurahan pascabencana Aceh (Google Spreadsheet, dihimpun di data-bencana-aceh)", url: profil.metadata.sumber_url, tanggal_terbit: profil.metadata.terakhir_diperbarui },
        ...(q ? [{ nama: "Geoportal Aceh, layer Titik_Desa (P3KE)", url: "https://geoportal.acehprov.go.id/portal/apps/experiencebuilder/experience/?id=612279fd5d23491b859302329618b457", tanggal_terbit: p3ke.metadata.terakhir_diperbarui }] : []),
      ],
    });
  }
  const jumlah = (k) => area.reduce((s, a) => s + (a[k] ?? 0), 0);
  const penduduk = {
    metadata: {
      judul: "Estimasi warga di desa terisolasi, Aceh Tengah–Tenggara, Desember 2026",
      diperbarui: DIPERBARUI,
      jumlah_desa: area.length,
      total_jiwa: jumlah("jiwa"),
      total_kk: jumlah("kk"),
      total_jiwa_p3ke: jumlah("jiwa_p3ke"),
      jumlah_desa_angka_bpbd: area.filter((a) => a.terisolasi).length,
      total_jiwa_terisolasi_bpbd: area.reduce((s, a) => s + (a.terisolasi?.jiwa ?? 0), 0),
      catatan: "Kolom `jiwa` adalah ESTIMASI penduduk terdaftar (profil desa), bukan hitungan warga yang terjebak. Bila BPBD menyebut jumlah KK/jiwa terisolasi untuk satu desa, angka itu diisi di `terisolasi` dan dipakai peta sebagai angka utama, dengan `jiwa` sebagai pembanding.",
    },
    area,
  };

  const idArea = new Set(areas.features.map((f) => f.properties.id));
  const galat = [...validasiBangunan(bangunan, idArea), ...validasiPenduduk(penduduk, idArea)];
  if (galat.length) throw new Error(galat.join("\n"));
  return { bangunan, penduduk };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const dir = process.argv[2];
  if (!dir) {
    console.error("Pakai: node scripts/bangun-bangunan-penduduk.mjs <folder-unduhan-mentah>");
    process.exit(2);
  }
  const { bangunan, penduduk } = await bangun(dir);
  await tulisJson("data/bangunan-publik.geojson", bangunan);
  await tulisJson("data/penduduk-terisolasi.json", penduduk);
  console.log(`${bangunan.features.length} bangunan publik, ${penduduk.area.length} desa berestimasi penduduk (${penduduk.metadata.total_jiwa} jiwa).`);
}
