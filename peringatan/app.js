// Halaman peringatan dini dan kebutuhan bantuan. Tanpa build; data dibaca dari ../data/.
import { KATEGORI, STATUS, kelompokkan } from "../lib/kebutuhan.mjs";
import { bangunPeringatan } from "../lib/peringatan.mjs";

const WARNA = { awas: "#c8102e", siaga: "#f97316", waspada: "#fbbf24", normal: "#10b981", tidak_tersedia: "#9ca3af" };
const LABEL_TINGKAT = { awas: "Awas", siaga: "Siaga", waspada: "Waspada", normal: "Normal", tidak_tersedia: "Belum tersedia" };
const LABEL_AKSES = { terputus: "Akses terputus", terbatas: "Akses terbatas", pulih: "Akses pulih", belum_diketahui: "Status akses belum diketahui" };
const LABEL_RISIKO = { banjir: "Banjir", banjir_bandang: "Banjir bandang", tanah_longsor: "Tanah longsor" };

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const fmt = new Intl.NumberFormat("id-ID");
const tgl = (iso) => (iso ? new Date(iso).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "medium", timeStyle: "short" }) + " WIB" : "—");

async function ambil(url, cadangan) {
  const r = await fetch(url, { cache: "no-store" });
  if (r.status === 404 && cadangan !== undefined) return cadangan;
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
  return r.json();
}

function risikoHtml(r) {
  if (!r) return "";
  const baris = Object.entries(LABEL_RISIKO)
    .filter(([k]) => r[k])
    .map(([k, l]) => `<li>${l}: ${fmt.format(r[k].luas_risiko_ha)} ha kelas sedang–tinggi (peringkat ${r[k].peringkat} dari ${r[k].dari} kab/kota)</li>`);
  return baris.length ? `<h3>Risiko kabupaten (InaRISK)</h3><ul>${baris.join("")}</ul>` : "";
}

function kebutuhanHtml(daftar) {
  if (!daftar?.length) return `<h3>Kebutuhan bantuan</h3><p class="kosong">Belum ada kebutuhan yang dilaporkan sumber.</p>`;
  const li = daftar.map((k) => {
    const jml = k.jumlah ? `<br>Angka menurut sumber: <strong>${fmt.format(k.jumlah.nilai)} ${esc(k.jumlah.satuan)}</strong>` : "";
    const src = k.sumber.map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.nama)}</a> (${esc(s.tanggal_terbit)})`).join(", ");
    return `<li><span class="kat">${esc(KATEGORI[k.kategori])}</span> · <span class="st-${esc(k.status)}">${esc(STATUS[k.status])}</span><br>${esc(k.uraian)}${jml}<br><span class="sumber">Sumber: ${src}</span></li>`;
  });
  return `<h3>Kebutuhan bantuan</h3><ul class="kebutuhan">${li.join("")}</ul>`;
}

function kartu(x, { judul, sub, kebutuhan }) {
  const alasan = x.alasan?.length ? `<ul>${x.alasan.map((a) => `<li>${esc(a)}</li>`).join("")}</ul>` : `<p class="kosong">Tidak ada tanda hujan sedang atau lebat dalam 72 jam prakiraan.</p>`;
  return `<article class="kartu t-${x.tingkat}" id="k-${esc(x.id)}">
    <h2><span class="lencana ${x.tingkat}">${LABEL_TINGKAT[x.tingkat]}</span>${esc(judul)}</h2>
    ${sub ? `<div>${sub}</div>` : ""}
    <h3>Peringatan dini</h3>${alasan}
    ${x.risiko_kabupaten ? risikoHtml(x.risiko_kabupaten) : ""}
    ${kebutuhanHtml(kebutuhan)}
  </article>`;
}

function render(state) {
  const { peringatan, grup, filterKab } = state;
  const kabs = peringatan.per_kabupaten.filter((k) => !filterKab || k.id === filterKab);
  const html = [];
  for (const k of kabs) {
    const sub = `${k.jumlah_area} daerah tercatat, ${k.jumlah_area_terputus} terputus. Prakiraan dari desa perwakilan ${esc(k.adm4_prakiraan)}.`;
    html.push(kartu(k, { judul: k.nama, sub, kebutuhan: grup[`kabupaten:${k.id}`] }));
    const area = peringatan.per_area.filter((a) => a.kabupaten === k.id);
    for (const a of area) {
      const sub2 = `${LABEL_AKSES[a.status_akses] ?? esc(a.status_akses)}. Prakiraan dari ${a.prakiraan_dari === "area" ? "kode desa ini" : "desa perwakilan kabupaten"}.`;
      html.push(kartu({ ...a, risiko_kabupaten: null }, { judul: a.nama, sub: sub2, kebutuhan: grup[`area:${a.id}`] }));
    }
    // Kebutuhan untuk area yang belum ada di data daerah terisolasi.
    const idArea = new Set(area.map((a) => a.id));
    const yatim = Object.entries(grup).filter(([kunci, d]) => kunci.startsWith("area:") && !idArea.has(kunci.slice(5)) && d[0].target.kabupaten === k.id);
    for (const [kunci, d] of yatim) {
      html.push(kartu({ id: kunci, tingkat: k.tingkat, alasan: k.alasan }, { judul: kunci.slice(5).split("/").pop().replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()), sub: "Belum ada di data daerah terisolasi; peringatan memakai tingkat kabupaten.", kebutuhan: d }));
    }
  }
  document.getElementById("daftar").innerHTML = html.join("") || `<p class="kosong">Tidak ada data untuk pilihan ini.</p>`;
}

function pasangPeta(state, areas) {
  const peta = new maplibregl.Map({
    container: "peta",
    style: {
      version: 8,
      glyphs: "https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf",
      sources: { osm: { type: "raster", tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"], tileSize: 256, attribution: "© OpenStreetMap" } },
      layers: [{ id: "osm", type: "raster", source: "osm" }],
    },
    center: [97.0, 4.2],
    zoom: 7.4,
  });
  peta.addControl(new maplibregl.NavigationControl(), "top-left");
  const tingkatArea = new Map(state.peringatan.per_area.map((a) => [a.id, a.tingkat]));
  const kabFc = {
    type: "FeatureCollection",
    features: state.peringatan.per_kabupaten.map((k) => ({ type: "Feature", geometry: { type: "Point", coordinates: [k.lng, k.lat] }, properties: { id: k.id, nama: k.nama, tingkat: k.tingkat } })),
  };
  const areaFc = {
    type: "FeatureCollection",
    features: (areas.features ?? []).filter((f) => f.geometry).map((f) => ({ ...f, properties: { ...f.properties, tingkat: tingkatArea.get(f.properties.id) ?? "tidak_tersedia" } })),
  };
  const warna = ["match", ["get", "tingkat"], ...Object.entries(WARNA).flat(), "#9ca3af"];
  peta.on("load", () => {
    peta.addSource("kab", { type: "geojson", data: kabFc });
    peta.addSource("area", { type: "geojson", data: areaFc });
    peta.addLayer({ id: "kab", type: "circle", source: "kab", paint: { "circle-radius": 14, "circle-color": warna, "circle-opacity": 0.35, "circle-stroke-color": warna, "circle-stroke-width": 2 } });
    peta.addLayer({ id: "kab-label", type: "symbol", source: "kab", layout: { "text-field": ["get", "nama"], "text-font": ["Open Sans Semibold"], "text-size": 12, "text-offset": [0, 1.6] }, paint: { "text-halo-color": "#fff", "text-halo-width": 1.5 } });
    peta.addLayer({ id: "area", type: "circle", source: "area", paint: { "circle-radius": 6, "circle-color": warna, "circle-stroke-color": "#111", "circle-stroke-width": 1 } });
    for (const lapis of ["kab", "area"]) {
      peta.on("click", lapis, (e) => {
        const id = e.features[0].properties.id;
        document.getElementById(`k-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
      peta.on("mouseenter", lapis, () => (peta.getCanvas().style.cursor = "pointer"));
      peta.on("mouseleave", lapis, () => (peta.getCanvas().style.cursor = ""));
    }
  });
}

async function mulai() {
  const status = document.getElementById("status-data");
  try {
    const [kebutuhan, areas, kabupaten, risiko, prakiraan] = await Promise.all([
      ambil("../data/kebutuhan-bantuan.json"),
      ambil("../data/daerah-terisolasi.geojson", { type: "FeatureCollection", features: [] }),
      ambil("../data/rujukan/kabupaten.json"),
      ambil("../data/rujukan/risiko-inarisk.json"),
      ambil("../data/peringatan/prakiraan-bmkg.json", { metadata: null, hasil: {} }),
    ]);
    const { perArea, perKabupaten } = bangunPeringatan({ areas, kabupaten, risiko, hasilPrakiraan: prakiraan.hasil });
    const peringatan = { per_area: perArea, per_kabupaten: perKabupaten };
    const state = { peringatan, grup: kelompokkan(kebutuhan), filterKab: "" };
    const diambil = prakiraan.metadata?.diambil_pada;
    const adaOk = perKabupaten.some((k) => k.status_cuaca === "ok");
    status.textContent = diambil
      ? `Prakiraan BMKG diambil ${tgl(diambil)} (${prakiraan.metadata.berhasil}/${prakiraan.metadata.total} wilayah berhasil). Kebutuhan diperbarui ${tgl(kebutuhan.metadata.diperbarui)}.`
      : `Prakiraan BMKG belum diambil, jadi tingkat peringatan belum tersedia. Kebutuhan diperbarui ${tgl(kebutuhan.metadata.diperbarui)}.`;
    if (!adaOk) status.classList.add("galat");
    const sel = document.getElementById("pilih-kab");
    for (const k of peringatan.per_kabupaten) sel.add(new Option(k.nama, k.id));
    sel.addEventListener("change", () => { state.filterKab = sel.value; render(state); });
    render(state);
    if (window.maplibregl) pasangPeta(state, areas);
    else document.getElementById("peta").innerHTML = `<p class="kosong" style="padding:1rem">Peta tidak dapat dimuat (MapLibre gagal diunduh). Daftar di samping tetap berlaku.</p>`;
  } catch (e) {
    status.textContent = `Data gagal dimuat: ${e.message}`;
    status.classList.add("galat");
  }
}
mulai();
