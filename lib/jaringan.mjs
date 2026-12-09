// Analisis jaringan jalan: desa mana yang terputus dari ibu kota kabupaten
// setelah ruas/jembatan yang dilaporkan putus dihapus dari graf jalan OSM.
//
// Prinsip: model ini hanya alat bantu. Hasilnya tidak menggantikan laporan
// BPBD. Setiap pemotongan dicatat beserta cara dan jarak pencocokannya, dan
// titik yang terlalu jauh dari jalan tidak dipotong (bukan ditebak).

export const PUSAT_KABUPATEN = {
  "aceh-tengah": "Takengon",
  "bener-meriah": "Simpang Tiga Redelong",
  "gayo-lues": "Blangkejeren",
  "aceh-tenggara": "Kutacane",
};

export const KELAS_JALAN = [
  "trunk", "primary", "secondary", "tertiary", "unclassified",
  "residential", "road", "track", "living_street",
];
const KELAS_NASIONAL = new Set(["trunk", "primary"]);

export const AMBANG = {
  potong_m: 1500, // titik ruas putus lebih jauh dari ini ke jalan OSM tidak dipotong
  desa_m: 3000, // desa lebih jauh dari ini ke jalan OSM ditandai "jauh_dari_jalan"
  cocok_nama_desa_m: 2000, // desa OSM dianggap sama dengan desa laporan bila senama dan sedekat ini
  memutar_rasio: 1.5, // rute dianggap memutar bila jaraknya ≥ 1,5× jarak normal
};

const R = 6371008.8;
const rad = (d) => (d * Math.PI) / 180;

export function jarakM([lng1, lat1], [lng2, lat2]) {
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

function panjangGaris(g) {
  let m = 0;
  for (let i = 1; i < g.length; i++) m += jarakM(g[i - 1], g[i]);
  return m;
}

/** Jarak titik p ke segmen a–b (proyeksi lokal equirectangular) dan fraksi t di sepanjang a–b. */
function keSegmen(p, a, b) {
  const kx = Math.cos(rad(p[1])) * R * (Math.PI / 180);
  const ky = R * (Math.PI / 180);
  const ax = (a[0] - p[0]) * kx, ay = (a[1] - p[1]) * ky;
  const bx = (b[0] - p[0]) * kx, by = (b[1] - p[1]) * ky;
  const dx = bx - ax, dy = by - ay;
  const L2 = dx * dx + dy * dy;
  let t = L2 === 0 ? 0 : -(ax * dx + ay * dy) / L2;
  t = Math.max(0, Math.min(1, t));
  const x = ax + t * dx, y = ay + t * dy;
  return { m: Math.hypot(x, y), t };
}

/** Sederhanakan garis (Douglas–Peucker) dengan toleransi meter; titik ujung selalu dipertahankan. */
export function sederhanakan(g, tolM) {
  if (g.length <= 2 || !(tolM > 0)) return g.slice();
  const simpan = new Uint8Array(g.length);
  simpan[0] = simpan[g.length - 1] = 1;
  const tumpuk = [[0, g.length - 1]];
  while (tumpuk.length) {
    const [i, j] = tumpuk.pop();
    let maks = -1, k = -1;
    for (let x = i + 1; x < j; x++) {
      const d = keSegmen(g[x], g[i], g[j]).m;
      if (d > maks) { maks = d; k = x; }
    }
    if (maks > tolM) {
      simpan[k] = 1;
      tumpuk.push([i, k], [k, j]);
    }
  }
  return g.filter((_, i) => simpan[i]);
}

const bulat = (x) => Math.round(x * 1e5) / 1e5;

/**
 * Ubah respons Overpass (`out body geom` untuk way, `out body` untuk node place)
 * menjadi jaringan ringkas: simpul persimpangan + ruas di antara persimpangan.
 */
export function uraiOverpass(json, { toleransiM = 10 } = {}) {
  if (!json || !Array.isArray(json.elements)) throw new Error("Respons Overpass tanpa elements");
  const ways = json.elements.filter((e) => e.type === "way" && Array.isArray(e.nodes) && Array.isArray(e.geometry));
  if (ways.length === 0) throw new Error("Respons Overpass tidak berisi jalan (way)");
  const pakai = new Map();
  for (const w of ways) {
    w.nodes.forEach((n, i) => {
      const ujung = i === 0 || i === w.nodes.length - 1 ? 2 : 1;
      pakai.set(n, (pakai.get(n) ?? 0) + ujung);
    });
  }
  const simpul = {};
  const ruas = [];
  for (const w of ways) {
    const tag = w.tags ?? {};
    const kelas = String(tag.highway ?? "").replace(/_link$/, "");
    if (!KELAS_JALAN.includes(kelas)) continue;
    let mulai = 0, ke = 0;
    for (let i = 1; i < w.nodes.length; i++) {
      const titikPotong = i === w.nodes.length - 1 || (pakai.get(w.nodes[i]) ?? 0) > 1;
      if (!titikPotong) continue;
      const geom = w.geometry.slice(mulai, i + 1).map((p) => [bulat(p.lon), bulat(p.lat)]);
      const a = `n${w.nodes[mulai]}`, b = `n${w.nodes[i]}`;
      simpul[a] = geom[0];
      simpul[b] = geom[geom.length - 1];
      if (a !== b) {
        ruas.push({
          id: `w${w.id}:${ke}`,
          way: w.id,
          a, b,
          m: Math.round(panjangGaris(geom)),
          kelas,
          ...(tag.name ? { nama: tag.name } : {}),
          ...(tag.bridge && tag.bridge !== "no" ? { jembatan: true } : {}),
          g: sederhanakan(geom, toleransiM),
        });
      }
      ke++;
      mulai = i;
    }
  }
  const tempat = json.elements
    .filter((e) => e.type === "node" && e.tags?.place && e.tags?.name)
    .map((e) => ({ osm_id: e.id, nama: e.tags.name, place: e.tags.place, lng: bulat(e.lon), lat: bulat(e.lat) }));
  const pusat = [];
  for (const [slug, nama] of Object.entries(PUSAT_KABUPATEN)) {
    const cocok = tempat.filter((t) => t.nama.toLowerCase() === nama.toLowerCase() && t.place !== "hamlet");
    if (cocok.length === 0) continue;
    const pilih = cocok.find((t) => t.place === "town" || t.place === "city") ?? cocok[0];
    pusat.push({ slug, nama, osm_id: pilih.osm_id, lng: pilih.lng, lat: pilih.lat });
  }
  const desa_osm = tempat.filter((t) => t.place === "village");
  return { simpul, ruas, pusat, desa_osm };
}

// ---------- graf ----------

class Heap {
  constructor() { this.a = []; }
  get size() { return this.a.length; }
  push(x) {
    const a = this.a; a.push(x);
    let i = a.length - 1;
    while (i > 0) { const p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; [a[p], a[i]] = [a[i], a[p]]; i = p; }
  }
  pop() {
    const a = this.a, top = a[0], last = a.pop();
    if (a.length) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1, r = l + 1;
        let m = i;
        if (l < a.length && a[l][0] < a[m][0]) m = l;
        if (r < a.length && a[r][0] < a[m][0]) m = r;
        if (m === i) break;
        [a[m], a[i]] = [a[i], a[m]]; i = m;
      }
    }
    return top;
  }
}

/** Dijkstra multi-sumber. `tetangga(u)` mengembalikan [[v, meter, idRuas], ...]. */
export function dijkstra(sumber, tetangga) {
  const jarak = new Map(), asal = new Map();
  const h = new Heap();
  for (const [s, label] of sumber) { jarak.set(s, 0); asal.set(s, label); h.push([0, s]); }
  while (h.size) {
    const [d, u] = h.pop();
    if (d > jarak.get(u)) continue;
    for (const [v, w] of tetangga(u)) {
      const nd = d + w;
      if (nd < (jarak.get(v) ?? Infinity)) { jarak.set(v, nd); asal.set(v, asal.get(u)); h.push([nd, v]); }
    }
  }
  return { jarak, asal };
}

/** Ruas OSM terdekat ke titik p, dengan saringan opsional. */
export function ruasTerdekat(jaringan, p, saring = () => true) {
  let best = null;
  for (const r of jaringan.ruas) {
    if (!saring(r)) continue;
    const g = r.g;
    for (let i = 1; i < g.length; i++) {
      const { m, t } = keSegmen(p, g[i - 1], g[i]);
      if (!best || m < best.m) best = { ruas: r, m, i, t };
    }
  }
  if (!best) return null;
  // fraksi sepanjang ruas (berdasar panjang geometri sederhana)
  const g = best.ruas.g;
  let sebelum = 0;
  for (let k = 1; k < best.i; k++) sebelum += jarakM(g[k - 1], g[k]);
  const seg = jarakM(g[best.i - 1], g[best.i]);
  const total = panjangGaris(g) || 1;
  return { ruas: best.ruas, jarak_m: Math.round(best.m), fraksi: Math.min(1, (sebelum + best.t * seg) / total) };
}

/** Tentukan ruas OSM yang dipotong untuk satu fitur ruas/jembatan. */
export function cocokkanPotongan(jaringan, fitur, manual, ambang = AMBANG) {
  const p = fitur.properties;
  const m = manual?.[p.id];
  if (m) {
    const ids = new Set(m.ruas ?? []);
    const ways = new Set((m.way ?? []).map(Number));
    const kena = jaringan.ruas.filter((r) => ids.has(r.id) || ways.has(r.way));
    if (kena.length === 0) return { dipotong: false, cara: "manual", alasan: "Ruas/way pada potong-manual.json tidak ada di jaringan OSM" };
    return { dipotong: true, cara: "manual", ruas: kena.map((r) => r.id), catatan: m.catatan ?? null };
  }
  const titik = fitur.geometry?.coordinates;
  if (!Array.isArray(titik)) return { dipotong: false, cara: "otomatis", alasan: "Fitur tanpa koordinat" };
  const nama = `${p.nama ?? ""} ${p.id}`.toLowerCase();
  const urutan = [];
  if (/jalan[ -]nasional/.test(nama)) urutan.push(["jalan nasional terdekat", (r) => KELAS_NASIONAL.has(r.kelas)]);
  if (p.jenis === "jembatan") urutan.push(["jembatan OSM terdekat", (r) => r.jembatan === true]);
  urutan.push(["jalan terdekat", () => true]);
  for (const [cara, saring] of urutan) {
    const hit = ruasTerdekat(jaringan, titik, saring);
    if (hit && hit.jarak_m <= ambang.potong_m) {
      return { dipotong: true, cara, ruas: [hit.ruas.id], jarak_m: hit.jarak_m, nama_jalan_osm: hit.ruas.nama ?? null };
    }
  }
  const hit = ruasTerdekat(jaringan, titik);
  return {
    dipotong: false,
    cara: "otomatis",
    alasan: hit
      ? `Jalan OSM terdekat ${hit.jarak_m} m, melebihi ambang ${ambang.potong_m} m; isi potong-manual.json`
      : "Tidak ada jalan OSM",
  };
}

function bangunAdj(jaringan) {
  const adj = new Map();
  const tambah = (u, v, m, id) => { if (!adj.has(u)) adj.set(u, []); adj.get(u).push([v, m, id]); };
  for (const r of jaringan.ruas) { tambah(r.a, r.b, r.m, r.id); tambah(r.b, r.a, r.m, r.id); }
  return adj;
}

/** Tempelkan titik (desa/pusat) ke graf sebagai simpul virtual di ruas terdekat. */
function tempel(jaringan, kunci, titik) {
  const hit = ruasTerdekat(jaringan, titik);
  if (!hit) return null;
  const r = hit.ruas;
  return { kunci, jarak_m: hit.jarak_m, ruas: r.id, sisi: [[r.a, hit.fraksi * r.m + hit.jarak_m], [r.b, (1 - hit.fraksi) * r.m + hit.jarak_m]] };
}

function jangkauan(adj, tempelan, putus, sumberKunci) {
  const virt = new Map(); // simpul virtual -> sisi
  const balik = new Map(); // simpul graf -> [[virtual, m]]
  for (const t of tempelan.values()) {
    if (!t) continue;
    // titik yang menempel di ruas putus hanya tersambung ke ujung terdekat
    const sisi = putus.has(t.ruas) ? [t.sisi[0][1] <= t.sisi[1][1] ? t.sisi[0] : t.sisi[1]] : t.sisi;
    virt.set(t.kunci, sisi.map(([v, m]) => [v, m, t.ruas]));
    for (const [v, m] of sisi) { if (!balik.has(v)) balik.set(v, []); balik.get(v).push([t.kunci, m, t.ruas]); }
  }
  const tetangga = (u) => {
    const out = [];
    if (virt.has(u)) out.push(...virt.get(u));
    for (const e of adj.get(u) ?? []) if (!putus.has(e[2])) out.push(e);
    for (const e of balik.get(u) ?? []) out.push(e);
    return out;
  };
  const sumber = sumberKunci.filter((k) => tempelan.get(k)).map((k) => [k, k]);
  return dijkstra(sumber, tetangga);
}

const normNama = (s) => String(s ?? "").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]/g, "");

/**
 * Analisis utama.
 * @param {object} o
 * @param {object} o.jaringan hasil uraiOverpass (atau berkas data/jaringan/jalan-osm.json)
 * @param {object[]} o.fitur fitur GeoJSON daerah-terisolasi
 * @param {object} [o.manual] isi potong-manual.json
 */
export function analisisJaringan({ jaringan, fitur, manual = {}, ambang = AMBANG }) {
  if (!jaringan?.ruas?.length) throw new Error("Jaringan jalan kosong");
  if (!jaringan.pusat?.length) throw new Error("Ibu kota kabupaten tidak ditemukan di data OSM");
  const adj = bangunAdj(jaringan);

  const potongan = fitur
    .filter((f) => ["ruas_jalan", "jembatan"].includes(f.properties?.jenis))
    .map((f) => ({ fitur: f, ...cocokkanPotongan(jaringan, f, manual, ambang) }));
  const putusDari = (statuses) => new Set(
    potongan.filter((p) => p.dipotong && statuses.includes(p.fitur.properties.status_akses)).flatMap((p) => p.ruas),
  );
  const putusUtama = putusDari(["terputus"]);
  const putusLuas = putusDari(["terputus", "terbatas"]);

  const desaLaporan = fitur.filter((f) => f.properties?.jenis === "desa");
  const tempelan = new Map();
  const kunciPusat = jaringan.pusat.map((p) => {
    const k = `pusat:${p.slug}`;
    tempelan.set(k, tempel(jaringan, k, [p.lng, p.lat]));
    return k;
  });
  for (const f of desaLaporan) tempelan.set(`desa:${f.properties.id}`, tempel(jaringan, `desa:${f.properties.id}`, f.geometry.coordinates));
  const namaLaporan = desaLaporan.map((f) => ({ n: normNama(f.properties.nama), c: f.geometry.coordinates }));
  const desaOsm = (jaringan.desa_osm ?? []).filter(
    (d) => !namaLaporan.some((l) => l.n === normNama(d.nama) && jarakM(l.c, [d.lng, d.lat]) <= ambang.cocok_nama_desa_m),
  );
  for (const d of desaOsm) tempelan.set(`osm:${d.osm_id}`, tempel(jaringan, `osm:${d.osm_id}`, [d.lng, d.lat]));

  const normal = jangkauan(adj, tempelan, new Set(), kunciPusat);
  const utama = jangkauan(adj, tempelan, putusUtama, kunciPusat);
  const luas = jangkauan(adj, tempelan, putusLuas, kunciPusat);

  const km = (x) => (x == null ? null : Math.round(x / 100) / 10);
  const status = (hasil, k) => {
    const d = hasil.jarak.get(k);
    return d == null
      ? { terjangkau: false }
      : { terjangkau: true, km: km(d), via_pusat: String(hasil.asal.get(k)).replace("pusat:", "") };
  };
  const penilaian = (t, n, u) => {
    if (!t) return "tidak_ada_jalan_osm";
    if (t.jarak_m > ambang.desa_m) return "jauh_dari_jalan";
    if (!n.terjangkau) return "tidak_terhubung_di_osm";
    if (!u.terjangkau) return "terputus_menurut_model";
    if (u.km >= n.km * ambang.memutar_rasio) return "rute_memutar";
    return "masih_terhubung_menurut_model";
  };

  const desa = desaLaporan.map((f) => {
    const p = f.properties, k = `desa:${p.id}`, t = tempelan.get(k);
    const n = status(normal, k), u = status(utama, k), l = status(luas, k);
    return {
      id: p.id, nama: p.nama, kabupaten: p.kabupaten, kecamatan: p.kecamatan,
      status_laporan: p.status_akses,
      jarak_ke_jalan_m: t?.jarak_m ?? null,
      normal: n, setelah_putus: u, jika_terbatas_ikut_putus: l,
      penilaian: penilaian(t, n, u),
    };
  });

  // Dampak tiap potongan: desa laporan yang kembali terjangkau bila hanya ruas ini dibuka.
  const terputusUtama = desa.filter((d) => d.penilaian === "terputus_menurut_model").map((d) => d.id);
  const dampak = potongan.map((p) => {
    const pp = p.fitur.properties;
    const hasil = {
      id: pp.id, nama: pp.nama, jenis: pp.jenis, status_laporan: pp.status_akses,
      dipotong: p.dipotong, cara: p.cara,
      ...(p.ruas ? { ruas_osm: p.ruas } : {}),
      ...(p.jarak_m != null ? { jarak_cocok_m: p.jarak_m } : {}),
      ...(p.nama_jalan_osm ? { nama_jalan_osm: p.nama_jalan_osm } : {}),
      ...(p.alasan ? { alasan: p.alasan } : {}),
      dipakai_di_skenario_utama: p.dipotong && pp.status_akses === "terputus",
      desa_pulih_bila_dibuka: [],
    };
    if (hasil.dipakai_di_skenario_utama && terputusUtama.length) {
      const sisa = new Set([...putusUtama].filter((r) => !p.ruas.includes(r)));
      const uji = jangkauan(adj, tempelan, sisa, kunciPusat);
      hasil.desa_pulih_bila_dibuka = terputusUtama.filter((id) => uji.jarak.has(`desa:${id}`));
    }
    return hasil;
  });
  dampak.sort((a, b) => b.desa_pulih_bila_dibuka.length - a.desa_pulih_bila_dibuka.length);

  const dugaan = desaOsm
    .filter((d) => normal.jarak.has(`osm:${d.osm_id}`) && !utama.jarak.has(`osm:${d.osm_id}`))
    .map((d) => ({ osm_id: d.osm_id, nama: d.nama, lng: d.lng, lat: d.lat, status: "perlu_verifikasi" }));

  const hitung = (key) => desa.reduce((o, d) => ((o[d[key]] = (o[d[key]] ?? 0) + 1), o), {});
  return {
    ringkasan: {
      desa_laporan: desa.length,
      penilaian: hitung("penilaian"),
      potongan_dipakai: dampak.filter((d) => d.dipakai_di_skenario_utama).length,
      potongan_tidak_cocok: dampak.filter((d) => !d.dipotong).length,
      desa_osm_dugaan_terputus: dugaan.length,
      pusat: jaringan.pusat.map((p) => p.nama),
      pusat_tidak_ditemukan: Object.entries(PUSAT_KABUPATEN)
        .filter(([s]) => !jaringan.pusat.some((p) => p.slug === s))
        .map(([, n]) => n),
    },
    desa,
    potongan: dampak,
    desa_osm_dugaan_terputus: dugaan,
  };
}

const LABEL = {
  terputus_menurut_model: "Terputus menurut model",
  rute_memutar: "Masih terjangkau lewat rute memutar",
  masih_terhubung_menurut_model: "Masih terhubung menurut model (penyebab putus belum terpetakan)",
  tidak_terhubung_di_osm: "Tidak terhubung bahkan di kondisi normal (celah data OSM)",
  jauh_dari_jalan: "Lebih dari 3 km dari jalan OSM terdekat",
  tidak_ada_jalan_osm: "Tidak ada jalan OSM",
};

/** Ringkasan Markdown untuk dibaca orang. */
export function ringkasanMarkdown(hasil, meta = {}) {
  const b = [];
  b.push("# Analisis jaringan jalan: daerah terisolasi", "");
  b.push(
    `Dibuat ${meta.dibuat ?? "-"} dari data jalan OpenStreetMap (diambil ${meta.osm_diambil ?? "-"}) dan \`data/daerah-terisolasi.geojson\`.`,
    "Ini model bantu, bukan laporan lapangan. Status resmi tetap mengikuti BPBD. Metode ada di `docs/metodologi-jaringan.md`.",
    "",
  );
  const r = hasil.ringkasan;
  b.push("## Ringkasan", "");
  b.push(`- Desa dalam laporan: ${r.desa_laporan}`);
  for (const [k, v] of Object.entries(r.penilaian)) b.push(`- ${LABEL[k] ?? k}: ${v}`);
  b.push(`- Ruas/jembatan putus yang berhasil dicocokkan ke jalan OSM: ${r.potongan_dipakai}`);
  b.push(`- Ruas/jembatan yang belum bisa dicocokkan: ${r.potongan_tidak_cocok}`);
  b.push(`- Desa OSM lain yang ikut terputus menurut model (perlu verifikasi): ${r.desa_osm_dugaan_terputus}`);
  if (r.pusat_tidak_ditemukan.length) b.push(`- Ibu kota kabupaten tidak ditemukan di OSM: ${r.pusat_tidak_ditemukan.join(", ")}`);
  b.push("", "## Prioritas pembukaan ruas", "", "| Ruas/jembatan | Status laporan | Dicocokkan ke | Desa pulih bila dibuka |", "| --- | --- | --- | --- |");
  for (const p of hasil.potongan) {
    const cocok = p.dipotong ? `${p.nama_jalan_osm ?? p.ruas_osm.join(", ")} (${p.cara}${p.jarak_cocok_m != null ? `, ${p.jarak_cocok_m} m` : ""})` : `belum: ${p.alasan}`;
    b.push(`| ${p.nama} | ${p.status_laporan} | ${cocok} | ${p.desa_pulih_bila_dibuka.length} |`);
  }
  b.push("", "## Per desa", "", "| Desa | Kecamatan | Laporan | Model | Jarak normal (km) | Setelah putus (km) |", "| --- | --- | --- | --- | --- | --- |");
  for (const d of hasil.desa) {
    b.push(`| ${d.nama} | ${d.kecamatan ?? "-"} | ${d.status_laporan} | ${LABEL[d.penilaian] ?? d.penilaian} | ${d.normal.km ?? "-"} | ${d.setelah_putus.km ?? "-"} |`);
  }
  if (hasil.desa_osm_dugaan_terputus.length) {
    b.push("", "## Desa lain yang perlu dicek", "", "Nama dari OpenStreetMap. Belum ada laporan; jangan dikutip sebagai desa terisolasi sebelum dikonfirmasi.", "");
    for (const d of hasil.desa_osm_dugaan_terputus) b.push(`- ${d.nama} (${d.lat}, ${d.lng})`);
  }
  b.push("", "Data jalan © kontributor OpenStreetMap, lisensi ODbL.", "");
  return b.join("\n");
}
