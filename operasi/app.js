// Peta operasi: halaman pertama situs. Tanpa build; data dibaca dari ./data/.
// Ringan untuk ponsel murah: Leaflet (tanpa WebGL), renderer canvas, peta dasar bisa dimatikan,
// dan service worker menyimpan halaman serta data terakhir untuk sinyal lemah.
import { bangunPeringatan } from "../lib/peringatan.mjs";
import { KATEGORI, STATUS as STATUS_KEBUTUHAN } from "../lib/kebutuhan.mjs";
import { AKSES, TINGKAT, svgDaerah, svgFasilitas, svgLaporan } from "./tanda.mjs";
import { gabungkanArea, bandingkanPrioritas, URUT_TINGKAT, alasanPrioritas, ringkas, KATEGORI_LAPORAN, VERIFIKASI } from "../lib/operasi.mjs";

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
  bangunan: { url: "./data/bangunan-publik.geojson" },
  penduduk: { url: "./data/penduduk-terisolasi.json" },
  laporan: { url: "./data/laporan-warga.geojson" },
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
  terlihat: { desa: true, ruas: true, kabupaten: true, bangunan: true, laporan: true, dugaan: false },
  dipilih: null,
};

// ---------- peta ----------
const peta = L.map("peta", { preferCanvas: true, zoomControl: false, attributionControl: true }).setView([4.2, 97.2], 8);
L.control.zoom({ position: "topright" }).addTo(peta);
L.control.scale({ imperial: false, position: "bottomright" }).addTo(peta);
const renderer = L.canvas({ padding: 0.3 });
// Fasilitas umum di bawah tanda desa/jalan agar tidak menutupi nama tempat.
peta.createPane("fasilitas").style.zIndex = 590;
const DASAR = {
  osm: () => L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }),
  satelit: () => L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", { maxZoom: 18, attribution: "Citra © Esri, Maxar, Earthstar Geographics" }),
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
  kabupaten: L.layerGroup(),
  dugaan: L.layerGroup(),
  bangunan: L.layerGroup(),
  ruas: L.layerGroup(),
  desa: L.layerGroup(),
  laporan: L.layerGroup(),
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
  tandaiDipilih();
  aturNama();
}

function tandaiDipilih() {
  for (const [id, m] of penanda) {
    const dipilih = id === S.dipilih;
    m.getElement()?.classList.toggle("dipilih", dipilih);
    m.setZIndexOffset(dipilih ? 2000 : 0);
  }
}

function gambarKabupaten() {
  grup.kabupaten.clearLayers();
  for (const k of S.kabupaten) {
    if (k.lat == null || k.lng == null) continue;
    const t = TINGKAT[k.tingkat] ?? TINGKAT.tidak_tersedia;
    L.marker([k.lat, k.lng], {
      icon: L.divIcon({ className: "label-kab", html: `<span style="border-color:${t.warna}">${esc(k.nama)} <small>hujan: ${esc(t.label.toLowerCase())}</small></span>`, iconSize: null }),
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
  for (const f of S.data.laporan?.features ?? []) {
    const c = f.geometry?.coordinates;
    if (!Array.isArray(c)) continue;
    const p = f.properties ?? {};
    if (p.status_verifikasi === "ditolak") continue;
    const ok = p.status_verifikasi === "terverifikasi";
    L.marker([c[1], c[0]], {
      icon: L.divIcon({ className: "tanda tanda-laporan", html: svgLaporan(ok), iconSize: [26, 26], iconAnchor: [8, 24] }),
      title: `Laporan warga: ${KATEGORI_LAPORAN[p.kategori] ?? p.kategori ?? ""}`,
      zIndexOffset: 500,
    })
      .bindPopup(laporanHtml(p))
      .addTo(grup.laporan);
  }
  grup.dugaan.clearLayers();
  for (const d of S.data.jaringan?.desa_osm_dugaan_terputus ?? []) {
    if (d.lat == null || d.lng == null) continue;
    L.circleMarker([d.lat, d.lng], { renderer, radius: 5, color: "#c8102e", weight: 1.5, dashArray: "2 2", fillOpacity: 0 })
      .bindTooltip(`${esc(d.nama)}: dugaan terputus menurut model, perlu dicek`)
      .addTo(grup.dugaan);
  }
}

function laporanHtml(p) {
  const foto = (p.foto ?? []).map(amanUrl).filter(Boolean);
  return `<div class="laporan"><strong>${esc(KATEGORI_LAPORAN[p.kategori] ?? p.kategori)}</strong>
    <span class="lencana ${p.status_verifikasi === "terverifikasi" ? "ok" : "belum"}">${esc(VERIFIKASI[p.status_verifikasi] ?? "Belum diverifikasi")}</span>
    <p>${esc(p.uraian)}</p>
    <div class="kecil">Kejadian ${esc(tglJam(p.waktu_kejadian))} · dilaporkan ${esc(tglJam(p.waktu_lapor))} · ${esc(p.sumber?.nama ?? "")}</div>
    ${foto.length ? `<div class="kecil">${foto.map((u, i) => `<a href="${esc(u)}" target="_blank" rel="noopener">Foto ${i + 1}</a>`).join(" · ")}</div>` : ""}</div>`;
}

function terapkanTerlihat() {
  for (const [k, g] of Object.entries(grup)) {
    if (S.terlihat[k] && !peta.hasLayer(g)) g.addTo(peta);
    if (!S.terlihat[k] && peta.hasLayer(g)) peta.removeLayer(g);
  }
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
  if (peta.getZoom() < 11) return;
  const terpakai = [];
  const urut = S.dipilih ? [S.dipilih, ...S.baris.map((r) => r.id).filter((id) => id !== S.dipilih)] : S.baris.map((r) => r.id);
  for (const id of urut) {
    const el = penanda.get(id)?.getElement()?.querySelector(".nama-tanda");
    if (!el) continue;
    el.classList.remove("bertumpuk");
    const k = el.getBoundingClientRect();
    if (!k.width) continue;
    const tabrak = terpakai.some((t) => k.left < t.right + 2 && k.right > t.left - 2 && k.top < t.bottom && k.bottom > t.top);
    if (tabrak) el.classList.add("bertumpuk");
    else terpakai.push(k);
  }
}
peta.on("zoomend", kelasZoom);
peta.on("zoomend", aturNama);
kelasZoom();

// ---------- panel ----------
function bukaTab(nama) {
  document.querySelectorAll(".tab [role=tab]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === nama)));
  for (const t of ["prioritas", "lapisan", "detail"]) $(`tab-${t}`).hidden = t !== nama;
}

function setPanel(buka, setengah = false) {
  const p = $("panel");
  p.classList.toggle("ciut", !buka);
  p.classList.toggle("setengah", buka && setengah);
  document.body.classList.toggle("panel-buka", buka);
  $("pegangan").setAttribute("aria-expanded", String(buka));
  $("pegangan-teks").textContent = buka ? "Tutup daftar" : "Lihat daftar desa";
}

function tersaring() {
  const kab = $("f-kab").value, akses = $("f-akses").value, q = $("f-cari").value.trim().toLowerCase();
  return S.baris.filter((r) =>
    (!kab || r.kabupaten_slug === kab) && (!akses || r.status_akses === akses) &&
    (!q || `${r.nama} ${r.kecamatan ?? ""} ${r.kabupaten ?? ""}`.toLowerCase().includes(q)));
}

function lencanaAkses(s) {
  const a = AKSES[s] ?? AKSES.belum_diketahui;
  return `<span class="lencana" style="background:${a.warna};color:${a.isi}">Jalan: ${esc(a.label.toLowerCase())}</span>`;
}
function lencanaTingkat(t) {
  const x = TINGKAT[t] ?? TINGKAT.tidak_tersedia;
  const teks = t === "tidak_tersedia" || !TINGKAT[t] ? x.label : `Cuaca: ${x.label.toLowerCase()}`;
  return `<span class="lencana" style="background:${x.warna};color:${x.isi}">${esc(teks)}</span>`;
}

function renderAngka() {
  const r = ringkas(S.baris);
  const kotak = [
    [r.terputus, "tempat terputus", "#c8102e"],
    [r.terbatas, "jalan terbatas", "#8a6100"],
    [r.peringatan_tersedia ? r.awas_siaga : "—", r.peringatan_tersedia ? "daerah siaga atau awas hujan" : "prakiraan hujan belum ada", "#7f1d1d"],
    [r.mendesak, "butuh bantuan segera", "#1a2230"],
    [r.jiwa == null ? "—" : angka.format(r.jiwa), r.jiwa == null ? "warga: belum ada data" : `warga di ${r.jiwa_dari_area} desa`, "#1d4e9e"],
  ];
  $("angka").innerHTML = kotak.map(([n, l, w]) => `<li><strong style="color:${w}">${esc(n)}</strong><span>${esc(l)}</span></li>`).join("");
}

function renderKabupaten() {
  const kab = $("f-kab").value;
  $("kabupaten").innerHTML = S.kabupaten
    .filter((k) => !kab || k.id === kab)
    .map((k) => {
      const kb = S.kebutuhanKab.get(k.id) ?? [];
      const md = kb.filter((x) => x.status === "mendesak").length;
      return `<button type="button" class="kartu-kab" data-kab="${esc(k.id)}">
        <span class="nama">${esc(k.nama)}</span> ${lencanaTingkat(k.tingkat)}
        <span class="kecil">${k.jumlah_area} tercatat, ${k.jumlah_area_terputus} terputus${kb.length ? ` · ${kb.length} kebutuhan tingkat kabupaten${md ? ` (${md} mendesak)` : ""}` : ""}</span>
      </button>`;
    }).join("");
  $("kabupaten").querySelectorAll("[data-kab]").forEach((b) => b.addEventListener("click", () => pilihKabupaten(b.dataset.kab)));
}

function renderDaftar() {
  const baris = tersaring();
  $("daftar").innerHTML = baris.length
    ? baris.map((r, i) => {
        const why = alasanPrioritas(r);
        return `<li><button type="button" data-id="${esc(r.id)}" class="${S.dipilih === r.id ? "aktif" : ""}">
          <span class="ikon">${htmlTandaDaerah(r, 0.72)}</span>
          <span class="isi"><span class="nama"><span class="no">${i + 1}.</span> ${esc(r.nama)}</span>
          <span class="kecil">${esc(JENIS[r.jenis] ?? r.jenis)} · ${esc(r.kecamatan ?? "")}, ${esc(r.kabupaten ?? "")}</span>
          <span class="lencana-baris">${lencanaAkses(r.status_akses)} ${lencanaTingkat(r.peringatan.tingkat)}</span>
          ${why.length ? `<span class="kecil alasan">${esc(why.join(" · "))}</span>` : ""}</span>
        </button></li>`;
      }).join("")
    : `<li class="kosong">Tidak ada daerah yang cocok dengan saringan.</li>`;
  $("daftar").querySelectorAll("[data-id]").forEach((b) => b.addEventListener("click", () => pilih(b.dataset.id, true)));
}

/** Legenda selalu tampil di atas peta: bentuk = jenis tempat, warna = keadaan. */
function renderLegenda() {
  const cuaca = S.warna === "peringatan";
  const daftar = cuaca ? TINGKAT : AKSES;
  const contoh = (jenis, kunci) => {
    const x = daftar[kunci];
    return svgDaerah({ jenis, akses: cuaca ? null : kunci, warna: x.warna, isi: x.isi, ukuran: 0.72 });
  };
  const netral = { warna: "#3f4a5c", isi: "#fff", akses: null, ukuran: 0.72 };
  const jmlBangunan = S.data.bangunan?.features?.length ?? 0;
  $("arti-isi").innerHTML = `
    <h2>Bentuk tanda</h2>
    <ul class="arti-bentuk">
      <li>${svgDaerah({ jenis: "desa", ...netral })}<span><strong>Desa</strong> yang terisolasi</span></li>
      <li>${svgDaerah({ jenis: "jembatan", ...netral })}<span><strong>Jalan atau jembatan</strong> yang rusak</span></li>
      <li>${svgFasilitas("sekolah", 0.8)}${svgFasilitas("masjid", 0.8)}${svgFasilitas("puskesmas", 0.8)}<span><strong>Sekolah, masjid, puskesmas</strong>${jmlBangunan ? ` <span class="kecil">(perbesar peta)</span>` : ""}</span></li>
      ${S.data.laporan?.features?.length ? `<li>${svgLaporan(true, 0.75)}<span><strong>Laporan warga</strong></span></li>` : ""}
    </ul>
    <h2>${cuaca ? "Warna = peringatan hujan" : "Warna = keadaan jalan"}</h2>
    <ul class="arti-warna">
      ${Object.entries(daftar).map(([k, x]) => `<li>${contoh("desa", k)}<span><strong>${esc(x.label)}</strong> <span class="kecil">${esc(x.arti)}</span></span></li>`).join("")}
    </ul>
    <p class="kecil">${cuaca ? "Ganti ke keadaan jalan" : "Ganti ke peringatan hujan"} di tab <button type="button" class="tautan" data-ke-lapisan>Lapisan</button>.</p>`;
  $("arti-isi").querySelector("[data-ke-lapisan]").addEventListener("click", () => { bukaTab("lapisan"); setPanel(true); });
}

function renderLapisan() {
  const sb = S.statusBerkas;
  const ket = (nama, n) => (sb[nama] === "belum_ada" ? "belum tersedia" : sb[nama] === "gagal" ? "gagal dimuat" : `${angka.format(n)}`);
  const item = [
    ["desa", "Desa terisolasi", ket("areas", S.baris.filter((r) => r.jenis === "desa").length)],
    ["ruas", "Ruas jalan dan jembatan putus", ket("areas", S.baris.filter((r) => r.jenis !== "desa").length)],
    ["kabupaten", "Peringatan dini per kabupaten", ket("prakiraan", S.kabupaten.length)],
    ["bangunan", "Bangunan publik", ket("bangunan", S.data.bangunan?.features?.length ?? 0)],
    ["laporan", "Laporan warga (The Drying Memories)", ket("laporan", S.data.laporan?.features?.length ?? 0)],
    ["dugaan", "Desa dugaan terputus menurut model jalan", ket("jaringan", S.data.jaringan?.desa_osm_dugaan_terputus?.length ?? 0)],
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
    ["Risiko InaRISK", d.risiko?.metadata?.snapshot, "potensi model BNPB, bukan dampak kejadian", "risiko"],
  ];
  $("sumber-data").innerHTML = baris.map(([n, t, k, f]) => {
    const st = sb[f] === "belum_ada" ? "belum tersedia" : sb[f] === "gagal" ? "gagal dimuat" : sb[f] === "simpanan" ? `${tglJam(t)} (tersimpan, luring)` : tglJam(t);
    return `<li><strong>${esc(n)}</strong>: ${esc(st)}${k ? `<br><span class="kecil">${esc(k)}</span>` : ""}</li>`;
  }).join("");
}

function detailArea(r) {
  const w = r.peringatan;
  const kb = r.kebutuhan;
  const j = r.jaringan;
  const pd = r.penduduk;
  return `<button type="button" class="kembali" data-kembali>← Kembali ke daftar</button>
  <h2>${esc(r.nama)}</h2>
  <p class="kecil">${esc(JENIS[r.jenis] ?? r.jenis)} · Kec. ${esc(r.kecamatan ?? "—")}, ${esc(r.kabupaten ?? "—")}${r.presisi_lokasi === "perkiraan" ? " · lokasi perkiraan" : ""}</p>
  <p>${lencanaAkses(r.status_akses)} ${lencanaTingkat(w.tingkat)}</p>
  ${r.keterangan ? `<p>${esc(r.keterangan)}</p>` : ""}
  <p class="kecil">Kejadian ${esc(tgl(r.tanggal_kejadian))} · data diperbarui ${esc(tglJam(r.diperbarui))}</p>

  <h3>Peringatan hujan</h3>
  ${w.alasan.length ? `<ul>${w.alasan.map((a) => `<li>${esc(a)}</li>`).join("")}</ul>` : `<p class="kosong">Tidak ada tanda hujan sedang atau lebat dalam 72 jam prakiraan.</p>`}
  ${w.prakiraan_dari === "kabupaten" ? `<p class="kecil">Prakiraan memakai desa perwakilan kabupaten.</p>` : ""}

  <h3>Warga</h3>
  ${pd && typeof pd.jiwa === "number"
    ? `<p><strong>${angka.format(pd.jiwa)} jiwa</strong>${pd.kk != null ? `, ${angka.format(pd.kk)} KK` : ""} <span class="kecil">(${esc(pd.metode ?? "")}${pd.tahun_data ? `, data ${esc(pd.tahun_data)}` : ""})</span></p>${pd.keterangan ? `<p class="kecil">${esc(pd.keterangan)}</p>` : ""}${sumberHtml(pd.sumber)}`
    : `<p class="kosong">Belum ada data jumlah penduduk untuk daerah ini.</p>`}

  <h3>Bangunan publik</h3>
  ${r.bangunan_publik.length
    ? `<ul>${r.bangunan_publik.map((b) => `<li>${esc(b.nama ?? "Tanpa nama")} <span class="kecil">(${esc(JENIS_BANGUNAN[b.jenis] ?? b.jenis ?? "")})</span></li>`).join("")}</ul>`
    : `<p class="kosong">${S.statusBerkas.bangunan === "ok" || S.statusBerkas.bangunan === "simpanan" ? "Tidak ada bangunan publik tercatat." : "Data bangunan publik belum tersedia."}</p>`}

  <h3>Kebutuhan bantuan</h3>
  ${kb.length
    ? `<ul class="kebutuhan">${kb.map((k) => `<li><span class="kat">${esc(KATEGORI[k.kategori] ?? k.kategori)}</span> · <span class="st-${esc(k.status)}">${esc(STATUS_KEBUTUHAN[k.status] ?? k.status)}</span><br>${esc(k.uraian)}${k.jumlah ? `<br>Menurut sumber: <strong>${angka.format(k.jumlah.nilai)} ${esc(k.jumlah.satuan)}</strong>` : ""}${sumberHtml(k.sumber)}</li>`).join("")}</ul>`
    : `<p class="kosong">Belum ada kebutuhan yang dilaporkan sumber untuk daerah ini. Lihat juga kebutuhan tingkat kabupaten.</p>`}

  <h3>Akses jalan (model)</h3>
  ${j
    ? `<p>${esc(PENILAIAN_JARINGAN[j.penilaian] ?? j.penilaian)}</p>
       ${j.normal?.km != null ? `<p class="kecil">Jarak dari ibu kota kabupaten: normal ${esc(j.normal.km)} km${j.setelah_putus?.km != null ? `, setelah ruas putus ${esc(j.setelah_putus.km)} km` : ""}.</p>` : ""}
       ${r.ruas_pembuka.length ? `<p>Kembali terjangkau bila ruas ini dibuka: ${r.ruas_pembuka.map((x) => `<button type="button" class="tautan" data-ke="${esc(x.id)}">${esc(x.nama)}</button>`).join(", ")}</p>` : ""}`
    : `<p class="kosong">${S.statusBerkas.jaringan === "ok" ? "Daerah ini tidak masuk analisis jaringan." : "Analisis jaringan jalan belum tersedia."}</p>`}

  ${r.laporan_warga.length ? `<h3>Laporan warga</h3>${r.laporan_warga.map(laporanHtml).join("")}` : ""}

  <h3>Sumber</h3>${sumberHtml(r.sumber)}`;
}

function pilih(id, terbang) {
  const r = S.baris.find((x) => x.id === id);
  if (!r) return;
  S.dipilih = id;
  const el = $("tab-detail");
  el.innerHTML = detailArea(r);
  el.querySelector("[data-kembali]")?.addEventListener("click", () => bukaTab("prioritas"));
  el.querySelectorAll("[data-ke]").forEach((b) => b.addEventListener("click", () => pilih(b.dataset.ke, true)));
  document.querySelector('[data-tab="detail"]').disabled = false;
  bukaTab("detail");
  setPanel(true, true);
  $("panel-isi").scrollTop = 0;
  tandaiDipilih();
  requestAnimationFrame(aturNama);
  const m = penanda.get(id);
  if (m) {
    fokus(m.getLatLng(), terbang ? Math.max(peta.getZoom(), 11) : peta.getZoom());
  }
  renderDaftar();
  try { history.replaceState(null, "", `#${encodeURIComponent(id)}`); } catch {}
}

function pilihKabupaten(slug) {
  const k = S.kabupaten.find((x) => x.id === slug);
  if (!k) return;
  const kb = S.kebutuhanKab.get(slug) ?? [];
  const area = S.baris.filter((r) => r.kabupaten_slug === slug);
  const risiko = k.risiko_kabupaten;
  const el = $("tab-detail");
  el.innerHTML = `<button type="button" class="kembali" data-kembali>← Kembali ke daftar</button>
    <h2>Kabupaten ${esc(k.nama)}</h2>
    <p>${lencanaTingkat(k.tingkat)}</p>
    <p class="kecil">${area.length} daerah tercatat, ${area.filter((r) => r.status_akses === "terputus").length} terputus. Prakiraan dari desa perwakilan ${esc(k.adm4_prakiraan ?? "—")}.</p>
    <h3>Peringatan hujan</h3>
    ${k.alasan?.length ? `<ul>${k.alasan.map((a) => `<li>${esc(a)}</li>`).join("")}</ul>` : `<p class="kosong">Tidak ada tanda hujan sedang atau lebat dalam 72 jam prakiraan.</p>`}
    <h3>Kebutuhan tingkat kabupaten</h3>
    ${kb.length
      ? `<ul class="kebutuhan">${kb.map((x) => `<li><span class="kat">${esc(KATEGORI[x.kategori] ?? x.kategori)}</span> · <span class="st-${esc(x.status)}">${esc(STATUS_KEBUTUHAN[x.status] ?? x.status)}</span><br>${esc(x.uraian)}${x.jumlah ? `<br>Menurut sumber: <strong>${angka.format(x.jumlah.nilai)} ${esc(x.jumlah.satuan)}</strong>` : ""}${sumberHtml(x.sumber)}</li>`).join("")}</ul>`
      : `<p class="kosong">Belum ada kebutuhan tingkat kabupaten dari sumber.</p>`}
    ${risiko ? `<h3>Risiko wilayah (InaRISK, potensi model)</h3><ul>${["banjir", "banjir_bandang", "tanah_longsor"].filter((j) => risiko[j]).map((j) => `<li>${esc(j.replace("_", " "))}: ${angka.format(risiko[j].luas_risiko_ha)} ha kelas sedang–tinggi (peringkat ${risiko[j].peringkat} dari ${risiko[j].dari})</li>`).join("")}</ul>` : ""}`;
  el.querySelector("[data-kembali]")?.addEventListener("click", () => bukaTab("prioritas"));
  document.querySelector('[data-tab="detail"]').disabled = false;
  bukaTab("detail");
  setPanel(true, true);
  $("panel-isi").scrollTop = 0;
  if (k.lat != null) fokus(L.latLng(k.lat, k.lng), Math.max(peta.getZoom(), 9));
}

function renderSemua() {
  renderAngka();
  renderKabupaten();
  renderDaftar();
  renderLegenda();
  renderLapisan();
  renderSumberData();
}

// ---------- mulai ----------
async function mulai() {
  setDasar(dasarAwal());
  terapkanTerlihat();

  const nama = Object.keys(BERKAS);
  let hasil;
  try {
    hasil = await Promise.all(nama.map(ambil));
  } catch (e) {
    $("status-data").textContent = `Data gagal dimuat (${e.message}). Periksa sinyal lalu muat ulang halaman.`;
    $("status-data").classList.add("galat");
    return;
  }
  nama.forEach((n, i) => {
    S.data[n] = hasil[i].data;
    S.statusBerkas[n] = hasil[i].status;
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
  }).sort(bandingkanPrioritas);
  S.kebutuhanKab = new Map();
  for (const k of S.data.kebutuhan?.kebutuhan ?? []) {
    if (k.target?.tingkat !== "kabupaten") continue;
    if (!S.kebutuhanKab.has(k.target.id)) S.kebutuhanKab.set(k.target.id, []);
    S.kebutuhanKab.get(k.target.id).push(k);
  }

  for (const k of S.kabupaten) $("f-kab").add(new Option(k.nama, k.id));

  const luring = Object.values(S.statusBerkas).includes("simpanan");
  const diperbarui = S.data.areas?.metadata?.diperbarui;
  const bmkg = S.data.prakiraan?.metadata?.diambil_pada;
  $("status-data").innerHTML = `${luring ? '<strong class="luring">Luring: menampilkan data tersimpan.</strong> ' : ""}Daerah diperbarui ${esc(tglJam(diperbarui))} · BMKG ${esc(bmkg ? tglJam(bmkg) : "belum diambil")}`;

  gambarArea();
  gambarKabupaten();
  gambarTambahan();
  renderSemua();

  const titik = S.baris.map((r) => [r.koordinat[1], r.koordinat[0]]);
  if (titik.length) {
    const lebar = window.innerWidth >= 800;
    peta.fitBounds(titik, { paddingTopLeft: lebar ? [430, 30] : [20, 90], paddingBottomRight: lebar ? [30, 30] : [20, 190], maxZoom: 10 });
  }

  const hash = decodeURIComponent(location.hash.slice(1));
  if (hash) pilih(hash, true);
}

// ---------- kejadian ----------
function setArti(buka) {
  $("arti").classList.toggle("tutup", !buka);
  $("arti-tombol").setAttribute("aria-expanded", String(buka));
  try { localStorage.setItem("operasi.arti", buka ? "buka" : "tutup"); } catch {}
}
$("arti-tombol").addEventListener("click", () => setArti($("arti").classList.contains("tutup")));
(() => {
  let simpan = null;
  try { simpan = localStorage.getItem("operasi.arti"); } catch {}
  // Layar lebar: terbuka. Ponsel: tertutup agar tidak menutupi titik; tombolnya tetap terlihat.
  setArti(simpan ? simpan === "buka" : window.innerWidth >= 800);
})();
document.querySelectorAll(".tab [role=tab]").forEach((b) => b.addEventListener("click", () => { bukaTab(b.dataset.tab); setPanel(true); }));
$("pegangan").addEventListener("click", () => setPanel($("panel").classList.contains("ciut")));
peta.on("click", () => { if (window.innerWidth < 800) setPanel(false); });
["f-kab", "f-akses"].forEach((id) => $(id).addEventListener("change", () => { renderKabupaten(); renderDaftar(); }));
$("f-cari").addEventListener("input", renderDaftar);
document.querySelectorAll('input[name="warna"]').forEach((i) => i.addEventListener("change", () => {
  S.warna = i.value;
  gambarArea();
  renderLegenda();
}));
document.querySelectorAll('input[name="dasar"]').forEach((i) => i.addEventListener("change", () => setDasar(i.value)));

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  navigator.serviceWorker.register("./sw.js").catch(() => {});
}

mulai();
