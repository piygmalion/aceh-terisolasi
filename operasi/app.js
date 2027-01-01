// Peta operasi: halaman pertama situs. Tanpa build; data dibaca dari ./data/.
// Ringan untuk ponsel murah: Leaflet (tanpa WebGL), renderer canvas, peta dasar bisa dimatikan,
// dan service worker menyimpan halaman serta data terakhir untuk sinyal lemah.
import { bangunPeringatan, KABUPATEN_FOKUS } from "../lib/peringatan.mjs";
import { KATEGORI, STATUS as STATUS_KEBUTUHAN } from "../lib/kebutuhan.mjs";
import { AKSES, TINGKAT, svgDaerah, svgFasilitas, svgLaporan, svgKelompok, svgMedsos } from "./tanda.mjs";
import { titikMedsos, kabarMedsosPerArea, namaPlatform } from "../lib/medsos.mjs";
import { UKURAN, WARNA } from "./token.mjs";
import { KATEGORI_ANALISIS, kategoriDesa, kelompokKawasan } from "../lib/kawasan.mjs";
import { gabungkanArea, bandingkanPrioritas, URUT_TINGKAT, alasanPrioritas, ringkas, KATEGORI_LAPORAN, VERIFIKASI } from "../lib/operasi.mjs";
import { teksJiwa, CATATAN_PERKIRAAN, kartuAngka, perluLencanaHujan, kelompokkanTanda, aksesTerparah, pilihLabel, cuacaKini, dataBasi, UMUR_CEK_ULANG, lokasiTempat } from "../lib/tampilan.mjs";
import { ISTILAH } from "./istilah.mjs";
import { CITRA_LURING, ATRIBUSI_LURING, SIMPANAN_LURING, ZOOM_ASLI, KB_PER_UBIN, ubinAreaKerja } from "../lib/luring.mjs";

// ---------- konstanta tampilan ----------
// Warna, arti, dan simbol ada di tanda.mjs agar peta, daftar, dan legenda memakai bahasa yang sama.
const JENIS = { desa: "Desa", ruas_jalan: "Ruas jalan", jembatan: "Jembatan" };
const JENIS_BANGUNAN = { sekolah: "Sekolah", puskesmas: "Puskesmas", posyandu: "Posyandu", masjid: "Masjid", meunasah: "Meunasah", kantor_desa: "Kantor desa", lainnya: "Lainnya" };
const PENILAIAN_JARINGAN = {
  terputus_menurut_model: "Terputus menurut model jalan",
  rute_memutar: "Masih terjangkau lewat rute memutar",
  masih_terhubung_menurut_model: "Model masih menemukan jalan (titik putus penyebabnya belum terpetakan)",
  tidak_terhubung_di_osm: "Tidak terhubung di OSM bahkan saat normal",
  jauh_dari_jalan: "Lebih dari 3 km dari jalan OSM",
  tidak_ada_jalan_osm: "Tidak ada jalan OSM",
};

const BERKAS = {
  areas: { url: "./data/daerah-terisolasi.geojson", wajib: true },
  kebutuhan: { url: "./data/kebutuhan-bantuan.json", wajib: true },
  kabupaten: { url: "./data/rujukan/kabupaten.json", wajib: true },
  risiko: { url: "./data/rujukan/risiko-inarisk.json", wajib: true },
  prakiraan: { url: "./data/peringatan/prakiraan-bmkg.json" },
  jaringan: { url: "./data/jaringan/hasil-analisis.json" },
  // analisis: berkas terberat (garis jalan, batas desa), diambil sesudah peta tampil.
  lapisJaringan: { url: "./data/jaringan/lapisan-peta.geojson", analisis: true },
  bangunan: { url: "./data/bangunan-publik.geojson" },
  penduduk: { url: "./data/penduduk-terisolasi.json" },
  laporan: { url: "./data/laporan-warga.geojson" },
  medsos: { url: "./data/percakapan-warganet.json" },
  batasDesa: { url: "./data/rujukan/batas-desa-terisolasi.geojson", analisis: true },
  petaDarurat: { url: "./data/jaringan/peta-darurat.geojson", analisis: true },
  citra: { url: "./data/citra/sentinel2-titik-rawan.json" },
};

// ---------- utilitas ----------
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const angka = new Intl.NumberFormat("id-ID");
const tglJam = (iso) => (iso ? new Date(iso).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) + " WIB" : "—");
const tgl = (iso) => (iso ? new Date(iso).toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "short", year: "numeric" }) : "—");
const amanUrl = (u) => (typeof u === "string" && /^https:\/\//.test(u) ? u : null);
const sumberHtml = (daftar) =>
  (daftar ?? []).length
    ? `<ul class="sumber">${daftar.map((s) => {
        const u = amanUrl(s.url);
        const nama = esc(s.nama ?? "Sumber");
        return `<li>${u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${nama}</a>` : nama}${s.tanggal_terbit ? ` (${esc(tgl(s.tanggal_terbit))})` : ""}</li>`;
      }).join("")}</ul>`
    : `<p class="kosong">Sumber tidak dicantumkan.</p>`;

async function ambil(nama) {
  const { url, wajib } = BERKAS[nama];
  const ctrl = new AbortController();
  const waktu = setTimeout(() => ctrl.abort(), 20000);
  try {
    const r = await fetch(url, { cache: "no-cache", signal: ctrl.signal });
    if (r.status === 404 && !wajib) return { data: null, status: "belum_ada" };
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return { data: await r.json(), status: r.headers.get("x-dari-simpanan") ? "simpanan" : "ok" };
  } catch (e) {
    if (wajib) throw new Error(`${url}: ${e.name === "AbortError" ? "waktu habis" : e.message}`);
    return { data: null, status: "gagal", galat: e.message };
  } finally {
    clearTimeout(waktu);
  }
}

// ---------- keadaan ----------
const S = {
  baris: [],
  kabupaten: [],
  kebutuhanKab: new Map(),
  data: {},
  statusBerkas: {},
  warna: "akses",
  dasar: null,
  mode: "lapangan",
  kawasan: [],
  terlihat: { kelompok: true, sorot: true, desa: true, ruas: true, kabupaten: true, bangunan: true, laporan: true, medsos: true, dugaan: false, koridor: false, kritis: false, putusModel: false, pusat: false, batas: false, kawasan: false, citra: false, citraUbah: false, citraDipilih: true },
  dipilih: null,
  saringAkses: "", // kartu keadaan jalan yang sedang ditekan ("" = semua)
  luring: new Set(), // berkas yang gagal disegarkan service worker (data tersimpan dipakai)
  dataBaru: false,
};

// ---------- peta ----------
const peta = L.map("peta", { preferCanvas: true, zoomControl: false, attributionControl: true }).setView([4.2, 97.2], 8);
L.control.zoom({ position: "topright", zoomInTitle: "Perbesar peta", zoomOutTitle: "Perkecil peta" }).addTo(peta);
L.control.scale({ imperial: false, position: "bottomright" }).addTo(peta);
const renderer = L.canvas({ padding: 0.3 });
// Fasilitas umum di bawah tanda desa/jalan agar tidak menutupi nama tempat.
peta.createPane("fasilitas").style.zIndex = 590;
// Kawasan dan batas desa di bawah garis jalan (overlayPane = 400), dengan kanvas sendiri.
peta.createPane("kawasan").style.zIndex = 350;
// Potongan citra Sentinel-2 di atas peta dasar, di bawah kawasan dan garis jalan.
peta.createPane("citra").style.zIndex = 300;
const rendererKawasan = L.canvas({ padding: 0.3, pane: "kawasan" });
// Batas desa memakai SVG (bukan kanvas) agar kategori berpola bisa diisi arsir: fill="url(#arsir-…)"
// merujuk <pattern> di index.html. Jumlah desa puluhan, jadi SVG tetap ringan.
const rendererBatas = L.svg({ padding: 0.3, pane: "kawasan" });
// Peta dasar darurat (jalan OSM milik sendiri) di bawah ubin (tilePane = 200): ubin menutupinya bila
// ada; saat sinyal putus, ubin belum tersimpan, atau Hemat data, jalan tetap terlihat.
peta.createPane("darurat").style.zIndex = 150;
const rendererDarurat = L.canvas({ padding: 0.3, pane: "darurat" });
const lapisDarurat = L.layerGroup().addTo(peta);
const DASAR = {
  // Peta jalan dari data OSM lewat CDN CARTO (Voyager): jauh lebih cepat dari server sukarelawan
  // tile.openstreetmap.org yang tidak menjanjikan kecepatan dan membatasi pemakaian berat.
  osm: () => L.tileLayer("https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png", { maxZoom: 18, subdomains: "abcd", crossOrigin: true, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> © <a href="https://carto.com/attributions">CARTO</a>' }),
  // Di bawah citra Esri ada citra luring (hanya dari simpanan, lihat sw.js): saat sinyal putus dan
  // ubin Esri belum pernah dilihat, latar tetap bergambar, bukan abu-abu.
  satelit: () => L.layerGroup([
    L.tileLayer(`${CITRA_LURING}?luring`, { maxZoom: 18, maxNativeZoom: ZOOM_ASLI, crossOrigin: true, zIndex: 0, attribution: ATRIBUSI_LURING }),
    L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", { maxZoom: 18, crossOrigin: true, zIndex: 1, attribution: "Citra sebelum bencana © Esri, Vantor, Earthstar Geographics" }),
  ]),
  // Peta dasar gelap untuk tema Gelap: ubin raster CARTO (gratis untuk penggunaan non-komersial).
  gelap: () => L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png", { maxZoom: 18, subdomains: "abcd", crossOrigin: true, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> © <a href="https://carto.com/attributions">CARTO</a>' }),
  tanpa: () => null,
};
let lapisDasar = null;
function setDasar(nama) {
  if (!DASAR[nama]) nama = "osm";
  S.dasar = nama;
  try { localStorage.setItem("operasi.dasar", nama); } catch {}
  if (lapisDasar) peta.removeLayer(lapisDasar);
  lapisDasar = DASAR[nama]();
  if (lapisDasar) lapisDasar.addTo(peta);
  document.body.classList.toggle("tanpa-dasar", nama === "tanpa");
  document.querySelectorAll('input[name="dasar"]').forEach((i) => (i.checked = i.value === nama));
}
/** Tema Terang/Gelap hanya menukar permukaan panel; peta dasar ikut gelap bila masih peta jalan biasa. */
function setTema(nama, { simpan = true } = {}) {
  const gelap = nama === "gelap";
  document.body.classList.toggle("tema-gelap", gelap);
  document.querySelectorAll('input[name="tema"]').forEach((i) => (i.checked = i.value === (gelap ? "gelap" : "terang")));
  if (simpan) {
    try { localStorage.setItem("operasi.tema", gelap ? "gelap" : "terang"); } catch {}
    if (gelap && S.dasar === "osm") setDasar("gelap");
    if (!gelap && S.dasar === "gelap") setDasar("osm");
  }
}
function temaAwal() {
  try { return localStorage.getItem("operasi.tema") ?? "terang"; } catch { return "terang"; }
}
function dasarAwal() {
  try {
    const simpan = localStorage.getItem("operasi.dasar");
    if (simpan) return simpan;
  } catch {}
  const c = navigator.connection;
  if (c && (c.saveData || /(^|-)2g$/.test(c.effectiveType ?? ""))) return "tanpa";
  return "osm";
}

const grup = {
  kawasan: L.layerGroup(),
  batas: L.layerGroup(),
  koridor: L.layerGroup(),
  kritis: L.layerGroup(),
  putusModel: L.layerGroup(),
  sorot: L.layerGroup(),
  pusat: L.layerGroup(),
  kabupaten: L.layerGroup(),
  dugaan: L.layerGroup(),
  bangunan: L.layerGroup(),
  ruas: L.layerGroup(),
  desa: L.layerGroup(),
  laporan: L.layerGroup(),
  medsos: L.layerGroup(),
  citra: L.layerGroup(),
  citraUbah: L.layerGroup(),
  citraDipilih: L.layerGroup(),
  kelompok: L.layerGroup(),
};
const penanda = new Map(); // id area -> marker

function gayaBaris(r) {
  const x = S.warna === "peringatan" ? (TINGKAT[r.peringatan.tingkat] ?? TINGKAT.tidak_tersedia) : (AKSES[r.status_akses] ?? AKSES.belum_diketahui);
  return { warna: x.warna, isi: x.isi };
}

/** HTML tanda daerah: simbol + nama di bawahnya (nama muncul saat peta diperbesar). */
function htmlTandaDaerah(r, ukuran = 1) {
  return svgDaerah({ jenis: r.jenis, akses: r.status_akses, ...gayaBaris(r), ukuran });
}

// ---------- kabar media sosial ----------
// Tempat yang dibicarakan warganet tetapi belum ada di data BPBD. Lapisan sendiri, tidak masuk
// daftar prioritas atau angka ringkas, dan setiap jendelanya menyebut bahwa sumbernya media sosial.
const penandaMedsos = new Map(); // id medsos -> marker
const unggahanHtml = (daftar) => (daftar.length
  ? `<p class="kecil">Unggahan: ${daftar.map((u) => `<a href="${esc(u)}" target="_blank" rel="noopener nofollow">${esc(namaPlatform(u))}</a>`).join(", ")}</p>`
  : "");
const tglPendek = (t) => (t ? new Date(`${t.slice(0, 10)}T12:00:00+07:00`).toLocaleDateString("id-ID", { day: "numeric", month: "short" }) : "");
function medsosHtml(t) {
  const tempat = [t.kecamatan && `Kec. ${t.kecamatan}`, t.kabupaten].filter(Boolean).join(", ");
  return `<div class="medsos"><strong>${esc(t.nama)}</strong>
    <br><span class="kecil">${esc(ISTILAH.kabarMedsos)}${tempat ? ` · ${esc(tempat)}` : ""}${t.tanggal ? ` · kabar terakhir ${esc(tglPendek(t.tanggal))}` : ""}</span>
    <p>${esc(t.kabar)}</p>
    <p class="medsos-cek">${esc(ISTILAH.medsosBelumDicek)}</p>
    <p class="kecil">Titik perkiraan di pusat desa${t.desa_rujukan ? ` ${esc(t.desa_rujukan)}` : ""}, bukan lokasi pasti.${t.catatan ? ` ${esc(t.catatan)}` : ""}</p>
    ${unggahanHtml(t.sumber)}
    <p class="kecil"><a href="./warganet/">Semua kabar warganet</a></p></div>`;
}
function gambarMedsos() {
  grup.medsos.clearLayers();
  penandaMedsos.clear();
  for (const t of titikMedsos(S.data.medsos)) {
    const judul = `${ISTILAH.kabarMedsos}: ${t.nama}`;
    const m = L.marker([t.lat, t.lng], {
      icon: L.divIcon({ className: "tanda tanda-medsos", html: svgMedsos(), iconSize: [24, 24], iconAnchor: [12, 12] }),
      title: judul,
      alt: judul,
      zIndexOffset: 400,
    })
      // Dipasang sebelum bindPopup agar jalan lebih dulu: ruang jendela dihitung saat dibuka, mengikuti tinggi lembar bawah ponsel.
      .on("click", () => aturRuangMedsos(m))
      .bindPopup(medsosHtml(t), { maxWidth: 300, minWidth: 220 })
      .addTo(grup.medsos);
    penandaMedsos.set(t.id, m);
  }
}
/** Jendela kabar medsos tidak boleh tertutup kepala halaman, tombol mode, atau lembar bawah ponsel. */
function aturRuangMedsos(m) {
  const o = m.getPopup().options, ponsel = window.innerWidth < UKURAN.lebarLayarLebar;
  const bawah = ponsel ? tinggiPanel() + 140 : 20, atas = ponsel ? 230 : 90;
  Object.assign(o, { autoPanPaddingTopLeft: [12, atas], autoPanPaddingBottomRight: [12, bawah], maxHeight: Math.max(160, window.innerHeight - atas - bawah - 40) });
}
/** Buka kabar medsos dari tautan halaman Kata warganet (#medsos/…). */
function bukaMedsos(id) {
  const m = penandaMedsos.get(id);
  if (!m) return false;
  if (!S.terlihat.medsos) { S.terlihat.medsos = true; terapkanTerlihat(); }
  // Tengahkan tanpa animasi, lalu biarkan jendela menggeser peta sendiri (autoPan) agar tidak tertutup kepala atau lembar bawah.
  peta.setView(m.getLatLng(), Math.max(peta.getZoom(), 12), { animate: false });
  aturRuangMedsos(m);
  requestAnimationFrame(() => m.openPopup());
  return true;
}

function gambarArea() {
  grup.desa.clearLayers();
  grup.ruas.clearLayers();
  penanda.clear();
  // Gambar yang paling parah terakhir agar berada di atas bila bertumpuk.
  const urut = [...S.baris].reverse();
  for (const r of urut) {
    const [lng, lat] = r.koordinat;
    const desa = r.jenis === "desa";
    const a = AKSES[r.status_akses] ?? AKSES.belum_diketahui;
    const icon = L.divIcon({
      className: `tanda ${desa ? "tanda-desa" : "tanda-ruas"}`,
      html: `${htmlTandaDaerah(r)}<span class="nama-tanda">${esc(r.nama)}</span>`,
      iconSize: desa ? [30, 40] : [32, 32],
      iconAnchor: desa ? [15, 39] : [16, 16],
    });
    const m = L.marker([lat, lng], { icon, title: `${JENIS[r.jenis] ?? r.jenis} ${r.nama}: ${a.label}`, alt: r.nama, riseOnHover: true, bubblingMouseEvents: false });
    m.bindTooltip(`<strong>${esc(r.nama)}</strong><br>${esc(JENIS[r.jenis] ?? r.jenis)} · ${esc(a.label)}`, { direction: "top", offset: desa ? [0, -38] : [0, -14] });
    m.on("click", () => pilih(r.id, false));
    m.on("keypress", (e) => { if (e.originalEvent.key === "Enter") pilih(r.id, false); });
    m.addTo(desa ? grup.desa : grup.ruas);
    penanda.set(r.id, m);
  }
  aturKelompok();
  tandaiDipilih();
  aturNama();
}

/**
 * Saat peta diperkecil (di bawah zoom rinci), tanda desa dan jalan yang berdekatan di layar
 * digabung menjadi satu gelembung berangka. Desa terpenting (urutan prioritas) menjadi pemimpin
 * kelompok dan menentukan letaknya. Tempat yang sedang dipilih tidak pernah digabung.
 * Aturannya ada di lib/tampilan.mjs (kelompokkanTanda).
 */
/** Awalan angka warga kawasan: "≥" bila ada desa tanpa angka, "±" bila ada angka perkiraan. */
const awalanJiwaKawasan = (k) => (!k.jiwa_lengkap ? "≥ " : k.jiwa_perkiraan ? "±" : "");

function aturKelompok() {
  grup.kelompok.clearLayers();
  if (!penanda.size) return;
  const z = peta.getZoom();
  const rinci = z >= UKURAN.zoomRinci;
  const titik = [];
  for (const r of S.baris) {
    const m = penanda.get(r.id);
    if (!m) continue;
    const desa = r.jenis === "desa";
    const g = desa ? grup.desa : grup.ruas;
    if (!g.hasLayer(m)) g.addLayer(m);
    if (rinci || !S.terlihat[desa ? "desa" : "ruas"] || r.id === S.dipilih) continue;
    const p = peta.project(m.getLatLng(), z);
    titik.push({ id: r.id, x: p.x, y: p.y });
  }
  if (rinci) return;
  const perId = new Map(S.baris.map((r) => [r.id, r]));
  const radius = window.innerWidth >= UKURAN.lebarLayarLebar ? UKURAN.radiusKelompok : UKURAN.radiusKelompokPonsel;
  for (const k of kelompokkanTanda(titik, { radius })) {
    if (k.anggota.length < 2) continue;
    const anggota = k.anggota.map((id) => perId.get(id));
    for (const r of anggota) (r.jenis === "desa" ? grup.desa : grup.ruas).removeLayer(penanda.get(r.id));
    const putus = anggota.filter((r) => r.status_akses === "terputus").length;
    const judul = `${anggota.length} tempat berdekatan${putus ? `, ${putus} terputus` : ""}: ${anggota.slice(0, 3).map((r) => r.nama).join(", ")}${anggota.length > 3 ? ", …" : ""}. Ketuk untuk memperbesar.`;
    const batas = L.latLngBounds(anggota.map((r) => penanda.get(r.id).getLatLng()));
    L.marker(penanda.get(anggota[0].id).getLatLng(), {
      icon: L.divIcon({ className: "tanda tanda-kelompok", html: svgKelompok(anggota.length, aksesTerparah(anggota.map((r) => r.status_akses))), iconSize: [UKURAN.tandaKelompok, UKURAN.tandaKelompok], iconAnchor: [UKURAN.tandaKelompok / 2, UKURAN.tandaKelompok / 2] }),
      title: judul,
      alt: judul,
      zIndexOffset: 1000,
      bubblingMouseEvents: false,
    })
      .on("click", () => {
        const lebar = window.innerWidth >= UKURAN.lebarLayarLebar;
        const bawah = lebar ? 40 : tinggiPanel() + 20;
        // Kelompok yang anggotanya hampir berimpit: pastikan sampai zoom rinci agar terpecah.
        // Dicek setelah animasi fitBounds selesai; getZoom() langsung sesudahnya masih zoom lama.
        peta.once("moveend", () => { if (peta.getZoom() < UKURAN.zoomRinci) peta.setZoom(UKURAN.zoomRinci); });
        peta.fitBounds(batas, { maxZoom: UKURAN.zoomRinci + 1, paddingTopLeft: lebar ? [440, 60] : [30, 100], paddingBottomRight: [lebar ? 300 : 30, bawah] });
      })
      .addTo(grup.kelompok);
  }
  requestAnimationFrame(() => aturSemuaLabel());
}

/** Tinggi lembar bawah yang menutupi peta di ponsel (0 di layar lebar). */
function tinggiPanel({ denganDini = true } = {}) {
  if (window.innerWidth >= UKURAN.lebarLayarLebar) return 0;
  const lembar = Math.round(window.innerHeight - $("panel").getBoundingClientRect().top);
  return denganDini ? lembar + $("dini").offsetHeight : lembar; // offsetHeight 0 saat lembar terbuka (kartu disembunyikan)
}

function tandaiDipilih() {
  for (const [id, m] of penanda) {
    const dipilih = id === S.dipilih;
    m.getElement()?.classList.toggle("dipilih", dipilih);
    m.setZIndexOffset(dipilih ? 2000 : 0);
  }
  for (const [id, lay] of garisBatas) lay.setStyle({ weight: id === S.dipilih ? 4 : 1.4, color: id === S.dipilih ? WARNA.tinta : KATEGORI_ANALISIS[kategoriBaris(S.baris.find((r) => r.id === id) ?? {})].warna });
}

function gambarKabupaten() {
  grup.kabupaten.clearLayers();
  for (const k of S.kabupaten) {
    if (k.lat == null || k.lng == null) continue;
    const t = TINGKAT[k.tingkat] ?? TINGKAT.tidak_tersedia;
    const lbl = ISTILAH.labelKabupaten(k.nama, t.label, perluLencanaHujan(k.tingkat));
    L.marker([k.lat, k.lng], {
      icon: L.divIcon({ className: `label-kab${lbl.tambahan ? " penting" : ""}`, html: `<span style="border-color:${t.warna}">${esc(lbl.nama)}${lbl.tambahan ? ` <small>${esc(lbl.tambahan)}</small>` : ""}</span>`, iconSize: null }),
      keyboard: false,
      zIndexOffset: 3000,
    }).on("click", () => pilihKabupaten(k.id)).addTo(grup.kabupaten);
  }
}

function gambarTambahan() {
  grup.bangunan.clearLayers();
  for (const f of S.data.bangunan?.features ?? []) {
    const c = f.geometry?.coordinates;
    if (!Array.isArray(c)) continue;
    const p = f.properties ?? {};
    const jenis = JENIS_BANGUNAN[p.jenis] ?? p.jenis ?? "Bangunan publik";
    L.marker([c[1], c[0]], {
      icon: L.divIcon({ className: "tanda tanda-fasilitas", html: svgFasilitas(p.jenis), iconSize: [22, 22], iconAnchor: [11, 11] }),
      title: `${jenis}: ${p.nama ?? ""}`,
      alt: jenis,
      pane: "fasilitas",
    })
      .bindPopup(`<strong>${esc(p.nama ?? "Bangunan publik")}</strong><br>${esc(jenis)}${p.presisi_lokasi === "desa" ? " · lokasi perkiraan" : ""}${sumberHtml(p.sumber)}`)
      .addTo(grup.bangunan);
  }
  grup.laporan.clearLayers();
  // Laporan di titik yang sama (mis. empat video dari Kp. Bah) digabung menjadi satu tanda,
  // supaya tidak saling menutupi dan semua videonya bisa diputar dari satu jendela.
  const perTitik = new Map();
  for (const f of S.data.laporan?.features ?? []) {
    const c = f.geometry?.coordinates;
    if (!Array.isArray(c)) continue;
    const p = f.properties ?? {};
    if (p.status_verifikasi === "ditolak") continue;
    const k = `${c[1]},${c[0]}`;
    if (!perTitik.has(k)) perTitik.set(k, { c, daftar: [] });
    perTitik.get(k).daftar.push(p);
  }
  for (const { c, daftar } of perTitik.values()) {
    const ok = daftar.every((p) => p.status_verifikasi === "terverifikasi");
    const nVideo = daftar.reduce((n, p) => n + daftarVideo(p).length, 0);
    const judul = daftar.length > 1
      ? `${daftar.length} laporan warga${nVideo ? `, ${nVideo} video` : ""}`
      : `Laporan warga: ${KATEGORI_LAPORAN[daftar[0].kategori] ?? daftar[0].kategori ?? ""}${nVideo ? ", ada video" : ""}`;
    L.marker([c[1], c[0]], {
      icon: L.divIcon({ className: `tanda tanda-laporan${nVideo ? " ada-video" : ""}`, html: svgLaporan(ok, 1, { video: nVideo > 0, jumlah: daftar.length }), iconSize: [26, 26], iconAnchor: [8, 24] }),
      title: judul,
      alt: judul,
      zIndexOffset: 500,
    })
      // Isi berupa elemen (bukan teks HTML) agar pemutar yang sudah dibuka tidak dibuat ulang saat jendela menyesuaikan ukuran.
      .bindPopup(Object.assign(document.createElement("div"), { innerHTML: laporanTitikHtml(daftar) }), {
        maxWidth: 320, minWidth: 240, className: "popup-laporan",
        maxHeight: window.innerWidth < 800 ? Math.max(220, window.innerHeight - 540) : Math.round(window.innerHeight * 0.6),
        // Jangan sampai tertutup kepala halaman dan tombol mode di ponsel.
        autoPanPaddingTopLeft: [12, window.innerWidth < 800 ? 230 : 90], autoPanPaddingBottomRight: [12, window.innerWidth < 800 ? 270 : 20],
      })
      .addTo(grup.laporan);
  }
  grup.dugaan.clearLayers();
  for (const d of S.data.jaringan?.desa_osm_dugaan_terputus ?? []) {
    if (d.lat == null || d.lng == null) continue;
    L.circleMarker([d.lat, d.lng], { renderer, radius: 5, color: WARNA.aksesTerputus, weight: 1.5, dashArray: "2 2", fillOpacity: 0 })
      .bindTooltip(`${esc(d.nama)}: dugaan terputus menurut model, perlu dicek`)
      .addTo(grup.dugaan);
  }
}

// ---------- citra Sentinel-2 di titik rawan ----------
const KREDIT_CITRA = 'Contains modified <a href="https://dataspace.copernicus.eu/" target="_blank" rel="noopener">Copernicus Sentinel</a> data 2026';
const citraAda = () => (S.data.citra?.titik ?? []).filter((t) => t.sesudah || t.sebelum);
// citra Copernicus Sentinel-1 juga memakai kredit yang sama
const citraUntuk = (id) => (S.data.citra?.titik ?? []).find((t) => t.id === id);
const urlCitra = (f) => `./data/citra/${encodeURI(f)}`;
const overlayCitra = new Map(); // kunci -> L.imageOverlay (gambar baru diunduh saat ditambahkan ke peta)

function lapisGambar(kunci, gambar, batas) {
  if (!overlayCitra.has(kunci)) {
    overlayCitra.set(kunci, L.imageOverlay(urlCitra(gambar), batas, { pane: "citra", interactive: false, attribution: KREDIT_CITRA, alt: "" }));
  }
  return overlayCitra.get(kunci);
}

/** Bingkai ringan selalu; gambar hanya dari zoom 12 dan bila bingkainya terlihat, agar hemat data. */
function gambarCitra() {
  grup.citra.clearLayers();
  grup.citraUbah.clearLayers();
  const z = peta.getZoom(), layar = peta.getBounds();
  for (const t of citraAda()) {
    const s = t.sesudah ?? t.sebelum;
    const b = L.latLngBounds(s.batas);
    L.rectangle(b, { renderer, color: WARNA.citra, weight: 1, dashArray: "3 3", fill: false })
      .bindTooltip(`${esc(t.nama)}: citra ${esc(tgl(s.tanggal))}`)
      .on("click", () => pilih(t.id, true))
      .addTo(grup.citra);
    if (z < 12 || !layar.intersects(b)) continue;
    lapisGambar(`${t.id}|${t.sesudah ? "sesudah" : "sebelum"}`, s.gambar, s.batas).addTo(grup.citra);
    if (t.perubahan?.gambar) lapisGambar(`${t.id}|ubah`, t.perubahan.gambar, s.batas).addTo(grup.citraUbah);
  }
}
peta.on("moveend", () => { if (S.data.citra && (S.terlihat.citra || S.terlihat.citraUbah)) gambarCitra(); });

function tampilkanCitra(id, jenis) {
  const t = citraUntuk(id);
  grup.citraDipilih.clearLayers();
  if (!t || jenis === "tutup") return;
  if (jenis.startsWith("radar-") && t.radar) {
    const r = t.radar;
    const g = jenis === "radar-sebelum" ? r.sebelum.gambar : r.sesudah.gambar;
    lapisGambar(`${id}|${g}`, g, r.batas).addTo(grup.citraDipilih);
    if (jenis === "radar-ubah") lapisGambar(`${id}|radar-ubah`, r.gambar_perubahan, r.batas).addTo(grup.citraDipilih);
    const lebarR = window.innerWidth >= 800;
    if (!lebarR) setPanel(true, true);
    peta.fitBounds(r.batas, { maxZoom: 15, paddingTopLeft: lebarR ? [430, 20] : [10, 70], paddingBottomRight: lebarR ? [20, 20] : [10, Math.round(window.innerHeight * 0.5)] });
    return;
  }
  const s = jenis === "sebelum" ? t.sebelum : t.sesudah;
  if (!s) return;
  lapisGambar(`${id}|${jenis === "sebelum" ? "sebelum" : "sesudah"}|pilih`, s.gambar, s.batas).addTo(grup.citraDipilih);
  if (jenis === "ubah" && t.perubahan?.gambar) lapisGambar(`${id}|ubah|pilih`, t.perubahan.gambar, s.batas).addTo(grup.citraDipilih);
  // Ponsel: panel turun ke setengah layar dan peta diberi ruang di atasnya.
  const lebar = window.innerWidth >= 800;
  if (!lebar) setPanel(true, true);
  peta.fitBounds(s.batas, { maxZoom: 15, paddingTopLeft: lebar ? [430, 20] : [10, 70], paddingBottomRight: lebar ? [20, 20] : [10, Math.round(window.innerHeight * 0.5)] });
}

const ha = (x) => `${angka.format(x)} ha`;
function citraHtml(r) {
  if (r.jenis === "desa" || !S.data.citra) return "";
  const t = citraUntuk(r.id);
  if (!t) return "";
  const m = S.data.citra.metadata ?? {};
  const s2 = amanUrl(t.tautan?.sentinel2), s1 = amanUrl(t.tautan?.sentinel1_radar);
  const tautan = s2 || s1 ? `<p class="kecil">Lihat sendiri di Copernicus Browser: ${s2 ? `<a href="${esc(s2)}" target="_blank" rel="noopener">Sentinel-2 (optik)</a>` : ""}${s2 && s1 ? " · " : ""}${s1 ? `<a href="${esc(s1)}" target="_blank" rel="noopener">Sentinel-1 (radar, tembus awan)</a>` : ""}</p>` : "";
  const kredit = `<p class="kecil">${KREDIT_CITRA}.</p>`;
  const radar = radarHtml(t);
  if (!t.sebelum && !t.sesudah) {
    return `<h3>Citra satelit (Sentinel-2)</h3>
    <p class="kosong">Belum ada citra Sentinel-2 yang cukup cerah di titik ini antara 10 Nov dan 9 Des 2026 (${esc(t.adegan_diperiksa)} adegan diperiksa, semuanya tertutup awan di sekitar titik).${radar ? "" : " Radar Sentinel-1 tembus awan dan bisa dilihat lewat tautan di bawah."}</p>${radar}${tautan}${kredit}`;
  }
  const kartu = (label, s) => s
    ? `<figure><img src="${esc(urlCitra(s.gambar))}" alt="Citra ${esc(label.toLowerCase())} ${esc(tgl(s.tanggal))}" loading="lazy" width="250" height="250"><figcaption>${esc(label)}: ${esc(tgl(s.tanggal))}</figcaption></figure>`
    : `<figure class="kosong-citra"><div>tertutup awan</div><figcaption>${esc(label)}: tidak ada</figcaption></figure>`;
  const p = t.perubahan;
  let temuan = "";
  if (p) {
    const ada = p.tanah_terbuka_baru_ha_kotak + p.air_baru_ha_kotak > 0;
    const terbatas = t.kualitas === "terbatas" ? ` Penilaian <strong>terbatas</strong>${p.kabut_tipis ? `: citra ${esc(p.kabut_tipis)} berkabut tipis` : ": sebagian besar tertutup awan"}.` : "";
    temuan = `<p>${esc(p.piksel_cerah_bersama_persen)}% area 500 m di sekitar titik cerah di kedua citra.${terbatas}</p>
    ${ada
      ? `<ul><li>Tanah terbuka baru (dugaan longsor/erosi): <strong>${ha(p.tanah_terbuka_baru_ha_kotak)}</strong> di kotak 2,5 km${p.tanah_terbuka_baru_ha_jauh_awan < p.tanah_terbuka_baru_ha_kotak ? `, ${ha(p.tanah_terbuka_baru_ha_jauh_awan)} di antaranya jauh dari awan` : ""}.</li>
         <li>Air/permukaan basah baru (dugaan luapan atau alur sungai bergeser): <strong>${ha(p.air_baru_ha_kotak)}</strong>${p.air_baru_ha_jauh_awan < p.air_baru_ha_kotak ? `, ${ha(p.air_baru_ha_jauh_awan)} jauh dari awan` : ""}.</li></ul>`
      : `<p>Tidak terlihat perubahan tutupan lahan yang jelas di bagian yang cerah. <strong>Ini bukan bukti jalan atau jembatan utuh</strong>: kerusakan selebar badan jalan, di bawah tajuk pohon, atau di bagian berawan tidak terlihat pada resolusi 10 m.</p>`}
    ${p.ruas_osm_bertanda.length ? `<p class="kecil">Ruas jalan OSM yang koridornya ikut berubah: ${p.ruas_osm_bertanda.slice(0, 4).map((x) => `${esc(x.ruas)} (${esc(x.persen_piksel_berubah)}%${x.tanpa_jalur_pengganti ? ", tanpa jalur pengganti" : ""}${x.ruas_putus_model ? ", sama dengan ruas putus di model" : ""})`).join("; ")}.</p>` : ""}`;
  }
  return `<h3>Citra satelit (Sentinel-2)</h3>
  <div class="citra-pasangan">${kartu("Sebelum", t.sebelum)}${kartu("Sesudah", t.sesudah)}</div>
  <p class="tombol-citra">Tampilkan di peta:
    ${t.sebelum ? '<button type="button" data-citra="sebelum">sebelum</button>' : ""}
    ${t.sesudah ? '<button type="button" data-citra="sesudah">sesudah</button>' : ""}
    ${p?.gambar ? '<button type="button" data-citra="ubah">tanda perubahan</button>' : ""}
    <button type="button" data-citra="tutup">sembunyikan</button></p>
  ${temuan}
  ${p ? '<p class="kecil">Arti warna: merah = tanah terbuka baru, biru = air/basah baru (pekat: 200 m atau lebih dari awan; pucat: dekat awan, lebih mungkin salah), putih tipis = tidak bisa dinilai (awan/bayangan).</p>' : ""}
  <p class="catatan"><strong>Dugaan dari citra, bukan konfirmasi kerusakan.</strong> ${esc(m.peringatan ?? "")}</p>
  ${radar}${tautan}${kredit}`;
}

function radarHtml(t) {
  const r = t.radar;
  if (!r) return "";
  const kartu = (label, s) => `<figure><img src="${esc(urlCitra(s.gambar))}" alt="Radar ${esc(label.toLowerCase())}" loading="lazy" width="250" height="250"><figcaption>${esc(label)}: ${esc(s.waktu ?? tgl(s.tanggal))}</figcaption></figure>`;
  const ada = r.turun_kuat_ha_kotak + r.naik_kuat_ha_kotak > 0;
  return `<h3>Radar Sentinel-1 (tembus awan)</h3>
  <div class="citra-pasangan">${kartu("Sebelum", r.sebelum)}${kartu("Sesudah", r.sesudah)}</div>
  <p class="tombol-citra">Tampilkan di peta:
    <button type="button" data-citra="radar-sebelum">sebelum</button>
    <button type="button" data-citra="radar-sesudah">sesudah</button>
    <button type="button" data-citra="radar-ubah">tanda perubahan</button>
    <button type="button" data-citra="tutup">sembunyikan</button></p>
  <p>${esc(r.piksel_dinilai_persen_r500)}% area 500 m di sekitar titik bisa dinilai (sisanya bayangan lereng atau layover). ${ada
    ? `Hamburan balik turun kuat ${ha(r.turun_kuat_ha_kotak)} (dugaan genangan atau permukaan halus baru, biru) dan naik kuat ${ha(r.naik_kuat_ha_kotak)} (dugaan puing atau tanah teraduk, oranye) di kotak 2,5 km.`
    : "Tidak ada perubahan hamburan balik yang kuat (lebih dari 3 dB di VV dan VH). Amblasan selebar badan jalan biasanya terlalu kecil untuk radar 10 m, jadi ini <strong>bukan bukti jalan utuh</strong>."}</p>
  ${r.catatan ? `<p class="kecil">${esc(r.catatan)}</p>` : ""}
  <p class="kecil">Gambar abu-abu = kekuatan pantulan radar VV (terang = kasar/miring ke satelit). Lintasan ${esc(r.lintasan)}.</p>`;
}

// ---------- jaringan jalan (model) ----------
const KEYAKINAN = {
  tinggi: { label: "Keyakinan tinggi", warna: WARNA.aksesTerputus, dash: null, ket: "dicocokkan lewat dua tempat yang disebut sumber" },
  sedang: { label: "Keyakinan sedang", warna: WARNA.yakinSedang, dash: null, ket: "jalan nasional atau jembatan OSM terdekat" },
  rendah: { label: "Keyakinan rendah", warna: WARNA.aksesBelum, dash: "6 6", ket: "sekadar jalan terdekat; tidak dipakai di model" },
};
const WARNA_KORIDOR = WARNA.koridor, WARNA_KRITIS = WARNA.kritis, WARNA_DUGAAN = WARNA.dugaan;
const geomRuas = new Map(); // id ruas -> [[lat,lng],...]
const garisKritis = new Map(); // id ruas -> polyline
const garisDugaan = new Map(); // id ruas dugaan -> polyline
const garisPutus = new Map(); // id fitur laporan -> polyline
const ll = (c) => c.map(([x, y]) => [y, x]);

function gambarJaringan() {
  for (const k of ["koridor", "kritis", "putusModel", "pusat", "sorot"]) grup[k].clearLayers();
  geomRuas.clear(); garisKritis.clear(); garisPutus.clear(); garisDugaan.clear();
  const fitur = S.data.lapisJaringan?.features ?? [];
  const namaDesa = new Map((S.data.jaringan?.desa ?? []).map((d) => [d.id, d.nama]));
  const laporan = new Map((S.data.jaringan?.potongan ?? []).map((p) => [p.id, p]));
  for (const f of fitur) {
    const p = f.properties ?? {};
    if (p.lapis === "ruas") geomRuas.set(p.id, ll(f.geometry.coordinates));
  }
  // koridor (urut tipis → tebal supaya yang ramai di atas)
  const ruas = fitur.filter((f) => f.properties?.lapis === "ruas");
  for (const f of ruas.filter((x) => x.properties.dilalui_desa || x.properties.rute_memutar).sort((a, b) => (a.properties.dilalui_desa ?? 0) - (b.properties.dilalui_desa ?? 0))) {
    const p = f.properties, n = p.dilalui_desa ?? 0;
    L.polyline(geomRuas.get(p.id), { renderer, color: WARNA_KORIDOR, weight: 1.5 + Math.min(n, 14) * 0.45, opacity: n ? 0.75 : 0.6, dashArray: n ? null : "4 5", interactive: true, bubblingMouseEvents: false })
      .bindTooltip(n ? `Dilalui rute ke ${n} desa terisolasi${p.nama ? ` · ${esc(p.nama)}` : ""}` : "Rute memutar setelah ruas putus", { sticky: true })
      .addTo(grup.koridor);
  }
  for (const f of ruas.filter((x) => x.properties.sambungan)) {
    L.polyline(geomRuas.get(f.properties.id), { renderer, color: WARNA.tinta, weight: 3, dashArray: "2 4" })
      .bindTooltip(`Celah data OSM yang disambung model (${esc(f.properties.m)} m)`, { sticky: true }).addTo(grup.koridor);
  }
  for (const k of S.data.jaringan?.ruas_kritis ?? []) {
    const g = geomRuas.get(k.ruas);
    if (!g) continue;
    const daftar = k.desa_terputus_bila_putus.map((x) => esc(namaDesa.get(x) ?? x)).join(", ");
    const pl = L.polyline(g, { renderer, color: WARNA_KRITIS, weight: 6 + Math.min(k.desa_terputus_bila_putus.length, 14) * 0.4, opacity: 0.9, bubblingMouseEvents: false })
      .bindPopup(`<strong>Ruas kritis${k.jembatan ? " (jembatan)" : ""}</strong>${k.nama_jalan_osm ? `<br>${esc(k.nama_jalan_osm)}` : ""}<br>Bila ruas ini putus, <strong>${k.desa_terputus_bila_putus.length} desa</strong> terputus menurut model: ${daftar}.<p class="kecil">Daftar pantau, bukan laporan kerusakan. Ruas OSM ${esc(k.ruas)}.</p>`)
      .addTo(grup.kritis);
    garisKritis.set(k.ruas, pl);
  }
  // Dugaan titik putus: ruas yang menurut model memutus klaster desa laporan yang penyebabnya belum terpetakan.
  for (const g of S.data.jaringan?.dugaan_titik_putus ?? []) {
    const geo = geomRuas.get(g.ruas);
    if (!geo) continue;
    const desa = g.desa_laporan.map((x) => esc(namaDesa.get(x) ?? x)).join(", ");
    const dekat = g.laporan_terdekat?.length ? `<br>Laporan terdekat: ${g.laporan_terdekat.map((x) => `${esc(x.nama)} (${esc(String(x.km).replace(".", ","))} km)`).join("; ")}.` : "";
    const pl = L.polyline(geo, { renderer, color: WARNA_DUGAAN, weight: 9, opacity: 0.95, dashArray: "3 7", lineCap: "round", bubblingMouseEvents: false })
      .bindPopup(`<strong>Dugaan titik putus${g.jembatan ? " (jembatan)" : ""}</strong><br>Bila ruas ini putus, model menjelaskan mengapa ${desa} terisolasi${g.desa_osm_lain.length ? `; ${g.desa_osm_lain.length} permukiman lain di belakangnya tidak dilaporkan terisolasi` : ", tanpa memutus permukiman lain yang tidak dilaporkan"}.${dekat}<p class="kecil">Dugaan dari pola jalan, bukan laporan kerusakan. Cek di lapangan. Ruas OSM ${esc(g.ruas)}.</p>`)
      .addTo(grup.kritis);
    garisDugaan.set(g.ruas, pl);
  }
  for (const f of ruas.filter((x) => x.properties.putus)) {
    const p = f.properties, y = KEYAKINAN[p.keyakinan] ?? KEYAKINAN.rendah, lap = laporan.get(p.putus);
    const pl = L.polyline(geomRuas.get(p.id), { renderer, color: y.warna, weight: 8, opacity: 0.95, dashArray: y.dash, bubblingMouseEvents: false })
      .bindPopup(`<strong>${esc(lap?.nama ?? p.putus)}</strong><br>Laporan: ${esc(p.status_laporan)} · ${esc(y.label.toLowerCase())}<br><span class="kecil">Dicocokkan: ${esc(lap?.cara ?? "")}${lap?.jarak_cocok_m != null ? `, ${esc(lap.jarak_cocok_m)} m dari titik laporan` : ""}. ${p.dipakai ? "Dipakai di skenario utama." : "Tidak dipakai di skenario utama."}</span>`)
      .on("click", () => { if (penanda.has(p.putus)) pilih(p.putus, false); })
      .addTo(grup.putusModel);
    garisPutus.set(p.putus, pl);
  }
  for (const f of fitur.filter((x) => x.properties?.lapis === "pusat")) {
    const [lng, lat] = f.geometry.coordinates;
    L.marker([lat, lng], { icon: L.divIcon({ className: "label-pusat", html: `<span>★ ${esc(f.properties.nama)}</span>`, iconSize: null }), keyboard: false, interactive: false }).addTo(grup.pusat);
  }
}

/** Sorot rute dari ibu kota ke desa yang dipilih. */
function sorotRute(id) {
  grup.sorot.clearLayers();
  const j = S.baris.find((r) => r.id === id)?.jaringan;
  if (!j) return null;
  const garis = (ids) => (ids ?? []).map((x) => geomRuas.get(x)).filter(Boolean);
  const normal = garis(j.rute_normal);
  for (const g of normal) L.polyline(g, { renderer, color: WARNA.ruteDesa, weight: 9, opacity: 0.85, interactive: false }).addTo(grup.sorot);
  if (Array.isArray(j.rute_setelah_putus)) {
    for (const g of garis(j.rute_setelah_putus)) L.polyline(g, { renderer, color: WARNA.ruteMemutar, weight: 5, opacity: 0.95, dashArray: "8 6", interactive: false }).addTo(grup.sorot);
  }
  const tempel = (S.data.lapisJaringan?.features ?? []).find((f) => f.properties?.lapis === "tempel" && f.properties.desa_id === id);
  if (tempel && tempel.properties.jarak_m > 50) {
    L.polyline(ll(tempel.geometry.coordinates), { renderer, color: WARNA.teksBaris, weight: 2, dashArray: "3 4", interactive: false }).addTo(grup.sorot);
  }
  return normal.length ? L.latLngBounds(normal.flat()) : null;
}

// ---------- mode analisis: kawasan terisolasi ----------
const garisBatas = new Map(); // id desa -> layer batas
const labelKawasan = []; // urut dari kawasan terbesar
/**
 * Rintangan untuk label: semua yang mengambang di atas peta (kepala, panel, legenda, tombol mode,
 * tombol zoom). Label yang tertutup rintangan disembunyikan, bukan dibiarkan terpotong.
 */
function rintanganLayar() {
  const el = ["kepala", "panel", "mode", "arti", "aksi", "dini", "pengaturan"].map($).filter(Boolean);
  el.push(...document.querySelectorAll(".leaflet-control-zoom"));
  return el.map((e) => e.getBoundingClientRect()).filter((k) => k.width && k.height);
}
const layar = () => ({ width: window.innerWidth, height: window.innerHeight });

/**
 * Tampilkan label yang tidak bertabrakan: urutan `elemen` = urutan prioritas. Label lain diberi
 * kelas "bertumpuk" (tersembunyi) dan muncul lagi saat peta diperbesar. Aturannya: lib/tampilan.mjs pilihLabel.
 */
function aturLabel(elemen, { rintangan = rintanganLayar(), tambahan = [] } = {}) {
  // Tulis semua dulu, baru baca semua: selang-seling memaksa peramban menghitung tata letak per label.
  for (const el of elemen) el.classList.remove("bertumpuk");
  const kotak = elemen.map((el, i) => {
    const k = el.getBoundingClientRect();
    return { id: String(i), left: k.left, top: k.top, right: k.right, bottom: k.bottom };
  });
  const tampil = pilihLabel(kotak, { rintangan: [...rintangan, ...tambahan], layar: layar() });
  elemen.forEach((el, i) => el.classList.toggle("bertumpuk", !tampil.has(String(i))));
}

/** Mode Analisis: label kawasan (yang terbesar dulu) lalu label ibu kota kabupaten. */
function aturLabelKawasan() {
  if (S.mode !== "analisis") return;
  const el = [...labelKawasan.map((m) => m.getElement()?.querySelector("span")), ...grup.pusat.getLayers().map((m) => m.getElement()?.querySelector("span"))].filter(Boolean);
  aturLabel(el);
}

/** Lapangan, peta jauh: nama kabupaten tidak boleh menutupi tanda atau keluar layar. */
function aturLabelKabupaten() {
  if (!peta.hasLayer(grup.kabupaten) || peta.getZoom() >= 10) return;
  const tanda = [...document.querySelectorAll(".leaflet-marker-pane .tanda .tanda-svg")].map((e) => e.getBoundingClientRect());
  aturLabel(grup.kabupaten.getLayers().map((m) => m.getElement()?.querySelector("span")).filter(Boolean), { tambahan: tanda });
}

function kategoriBaris(r) {
  return r.kategori_analisis ?? "tanpa_model";
}
function gambarKawasan() {
  grup.batas.clearLayers();
  grup.kawasan.clearLayers();
  garisBatas.clear();
  labelKawasan.length = 0;
  const desaKritis = new Set((S.data.jaringan?.ruas_kritis ?? []).flatMap((k) => k.desa_terputus_bila_putus));
  const batas = new Map((S.data.batasDesa?.features ?? []).map((f) => [f.properties?.id, f.geometry]));
  const desa = S.baris.filter((r) => r.jenis === "desa");
  for (const r of desa) r.kategori_analisis = kategoriDesa(r.id, S.data.jaringan?.desa?.find((d) => d.id === r.id), desaKritis);
  S.kawasan = kelompokKawasan(
    desa.map((r) => ({ id: r.id, nama: r.nama, kecamatan: r.kecamatan, kabupaten: r.kabupaten, koordinat: r.koordinat, kategori: r.kategori_analisis, jiwa: r.warga?.jiwa, perkiraan: r.warga?.perkiraan })),
    batas,
  );
  // 1. selubung kawasan per kecamatan
  for (const k of S.kawasan) {
    const w = KATEGORI_ANALISIS[k.terparah].warna;
    if (k.selubung.length >= 3) {
      L.polygon(k.selubung.map(([x, y]) => [y, x]), { renderer: rendererKawasan, pane: "kawasan", color: WARNA.tinta, weight: 1.6, dashArray: "6 5", fillColor: w, fillOpacity: 0.07, interactive: false })
        .addTo(grup.kawasan);
    }
    const jiwa = k.jiwa == null ? "" : `, ${awalanJiwaKawasan(k)}${angka.format(k.jiwa)} warga`;
    const lbl = L.marker([k.pusat[1], k.pusat[0]], {
      icon: L.divIcon({ className: "label-kawasan", html: `<span style="--w:${w}"><strong>${esc(k.kecamatan)}</strong> ${k.desa.length} desa${esc(jiwa)}</span>`, iconSize: null }),
      keyboard: false, zIndexOffset: 2500 + k.desa.length,
    }).on("click", () => tunjukkanKawasan(k.kunci)).addTo(grup.kawasan);
    labelKawasan.push(lbl);
  }
  // 2. batas tiap desa, diwarnai menurut kategori analisis
  for (const r of desa) {
    const c = KATEGORI_ANALISIS[kategoriBaris(r)];
    const g = batas.get(r.id);
    const pj = r.jaringan?.penjelasan;
    const sebab = pj?.penyebab?.length ? `<br>Penyebab: ${esc(pj.penyebab.map((x) => x.nama).join(", "))}` : pj && pj.jenis === "belum_terjelaskan" ? "<br>Penyebab belum terpetakan" : "";
    const tip = `<strong>${esc(r.nama)}</strong><br>${esc(c.label)}${sebab}${r.warga ? `<br>${esc(teksJiwa(r.warga))}` : ""}`;
    if (g) {
      const lay = L.geoJSON(g, { pane: "kawasan", style: { renderer: rendererBatas, color: c.warna, weight: 1.4, fillColor: c.pola === "arsir" ? `url(#arsir-${kategoriBaris(r)})` : c.warna, fillOpacity: c.pola === "arsir" ? 0.9 : 0.38 } })
        .bindTooltip(tip, { sticky: true })
        .on("click", () => pilih(r.id, false));
      lay.addTo(grup.batas);
      garisBatas.set(r.id, lay);
    }
    const [lng, lat] = r.koordinat;
    L.circleMarker([lat, lng], { renderer, radius: 4.5, color: WARNA.kertas, weight: 1.5, fillColor: c.warna, fillOpacity: 1, bubblingMouseEvents: false })
      .bindTooltip(tip, { direction: "top" })
      .on("click", () => pilih(r.id, false))
      .addTo(grup.batas);
  }
}

function tunjukkanKawasan(kunci) {
  const k = S.kawasan.find((x) => x.kunci === kunci);
  if (!k) return;
  const b = L.latLngBounds(k.selubung.length ? k.selubung.map(([x, y]) => [y, x]) : [[k.pusat[1], k.pusat[0]]]);
  if (window.innerWidth < 800) setPanel(false);
  peta.fitBounds(b, { maxZoom: 13, paddingTopLeft: window.innerWidth >= 800 ? [440, 60] : [20, 120], paddingBottomRight: window.innerWidth >= 800 ? [300, 40] : [20, 200] });
}

/** Lapangan: tanda tiap tempat dan fasilitas. Analisis: rute jalan, ruas kritis, dan kawasan terisolasi. */
const MODE_LAPIS = {
  lapangan: { desa: true, ruas: true, bangunan: true, laporan: true, medsos: true, kabupaten: true, koridor: false, kritis: false, putusModel: false, pusat: false, batas: false, kawasan: false },
  analisis: { desa: false, ruas: true, bangunan: false, laporan: false, medsos: false, kabupaten: false, koridor: true, kritis: true, putusModel: true, pusat: true, batas: true, kawasan: true },
};
function setMode(mode, { simpan = true } = {}) {
  if (!MODE_LAPIS[mode]) mode = "lapangan";
  S.mode = mode;
  Object.assign(S.terlihat, MODE_LAPIS[mode]);
  terapkanTerlihat();
  document.body.classList.toggle("mode-analisis", mode === "analisis");
  document.querySelectorAll("#mode [data-mode]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === mode)));
  if (simpan) try { localStorage.setItem("operasi.mode", mode); } catch {}
  try {
    const u = new URL(location.href);
    if (mode === "analisis") u.searchParams.set("mode", "analisis"); else u.searchParams.delete("mode");
    history.replaceState(null, "", u);
  } catch {}
  renderLegenda();
  requestAnimationFrame(aturSemuaLabel);
  if (mode === "analisis" && S.baris.length) muatAnalisis();
}
function modeAwal() {
  const q = new URLSearchParams(location.search).get("mode");
  if (q) return q;
  try { return localStorage.getItem("operasi.mode") ?? "lapangan"; } catch { return "lapangan"; }
}

const LABEL_PENILAIAN_PENDEK = {
  terputus_menurut_model: "Putus",
  rute_memutar: "Memutar",
  masih_terhubung_menurut_model: "Terhubung",
  tidak_terhubung_di_osm: "Celah OSM",
  jauh_dari_jalan: ">3 km",
  tidak_ada_jalan_osm: "Tanpa jalan",
};

function renderJalan() {
  const h = S.data.jaringan;
  const el = $("tab-jalan");
  if (!h) {
    el.innerHTML = `<p class="kosong">${S.statusBerkas.jaringan === "belum_ada" ? "Analisis jaringan jalan belum tersedia." : "Analisis jaringan jalan gagal dimuat. Muat ulang halaman saat sinyal membaik."}</p>`;
    return;
  }
  const r = h.ringkasan, namaDesa = new Map(h.desa.map((d) => [d.id, d]));
  const kritis = h.ruas_kritis ?? [];
  const top = kritis[0];
  const kec = (ids) => [...new Set(ids.map((x) => namaDesa.get(x)?.kecamatan).filter(Boolean))];
  const kolom = Object.keys(LABEL_PENILAIAN_PENDEK).filter((k) => Object.values(h.per_kabupaten ?? {}).some((x) => x.penilaian?.[k]));
  el.innerHTML = `
  <h2>Analisis jaringan jalan</h2>
  <p class="kecil">Model dari jalan OpenStreetMap (${esc(tgl(h.metadata?.osm_diambil))}) dan laporan desa/ruas putus. Model bantu, bukan laporan lapangan. <a href="https://github.com/piygmalion/aceh-terisolasi/blob/main/docs/metodologi-jaringan.md" target="_blank" rel="noopener">Metode</a></p>
  ${top ? `<div class="temuan">
    <p><strong>Temuan utama.</strong> ${top.desa_terputus_bila_putus.length} desa laporan di Kec. ${esc(kec(top.desa_terputus_bila_putus).join(", "))} bergantung pada satu jalur jalan${top.nama_jalan_osm ? ` (${esc(top.nama_jalan_osm)})` : ""}. Bila satu ruas di jalur ini putus, semuanya terputus menurut model.</p>
    <p class="kecil">Ini sejalan dengan laporan bahwa desa-desa itu terisolasi, tetapi titik putusnya belum tercatat. Jalur ungu di peta adalah tempat yang paling perlu dicek.</p>
    <button type="button" class="tautan" data-kritis="${esc(top.ruas)}">Tunjukkan jalur ini di peta</button>
  </div>` : ""}
  <ul class="kecil">
    <li>${r.potongan_dipakai} dari ${h.potongan.length} ruas/jembatan putus berhasil dicocokkan dan dipakai model.</li>
    <li>${(r.penilaian?.terputus_menurut_model ?? 0)} desa terputus menurut model; ${(r.penilaian?.masih_terhubung_menurut_model ?? 0)} masih terhubung, artinya penyebab putusnya belum terpetakan.</li>
    ${r.penjelasan ? `<li>Penyebab per desa: ${r.penjelasan.terputus_dijelaskan ?? 0} desa terputus dengan penyebab di peta, ${r.penjelasan.memutar_lewat_jalan_lain ?? 0} harus memutar jauh, ${(r.penjelasan.dijelaskan_sumber ?? 0) + (r.penjelasan.sumber_tidak_cocok_model ?? 0)} penyebabnya baru dari sumber, ${r.penjelasan.belum_terjelaskan ?? 0} belum terpetakan. Klik desa untuk melihat penyebabnya.</li>` : ""}
    ${r.celah_osm_disambung?.length ? `<li>Celah data OSM disambung: ${r.celah_osm_disambung.map((c) => `${esc(c.nama ?? c.id)} (${esc(c.m)} m)`).join("; ")}.</li>` : ""}
  </ul>

  ${S.kawasan.length ? `<h3>Kawasan terisolasi per kecamatan</h3>
  <p class="kecil">Warna kotak = kategori desa di dalam kawasan. Klik untuk mendekat di peta.</p>
  <ul class="daftar-jalan daftar-kawasan">${S.kawasan.map((k) => `<li><button type="button" data-kawasan="${esc(k.kunci)}">
    <strong>${esc(k.kecamatan)}</strong> <span class="kecil">${esc(k.kabupaten)}</span>
    <span class="kecil" style="display:block">${k.desa.length} desa${k.jiwa != null ? `, ${awalanJiwaKawasan(k)}${angka.format(k.jiwa)} warga` : ""}</span>
    <span class="batang-kategori" aria-label="${esc(Object.entries(k.kategori).map(([c, n]) => `${n} ${KATEGORI_ANALISIS[c].label.toLowerCase()}`).join(", "))}">${Object.entries(k.kategori).sort((x, y) => Object.keys(KATEGORI_ANALISIS).indexOf(x[0]) - Object.keys(KATEGORI_ANALISIS).indexOf(y[0])).map(([c, n]) => `<span style="flex:${n};background:${KATEGORI_ANALISIS[c].warna}" title="${n} ${esc(KATEGORI_ANALISIS[c].label.toLowerCase())}"></span>`).join("")}</span>
  </button></li>`).join("")}</ul>` : ""}

  <h3>Per kabupaten (desa laporan menurut model)</h3>
  <table class="tabel-jalan"><thead><tr><th>Kabupaten</th><th>Desa</th>${kolom.map((k) => `<th>${esc(LABEL_PENILAIAN_PENDEK[k])}</th>`).join("")}<th>Median km</th><th>Putus dipakai</th></tr></thead><tbody>
  ${Object.entries(h.per_kabupaten ?? {}).map(([kab, x]) => `<tr><td>${esc(kab)}</td><td>${x.desa_laporan}</td>${kolom.map((k) => `<td>${x.penilaian?.[k] ?? 0}</td>`).join("")}<td>${x.km_normal ? esc(x.km_normal.median) : "—"}</td><td>${x.ruas_putus_dipakai ?? 0}/${x.ruas_putus_dilaporkan ?? 0}</td></tr>`).join("")}
  </tbody></table>

  ${h.dugaan_titik_putus?.length ? `<h3>Dugaan titik putus</h3>
  <p class="kecil">Desa yang dilaporkan terisolasi tetapi penyebabnya belum terpetakan, dikelompokkan menurut jalan yang mereka pakai bersama. Ruas ini memutus kelompok itu tanpa memutus permukiman lain yang tidak dilaporkan. Dugaan untuk dicek, bukan laporan.</p>
  <ul class="daftar-jalan">${h.dugaan_titik_putus.map((g) => `<li><button type="button" data-dugaan="${esc(g.ruas)}">
    <strong>${esc(g.desa_laporan.map((x) => namaDesa.get(x)?.nama ?? x).join(", "))}</strong>${g.jembatan ? " · jembatan" : ""}
    <span class="kecil" style="display:block">${g.laporan_terdekat?.length ? `Laporan terdekat: ${esc(g.laporan_terdekat[0].nama)} (${esc(String(g.laporan_terdekat[0].km).replace(".", ","))} km)` : "Belum ada laporan kerusakan di dekatnya"}</span></button></li>`).join("")}</ul>` : ""}

  <h3>Ruas kritis untuk dipantau</h3>
  <p class="kecil">Belum dilaporkan putus, tetapi bila putus akan memutus desa yang menurut model masih terjangkau.</p>
  ${kritis.length ? `<ul class="daftar-jalan">${kritis.slice(0, 8).map((k) => `<li><button type="button" data-kritis="${esc(k.ruas)}">
    <strong>${k.desa_terputus_bila_putus.length} desa</strong>${k.nama_jalan_osm ? ` · ${esc(k.nama_jalan_osm)}` : ""}${k.jembatan ? " · jembatan" : ""}
    <span class="kecil" style="display:block">${esc(k.desa_terputus_bila_putus.map((x) => namaDesa.get(x)?.nama ?? x).join(", "))}</span></button></li>`).join("")}</ul>` : `<p class="kosong">Tidak ada.</p>`}

  <h3>Ruas/jembatan putus yang dilaporkan</h3>
  <ul class="daftar-jalan">${h.potongan.map((p) => `<li><button type="button" data-putus="${esc(p.id)}">
    <strong>${esc(p.nama)}</strong> <span class="lencana yakin-${esc(p.keyakinan)}">${esc((KEYAKINAN[p.keyakinan] ?? KEYAKINAN.rendah).label)}</span>
    <span class="kecil" style="display:block">${esc(p.status_laporan)} · ${p.dipotong ? `dicocokkan ${esc(p.cara)}${p.jarak_cocok_m != null ? `, ${esc(p.jarak_cocok_m)} m` : ""}` : `belum dicocokkan: ${esc(p.alasan ?? "")}`}</span></button></li>`).join("")}</ul>

  <h3>Legenda jalan</h3>
  <ul class="legenda">
    <li><span class="garis-legenda" style="border-top-color:${WARNA_KORIDOR}"></span>Rute ke desa (tebal = dilalui banyak desa)</li>
    <li><span class="garis-legenda" style="border-top-color:${WARNA_KRITIS};border-top-width:7px"></span>Ruas kritis</li>
    ${Object.values(KEYAKINAN).map((y) => `<li><span class="garis-legenda" style="border-top-color:${y.warna};border-top-width:7px;border-top-style:${y.dash ? "dashed" : "solid"}"></span>Putus, ${esc(y.label.toLowerCase())}</li>`).join("")}
    <li><span class="garis-legenda" style="border-top-color:var(--rute-desa);border-top-width:7px"></span>Rute desa terpilih</li>
    <li><span class="garis-legenda" style="border-top-color:var(--rute-memutar);border-top-style:dashed"></span>Rute memutar setelah putus</li>
  </ul>
  <p class="catatan">Geometri jalan © kontributor OpenStreetMap (ODbL). Desa tanpa jalan OSM dekat atau jalan yang belum dipetakan tidak terhitung.</p>`;
  el.querySelectorAll("[data-kritis]").forEach((b) => b.addEventListener("click", () => tunjukkanKritis(b.dataset.kritis)));
  el.querySelectorAll("[data-dugaan]").forEach((b) => b.addEventListener("click", () => tunjukkanDugaan(b.dataset.dugaan)));
  el.querySelectorAll("[data-putus]").forEach((b) => b.addEventListener("click", () => tunjukkanPutus(b.dataset.putus)));
  el.querySelectorAll("[data-kawasan]").forEach((b) => b.addEventListener("click", () => { if (S.mode !== "analisis") setMode("analisis"); tunjukkanKawasan(b.dataset.kawasan); }));
}

function tampilkanGaris(pl) {
  const b = pl.getBounds();
  if (window.innerWidth < 800) setPanel(true, true);
  peta.fitBounds(b, { maxZoom: 14, paddingTopLeft: window.innerWidth >= 800 ? [440, 40] : [20, 90], paddingBottomRight: window.innerWidth >= 800 ? [40, 40] : [20, window.innerHeight * 0.6] });
  if (window.innerWidth >= 800) pl.openPopup(b.getCenter());
}
/** Tampilkan seluruh jalur kritis: semua ruas yang memutus himpunan desa yang sama. */
function tunjukkanDugaan(ruasId) {
  const g = (S.data.jaringan?.dugaan_titik_putus ?? []).find((x) => x.ruas === ruasId);
  const pl = garisDugaan.get(ruasId);
  if (!g || !pl) return;
  if (S.mode !== "analisis") setMode("analisis");
  const b = L.latLngBounds([]).extend(pl.getBounds());
  for (const id of g.desa_laporan) { const m = penanda.get(id); if (m) b.extend(m.getLatLng()); }
  if (window.innerWidth < 800) setPanel(true, true);
  peta.fitBounds(b, { maxZoom: 13, paddingTopLeft: window.innerWidth >= 800 ? [440, 40] : [20, 90], paddingBottomRight: window.innerWidth >= 800 ? [40, 40] : [20, window.innerHeight * 0.6] });
  pl.openPopup();
}

function tunjukkanKritis(ruasId) {
  const daftar = S.data.jaringan?.ruas_kritis ?? [];
  const k = daftar.find((x) => x.ruas === ruasId);
  const pl = garisKritis.get(ruasId);
  if (!k || !pl) return;
  if (S.mode !== "analisis") setMode("analisis");
  const kunci = [...k.desa_terputus_bila_putus].sort().join("|");
  const sejalur = daftar.filter((x) => [...x.desa_terputus_bila_putus].sort().join("|") === kunci).map((x) => garisKritis.get(x.ruas)).filter(Boolean);
  const b = L.latLngBounds([]);
  for (const g of sejalur) b.extend(g.getBounds());
  for (const id of k.desa_terputus_bila_putus) { const m = penanda.get(id); if (m) b.extend(m.getLatLng()); }
  if (window.innerWidth < 800) setPanel(true, true);
  peta.fitBounds(b, { maxZoom: 13, paddingTopLeft: window.innerWidth >= 800 ? [440, 40] : [20, 90], paddingBottomRight: window.innerWidth >= 800 ? [40, 40] : [20, window.innerHeight * 0.6] });
  if (window.innerWidth >= 800) pl.openPopup(); // di ponsel penjelasan sudah ada di panel
}
function tunjukkanPutus(id) {
  const pl = garisPutus.get(id);
  if (pl) {
    if (S.mode !== "analisis") setMode("analisis");
    tampilkanGaris(pl);
  } else if (penanda.has(id)) pilih(id, true);
}

/** Daftar video sah dari satu laporan, beserta durasinya (detik) bila diketahui. */
function daftarVideo(p) {
  const durasi = Array.isArray(p.video_durasi) ? p.video_durasi : [];
  return (p.video ?? []).map((u, i) => ({ url: amanUrl(u), durasi: Number.isFinite(durasi[i]) && durasi[i] > 0 ? durasi[i] : null })).filter((v) => v.url);
}
const formatDurasi = (d) => `${Math.floor(d / 60)}:${String(Math.round(d % 60)).padStart(2, "0")}`;
const durasiLisan = (d) => (d < 60 ? `${Math.round(d)} detik` : `${Math.floor(d / 60)} menit${Math.round(d % 60) ? ` ${Math.round(d % 60)} detik` : ""}`);
const HEMAT = "Video baru dimuat saat diputar dan memakai kuota internet.";
const IKON_PUTAR = `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>`;

/**
 * Tombol video: layar gelap dengan tombol putar besar. Video belum dimuat sampai diketuk,
 * supaya kuota warga dan petugas lapangan tidak terpakai tanpa sengaja.
 */
function videoHtml(v, i, n, judul) {
  const nama = n > 1 ? `Putar video ${i + 1}` : "Putar video";
  return `<div class="video-warga">
    <button type="button" class="video-layar" data-video="${esc(v.url)}" data-judul="${esc(judul)}" aria-label="${esc(`${nama}: ${judul}${v.durasi ? `, ${durasiLisan(v.durasi)}` : ""}`)}">
      <span class="video-tombol">${IKON_PUTAR}</span>
      <span class="video-label"><strong>${esc(nama)}</strong><span>${v.durasi ? `${esc(durasiLisan(v.durasi))}, rekaman warga` : "Rekaman warga"}</span></span>
      ${v.durasi ? `<span class="video-durasi" aria-hidden="true">${esc(formatDurasi(v.durasi))}</span>` : ""}
    </button>
  </div>`;
}

function laporanHtml(p, { catatanHemat = true } = {}) {
  const foto = (p.foto ?? []).map(amanUrl).filter(Boolean);
  const video = daftarVideo(p);
  const judul = KATEGORI_LAPORAN[p.kategori] ?? p.kategori;
  return `<div class="laporan${video.length ? " laporan-video" : ""}"><strong>${esc(judul)}</strong>
    <span class="lencana ${p.status_verifikasi === "terverifikasi" ? "ok" : "belum"}">${esc(VERIFIKASI[p.status_verifikasi] ?? "Belum diverifikasi")}</span>
    ${video.length ? `<div class="video-daftar">${video.map((v, i) => videoHtml(v, i, video.length, judul)).join("")}
      ${catatanHemat ? `<p class="video-hemat">${HEMAT}</p>` : ""}</div>` : ""}
    <p>${esc(p.uraian)}</p>
    <div class="kecil">Kejadian ${esc(tglJam(p.waktu_kejadian))} · dilaporkan ${esc(tglJam(p.waktu_lapor))} · ${esc(p.sumber?.nama ?? "")}</div>
    ${foto.length ? `<div class="kecil">${foto.map((u, i) => `<a href="${esc(u)}" target="_blank" rel="noopener">Foto ${i + 1}</a>`).join(" · ")}</div>` : ""}</div>`;
}

/** Isi jendela untuk satu titik di peta: satu laporan, atau beberapa laporan di titik yang sama. */
function laporanTitikHtml(daftar) {
  if (daftar.length === 1) return laporanHtml(daftar[0]);
  const nVideo = daftar.reduce((n, p) => n + daftarVideo(p).length, 0);
  return `<div class="laporan-titik"><p class="laporan-titik-judul">${daftar.length} laporan warga di titik ini${nVideo ? `, ${nVideo} video` : ""}</p>
    ${nVideo ? `<p class="video-hemat">${HEMAT}</p>` : ""}
    ${daftar.map((p) => laporanHtml(p, { catatanHemat: false })).join("")}</div>`;
}

/** Ganti tombol putar dengan pemutar video. Dipakai di jendela peta dan di panel detail. */
function putarVideo(tombol) {
  const wadah = tombol.closest(".video-warga");
  const url = amanUrl(tombol.dataset.video);
  if (!wadah || !url) return;
  // Hanya satu video berputar sekaligus.
  document.querySelectorAll(".video-warga video").forEach((v) => v.pause());
  const vid = document.createElement("video");
  vid.controls = true;
  vid.autoplay = true;
  vid.playsInline = true;
  vid.preload = "metadata";
  vid.src = url;
  vid.setAttribute("aria-label", tombol.dataset.judul || "Video warga");
  const cadangan = document.createElement("p");
  cadangan.className = "video-cadangan";
  cadangan.innerHTML = `Memuat video… Bila tidak muncul, <a href="${esc(url)}" target="_blank" rel="noopener">buka video di halaman baru</a>.`;
  vid.addEventListener("playing", () => { cadangan.innerHTML = `<a href="${esc(url)}" target="_blank" rel="noopener">Buka di halaman baru</a>`; }, { once: true });
  vid.addEventListener("error", () => {
    cadangan.classList.add("galat");
    cadangan.innerHTML = `Video tidak bisa diputar di sini (sinyal lemah atau tautan kedaluwarsa). <a href="${esc(url)}" target="_blank" rel="noopener">Coba buka di halaman baru</a>.`;
  });
  wadah.classList.add("diputar");
  wadah.replaceChildren(vid, cadangan);
  vid.play?.().catch(() => {});
  // Jendela peta perlu menyesuaikan ukuran setelah isinya berubah.
  vid.addEventListener("loadedmetadata", () => S.popupAktif?.update(), { once: true });
  S.popupAktif?.update();
}

function terapkanTerlihat() {
  for (const [k, g] of Object.entries(grup)) {
    if (S.terlihat[k] && !peta.hasLayer(g)) g.addTo(peta);
    if (!S.terlihat[k] && peta.hasLayer(g)) peta.removeLayer(g);
  }
  aturKelompok();
}

/** Pusatkan titik di bagian peta yang tidak tertutup panel. */
function fokus(latlng, zoom) {
  const panel = $("panel").getBoundingClientRect();
  let dx = 0, dy = 0;
  if (window.innerWidth >= 800) dx = -(panel.right) / 2; // panel di kiri
  else dy = (window.innerHeight * ($("panel").classList.contains("setengah") ? 0.58 : 0.78)) / 2; // lembar bawah (tinggi tujuan, bukan saat animasi)
  const titik = peta.project(latlng, zoom).add([dx, dy]);
  peta.setView(peta.unproject(titik, zoom), zoom);
}
// Kelas zoom: label kabupaten hilang dari zoom 10; nama tempat dan fasilitas umum muncul dari zoom 11.
function kelasZoom() {
  const z = peta.getZoom(), el = peta.getContainer();
  el.classList.toggle("zoom-dekat", z >= 10);
  el.classList.toggle("zoom-rinci", z >= 11);
  el.classList.toggle("zoom-jauh", z < 9);
}
/**
 * Nama tempat yang bertumpuk disembunyikan; yang lebih tinggi prioritasnya (dan yang dipilih) didahulukan.
 * Nama yang tersembunyi muncul lagi saat peta diperbesar.
 */
function aturNama() {
  if (peta.getZoom() < UKURAN.zoomRinci) return;
  const urut = S.dipilih ? [S.dipilih, ...S.baris.map((r) => r.id).filter((id) => id !== S.dipilih)] : S.baris.map((r) => r.id);
  aturLabel(urut.map((id) => penanda.get(id)?.getElement()?.querySelector(".nama-tanda")).filter((el) => el && el.getBoundingClientRect().width));
}
peta.on("zoomend", kelasZoom);
peta.on("zoomend", aturKelompok);
// Label diatur ulang setelah peta bergerak dan setelah gelembung kelompok dibentuk ulang.
const aturSemuaLabel = () => { aturLabelKawasan(); aturLabelKabupaten(); aturNama(); };
peta.on("moveend", aturSemuaLabel);
kelasZoom();

// ---------- panel ----------
function bukaTab(nama) {
  if (nama === "prioritas") grup.sorot.clearLayers(); // kembali ke daftar: tidak ada desa terpilih
  document.querySelectorAll(".tab [role=tab]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === nama)));
  for (const t of ["prioritas", "jalan", "detail"]) $(`tab-${t}`).hidden = t !== nama;
}

/** Tombol yang baru ditekan bisa ikut tersembunyi (daftar → Detail, Kembali, kartu peringatan di ponsel); fokus papan ketik jangan jatuh ke <body>. */
function jagaFokus(tujuan) {
  const a = document.activeElement;
  if (!a || a === document.body || !a.getClientRects().length) tujuan?.focus({ preventScroll: true });
}
function kembaliKeDaftar() {
  bukaTab("prioritas");
  jagaFokus((S.dipilih && $("daftar").querySelector(`[data-id="${CSS.escape(S.dipilih)}"]`)) || $("tab-prioritas"));
}

function setPanel(buka, setengah = false) {
  const p = $("panel");
  p.classList.toggle("ciut", !buka);
  p.classList.toggle("setengah", buka && setengah);
  p.scrollTop = 0;
  document.body.classList.toggle("panel-buka", buka);
  $("pegangan").setAttribute("aria-expanded", String(buka));
  $("pegangan-teks").textContent = buka ? ISTILAH.tutupDaftar : ISTILAH.bukaDaftar(S.baris.filter((r) => r.jenis === "desa").length, S.baris.filter((r) => r.jenis !== "desa").length);
}

function tersaring() {
  const kab = $("f-kab").value, akses = S.saringAkses, q = $("f-cari").value.trim().toLowerCase();
  return S.baris.filter((r) =>
    (!kab || r.kabupaten_slug === kab) && (!akses || r.status_akses === akses) &&
    (!q || `${r.nama} ${r.kecamatan ?? ""} ${r.kabupaten ?? ""}`.toLowerCase().includes(q)));
}

function lencanaAkses(s) {
  const a = AKSES[s] ?? AKSES.belum_diketahui;
  return `<span class="lencana" style="background:${a.warna};color:${a.isi}">${esc(ISTILAH.lencanaJalan(a.label))}</span>`;
}
/**
 * Lencana tingkat hujan. Di daftar dan kartu kabupaten (`selalu` = false) hanya tampil bila
 * Waspada/Siaga/Awas, agar lencana yang muncul benar-benar kabar. Di rincian selalu tampil.
 */
function lencanaTingkat(t, { selalu = false } = {}) {
  if (!selalu && !perluLencanaHujan(t)) return "";
  const x = TINGKAT[t] ?? TINGKAT.tidak_tersedia;
  const teks = t === "tidak_tersedia" || !TINGKAT[t] ? x.label : ISTILAH.lencanaHujan(x.label);
  return `<span class="lencana" style="background:${x.warna};color:${x.isi}">${esc(teks)}</span>`;
}

function renderAngka() {
  $("angka").innerHTML = kartuAngka(ringkas(S.baris)).map((k) =>
    `<li class="nada-${esc(k.nada)}"><strong>${esc(k.nilai)}</strong><span>${esc(k.label)}</span>${k.tambahan ? `<span class="tambahan">${esc(k.tambahan)}</span>` : ""}</li>`).join("");
}

/**
 * Ponsel, lembar bawah tertutup: tiga tempat teratas langsung terlihat di bawah angka ringkas,
 * jadi petugas tahu ke mana dulu tanpa menarik lembar.
 */
function renderTeratas() {
  const tiga = S.baris.slice(0, 3);
  $("teratas").hidden = !tiga.length;
  $("teratas-daftar").innerHTML = tiga.map((r, i) => {
    const jiwa = teksJiwa(r.warga);
    return `<li><button type="button" data-id="${esc(r.id)}">
      <span class="ikon">${htmlTandaDaerah(r, 0.6)}</span>
      <span class="isi"><span class="nama"><span class="no">${i + 1}.</span> ${esc(r.nama)}</span>
      <span class="kecil">${esc(r.kecamatan ?? "")}, ${esc(r.kabupaten ?? "")}${jiwa ? ` · ${esc(jiwa)}` : ""}</span></span>
    </button></li>`;
  }).join("");
  $("teratas-daftar").querySelectorAll("[data-id]").forEach((b) => b.addEventListener("click", () => pilih(b.dataset.id, true)));
}

/**
 * Batang sebanding dan empat kartu keadaan jalan (desain warga v3). Kartu = saringan daftar;
 * ketuk lagi untuk kembali ke semua. Hitungan 0 tetap ditulis karena itu hitungan nyata.
 */
function renderStatus() {
  const n = Object.fromEntries(Object.keys(AKSES).map((k) => [k, S.baris.filter((r) => (AKSES[r.status_akses] ? r.status_akses : "belum_diketahui") === k).length]));
  $("status-petunjuk").textContent = ISTILAH.statusPetunjuk(S.baris.length);
  $("batang").setAttribute("aria-label", `Dari ${S.baris.length} tempat: ${Object.entries(AKSES).map(([k, a]) => `${n[k]} ${a.label.toLowerCase()}`).join(", ")}`);
  $("batang").innerHTML = Object.entries(AKSES).filter(([k]) => n[k]).map(([k, a]) => `<span style="flex:${n[k]};background:${a.warna}"></span>`).join("");
  $("status-daftar").innerHTML = Object.entries(AKSES).map(([k, a]) => `<li><button type="button" data-akses="${k}" aria-pressed="${S.saringAkses === k}">
    <span class="baris"><strong class="jumlah">${angka.format(n[k])}</strong>${svgDaerah({ jenis: "desa", akses: k, warna: a.warna, isi: a.isi, ukuran: 0.5 })}<b>${esc(a.label)}</b></span>
    <em>${esc(a.arti)}</em></button></li>`).join("");
  $("status-daftar").querySelectorAll("[data-akses]").forEach((b) => b.addEventListener("click", () => {
    S.saringAkses = S.saringAkses === b.dataset.akses ? "" : b.dataset.akses;
    renderStatus();
    renderDaftar();
    $("status-daftar").querySelector(`[data-akses="${b.dataset.akses}"]`)?.focus();
  }));
}

function renderDaftar() {
  const baris = tersaring();
  const adaPerkiraan = baris.some((r) => r.warga?.perkiraan);
  $("catatan-jiwa").hidden = !adaPerkiraan;
  $("catatan-jiwa").textContent = adaPerkiraan ? CATATAN_PERKIRAAN : "";
  $("daftar").innerHTML = baris.length
    ? baris.map((r, i) => {
        const why = alasanPrioritas(r);
        return `<li><button type="button" data-id="${esc(r.id)}" class="${S.dipilih === r.id ? "aktif" : ""}">
          <span class="ikon">${htmlTandaDaerah(r, 0.72)}</span>
          <span class="isi"><span class="nama"><span class="no">${i + 1}.</span> ${esc(r.nama)}</span>
          <span class="kecil">${esc(JENIS[r.jenis] ?? r.jenis)} · ${esc(r.kecamatan ?? "")}, ${esc(r.kabupaten ?? "")}</span>
          <span class="lencana-baris">${lencanaAkses(r.status_akses)} ${lencanaTingkat(r.peringatan.tingkat)}${r.cek_ulang ? ` <span class="lencana cek-ulang">${esc(ISTILAH.cekUlang)}</span>` : ""}</span>
          ${why.length ? `<span class="kecil alasan">${esc(why.join(" · "))}</span>` : ""}</span>
        </button></li>`;
      }).join("")
    : `<li class="kosong">Tidak ada tempat yang cocok dengan saringan. <button type="button" class="tautan" data-hapus-saringan>Tampilkan semua tempat</button></li>`;
  $("daftar").querySelectorAll("[data-id]").forEach((b) => b.addEventListener("click", () => pilih(b.dataset.id, true)));
  $("daftar").querySelector("[data-hapus-saringan]")?.addEventListener("click", () => {
    $("f-kab").value = "";
    $("f-cari").value = "";
    S.saringAkses = "";
    renderStatus();
    renderDaftar();
    $("f-cari").focus();
  });
}

/** Legenda selalu tampil di atas peta: bentuk = jenis tempat, warna = keadaan. */
function renderLegenda() {
  document.querySelector("#arti .arti-judul").textContent = S.mode === "analisis" ? "Cara membaca analisis" : "Arti tanda di peta";
  if (S.mode === "analisis") return renderLegendaAnalisis();
  const cuaca = S.warna === "peringatan";
  const daftar = cuaca ? TINGKAT : AKSES;
  const contoh = (jenis, kunci) => {
    const x = daftar[kunci];
    return svgDaerah({ jenis, akses: cuaca ? null : kunci, warna: x.warna, isi: x.isi, ukuran: 0.72 });
  };
  const netral = { warna: WARNA.tandaNetral, isi: WARNA.kertas, akses: null, ukuran: 0.72 };
  const jmlBangunan = S.data.bangunan?.features?.length ?? 0;
  $("arti-isi").innerHTML = `
    <h2>Bentuk tanda</h2>
    <ul class="arti-bentuk">
      <li>${svgDaerah({ jenis: "desa", ...netral })}<span><strong>Desa</strong> yang terisolasi</span></li>
      <li>${svgDaerah({ jenis: "jembatan", ...netral })}<span><strong>Jalan atau jembatan</strong> yang rusak</span></li>
      <li>${svgFasilitas("sekolah", 0.8)}${svgFasilitas("masjid", 0.8)}${svgFasilitas("puskesmas", 0.8)}<span><strong>Sekolah, masjid, puskesmas</strong>${jmlBangunan ? ` <span class="kecil">(perbesar peta)</span>` : ""}</span></li>
      ${S.data.laporan?.features?.length ? `<li>${svgLaporan(true, 0.75)}<span><strong>Laporan warga</strong></span></li>` : ""}
      ${(S.data.laporan?.features ?? []).some((f) => f.properties?.video?.length) ? `<li>${svgLaporan(true, 0.75, { video: true })}<span><strong>Laporan dengan video</strong> <span class="kecil">ketuk untuk memutar</span></span></li>` : ""}
      ${penandaMedsos.size ? `<li>${svgMedsos(0.8)}<span><strong>${esc(ISTILAH.kabarMedsos)}</strong> <span class="kecil">belum dicek, bukan data BPBD</span></span></li>` : ""}
    </ul>
    <h2>${cuaca ? ISTILAH.warnaMenurutHujan : ISTILAH.warnaMenurutAkses}</h2>
    <ul class="arti-warna">
      ${Object.entries(daftar).map(([k, x]) => `<li>${contoh("desa", k)}<span><strong>${esc(x.label)}</strong> <span class="kecil">${esc(x.arti)}</span></span></li>`).join("")}
    </ul>
    <p class="kecil"><button type="button" class="tautan" data-ganti-warna>${cuaca ? ISTILAH.gantiKeJalan : ISTILAH.gantiKeHujan}</button></p>
    ${htmlLapisan()}`;
  $("arti-isi").querySelector("[data-ganti-warna]").addEventListener("click", () => setWarna(cuaca ? "akses" : "peringatan"));
  pasangLapisan();
}

function renderLegendaAnalisis() {
  const ada = new Set(S.baris.filter((r) => r.jenis === "desa").map(kategoriBaris));
  const garis = (warna, tebal, putus = false) => `<span class="garis-legenda" style="border-top-color:${warna};border-top-width:${tebal}px;border-top-style:${putus ? "dashed" : "solid"}"></span>`;
  const desaKritis = new Set((S.data.jaringan?.ruas_kritis ?? []).flatMap((k) => k.desa_terputus_bila_putus));
  $("arti-isi").innerHTML = `
    <details class="arti-kelompok" open><summary><h2>Jalan</h2></summary>
    <ul class="arti-warna arti-garis">
      <li>${garis(WARNA_KORIDOR, 6)}<span><strong>Rute dari ibu kota ke desa</strong> <span class="kecil">makin tebal, makin banyak desa bergantung padanya</span></span></li>
      ${S.data.jaringan?.ruas_kritis?.length ? `<li>${garis(WARNA_KRITIS, 8)}<span><strong>Ruas kritis</strong> <span class="kecil">bila putus, ${desaKritis.size} desa ikut terputus</span></span></li>` : ""}
      ${S.data.jaringan?.dugaan_titik_putus?.length ? `<li>${garis(WARNA_DUGAAN, 7, true)}<span><strong>Dugaan titik putus</strong> <span class="kecil">pola jalan menunjuk ruas ini sebagai penyebab; perlu dicek</span></span></li>` : ""}
      <li>${garis(KEYAKINAN.tinggi.warna, 8)}<span><strong>Jalan atau jembatan putus</strong> <span class="kecil">menurut laporan</span></span></li>
      <li><span class="label-pusat contoh"><span>★</span></span><span><strong>Ibu kota kabupaten</strong> <span class="kecil">titik awal rute</span></span></li>
    </ul></details>
    <details class="arti-kelompok" open><summary><h2>Kawasan terisolasi</h2></summary>
    <ul class="arti-warna">
      <li><span class="kotak-kawasan" aria-hidden="true"></span><span><strong>Kawasan per kecamatan</strong> <span class="kecil">garis putus-putus; klik namanya untuk mendekat</span></span></li>
      ${Object.entries(KATEGORI_ANALISIS).filter(([k]) => ada.has(k)).map(([, c]) => `<li><span class="kotak-desa${c.pola === "arsir" ? " arsir" : ""}" style="--w:${c.warna}" aria-hidden="true"></span><span><strong>${esc(c.label)}</strong>${c.arti ? ` <span class="kecil">${esc(c.arti)}</span>` : ""}</span></li>`).join("")}
    </ul></details>
    ${htmlLapisan()}
    <p class="kecil">Model bantu dari jalan OpenStreetMap, bukan laporan lapangan. Sekolah, masjid, dan tanda desa ada di tampilan <button type="button" class="tautan" data-ke-lapangan>Lapangan</button>.</p>`;
  $("arti-isi").querySelector("[data-ke-lapangan]").addEventListener("click", () => setMode("lapangan"));
  pasangLapisan();
}

/**
 * Lapisan dan sumber data tinggal di legenda (di bawah "Kawasan terisolasi" pada mode Analisis),
 * terlipat secara bawaan; buka/tutupnya diingat selama halaman terbuka.
 */
function htmlLapisan() {
  return `<details class="arti-kelompok" data-kelompok="lapisan"${S.lapisanBuka ? " open" : ""}><summary><h2>Lapisan</h2></summary>
    <ul id="lapisan" class="lapisan"></ul>
    <h2>Sumber dan tanggal data</h2>
    <ul id="sumber-data" class="sumber-data"></ul>
    <p class="kecil">Bukan situs resmi pemerintah. Tingkat hujan adalah turunan internal dari prakiraan BMKG; untuk evakuasi ikuti BMKG dan BPBD setempat.</p>
    <p class="kecil"><a href="https://github.com/piygmalion/aceh-terisolasi/blob/main/docs/metodologi-peringatan.md" target="_blank" rel="noopener">Cara menghitung tingkat hujan</a></p>
  </details>`;
}
function pasangLapisan() {
  const d = $("arti-isi").querySelector('[data-kelompok="lapisan"]');
  d.addEventListener("toggle", () => { S.lapisanBuka = d.open; });
  if (S.baris) { renderLapisan(); renderSumberData(); }
}

/** Kartu Peringatan dini: tingkat hujan per kabupaten fokus, ditambah cuaca dan suhu saat ini dari BMKG. */
function renderDini() {
  const hasil = S.data.prakiraan?.hasil ?? {};
  const kab = S.kabupaten.filter((k) => KABUPATEN_FOKUS.includes(k.id));
  $("dini-kartu").innerHTML = kab.map((k) => {
    const kini = cuacaKini(hasil, k.nama);
    const x = TINGKAT[k.tingkat] ?? TINGKAT.tidak_tersedia;
    // Tingkat Waspada ke atas: kartu bergaris warna tingkat dan berlencana; Normal tetap tenang (titik + kata).
    const penting = perluLencanaHujan(k.tingkat);
    const tingkat = penting ? lencanaTingkat(k.tingkat) : `<span class="tingkat"><i aria-hidden="true"></i>${esc(k.tingkat === "tidak_tersedia" || !TINGKAT[k.tingkat] ? x.label : ISTILAH.lencanaHujan(x.label))}</span>`;
    return `<li><button type="button" class="kartu-dini${penting ? " penting" : ""}" data-kab="${esc(k.id)}" style="--w:${x.warna}">
      <span class="nama">${esc(k.nama)}</span>
      ${kini?.suhu != null ? `<span class="suhu">${esc(kini.suhu)}°</span>` : ""}
      ${tingkat}
      <span class="cuaca">${kini ? esc(kini.deskripsi) : "Cuaca belum ada data"}</span>
    </button></li>`;
  }).join("");
  $("dini-kartu").querySelectorAll("[data-kab]").forEach((b) => b.addEventListener("click", () => pilihKabupaten(b.dataset.kab)));
}

function setPengaturan(buka, { fokus = false } = {}) {
  $("pengaturan").classList.toggle("tutup", !buka);
  $("pengaturan-tombol").setAttribute("aria-expanded", String(buka));
  if (fokus) $("pengaturan-tombol").focus(); // Esc: fokus kembali ke tombol pembukanya
}

function renderLapisan() {
  const sb = S.statusBerkas;
  const ket = (nama, n) => (sb[nama] === "memuat" ? "memuat…" : sb[nama] === "belum_ada" ? "belum tersedia" : sb[nama] === "gagal" ? "gagal dimuat" : `${angka.format(n)}`);
  const item = [
    ["desa", "Desa terisolasi", ket("areas", S.baris.filter((r) => r.jenis === "desa").length)],
    ["ruas", "Ruas jalan dan jembatan putus", ket("areas", S.baris.filter((r) => r.jenis !== "desa").length)],
    ["kabupaten", "Tingkat hujan per kabupaten", ket("prakiraan", S.kabupaten.length)],
    ["bangunan", "Bangunan publik", ket("bangunan", S.data.bangunan?.features?.length ?? 0)],
    ["laporan", "Laporan warga (The Drying Memories)", ket("laporan", S.data.laporan?.features?.length ?? 0)],
    ["medsos", `${ISTILAH.kabarMedsos} (belum dicek)`, ket("medsos", penandaMedsos.size)],
    ["dugaan", "Desa dugaan terputus menurut model jalan", ket("jaringan", S.data.jaringan?.desa_osm_dugaan_terputus?.length ?? 0)],
    ["koridor", "Model jalan: rute ke desa", ket("lapisJaringan", (S.data.lapisJaringan?.features ?? []).filter((f) => f.properties?.dilalui_desa).length)],
    ["kritis", "Model jalan: ruas kritis", ket("jaringan", S.data.jaringan?.ruas_kritis?.length ?? 0)],
    ["putusModel", "Model jalan: ruas putus dicocokkan", ket("lapisJaringan", garisPutus.size)],
    ["kawasan", "Analisis: kawasan terisolasi per kecamatan", ket("areas", S.kawasan.length)],
    ["batas", "Analisis: batas desa menurut kategori", ket("batasDesa", S.data.batasDesa?.features?.length ?? 0)],
    ["citra", "Citra Sentinel-2 sesudah hujan (gambar muncul saat peta diperbesar)", ket("citra", citraAda().length)],
    ["citraUbah", "Tanda perubahan dari citra (dugaan)", ket("citra", citraAda().filter((t) => t.perubahan).length)],
    ["pusat", "Ibu kota kabupaten", ket("lapisJaringan", (S.data.lapisJaringan?.features ?? []).filter((f) => f.properties?.lapis === "pusat").length)],
  ];
  $("lapisan").innerHTML = item.map(([k, l, n]) =>
    `<li><label><input type="checkbox" data-lapis="${k}" ${S.terlihat[k] ? "checked" : ""}> ${esc(l)}</label><span class="hitung">${esc(n)}</span></li>`).join("");
  $("lapisan").querySelectorAll("[data-lapis]").forEach((c) => c.addEventListener("change", () => {
    S.terlihat[c.dataset.lapis] = c.checked;
    terapkanTerlihat();
  }));
}

function renderSumberData() {
  const d = S.data, sb = S.statusBerkas;
  const baris = [
    ["Daerah terisolasi", d.areas?.metadata?.diperbarui, "BPBD lewat media; tiap titik punya sumber sendiri", "areas"],
    ["Prakiraan BMKG", d.prakiraan?.metadata?.diambil_pada, d.prakiraan?.metadata ? `${d.prakiraan.metadata.berhasil}/${d.prakiraan.metadata.total} wilayah berhasil diambil` : "belum diambil", "prakiraan"],
    ["Kebutuhan bantuan", d.kebutuhan?.metadata?.diperbarui, "hanya yang disebut sumber bertanggal", "kebutuhan"],
    ["Analisis jaringan jalan", d.jaringan?.metadata?.dibuat, "model bantu dari jalan OpenStreetMap", "jaringan"],
    ["Bangunan publik", d.bangunan?.metadata?.diperbarui, "", "bangunan"],
    ["Penduduk", d.penduduk?.metadata?.diperbarui, "", "penduduk"],
    ["Laporan warga", d.laporan?.metadata?.diperbarui, "laporan belum diverifikasi ditandai garis putus-putus", "laporan"],
    [ISTILAH.kabarMedsos, d.medsos?.metadata?.diperbarui, "unggahan warganet, belum dicek; tidak dihitung di angka BPBD", "medsos"],
    ["Citra Sentinel-2 titik rawan", d.citra?.metadata?.dibuat, "Contains modified Copernicus Sentinel data 2026; perubahan = dugaan, bukan konfirmasi", "citra"],
    ["Peta dasar darurat", d.petaDarurat?.metadata?.osm_diambil, "jalan OpenStreetMap milik situs, tampil bila ubin peta tidak ada", "petaDarurat"],
    ["Risiko InaRISK", d.risiko?.metadata?.snapshot, "potensi model BNPB, bukan dampak kejadian", "risiko"],
  ];
  $("sumber-data").innerHTML = baris.map(([n, t, k, f]) => {
    const st = sb[f] === "belum_ada" ? "belum tersedia" : sb[f] === "gagal" ? "gagal dimuat" : sb[f] === "simpanan" ? `${tglJam(t)} (tersimpan, tanpa internet)` : tglJam(t);
    return `<li><strong>${esc(n)}</strong>: ${esc(st)}${k ? `<br><span class="kecil">${esc(k)}</span>` : ""}</li>`;
  }).join("");
}

const DASAR_PENYEBAB = { model: "terbukti di peta jalan", sumber: "menurut berita/BPBD", "model dan sumber": "terbukti di peta jalan dan disebut sumber" };

/** Bagian "Mengapa terisolasi" (desa) atau "Desa yang terdampak" (ruas/jembatan). */
function penyebabHtml(r) {
  if (r.jenis === "desa") {
    const p = r.jaringan?.penjelasan;
    if (!p) return "";
    return `<h3>Mengapa terisolasi</h3>
    <p class="penjelasan penjelasan-${esc(p.jenis)}">${esc(p.teks)}</p>
    ${p.penyebab.length ? `<ul class="penyebab">${p.penyebab.map((x) => `<li><button type="button" class="tautan" data-ke="${esc(x.id)}">${esc(x.nama)}</button> <span class="kecil">(${esc(DASAR_PENYEBAB[x.dasar] ?? x.dasar)}${x.status_laporan && x.status_laporan !== "terputus" ? `, kini ${esc(x.status_laporan)}` : ""})</span></li>`).join("")}</ul>` : ""}`;
  }
  const kena = S.baris.filter((d) => d.jenis === "desa" && d.jaringan?.penjelasan?.penyebab.some((x) => x.id === r.id));
  if (!kena.length) return "";
  return `<h3>Desa yang terdampak</h3>
  <ul class="penyebab">${kena.map((d) => {
    const x = d.jaringan.penjelasan.penyebab.find((y) => y.id === r.id);
    return `<li><button type="button" class="tautan" data-ke="${esc(d.id)}">${esc(d.nama)}</button> <span class="kecil">(${esc(DASAR_PENYEBAB[x.dasar] ?? x.dasar)})</span></li>`;
  }).join("")}</ul>`;
}

/**
 * Bagian "Warga" di rincian: satu angka utama (BPBD bila ada) di atas, penduduk terdaftar
 * sebagai pembanding di bawahnya. Urutan sumber ada di lib/tampilan.mjs pilihJiwa.
 */
function wargaHtml(w, pd) {
  if (!w) return `<p class="kosong">Belum ada data jumlah penduduk untuk daerah ini.</p>`;
  const kk = w.kk != null ? `, ${angka.format(w.kk)} KK` : "";
  if (w.asal === "terisolasi") {
    return `<p><strong>${angka.format(w.jiwa)} jiwa terisolasi</strong>${kk} <span class="kecil">(BPBD, ${esc(tglJam(w.waktu))})</span></p>${sumberHtml(w.sumber)}
    ${typeof pd?.jiwa === "number" ? `<p class="kecil">Pembanding: penduduk terdaftar ±${angka.format(pd.jiwa)} jiwa${pd.kk != null ? `, ${angka.format(pd.kk)} KK` : ""} (${esc(pd.metode ?? "")}${pd.tahun_data ? `, data ${esc(pd.tahun_data)}` : ""}).</p>` : ""}`;
  }
  const rentang = w.rentang ? ` <span class="kecil">rentang ${angka.format(w.rentang.min)}–${angka.format(w.rentang.max)} jiwa</span>` : "";
  return `<p><strong>${w.perkiraan ? "±" : ""}${angka.format(w.jiwa)} jiwa</strong>${kk}${rentang} <span class="kecil">(${esc(pd?.metode ?? "")}${pd?.tahun_data ? `, data ${esc(pd.tahun_data)}` : ""})</span></p>
  ${w.perkiraan ? `<p class="kecil">BPBD belum menyebut jumlah warga terisolasi untuk desa ini.</p>` : ""}${pd?.keterangan ? `<p class="kecil">${esc(pd.keterangan)}</p>` : ""}${sumberHtml(w.sumber)}`;
}

/**
 * Kartu ringkas di atas rincian (desain warga v3): pita keadaan jalan, nama, dua angka warga,
 * kebutuhan, lalu waktu data dan tombol Bagikan. Data yang belum ada ditulis "belum didata".
 */
function ringkasTempat(r) {
  const a = AKSES[r.status_akses] ?? AKSES.belum_diketahui;
  const w = r.warga;
  const butuh = [...new Set(r.kebutuhan.filter((k) => k.status !== "terpenuhi").map((k) => KATEGORI[k.kategori] ?? k.kategori))];
  const sumber = r.sumber?.[0]?.nama;
  return `<div class="ringkas-tempat">
  <p class="pita" style="background:${a.warna};color:${a.isi}">${esc(ISTILAH.lencanaJalan(a.label))}${r.status_akses === "terputus" && r.tanggal_kejadian ? ` ${esc(ISTILAH.sejak(tglPendek(r.tanggal_kejadian)))}` : ""}</p>
  <div class="badan">
  <h2>${esc(r.nama)}</h2>
  <p class="kecil">${esc(JENIS[r.jenis] ?? r.jenis)} · Kec. ${esc(r.kecamatan ?? "—")}, ${esc(r.kabupaten ?? "—")}${r.presisi_lokasi === "perkiraan" ? " · lokasi perkiraan" : r.presisi_lokasi === "desa" && r.jenis !== "desa" ? " · titik di tengah desa, bukan lokasi pasti" : ""}</p>
  ${lencanaTingkat(r.peringatan.tingkat, { selalu: true })}
  <div class="angka-tempat">
    <div>${w ? `<b>${w.perkiraan ? "±" : ""}${angka.format(w.jiwa)}</b><span>${w.asal === "terisolasi" ? "jiwa terisolasi (BPBD)" : `warga${w.perkiraan ? " (perkiraan)" : ""}`}</span>` : `<b>–</b><span>${esc(ISTILAH.wargaBelum)}</span>`}</div>
    <div><b>–</b><span>${esc(ISTILAH.pengungsiBelum)}</span></div>
  </div>
  ${butuh.length ? `<h3>${esc(ISTILAH.palingDibutuhkan)}</h3><p class="butuh">${butuh.map((b) => `<span>${esc(b)}</span>`).join("")}</p>` : ""}
  </div>
  <div class="kaki"><span class="kecil">Diperbarui ${esc(tglJam(r.diperbarui))}${r.cek_ulang ? ` <strong class="luring">${esc(ISTILAH.cekUlang)}</strong>` : ""}${sumber ? `<br>Sumber: ${esc(sumber)}${r.sumber.length > 1 ? ` dan ${r.sumber.length - 1} lainnya` : ""}` : ""}</span></div>
  ${bilahAksi(r)}
</div>`;
}

/**
 * Bilah aksi tempat (relawan di lapangan): Bagikan, Google Maps, Salin koordinat, Kirim kabar.
 * Semua tombol kedua: aksi utama jingga di layar tetap satu (Unggah video). Lokasi perkiraan ditulis jelas.
 */
function bilahAksi(r) {
  const l = lokasiTempat(r.koordinat, r.presisi_lokasi, r.jenis);
  const luar = `<span class="tersembunyi"> ${esc(ISTILAH.aplikasiLain)}</span>`;
  return `<div class="aksi-tempat">
  ${l ? `<p class="kecil koordinat-tempat">${esc(ISTILAH.koordinat(l.teks, l.perkiraan))}</p>` : ""}
  <div class="aksi-tombol">
    <button type="button" class="aksi" data-bagikan><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="m8.4 13.3 7.2 4.4M15.6 6.3l-7.2 4.4"/></g></svg><span>${esc(ISTILAH.bagikan)}</span></button>
    ${l ? `<a class="aksi" href="${esc(l.peta)}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/></g></svg><span>${esc(ISTILAH.bukaGoogleMaps)}</span>${luar}</a>
    <button type="button" class="aksi" data-salin-koordinat="${esc(l.teks)}"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/></g></svg><span>${esc(ISTILAH.salinKoordinat)}</span></button>` : ""}
    <a class="aksi" href="https://thedryingmemories.id/lapor" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M5 5h14v10H10l-4 4v-4H5z"/></g></svg><span>${esc(ISTILAH.kirimKabar)}</span>${luar}</a>
  </div>
  <p class="kecil kabar-bagikan" data-kabar aria-live="polite"></p>
</div>`;
}

/** Salin koordinat ke papan klip; bila ditolak peramban, tampilkan angkanya untuk disalin manual. */
async function salinKoordinat(tombol) {
  const teks = tombol.dataset.salinKoordinat;
  const kabar = tombol.closest(".ringkas-tempat")?.querySelector("[data-kabar]");
  try {
    await navigator.clipboard.writeText(teks);
    if (kabar) kabar.textContent = ISTILAH.koordinatDisalin;
  } catch {
    if (kabar) kabar.textContent = `${ISTILAH.gagalSalinKoordinat} ${teks}`;
  }
}

/** Bagikan satu tempat: lembar bagikan ponsel bila ada, kalau tidak salin tautan. */
async function bagikan(r, tombol) {
  const a = AKSES[r.status_akses] ?? AKSES.belum_diketahui;
  const url = `${location.href.split("#")[0]}#${encodeURIComponent(r.id)}`;
  const teks = `${r.nama} (${r.kabupaten ?? ""}): ${ISTILAH.lencanaJalan(a.label)}. Data ${tglJam(r.diperbarui)}.`;
  const kabar = tombol.closest(".ringkas-tempat")?.querySelector("[data-kabar]");
  try {
    if (navigator.share) return await navigator.share({ title: r.nama, text: teks, url });
    await navigator.clipboard.writeText(`${teks} ${url}`);
    if (kabar) kabar.textContent = ISTILAH.disalin;
  } catch (e) {
    if (e?.name !== "AbortError" && kabar) kabar.textContent = `${ISTILAH.gagalSalin} ${url}`;
  }
}

function detailArea(r) {
  const w = r.peringatan;
  const kb = r.kebutuhan;
  const j = r.jaringan;
  const pd = r.penduduk;
  return `<button type="button" class="kembali" data-kembali>← Kembali ke daftar</button>
  ${ringkasTempat(r)}
  ${r.keterangan ? `<p>${esc(r.keterangan)}</p>` : ""}
  <p class="kecil">Kejadian ${esc(tgl(r.tanggal_kejadian))}</p>

  <h3>Hujan (prakiraan BMKG)</h3>
  ${w.alasan.length ? `<ul>${w.alasan.map((a) => `<li>${esc(a)}</li>`).join("")}</ul>` : `<p class="kosong">Tidak ada tanda hujan sedang atau lebat dalam 72 jam prakiraan.</p>`}
  ${w.prakiraan_dari === "kabupaten" ? `<p class="kecil">Prakiraan memakai desa perwakilan kabupaten.</p>` : ""}

  <h3>Warga</h3>
  ${wargaHtml(r.warga, pd)}

  <h3>Bangunan publik</h3>
  ${r.bangunan_publik.length
    ? `<ul>${r.bangunan_publik.map((b) => `<li>${esc(b.nama ?? "Tanpa nama")} <span class="kecil">(${esc(JENIS_BANGUNAN[b.jenis] ?? b.jenis ?? "")})</span></li>`).join("")}</ul>`
    : `<p class="kosong">${S.statusBerkas.bangunan === "ok" || S.statusBerkas.bangunan === "simpanan" ? "Tidak ada bangunan publik tercatat." : "Data bangunan publik belum tersedia."}</p>`}

  <h3>Kebutuhan bantuan</h3>
  ${kb.length
    ? `<ul class="kebutuhan">${kb.map((k) => `<li><span class="kat">${esc(KATEGORI[k.kategori] ?? k.kategori)}</span> · <span class="st-${esc(k.status)}">${esc(STATUS_KEBUTUHAN[k.status] ?? k.status)}</span><br>${esc(k.uraian)}${k.jumlah ? `<br>Menurut sumber: <strong>${angka.format(k.jumlah.nilai)} ${esc(k.jumlah.satuan)}</strong>` : ""}${sumberHtml(k.sumber)}</li>`).join("")}</ul>`
    : `<p class="kosong">Belum ada kebutuhan yang dilaporkan sumber untuk daerah ini.${r.kabupaten_slug ? ` <button type="button" class="tautan" data-kab="${esc(r.kabupaten_slug)}">Lihat kebutuhan ${esc(r.kabupaten ?? "kabupaten")}</button>` : ""}</p>`}

  ${penyebabHtml(r)}

  <h3>Akses jalan (model)</h3>
  ${j
    ? `<p>${esc(PENILAIAN_JARINGAN[j.penilaian] ?? j.penilaian)}</p>
       ${j.normal?.km != null ? `<p class="kecil">Jarak dari ibu kota kabupaten: normal ${esc(j.normal.km)} km${j.setelah_putus?.km != null ? `, setelah ruas putus ${esc(j.setelah_putus.km)} km` : ""}.</p>` : ""}
       ${j.rute_normal?.length ? `<p class="kecil">Rute dari ibu kota disorot kuning di peta${Array.isArray(j.rute_setelah_putus) ? "; rute memutar setelah ruas putus garis putus-putus oranye" : ""}. Titik desa: ${esc(j.titik_dari ?? "—")}${j.jarak_ke_jalan_m != null ? `, ${esc(angka.format(j.jarak_ke_jalan_m))} m ke jalan OSM terdekat` : ""}.</p>` : ""}
       ${r.ruas_pembuka.length ? `<p>Kembali terjangkau bila ruas ini dibuka: ${r.ruas_pembuka.map((x) => `<button type="button" class="tautan" data-ke="${esc(x.id)}">${esc(x.nama)}</button>`).join(", ")}</p>` : ""}`
    : `<p class="kosong">${S.statusBerkas.jaringan === "ok" ? "Daerah ini tidak masuk analisis jaringan." : "Analisis jaringan jalan belum tersedia."}</p>`}

  ${citraHtml(r)}

  ${r.laporan_warga.length ? `<h3>Laporan warga</h3>${r.laporan_warga.some((p) => daftarVideo(p).length) ? `<p class="video-hemat">${HEMAT}</p>` : ""}${r.laporan_warga.map((p) => laporanHtml(p, { catatanHemat: false })).join("")}` : ""}

  ${kabarMedsosHtml(r.id)}

  <h3>Sumber</h3>${sumberHtml(r.sumber)}`;
}

/** Kabar warganet tentang daerah BPBD ini; selalu ditulis sebagai kabar media sosial yang belum dicek. */
function kabarMedsosHtml(id) {
  const daftar = kabarMedsosPerArea(S.data.medsos).get(id) ?? [];
  if (!daftar.length) return "";
  return `<h3>${esc(ISTILAH.kabarMedsos)}</h3>
    ${daftar.map((k) => `<div class="medsos"><p>${esc(k.kabar)}${k.tanggal ? ` <span class="kecil">(kabar terakhir ${esc(tglPendek(k.tanggal))})</span>` : ""}</p>${unggahanHtml(k.sumber)}</div>`).join("")}
    <p class="kecil">${esc(ISTILAH.medsosBelumDicek)}</p>`;
}

function pilih(id, terbang) {
  const r = S.baris.find((x) => x.id === id);
  if (!r) return;
  S.dipilih = id;
  const el = $("tab-detail");
  el.innerHTML = detailArea(r);
  el.querySelector("[data-kembali]")?.addEventListener("click", kembaliKeDaftar);
  el.querySelector("[data-bagikan]")?.addEventListener("click", (e) => bagikan(r, e.currentTarget));
  el.querySelector("[data-salin-koordinat]")?.addEventListener("click", (e) => salinKoordinat(e.currentTarget));
  el.querySelectorAll("[data-ke]").forEach((b) => b.addEventListener("click", () => pilih(b.dataset.ke, true)));
  el.querySelectorAll("[data-kab]").forEach((b) => b.addEventListener("click", () => pilihKabupaten(b.dataset.kab)));
  grup.citraDipilih.clearLayers();
  el.querySelectorAll("[data-citra]").forEach((b) => b.addEventListener("click", () => tampilkanCitra(id, b.dataset.citra)));
  bukaTab("detail");
  setPanel(true, true);
  $("panel-isi").scrollTop = 0;
  sorotRute(id);
  aturKelompok();
  tandaiDipilih();
  requestAnimationFrame(aturNama);
  const m = penanda.get(id);
  if (m) {
    fokus(m.getLatLng(), terbang ? Math.max(peta.getZoom(), 11) : peta.getZoom());
  }
  renderDaftar();
  jagaFokus(el);
  try { history.replaceState(null, "", `#${encodeURIComponent(id)}`); } catch {}
}

function pilihKabupaten(slug) {
  const k = S.kabupaten.find((x) => x.id === slug);
  if (!k) return;
  grup.sorot.clearLayers();
  const kb = S.kebutuhanKab.get(slug) ?? [];
  const area = S.baris.filter((r) => r.kabupaten_slug === slug);
  const risiko = k.risiko_kabupaten;
  const el = $("tab-detail");
  el.innerHTML = `<button type="button" class="kembali" data-kembali>← Kembali ke daftar</button>
    <h2>Kabupaten ${esc(k.nama)}</h2>
    <p>${lencanaTingkat(k.tingkat, { selalu: true })}</p>
    <p class="kecil">${area.length} daerah tercatat, ${area.filter((r) => r.status_akses === "terputus").length} terputus. Prakiraan dari desa perwakilan ${esc(k.adm4_prakiraan ?? "—")}.</p>
    <h3>Hujan (prakiraan BMKG)</h3>
    ${(() => { const kini = cuacaKini(S.data.prakiraan?.hasil, k.nama); return kini ? `<p>Saat ini: ${esc(kini.deskripsi)}${kini.suhu != null ? `, ${esc(kini.suhu)}°C` : ""} <span class="kecil">(${esc(kini.jumlah_desa)} desa berprakiraan)</span></p>` : ""; })()}
    ${k.alasan?.length ? `<ul>${k.alasan.map((a) => `<li>${esc(a)}</li>`).join("")}</ul>` : `<p class="kosong">Tidak ada tanda hujan sedang atau lebat dalam 72 jam prakiraan.</p>`}
    <h3>Kebutuhan tingkat kabupaten</h3>
    ${kb.length
      ? `<ul class="kebutuhan">${kb.map((x) => `<li><span class="kat">${esc(KATEGORI[x.kategori] ?? x.kategori)}</span> · <span class="st-${esc(x.status)}">${esc(STATUS_KEBUTUHAN[x.status] ?? x.status)}</span><br>${esc(x.uraian)}${x.jumlah ? `<br>Menurut sumber: <strong>${angka.format(x.jumlah.nilai)} ${esc(x.jumlah.satuan)}</strong>` : ""}${sumberHtml(x.sumber)}</li>`).join("")}</ul>`
      : `<p class="kosong">Belum ada kebutuhan tingkat kabupaten dari sumber.</p>`}
    ${risiko ? `<h3>Risiko wilayah (InaRISK, potensi model)</h3><ul>${["banjir", "banjir_bandang", "tanah_longsor"].filter((j) => risiko[j]).map((j) => `<li>${esc(j.replace("_", " "))}: ${angka.format(risiko[j].luas_risiko_ha)} ha kelas sedang–tinggi (peringkat ${risiko[j].peringkat} dari ${risiko[j].dari})</li>`).join("")}</ul>` : ""}`;
  el.querySelector("[data-kembali]")?.addEventListener("click", kembaliKeDaftar);
  bukaTab("detail");
  setPanel(true, true);
  $("panel-isi").scrollTop = 0;
  if (k.lat != null) fokus(L.latLng(k.lat, k.lng), Math.max(peta.getZoom(), 9));
  jagaFokus(el);
}

function renderSemua() {
  renderAngka();
  renderDini();
  renderTeratas();
  renderStatus();
  renderDaftar();
  renderLegenda();
  renderJalan();
}

function tulisStatus() {
  const luring = Object.values(S.statusBerkas).includes("simpanan");
  const diperbarui = S.data.areas?.metadata?.diperbarui;
  const bmkg = S.data.prakiraan?.metadata?.diambil_pada;
  const lapor = S.data.laporan?.metadata?.diperiksa_pada;
  const basi = (iso) => (dataBasi(iso) ? ' <strong class="luring">lebih dari 12 jam lalu</strong>' : "");
  const lama = S.baris.filter((r) => r.cek_ulang).length;
  $("status-data").innerHTML = `${luring ? '<strong class="luring">Tanpa internet: menampilkan data terakhir yang tersimpan.</strong> ' : ""}<span class="utuh">Data daerah <b>${esc(tglJam(diperbarui))}</b></span>${lama ? ` <strong class="luring">(${esc(ISTILAH.tempatCekUlang(lama, UMUR_CEK_ULANG.jalan / 24))})</strong>` : ""} · <span class="utuh">BMKG <b>${esc(bmkg ? tglJam(bmkg) : "belum diambil")}</b>${basi(bmkg)}</span>${dataBasi(lapor) ? ` · <span class="utuh">Laporan warga <b>${esc(tglJam(lapor))}</b>${basi(lapor)}</span>` : ""}${S.dataBaru ? ' · Data baru tersedia. <button type="button" class="tautan" data-muat-ulang>Muat data baru</button>' : ""}`;
}
$("status-data").addEventListener("click", (e) => { if (e.target.closest("[data-muat-ulang]")) location.reload(); });

// ---------- mulai ----------
async function mulai() {
  setDasar(dasarAwal());
  setTema(temaAwal(), { simpan: false });
  terapkanTerlihat();

  const nama = Object.keys(BERKAS).filter((n) => !BERKAS[n].analisis);
  for (const n of Object.keys(BERKAS)) if (BERKAS[n].analisis) S.statusBerkas[n] = "memuat";
  let hasil;
  try {
    hasil = await Promise.all(nama.map(ambil));
  } catch (e) {
    $("status-data").innerHTML = `Peta belum bisa memuat data. Sinyal mungkin lemah atau putus. <button type="button" class="tautan" data-muat-ulang>Muat ulang halaman</button> <span class="kecil">(${esc(e.message)})</span>`;
    $("status-data").classList.add("galat");
    return;
  }
  nama.forEach((n, i) => {
    S.data[n] = hasil[i].data;
    S.statusBerkas[n] = S.luring.has(n) ? "simpanan" : hasil[i].status;
  });

  const { perArea, perKabupaten } = bangunPeringatan({
    areas: S.data.areas,
    kabupaten: S.data.kabupaten,
    risiko: S.data.risiko,
    hasilPrakiraan: S.data.prakiraan?.hasil ?? {},
  });
  S.kabupaten = perKabupaten.sort((a, b) =>
    URUT_TINGKAT.indexOf(b.tingkat) - URUT_TINGKAT.indexOf(a.tingkat) || b.jumlah_area_terputus - a.jumlah_area_terputus || a.nama.localeCompare(b.nama, "id"));
  S.baris = gabungkanArea({
    areas: S.data.areas,
    peringatanPerArea: perArea,
    kebutuhan: S.data.kebutuhan,
    jaringan: S.data.jaringan,
    bangunan: S.data.bangunan,
    penduduk: S.data.penduduk,
    laporan: S.data.laporan,
    nowMs: Date.now(),
  }).sort(bandingkanPrioritas);
  S.kebutuhanKab = new Map();
  for (const k of S.data.kebutuhan?.kebutuhan ?? []) {
    if (k.target?.tingkat !== "kabupaten") continue;
    if (!S.kebutuhanKab.has(k.target.id)) S.kebutuhanKab.set(k.target.id, []);
    S.kebutuhanKab.get(k.target.id).push(k);
  }

  for (const k of S.kabupaten) $("f-kab").add(new Option(k.nama, k.id));
  $("tab-detail").innerHTML = `<p class="kosong detail-kosong">${esc(ISTILAH.detailKosong)}</p>`;

  tulisStatus();

  gambarJaringan();
  gambarArea();
  gambarMedsos();
  gambarKawasan();
  gambarKabupaten();
  gambarTambahan();
  gambarCitra();
  renderSemua();
  setMode(modeAwal(), { simpan: false });

  setPanel(false); // judul lembar bawah menyebut jumlah desa dan jalan
  const titik = S.baris.map((r) => [r.koordinat[1], r.koordinat[0]]);
  if (titik.length) {
    const lebar = window.innerWidth >= UKURAN.lebarLayarLebar;
    // Ponsel: peta diperbesar ke semua tanda yang tersisa di atas lembar bawah (yang kini
    // memuat tiga tempat teratas), bukan ke tengah Aceh.
    peta.fitBounds(titik, { paddingTopLeft: lebar ? [410, 70] : [20, 170], paddingBottomRight: lebar ? [310, 80] : [130, tinggiPanel() + 16], maxZoom: 10 });
  }

  const hash = decodeURIComponent(location.hash.slice(1));
  // #<id daerah> atau #<slug kabupaten> (tautan lama peringatan/ dialihkan ke sini).
  if (hash && !bukaMedsos(hash)) S.baris.some((r) => r.id === hash) ? pilih(hash, true) : pilihKabupaten(hash);

  // Berkas Analisis menyusul: segera bila mode Analisis, selain itu sesudah ubin peta dasar
  // pertama selesai (atau 3 detik) agar tidak berebut sinyal dengan peta.
  lapisDasar?.once("load", muatAnalisis);
  setTimeout(muatAnalisis, 3000);
}

function gambarDarurat() {
  lapisDarurat.clearLayers();
  for (const f of S.data.petaDarurat?.features ?? []) {
    const k = f.properties?.kelas;
    const utama = k === "trunk" || k === "primary" || k === "secondary";
    L.geoJSON(f, { renderer: rendererDarurat, interactive: false, style: { color: utama ? WARNA.abu : WARNA.tepiAbu, weight: utama ? 2.2 : 1.2, opacity: 0.9, dashArray: k === "track" ? "4 3" : null } }).addTo(lapisDarurat);
  }
}

let janjiAnalisis = null;
function muatAnalisis() {
  const nama = Object.keys(BERKAS).filter((n) => BERKAS[n].analisis);
  janjiAnalisis ??= Promise.all(nama.map(ambil)).then((hasil) => {
    nama.forEach((n, i) => {
      S.data[n] = hasil[i].data;
      S.statusBerkas[n] = S.luring.has(n) ? "simpanan" : hasil[i].status;
    });
    gambarJaringan();
    gambarKawasan();
    gambarDarurat();
    renderSemua();
    if (S.dipilih) sorotRute(S.dipilih);
    requestAnimationFrame(aturSemuaLabel);
  });
  return janjiAnalisis;
}

// ---------- kejadian ----------
// Tombol mode di ponsel duduk tepat di atas lembar bawah, berapa pun tingginya.
if ("ResizeObserver" in window) {
  const ro = new ResizeObserver(() => {
    // Kartu Peringatan dini menempel di atas lembar; tombol mode di atas keduanya.
    document.documentElement.style.setProperty("--tinggi-lembar", `${tinggiPanel({ denganDini: false })}px`);
    document.documentElement.style.setProperty("--tinggi-panel", `${tinggiPanel()}px`);
    requestAnimationFrame(aturSemuaLabel);
  });
  ro.observe($("panel"));
  ro.observe($("dini"));
  // Ponsel: legenda, Tampilan peta, dan tombol aksi mulai tepat di bawah kepala, berapa pun
  // tingginya (status data bisa turun ke baris kedua), agar tidak menyelip di bawahnya.
  new ResizeObserver(() => {
    document.documentElement.style.setProperty("--bawah-kepala", `${Math.round($("kepala").getBoundingClientRect().bottom)}px`);
  }).observe($("kepala"));
}
function setArti(buka, { simpan = true } = {}) {
  $("arti").classList.toggle("tutup", !buka);
  $("arti-tombol").setAttribute("aria-expanded", String(buka));
  if (simpan) try { localStorage.setItem("operasi.arti", buka ? "buka" : "tutup"); } catch {}
  requestAnimationFrame(aturSemuaLabel);
}
$("arti-tombol").addEventListener("click", () => setArti($("arti").classList.contains("tutup")));
(() => {
  let pilihan = null, pernah = false;
  try {
    pilihan = localStorage.getItem("operasi.arti");
    pernah = localStorage.getItem("operasi.pernah") === "1";
    localStorage.setItem("operasi.pernah", "1");
  } catch {}
  // Pilihan pengguna selalu dihormati. Tanpa pilihan: terbuka hanya pada kunjungan pertama di
  // layar lebar (untuk belajar arti tanda); sesudahnya terlipat agar tidak menutupi peta.
  // Ponsel: selalu terlipat; tombolnya tetap terlihat.
  setArti(pilihan ? pilihan === "buka" : !pernah && window.innerWidth >= UKURAN.lebarLayarLebar, { simpan: false });
})();
document.querySelectorAll(".tab [role=tab]").forEach((b) => b.addEventListener("click", () => {
  bukaTab(b.dataset.tab);
  setPanel(true);
  if (b.dataset.tab === "jalan" && S.mode !== "analisis") setMode("analisis");
}));
document.querySelectorAll("#mode [data-mode]").forEach((b) => b.addEventListener("click", () => setMode(b.dataset.mode)));
$("pegangan").addEventListener("click", () => setPanel($("panel").classList.contains("ciut")));
peta.on("click", () => { if (window.innerWidth < 800) setPanel(false); });
peta.on("popupopen", (e) => { S.popupAktif = e.popup; });
peta.on("popupclose", (e) => {
  if (S.popupAktif === e.popup) S.popupAktif = null;
  e.popup.getElement()?.querySelectorAll("video").forEach((v) => v.pause());
});
// Tombol putar video ada di jendela peta dan di panel detail; tangkap kliknya di satu tempat.
// Fase tangkap (true) dan stopPropagation: tombolnya diganti pemutar, sehingga Leaflet
// tidak lagi mengenali klik itu berasal dari jendela peta dan akan menutupnya.
document.addEventListener("click", (e) => {
  const t = e.target.closest?.("[data-video]");
  if (t) { e.preventDefault(); e.stopPropagation(); putarVideo(t); }
}, true);
$("f-kab").addEventListener("change", renderDaftar);
$("f-cari").addEventListener("input", renderDaftar);
/** Warna tanda: keadaan jalan atau tingkat hujan; tombolnya ada di legenda, tepat di bawah arti warna. */
function setWarna(nilai) {
  S.warna = nilai;
  gambarArea();
  renderLegenda();
  $("arti-isi").querySelector("[data-ganti-warna]")?.focus();
}
document.querySelectorAll('input[name="dasar"]').forEach((i) => i.addEventListener("change", () => setDasar(i.value)));
document.querySelectorAll('input[name="tema"]').forEach((i) => i.addEventListener("change", () => setTema(i.value)));
$("pengaturan-tombol").addEventListener("click", () => setPengaturan($("pengaturan").classList.contains("tutup")));
peta.on("click", () => setPengaturan(false));
$("pengaturan").addEventListener("keydown", (e) => {
  // Hanya di ponsel: di layar lebar panel ini selalu terbuka dan tombolnya tersembunyi.
  if (e.key === "Escape" && window.innerWidth < UKURAN.lebarLayarLebar && !$("pengaturan").classList.contains("tutup")) { e.stopPropagation(); setPengaturan(false, { fokus: true }); }
});

// Pop-up pembuka hanya pada kunjungan pertama; sesudah ditutup tidak muncul lagi.
(() => {
  const d = $("pengantar");
  let pernah = true;
  try { pernah = localStorage.getItem("operasi.pengantar") === "1"; } catch {}
  if (pernah || typeof d.showModal !== "function") return;
  d.addEventListener("close", () => { try { localStorage.setItem("operasi.pengantar", "1"); } catch {} });
  d.showModal();
})();

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  navigator.serviceWorker.register("./sw.js").catch(() => {});
  // Data tampil dari simpanan dulu; service worker mengabari hasil penyegaran di belakang.
  navigator.serviceWorker.addEventListener("message", ({ data: m }) => {
    const nama = Object.keys(BERKAS).find((n) => new URL(BERKAS[n].url, location.href).pathname === new URL(m?.url ?? "", location.href).pathname);
    if (!nama) return;
    if (m.jenis === "data-baru") S.dataBaru = true;
    if (m.jenis === "luring") {
      S.luring.add(nama);
      if (S.statusBerkas[nama]) S.statusBerkas[nama] = "simpanan";
    }
    if (S.data.areas) { tulisStatus(); renderSumberData(); }
  });
  // Setelah situs diperbarui, service worker baru mengambil alih; muat ulang sekali agar
  // halaman tidak terus memakai kode lama dari simpanan (mis. tautan video yang belum muncul).
  const adaPengendali = Boolean(navigator.serviceWorker.controller);
  let sudahMuatUlang = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!adaPengendali || sudahMuatUlang) return;
    sudahMuatUlang = true;
    location.reload();
  });
}

// Simpan citra satelit area kerja untuk luring: diunduh halaman ke simpanan yang dibaca sw.js.
(() => {
  const tombol = $("simpan-citra"), status = $("simpan-citra-status");
  if (!("caches" in window) || !("serviceWorker" in navigator) || location.protocol === "file:") return;
  tombol.hidden = false;
  const mb = (b) => `${Math.max(1, Math.round(b / 1e6))} MB`;
  caches.open(SIMPANAN_LURING).then((c) => c.keys()).then((k) => { if (k.length) status.textContent = `Tersimpan ${k.length} ubin citra. Saat tanpa internet, pilih peta dasar Satelit.`; }).catch(() => {});
  let jalan = false, batal = false;
  tombol.addEventListener("click", async () => {
    if (jalan) { batal = true; return; }
    const daftar = ubinAreaKerja(S.baris.map((r) => r.koordinat));
    if (!daftar.length) { status.textContent = "Data daerah belum termuat. Coba lagi sebentar."; return; }
    jalan = true; batal = false;
    tombol.textContent = "Hentikan unduhan";
    navigator.storage?.persist?.().catch(() => {}); // minta peramban tidak menghapus simpanan saat ruang sempit
    let cache, i = 0, siap = 0, gagal = 0, penuh = false;
    try { cache = await caches.open(SIMPANAN_LURING); } catch { status.textContent = "Peramban ini tidak mengizinkan menyimpan citra."; jalan = false; tombol.textContent = "Simpan citra untuk dipakai tanpa internet"; return; }
    const tulis = () => (status.textContent = `Menyimpan citra: ${siap} dari ${daftar.length} ubin (± ${mb(daftar.length * KB_PER_UBIN * 1e3)})${gagal ? `, ${gagal} gagal` : ""}.`);
    const kerja = async () => {
      while (i < daftar.length && !batal && !penuh) {
        const u = daftar[i++];
        try {
          if (!(await cache.match(u))) {
            const res = await fetch(u, { mode: "cors" });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            await cache.put(u, res);
          }
          siap++;
        } catch (e) {
          gagal++;
          if (e?.name === "QuotaExceededError") penuh = true;
        }
        tulis();
      }
    };
    tulis();
    await Promise.all([kerja(), kerja(), kerja(), kerja()]); // 4 sekaligus: cukup cepat tanpa membebani penyedia
    const pakai = (await navigator.storage?.estimate?.().catch(() => null))?.usage;
    status.textContent = penuh ? `Ruang simpan ponsel penuh setelah ${siap} ubin. Kosongkan ruang lalu tekan lagi untuk melanjutkan.`
      : batal ? `Dihentikan: ${siap} dari ${daftar.length} ubin tersimpan. Tekan lagi untuk melanjutkan.`
      : gagal ? `${siap} dari ${daftar.length} ubin tersimpan, ${gagal} gagal (sinyal?). Tekan lagi untuk mencoba yang gagal.`
      : `Selesai: ${siap} ubin citra tersimpan${pakai ? ` (simpanan situs ± ${mb(pakai)})` : ""}. Saat tanpa internet, pilih peta dasar Satelit.`;
    jalan = false;
    tombol.textContent = "Simpan citra untuk dipakai tanpa internet";
  });
})();

window.addEventListener("hashchange", () => { const h = decodeURIComponent(location.hash.slice(1)); if (h && h !== S.dipilih && !bukaMedsos(h)) pilih(h, true); });

mulai();
