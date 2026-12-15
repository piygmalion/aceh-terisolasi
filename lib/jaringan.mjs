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
  titik_permukiman_m: 6000, // titik permukiman OSM senama sejauh ini dipakai menggantikan pusat poligon desa
  memutar_rasio: 1.5, // rute dianggap memutar bila jaraknya ≥ 1,5× jarak normal
  memutar_tambah_km: 5, // atau bila ≥ 5 km lebih jauh (dipakai untuk penjelasan per desa)
  sambung_m: 200, // celah topologi OSM antar ujung buntu jalan utama yang disambung
};

const KELAS_UTAMA = new Set(["trunk", "primary", "secondary"]);

/**
 * OSM kadang punya celah kecil (ujung jalan utama tidak tersambung, mis. di jembatan
 * atau batas kabupaten). Sambungkan ujung buntu jalan utama yang berada di komponen
 * berbeda dan berjarak ≤ ambang. Setiap sambungan dicatat dengan kelas "sambungan".
 */
export function sambungCelah(jaringan, maksM = AMBANG.sambung_m) {
  const derajat = new Map(), kelasUjung = new Map();
  for (const r of jaringan.ruas) {
    for (const u of [r.a, r.b]) {
      derajat.set(u, (derajat.get(u) ?? 0) + 1);
      if (KELAS_UTAMA.has(r.kelas)) kelasUjung.set(u, r);
    }
  }
  const par = new Map();
  const cari = (x) => { if (!par.has(x)) par.set(x, x); while (par.get(x) !== x) { par.set(x, par.get(par.get(x))); x = par.get(x); } return x; };
  for (const r of jaringan.ruas) { const a = cari(r.a), b = cari(r.b); if (a !== b) par.set(a, b); }
  const buntu = [...kelasUjung.keys()].filter((u) => derajat.get(u) === 1 && jaringan.simpul[u]);
  const calon = [];
  for (let i = 0; i < buntu.length; i++) {
    for (let k = i + 1; k < buntu.length; k++) {
      const a = buntu[i], b = buntu[k];
      const m = jarakM(jaringan.simpul[a], jaringan.simpul[b]);
      if (m <= maksM && cari(a) !== cari(b)) calon.push([m, a, b]);
    }
  }
  calon.sort((x, y) => x[0] - y[0]);
  const sambungan = [];
  for (const [m, a, b] of calon) {
    if (cari(a) === cari(b)) continue;
    par.set(cari(a), cari(b));
    const ra = kelasUjung.get(a), rb = kelasUjung.get(b);
    sambungan.push({
      id: `sambung:${a}-${b}`, a, b, m: Math.round(m), kelas: "sambungan",
      ...(ra.nama || rb.nama ? { nama: ra.nama ?? rb.nama } : {}),
      g: [jaringan.simpul[a], jaringan.simpul[b]],
    });
  }
  return sambungan;
}

const normNama = (s) => String(s ?? "").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]/g, "");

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

/** Kelas jalan untuk peta dasar darurat; jalan permukiman dilewati agar berkasnya tetap kecil. */
export const KELAS_DARURAT = ["trunk", "primary", "secondary", "tertiary", "unclassified", "track"];

/**
 * Peta dasar darurat: jalan OSM (jalan-osm.json) disambung lagi per way, disederhanakan, dibulatkan
 * 4 desimal (± 11 m), satu MultiLineString per kelas. Tampil di bawah ubin, jadi terlihat saat ubin tidak ada.
 */
export function petaDarurat(jaringan, tolM = 50) {
  const way = new Map();
  for (const r of jaringan?.ruas ?? []) {
    if (!KELAS_DARURAT.includes(r.kelas) || !(r.g?.length >= 2)) continue;
    if (!way.has(r.way)) way.set(r.way, { kelas: r.kelas, potong: [] });
    way.get(r.way).potong.push([Number(String(r.id).split(":")[1]) || 0, r.g]);
  }
  const perKelas = new Map();
  const tambah = (kelas, g) => {
    const h = sederhanakan(g, tolM).map(([x, y]) => [+x.toFixed(4), +y.toFixed(4)]).filter((q, i, a) => !i || q[0] !== a[i - 1][0] || q[1] !== a[i - 1][1]);
    if (h.length < 2) return;
    if (!perKelas.has(kelas)) perKelas.set(kelas, []);
    perKelas.get(kelas).push(h);
  };
  for (const { kelas, potong } of way.values()) {
    potong.sort((a, b) => a[0] - b[0]);
    let g = [];
    for (const [, p] of potong) {
      const ujung = g[g.length - 1];
      // Sambung hanya bila potongan bersambung; kalau tidak, mulai garis baru agar tidak ada lompatan.
      if (ujung && ujung[0] === p[0][0] && ujung[1] === p[0][1]) g.push(...p.slice(1));
      else { if (g.length) tambah(kelas, g); g = p.slice(); }
    }
    if (g.length) tambah(kelas, g);
  }
  return {
    type: "FeatureCollection",
    features: KELAS_DARURAT.filter((k) => perKelas.has(k)).map((kelas) => ({ type: "Feature", properties: { kelas }, geometry: { type: "MultiLineString", coordinates: perKelas.get(kelas) } })),
  };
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
  return { simpul, ruas, pusat, desa_osm, tempat };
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
  const jarak = new Map(), asal = new Map(), lewat = new Map();
  const h = new Heap();
  for (const [s, label] of sumber) { jarak.set(s, 0); asal.set(s, label); h.push([0, s]); }
  while (h.size) {
    const [d, u] = h.pop();
    if (d > jarak.get(u)) continue;
    for (const [v, w, id] of tetangga(u)) {
      const nd = d + w;
      if (nd < (jarak.get(v) ?? Infinity)) { jarak.set(v, nd); asal.set(v, asal.get(u)); lewat.set(v, [u, id]); h.push([nd, v]); }
    }
  }
  return { jarak, asal, lewat };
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
  const [a, b] = [g[best.i - 1], g[best.i]];
  const proyeksi = [bulat(a[0] + best.t * (b[0] - a[0])), bulat(a[1] + best.t * (b[1] - a[1]))];
  return { ruas: best.ruas, jarak_m: Math.round(best.m), fraksi: Math.min(1, (sebelum + best.t * seg) / total), proyeksi };
}

/** Cari tempat OSM bernama `nama` (desa/dusun/kota) yang paling dekat ke titik acuan. */
export function cariTempat(jaringan, nama, acuan) {
  const n = normNama(nama);
  const calon = [...(jaringan.tempat ?? jaringan.desa_osm ?? []), ...(jaringan.pusat ?? [])].filter((t) => normNama(t.nama) === n);
  if (!calon.length) return null;
  return calon.reduce((a, b) => (jarakM(acuan, [a.lng, a.lat]) <= jarakM(acuan, [b.lng, b.lat]) ? a : b));
}

/** Jalur terpendek (daftar id ruas) antara dua titik di graf normal. */
export function jalurAntara(jaringan, adj, titikA, titikB) {
  const tA = tempel(jaringan, "A", titikA), tB = tempel(jaringan, "B", titikB);
  if (!tA || !tB) return null;
  const peta = new Map([["A", tA], ["B", tB]]);
  const h = jangkauan(adj, peta, new Set(), ["A"]);
  if (!h.jarak.has("B")) return null;
  const ruas = [];
  for (let v = "B"; h.lewat.has(v); v = h.lewat.get(v)[0]) {
    const id = h.lewat.get(v)[1];
    if (id && ruas[ruas.length - 1] !== id) ruas.push(id);
  }
  return { ruas: ruas.reverse(), m: h.jarak.get("B") };
}

/**
 * Tentukan ruas OSM yang dipotong untuk satu fitur ruas/jembatan.
 * keyakinan: tinggi (manual atau "antara" dua tempat yang disebut sumber),
 * sedang (jalan nasional / jembatan OSM), rendah (sekadar jalan terdekat).
 * Hanya tinggi dan sedang yang dipakai di skenario utama.
 */
export function cocokkanPotongan(jaringan, fitur, manual, ambang = AMBANG, adj = bangunAdj(jaringan)) {
  const p = fitur.properties;
  const m = manual?.[p.id];
  const titik = fitur.geometry?.coordinates;
  if (m?.antara) {
    const [na, nb] = m.antara;
    const acuan = Array.isArray(titik) ? titik : [0, 0];
    const a = cariTempat(jaringan, na, acuan), b = cariTempat(jaringan, nb, acuan);
    const hilang = [[na, a], [nb, b]].filter(([, t]) => !t).map(([n]) => n);
    if (hilang.length) return { dipotong: false, cara: "antara", keyakinan: "rendah", alasan: `Tempat tidak ada di OSM: ${hilang.join(", ")}` };
    const jalur = jalurAntara(jaringan, adj, [a.lng, a.lat], [b.lng, b.lat]);
    if (!jalur || !jalur.ruas.length) return { dipotong: false, cara: "antara", keyakinan: "rendah", alasan: `Tidak ada jalan OSM antara ${na} dan ${nb}` };
    const dekat = m.dekat ? cariTempat(jaringan, m.dekat, acuan) : null;
    const pusatCari = dekat ? [dekat.lng, dekat.lat] : acuan;
    const set = new Set(jalur.ruas);
    const hit = ruasTerdekat(jaringan, pusatCari, (r) => set.has(r.id));
    return {
      dipotong: true, cara: `antara ${a.nama}–${b.nama}${dekat ? ` dekat ${dekat.nama}` : ""}${m.keyakinan === "sedang" ? " (lokasi dugaan)" : ""}`, keyakinan: m.keyakinan === "sedang" ? "sedang" : "tinggi",
      ruas: [hit.ruas.id], jarak_m: hit.jarak_m, nama_jalan_osm: hit.ruas.nama ?? null, catatan: m.catatan ?? null,
    };
  }
  if (m?.tanpa_osm) {
    return { dipotong: false, cara: "manual", keyakinan: "rendah", alasan: "Jembatan/jalan ini belum ada di OpenStreetMap; penyebab dicatat dari sumber", catatan: m.catatan ?? null, tanpa_osm: true };
  }
  if (m) {
    const ids = new Set(m.ruas ?? []);
    const ways = new Set((m.way ?? []).map(Number));
    const kena = jaringan.ruas.filter((r) => ids.has(r.id) || ways.has(r.way));
    if (kena.length === 0) return { dipotong: false, cara: "manual", keyakinan: "rendah", alasan: "Ruas/way pada potong-manual.json tidak ada di jaringan OSM" };
    const keyakinan = ["tinggi", "sedang"].includes(m.keyakinan) ? m.keyakinan : "tinggi";
    return { dipotong: true, cara: keyakinan === "tinggi" ? "manual" : "manual (lokasi dugaan)", keyakinan, ruas: kena.map((r) => r.id), catatan: m.catatan ?? null };
  }
  if (!Array.isArray(titik)) return { dipotong: false, cara: "otomatis", keyakinan: "rendah", alasan: "Fitur tanpa koordinat" };
  const nama = `${p.nama ?? ""} ${p.id}`.toLowerCase();
  const urutan = [];
  if (/jalan[ -]nasional/.test(nama)) urutan.push(["jalan nasional terdekat", "sedang", (r) => KELAS_NASIONAL.has(r.kelas)]);
  if (p.jenis === "jembatan") urutan.push(["jembatan OSM terdekat", "sedang", (r) => r.jembatan === true]);
  urutan.push(["jalan terdekat", "rendah", () => true]);
  for (const [cara, keyakinan, saring] of urutan) {
    const hit = ruasTerdekat(jaringan, titik, saring);
    if (hit && hit.jarak_m <= ambang.potong_m) {
      return { dipotong: true, cara, keyakinan, ruas: [hit.ruas.id], jarak_m: hit.jarak_m, nama_jalan_osm: hit.ruas.nama ?? null };
    }
  }
  const hit = ruasTerdekat(jaringan, titik);
  return {
    dipotong: false,
    cara: "otomatis",
    keyakinan: "rendah",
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
  return { kunci, titik, proyeksi: hit.proyeksi, jarak_m: hit.jarak_m, ruas: r.id, sisi: [[r.a, hit.fraksi * r.m + hit.jarak_m], [r.b, (1 - hit.fraksi) * r.m + hit.jarak_m]] };
}

/** Fungsi tetangga graf jalan + simpul virtual (desa/pusat), tanpa ruas di `putus`. */
function tetanggaGraf(adj, tempelan, putus) {
  const virt = new Map(); // simpul virtual -> sisi
  const balik = new Map(); // simpul graf -> [[virtual, m]]
  for (const t of tempelan.values()) {
    if (!t) continue;
    // titik yang menempel di ruas putus hanya tersambung ke ujung terdekat
    const sisi = putus.has(t.ruas) ? [t.sisi[0][1] <= t.sisi[1][1] ? t.sisi[0] : t.sisi[1]] : t.sisi;
    virt.set(t.kunci, sisi.map(([v, m]) => [v, m, t.ruas]));
    for (const [v, m] of sisi) { if (!balik.has(v)) balik.set(v, []); balik.get(v).push([t.kunci, m, t.ruas]); }
  }
  return (u) => {
    const out = [];
    if (virt.has(u)) out.push(...virt.get(u));
    for (const e of adj.get(u) ?? []) if (!putus.has(e[2])) out.push(e);
    for (const e of balik.get(u) ?? []) out.push(e);
    return out;
  };
}

function jangkauan(adj, tempelan, putus, sumberKunci) {
  const sumber = sumberKunci.filter((k) => tempelan.get(k)).map((k) => [k, k]);
  return dijkstra(sumber, tetanggaGraf(adj, tempelan, putus));
}

/**
 * Simpul `target` yang masih bisa dicapai dari sumber (BFS tanpa bobot). Berhenti begitu semua
 * target ditemukan, sehingga uji satu ruas biasanya hanya menyentuh sebagian kecil graf.
 */
function targetTerjangkau(adj, tempelan, putus, sumberKunci, target) {
  const sisa = new Set(target);
  const tetangga = tetanggaGraf(adj, tempelan, putus);
  const dilihat = new Set(sumberKunci.filter((k) => tempelan.get(k)));
  const antre = [...dilihat];
  for (const k of antre) sisa.delete(k);
  for (let i = 0; i < antre.length && sisa.size; i++) {
    for (const [v] of tetangga(antre[i])) {
      if (dilihat.has(v)) continue;
      dilihat.add(v);
      sisa.delete(v);
      antre.push(v);
    }
  }
  return new Set(target.filter((x) => !sisa.has(x)));
}


/** Ruas jembatan-graf (bridge): ruas yang bila dihapus memecah graf. Tarjan iteratif, tanpa ruas di `putus`. */
function ruasPemutus(adj, putus) {
  const masuk = new Map(), rendah = new Map(), hasil = new Set();
  let waktu = 0;
  for (const akar of adj.keys()) {
    if (masuk.has(akar)) continue;
    masuk.set(akar, waktu); rendah.set(akar, waktu); waktu++;
    const tumpuk = [[akar, null, 0]];
    while (tumpuk.length) {
      const top = tumpuk[tumpuk.length - 1];
      const [u, idInduk] = top;
      const sisi = adj.get(u) ?? [];
      if (top[2] < sisi.length) {
        const [v, , id] = sisi[top[2]++];
        if (putus.has(id) || id === idInduk) continue;
        if (!masuk.has(v)) {
          masuk.set(v, waktu); rendah.set(v, waktu); waktu++;
          tumpuk.push([v, id, 0]);
        } else rendah.set(u, Math.min(rendah.get(u), masuk.get(v)));
      } else {
        tumpuk.pop();
        if (tumpuk.length) {
          const p = tumpuk[tumpuk.length - 1][0];
          rendah.set(p, Math.min(rendah.get(p), rendah.get(u)));
          if (rendah.get(u) > masuk.get(p)) hasil.add(idInduk);
        }
      }
    }
  }
  return hasil;
}

/**
 * Dugaan titik putus per klaster. Untuk desa laporan yang penyebabnya belum terpetakan,
 * cari ruas di rutenya yang, bila putus, memutus desa itu bersama desa laporan tetangganya
 * tetapi sesedikit mungkin desa OSM lain yang tidak dilaporkan terisolasi. Ini dugaan untuk
 * dicek di lapangan, bukan laporan kerusakan.
 */
function dugaanTitikPutus({ desa, desaOsm, adj, tempelan, putusUtama, kunciPusat, utama, ruasById, fitur }) {
  const belum = desa.filter((d) => d.status_laporan === "terputus" && d.setelah_putus.terjangkau
    && ["belum_terjelaskan", "sumber_tidak_cocok_model"].includes(d.penjelasan?.jenis));
  if (!belum.length) return [];
  const pemutus = ruasPemutus(adj, putusUtama);
  const target = [
    ...desa.filter((d) => d.setelah_putus.terjangkau).map((d) => `desa:${d.id}`),
    ...desaOsm.filter((d) => utama.jarak.has(`osm:${d.osm_id}`)).map((d) => `osm:${d.osm_id}`),
  ];
  const statusDesa = new Map(desa.map((d) => [d.id, d.status_laporan]));
  // Permukiman OSM yang namanya sama dengan desa laporan (titiknya bisa berjauhan) bukan "desa lain".
  const namaLaporan = new Set(desa.map((d) => normNama(d.nama)));
  const namaOsm = new Map(desaOsm.map((d) => [`osm:${d.osm_id}`, d.nama]));
  const cache = new Map();
  const uji = (id) => {
    if (!cache.has(id)) {
      const sampai = targetTerjangkau(adj, tempelan, new Set([...putusUtama, id]), kunciPusat, target);
      const hilang = target.filter((k) => !sampai.has(k));
      const lap = hilang.filter((k) => k.startsWith("desa:")).map((k) => k.slice(5));
      cache.set(id, {
        desa_laporan: lap.filter((x) => statusDesa.get(x) === "terputus"),
        desa_laporan_pulih: lap.filter((x) => statusDesa.get(x) !== "terputus"),
        desa_osm_lain: hilang.filter((k) => k.startsWith("osm:")).map((k) => namaOsm.get(k)).filter((n) => !namaLaporan.has(normNama(n))),
      });
    }
    return cache.get(id);
  };
  const ruasLaporan = fitur.filter((f) => f.properties.jenis !== "desa" && f.geometry?.type === "Point");
  const hasil = new Map();
  for (const d of belum) {
    const rute = Array.isArray(d.rute_setelah_putus) ? d.rute_setelah_putus : d.rute_normal;
    const calon = [...new Set(rute ?? [])].filter((id) => pemutus.has(id)).map((id) => ({ id, ...uji(id) }))
      .filter((c) => c.desa_laporan.includes(d.id));
    if (!calon.length) continue;
    // Terbaik: memutus paling banyak desa laporan yang belum terjelaskan sekaligus, dengan paling sedikit
    // desa lain (OSM tanpa laporan, atau desa yang sudah pulih) ikut terputus; lalu utamakan jembatan.
    const idBelum = new Set(belum.map((x) => x.id));
    const skor = (c) => [c.desa_osm_lain.length + c.desa_laporan_pulih.length, -c.desa_laporan.filter((x) => idBelum.has(x)).length, ruasById.get(c.id)?.jembatan ? 0 : 1];
    calon.sort((a, b) => { const x = skor(a), y = skor(b); return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]; });
    const c = calon[0];
    if (!hasil.has(c.id)) {
      const r = ruasById.get(c.id);
      const tengah = r.g[Math.floor(r.g.length / 2)];
      const dekat = ruasLaporan
        .map((f) => ({ id: f.properties.id, nama: f.properties.nama, status: f.properties.status_akses, km: Math.round(jarakM(tengah, f.geometry.coordinates) / 100) / 10 }))
        .filter((x) => x.km <= 3).sort((a, b) => a.km - b.km);
      hasil.set(c.id, {
        ruas: c.id, nama_jalan_osm: r.nama ?? null, kelas: r.kelas, jembatan: r.jembatan === true, m: r.m,
        titik: [Math.round(tengah[0] * 1e5) / 1e5, Math.round(tengah[1] * 1e5) / 1e5],
        desa_laporan: c.desa_laporan, desa_laporan_pulih: c.desa_laporan_pulih, desa_osm_lain: c.desa_osm_lain,
        laporan_terdekat: dekat,
        untuk_desa: [],
      });
    }
    hasil.get(c.id).untuk_desa.push(d.id);
  }
  return [...hasil.values()].sort((a, b) => b.untuk_desa.length - a.untuk_desa.length);
}

/** Daftar id ruas yang dilalui rute terpendek ke `kunci` (dari ibu kota terdekat). */
function ruteKe(hasil, kunci) {
  if (!hasil.jarak.has(kunci)) return null;
  const ruas = [];
  for (let v = kunci; hasil.lewat.has(v); v = hasil.lewat.get(v)[0]) {
    const id = hasil.lewat.get(v)[1];
    if (id && ruas[ruas.length - 1] !== id) ruas.push(id);
  }
  return ruas.reverse();
}

/** Median dari larik yang sudah terurut (rata-rata dua nilai tengah bila jumlahnya genap). */
export function median(urut) {
  if (!urut.length) return null;
  const t = Math.floor(urut.length / 2);
  return urut.length % 2 ? urut[t] : Math.round(((urut[t - 1] + urut[t]) / 2) * 10) / 10;
}

const samaArr = (a, b) => a && b && a.length === b.length && a.every((x, i) => x === b[i]);

export const LABEL_KELAS = {
  trunk: "jalan nasional", primary: "jalan utama", secondary: "jalan kabupaten utama", tertiary: "jalan penghubung desa",
  unclassified: "jalan kecil", residential: "jalan permukiman", track: "jalan tanah",
};

export const JENIS_PENJELASAN = {
  terputus_dijelaskan: "Terputus: penyebabnya ada di peta",
  memutar_lewat_jalan_lain: "Jalan utama putus; masih ada jalan lain yang jauh lebih panjang",
  dijelaskan_sumber: "Penyebab disebut sumber, tetapi jalannya belum ada di OSM",
  sumber_tidak_cocok_model: "Sumber menyebut penyebab, tetapi model masih menemukan jalan lain",
  belum_terjelaskan: "Penyebab belum terpetakan",
  sudah_pulih: "Akses sudah pulih",
};

const persenTrack = (ids, ruasById) => {
  let tot = 0, tanah = 0;
  for (const id of ids ?? []) {
    const r = ruasById.get(id);
    if (!r) continue;
    tot += r.m;
    if (r.kelas === "track") tanah += r.m;
  }
  return tot ? Math.round((tanah / tot) * 100) : 0;
};

/** Jelaskan satu desa: jenis penjelasan + daftar penyebab dengan dasarnya. */
function jelaskanDesa(d, { potongan, dipakai, dampak, ruasById, putusUtama, adj, tempelan, kunciPusat }) {
  const penyebab = new Map(); // id fitur -> {id, nama, model, sumber}
  const catat = (p, sifat) => {
    const pp = p.fitur?.properties ?? p;
    const x = penyebab.get(pp.id) ?? { id: pp.id, nama: pp.nama, status_laporan: pp.status_akses, model: false, sumber: false };
    penyebab.set(pp.id, { ...x, ...sifat });
  };
  // 1. sumber: fitur ruas/jembatan yang menyebut desa ini di desa_terdampak
  for (const p of potongan) if ((p.fitur.properties.desa_terdampak ?? []).includes(d.id)) catat(p, { sumber: true });
  // 2. model: potongan yang dipakai dan ada di rute normal desa ini
  const ruteN = new Set(d.rute_normal ?? []);
  const diRute = dipakai.filter((p) => p.ruas.some((r) => ruteN.has(r)));
  // Desa yang jauh dari jalan OSM tetap dinilai dari titik jalan terdekatnya.
  const putusModel = d.normal.terjangkau && !d.setelah_putus.terjangkau;
  // Jalan lain dihitung "memutar" hanya bila selisihnya berarti: ≥ 1,5× jarak normal,
  // atau ≥ 5 km lebih jauh, atau ruas baru yang dilalui sebagian besar jalan tanah.
  // Selisih kecil (mis. +0,5 km) berarti potongan itu tidak benar-benar memutus desa ini.
  const ruasBaru = Array.isArray(d.rute_setelah_putus) ? d.rute_setelah_putus.filter((r) => !ruteN.has(r)) : [];
  const kmBaru = ruasBaru.reduce((a, r) => a + (ruasById.get(r)?.m ?? 0), 0) / 1000;
  const memutarBerarti = d.normal.km != null && d.setelah_putus.km != null && (
    d.setelah_putus.km >= d.normal.km * AMBANG.memutar_rasio ||
    d.setelah_putus.km - d.normal.km >= AMBANG.memutar_tambah_km ||
    (kmBaru >= 2 && persenTrack(ruasBaru, ruasById) >= 50)
  );
  const memutarModel = d.normal.terjangkau && d.setelah_putus.terjangkau && Array.isArray(d.rute_setelah_putus) && diRute.length > 0 && memutarBerarti;
  if (putusModel) {
    const pembuka = dampak.filter((x) => x.desa_pulih_bila_dibuka.includes(d.id)).map((x) => x.id);
    const sebab = pembuka.length ? dipakai.filter((p) => pembuka.includes(p.fitur.properties.id)) : diRute;
    for (const p of sebab) catat(p, { model: true, ...(pembuka.length ? { cukup_dibuka_sendiri: true } : {}) });
    if (!sebab.length) {
      // tidak ada satu potongan pun di rute normal: uji tiap potongan satu per satu
      for (const p of dipakai) {
        const sisa = new Set([...putusUtama].filter((r) => !p.ruas.includes(r)));
        if (targetTerjangkau(adj, tempelan, sisa, kunciPusat, [`desa:${d.id}`]).size) catat(p, { model: true, cukup_dibuka_sendiri: true });
      }
    }
  } else if (memutarModel) {
    for (const p of diRute) catat(p, { model: true });
  }
  const daftar = [...penyebab.values()].map((x) => ({
    ...x,
    dasar: x.model && x.sumber ? "model dan sumber" : x.model ? "model" : "sumber",
  }));
  const nama = daftar.map((x) => x.nama).join(", ");
  let jenis, teks;
  const tanah = Array.isArray(d.rute_setelah_putus) ? persenTrack(d.rute_setelah_putus, ruasById) : 0;
  const tambahKm = d.normal.km != null && d.setelah_putus.km != null ? Math.round((d.setelah_putus.km - d.normal.km) * 10) / 10 : null;
  if (d.status_laporan === "pulih") {
    jenis = "sudah_pulih";
    teks = "Akses dilaporkan sudah pulih.";
  } else if (putusModel && daftar.some((x) => x.model)) {
    jenis = "terputus_dijelaskan";
    teks = `Terputus karena ${daftar.filter((x) => x.model).map((x) => x.nama).join(" dan ")}. Tidak ada jalan lain di data OSM.${d.penilaian === "jauh_dari_jalan" ? " (Titik desa lebih dari 3 km dari jalan OSM; dinilai dari jalan terdekatnya.)" : ""}`;
  } else if (memutarModel && daftar.some((x) => x.model)) {
    jenis = "memutar_lewat_jalan_lain";
    teks = `Jalan utama terputus oleh ${daftar.filter((x) => x.model).map((x) => x.nama).join(" dan ")}. Jalan lain ada${tambahKm != null ? `, ${String(tambahKm).replace(".", ",")} km lebih jauh` : ""}${tanah ? `, ${tanah}% berupa jalan tanah (track)` : ""}.${tanah >= 50 ? " Kemungkinan hanya bisa dilalui roda dua atau off-road." : " Pastikan jalan lain itu tidak ikut rusak."}`;
  } else if (daftar.some((x) => x.sumber)) {
    const tanpaOsm = daftar.some((x) => potongan.find((p) => p.fitur.properties.id === x.id)?.tanpa_osm);
    const modelTidakBisaUji = tanpaOsm || ["jauh_dari_jalan", "tidak_terhubung_di_osm", "tidak_ada_jalan_osm"].includes(d.penilaian);
    jenis = modelTidakBisaUji ? "dijelaskan_sumber" : "sumber_tidak_cocok_model";
    teks = modelTidakBisaUji
      ? `Menurut sumber, terisolasi karena ${nama}. Jalan desa ini belum lengkap di OpenStreetMap, jadi model belum bisa mengujinya.`
      : `Menurut sumber, terisolasi karena ${nama}. Model masih menemukan jalan lain: cek apakah jalan itu benar ada dan bisa dilalui, atau ada titik putus lain.`;
  } else {
    jenis = "belum_terjelaskan";
    teks = "Dilaporkan terisolasi, tetapi ruas atau jembatan penyebabnya belum ada di data.";
  }
  return { jenis, teks, penyebab: daftar };
}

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
  const sambungan = sambungCelah(jaringan, ambang.sambung_m);
  jaringan = { ...jaringan, ruas: [...jaringan.ruas, ...sambungan] };
  const adj = bangunAdj(jaringan);

  const potongan = fitur
    .filter((f) => ["ruas_jalan", "jembatan"].includes(f.properties?.jenis))
    .map((f) => ({ fitur: f, ...cocokkanPotongan(jaringan, f, manual, ambang, adj) }));
  const yakin = (p) => p.keyakinan === "tinggi" || p.keyakinan === "sedang";
  const putusDari = (statuses, saring) => new Set(
    potongan.filter((p) => p.dipotong && saring(p) && statuses.includes(p.fitur.properties.status_akses)).flatMap((p) => p.ruas),
  );
  // Utama: hanya putus yang yakin. Luas: termasuk "terbatas" dan pencocokan berkeyakinan rendah.
  const putusUtama = putusDari(["terputus"], yakin);
  const putusLuas = putusDari(["terputus", "terbatas"], () => true);

  const desaLaporan = fitur.filter((f) => f.properties?.jenis === "desa");
  const tempelan = new Map();
  const kunciPusat = jaringan.pusat.map((p) => {
    const k = `pusat:${p.slug}`;
    tempelan.set(k, tempel(jaringan, k, [p.lng, p.lat]));
    return k;
  });
  // Titik desa laporan adalah rata-rata simpul poligon batas desa, sering di hutan atau lereng.
  // Bila OSM punya titik permukiman senama di dekatnya, titik itu lebih dekat ke jalan desa.
  const titikDesa = new Map();
  for (const f of desaLaporan) {
    const c = f.geometry.coordinates;
    const t = cariTempat(jaringan, f.properties.nama, c);
    const pakaiOsm = t && t.place !== "town" && jarakM(c, [t.lng, t.lat]) <= ambang.titik_permukiman_m;
    titikDesa.set(f.properties.id, pakaiOsm ? { c: [t.lng, t.lat], dari: `permukiman OSM ${t.osm_id}` } : { c, dari: "pusat poligon desa" });
    tempelan.set(`desa:${f.properties.id}`, tempel(jaringan, `desa:${f.properties.id}`, titikDesa.get(f.properties.id).c));
  }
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
      titik_dari: titikDesa.get(p.id).dari,
      jarak_ke_jalan_m: t?.jarak_m ?? null,
      normal: n, setelah_putus: u, jika_terbatas_ikut_putus: l,
      penilaian: penilaian(t, n, u),
      rute_normal: ruteKe(normal, k),
      rute_setelah_putus: samaArr(ruteKe(normal, k), ruteKe(utama, k)) ? "sama" : ruteKe(utama, k),
    };
  });

  // Dampak tiap potongan: desa laporan yang kembali terjangkau bila hanya ruas ini dibuka.
  const terputusUtama = desa.filter((d) => d.penilaian === "terputus_menurut_model").map((d) => d.id);
  const dampak = potongan.map((p) => {
    const pp = p.fitur.properties;
    const hasil = {
      id: pp.id, nama: pp.nama, jenis: pp.jenis, status_laporan: pp.status_akses,
      dipotong: p.dipotong, cara: p.cara, keyakinan: p.keyakinan,
      ...(p.ruas ? { ruas_osm: p.ruas } : {}),
      ...(p.jarak_m != null ? { jarak_cocok_m: p.jarak_m } : {}),
      ...(p.nama_jalan_osm ? { nama_jalan_osm: p.nama_jalan_osm } : {}),
      ...(p.alasan ? { alasan: p.alasan } : {}),
      ...(p.catatan ? { catatan: p.catatan } : {}),
      ...(p.tanpa_osm ? { tanpa_osm: true } : {}),
      ...(pp.desa_terdampak?.length ? { desa_terdampak: pp.desa_terdampak } : {}),
      dipakai_di_skenario_utama: p.dipotong && yakin(p) && pp.status_akses === "terputus",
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

  // Penjelasan per desa: ruas/jembatan putus mana yang menyebabkan desa terisolasi, dan dari mana
  // kesimpulan itu (model jalan, sumber berita/BPBD, atau keduanya).
  const ruasByIdAwal = new Map(jaringan.ruas.map((r) => [r.id, r]));
  const dipakai = potongan.filter((p) => p.dipotong && yakin(p) && p.fitur.properties.status_akses === "terputus");
  for (const d of desa) d.penjelasan = jelaskanDesa(d, { potongan, dipakai, dampak, ruasById: ruasByIdAwal, putusUtama, adj, tempelan, kunciPusat });

  // Koridor: ruas yang paling banyak dilalui rute normal ke desa laporan (untuk lapisan peta).
  const pakai = new Map();
  for (const d of desa) for (const id of d.rute_normal ?? []) {
    if (!pakai.has(id)) pakai.set(id, []);
    pakai.get(id).push(d.id);
  }
  // Kritis: ruas yang bila ikut putus memutus desa yang menurut skenario utama masih terjangkau.
  // Hanya ruas di rute desa saat ini (skenario utama, termasuk jalan memutar) yang bisa memutusnya,
  // dan yang bisa terputus hanya desa yang rutenya melewati ruas itu. Semua calon diuji (tanpa batas).
  const pakaiKini = new Map();
  for (const d of desa) {
    if (!d.setelah_putus.terjangkau) continue;
    const rute = Array.isArray(d.rute_setelah_putus) ? d.rute_setelah_putus : d.rute_normal;
    for (const id of new Set(rute ?? [])) {
      if (!pakaiKini.has(id)) pakaiKini.set(id, []);
      pakaiKini.get(id).push(d.id);
    }
  }
  const calonKritis = [...pakaiKini.entries()].filter(([id, ds]) => ds.length >= 2 && !putusUtama.has(id));
  const ruasById = new Map(jaringan.ruas.map((r) => [r.id, r]));
  const kritis = [];
  for (const [id, ds] of calonKritis) {
    const kunci = ds.map((x) => `desa:${x}`);
    const sampai = targetTerjangkau(adj, tempelan, new Set([...putusUtama, id]), kunciPusat, kunci);
    const hilang = ds.filter((x) => !sampai.has(`desa:${x}`));
    if (hilang.length) {
      const r = ruasById.get(id);
      kritis.push({ ruas: id, nama_jalan_osm: r?.nama ?? null, kelas: r?.kelas ?? null, jembatan: r?.jembatan === true, dilalui_desa: ds.length, desa_terputus_bila_putus: hilang });
    }
  }
  kritis.sort((a, b) => b.desa_terputus_bila_putus.length - a.desa_terputus_bila_putus.length || b.dilalui_desa - a.dilalui_desa);

  const dugaanPutus = dugaanTitikPutus({ desa, desaOsm, adj, tempelan, putusUtama, kunciPusat, utama, ruasById, fitur });
  const namaDesaLap = new Map(desa.map((d) => [d.id, d.nama]));
  for (const g of dugaanPutus) {
    const lain = (id) => g.desa_laporan.filter((x) => x !== id).map((x) => namaDesaLap.get(x));
    for (const id of g.untuk_desa) {
      const d = desa.find((x) => x.id === id);
      const jalan = `${g.jembatan ? "sebuah jembatan" : "ruas"} ${LABEL_KELAS[g.kelas] ?? g.kelas}${g.nama_jalan_osm ? ` (${g.nama_jalan_osm})` : ""}, ${String(Math.round(g.m / 100) / 10).replace(".", ",")} km, OSM ${g.ruas}`;
      d.penjelasan.dugaan = { ruas: g.ruas, desa_sekelompok: g.desa_laporan.filter((x) => x !== id), desa_osm_lain: g.desa_osm_lain.length };
      d.penjelasan.teks += ` Dugaan model: titik putusnya di ${jalan}${lain(id).length ? `, yang juga memutus ${lain(id).join(", ")}` : ""}${g.desa_osm_lain.length ? `; ${g.desa_osm_lain.length} permukiman OSM lain di belakangnya tidak dilaporkan terisolasi` : ""}. Cek di lapangan.`;
    }
  }

  const perKabupaten = {};
  for (const d of desa) {
    const k = (perKabupaten[d.kabupaten] ??= { desa_laporan: 0, penilaian: {}, km_normal: [] });
    k.desa_laporan++;
    k.penilaian[d.penilaian] = (k.penilaian[d.penilaian] ?? 0) + 1;
    if (d.normal.km != null) k.km_normal.push(d.normal.km);
  }
  for (const k of Object.values(perKabupaten)) {
    const km = k.km_normal.sort((a, b) => a - b);
    k.km_normal = km.length ? { min: km[0], median: median(km), maks: km[km.length - 1] } : null;
  }
  for (const p of dampak) {
    const kab = fitur.find((f) => f.properties.id === p.id)?.properties.kabupaten;
    if (kab) {
      const k = (perKabupaten[kab] ??= { desa_laporan: 0, penilaian: {}, km_normal: null });
      k.ruas_putus_dilaporkan = (k.ruas_putus_dilaporkan ?? 0) + 1;
      if (p.dipakai_di_skenario_utama) k.ruas_putus_dipakai = (k.ruas_putus_dipakai ?? 0) + 1;
    }
  }

  // Lapisan peta: geometri ringan hanya untuk ruas yang dipakai (rute, putus, sambungan).
  const lapisRuas = new Map();
  const tandai = (id, sifat) => {
    if (!ruasById.has(id)) return;
    lapisRuas.set(id, { ...(lapisRuas.get(id) ?? {}), ...sifat });
  };
  for (const [id, ds] of pakai) tandai(id, { dilalui_desa: ds.length });
  for (const d of desa) if (Array.isArray(d.rute_setelah_putus)) for (const id of d.rute_setelah_putus) tandai(id, { rute_memutar: true });
  for (const p of dampak) if (p.dipotong) for (const id of p.ruas_osm) tandai(id, { putus: p.id, keyakinan: p.keyakinan, dipakai: p.dipakai_di_skenario_utama, status_laporan: p.status_laporan });
  for (const k of kritis) tandai(k.ruas, { kritis: k.desa_terputus_bila_putus.length });
  for (const g of dugaanPutus) tandai(g.ruas, { dugaan_putus: g.untuk_desa.length });
  for (const sb of sambungan) tandai(sb.id, { sambungan: true });
  const fiturLapis = [];
  for (const [id, sifat] of lapisRuas) {
    const r = ruasById.get(id);
    fiturLapis.push({
      type: "Feature",
      geometry: { type: "LineString", coordinates: sederhanakan(r.g, 25).map(([x, y]) => [Math.round(x * 1e4) / 1e4, Math.round(y * 1e4) / 1e4]) },
      properties: { lapis: "ruas", id, kelas: r.kelas, ...(r.nama ? { nama: r.nama } : {}), ...(r.jembatan ? { jembatan: true } : {}), m: r.m, ...sifat },
    });
  }
  for (const p of jaringan.pusat) {
    fiturLapis.push({ type: "Feature", geometry: { type: "Point", coordinates: [p.lng, p.lat] }, properties: { lapis: "pusat", slug: p.slug, nama: p.nama } });
  }
  for (const d of desa) {
    const t = tempelan.get(`desa:${d.id}`);
    if (!t) continue;
    fiturLapis.push({
      type: "Feature",
      geometry: { type: "LineString", coordinates: [t.titik, t.proyeksi] },
      properties: { lapis: "tempel", desa_id: d.id, jarak_m: t.jarak_m, titik_dari: d.titik_dari },
    });
  }
  const lapisan = { type: "FeatureCollection", features: fiturLapis };

  const dugaan = desaOsm
    .filter((d) => normal.jarak.has(`osm:${d.osm_id}`) && !utama.jarak.has(`osm:${d.osm_id}`))
    .map((d) => ({ osm_id: d.osm_id, nama: d.nama, lng: d.lng, lat: d.lat, status: "perlu_verifikasi" }));

  const hitung = (key) => desa.reduce((o, d) => ((o[d[key]] = (o[d[key]] ?? 0) + 1), o), {});
  return {
    ringkasan: {
      desa_laporan: desa.length,
      penilaian: hitung("penilaian"),
      penjelasan: desa.reduce((o, d) => ((o[d.penjelasan.jenis] = (o[d.penjelasan.jenis] ?? 0) + 1), o), {}),
      potongan_dipakai: dampak.filter((d) => d.dipakai_di_skenario_utama).length,
      potongan_tidak_cocok: dampak.filter((d) => !d.dipotong).length,
      potongan_keyakinan_rendah: dampak.filter((d) => d.dipotong && d.keyakinan === "rendah").length,
      desa_osm_dugaan_terputus: dugaan.length,
      ruas_kritis: kritis.length,
      dugaan_titik_putus: dugaanPutus.length,
      celah_osm_disambung: sambungan.map((x) => ({ id: x.id, nama: x.nama ?? null, m: x.m })),
      pusat: jaringan.pusat.map((p) => p.nama),
      pusat_tidak_ditemukan: Object.entries(PUSAT_KABUPATEN)
        .filter(([s]) => !jaringan.pusat.some((p) => p.slug === s))
        .map(([, n]) => n),
    },
    per_kabupaten: perKabupaten,
    desa,
    potongan: dampak,
    ruas_kritis: kritis,
    dugaan_titik_putus: dugaanPutus,
    desa_osm_dugaan_terputus: dugaan,
    lapisan,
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
  b.push(`- Pencocokan berkeyakinan rendah (tidak dipakai di skenario utama): ${r.potongan_keyakinan_rendah}`);
  b.push(`- Desa OSM lain yang ikut terputus menurut model (perlu verifikasi): ${r.desa_osm_dugaan_terputus}`);
  if (r.celah_osm_disambung?.length) b.push(`- Celah data OSM di jalan utama yang disambung otomatis (≤ ${AMBANG.sambung_m} m): ${r.celah_osm_disambung.map((c) => `${c.nama ?? c.id} (${c.m} m)`).join("; ")}`);
  if (r.pusat_tidak_ditemukan.length) b.push(`- Ibu kota kabupaten tidak ditemukan di OSM: ${r.pusat_tidak_ditemukan.join(", ")}`);
  b.push("", "## Prioritas pembukaan ruas", "", "| Ruas/jembatan | Status laporan | Dicocokkan ke | Keyakinan | Desa pulih bila dibuka |", "| --- | --- | --- | --- | --- |");
  for (const p of hasil.potongan) {
    const cocok = p.dipotong ? `${p.nama_jalan_osm ?? p.ruas_osm.join(", ")} (${p.cara}${p.jarak_cocok_m != null ? `, ${p.jarak_cocok_m} m` : ""})` : `belum: ${p.alasan}`;
    b.push(`| ${p.nama} | ${p.status_laporan} | ${cocok} | ${p.keyakinan} | ${p.desa_pulih_bila_dibuka.length} |`);
  }
  if (hasil.dugaan_titik_putus?.length) {
    const nm = new Map(hasil.desa.map((d) => [d.id, d.nama]));
    b.push("", "## Dugaan titik putus per klaster", "",
      "Desa yang dilaporkan terisolasi tetapi penyebabnya belum terpetakan, dikelompokkan menurut ruas jalan yang mereka pakai bersama. Ruas di bawah memutus kelompok itu tanpa (atau dengan sesedikit mungkin) memutus permukiman lain yang tidak dilaporkan. Dugaan untuk dicek di lapangan, bukan laporan kerusakan.", "",
      "| Ruas OSM | Jenis jalan | Desa laporan yang terputus | Permukiman lain ikut terputus | Laporan terdekat (≤ 3 km) |", "| --- | --- | --- | --- | --- |");
    for (const g of hasil.dugaan_titik_putus) {
      b.push(`| ${g.ruas}${g.jembatan ? " (jembatan)" : ""} | ${LABEL_KELAS[g.kelas] ?? g.kelas}, ${g.m} m | ${g.desa_laporan.map((x) => nm.get(x) ?? x).join(", ")} | ${g.desa_osm_lain.length ? g.desa_osm_lain.join(", ") : "-"} | ${g.laporan_terdekat.map((x) => `${x.nama} (${x.km} km, ${x.status})`).join("; ") || "-"} |`);
    }
  }
  if (hasil.ruas_kritis?.length) {
    b.push("", "## Ruas kritis yang perlu dipantau", "", "Ruas yang belum dilaporkan putus, tetapi bila putus akan memutus desa laporan yang menurut model masih terjangkau. Ini daftar pantau, bukan laporan kerusakan.", "", "| Ruas OSM | Nama jalan | Desa terputus bila ruas ini putus | Dilalui rute ke desa |", "| --- | --- | --- | --- |");
    const nama = new Map(hasil.desa.map((d) => [d.id, d.nama]));
    for (const k of hasil.ruas_kritis.slice(0, 15)) {
      b.push(`| ${k.ruas}${k.jembatan ? " (jembatan)" : ""} | ${k.nama_jalan_osm ?? "-"} | ${k.desa_terputus_bila_putus.length}: ${k.desa_terputus_bila_putus.map((x) => nama.get(x) ?? x).join(", ")} | ${k.dilalui_desa} |`);
    }
  }
  b.push("", "## Penyebab per desa", "", "Mengapa tiap desa terisolasi. \"Model\" berarti terbukti di graf jalan OSM; \"sumber\" berarti disebut berita/BPBD tetapi belum bisa diuji di OSM.", "");
  for (const [k, v] of Object.entries(r.penjelasan ?? {})) b.push(`- ${JENIS_PENJELASAN[k] ?? k}: ${v} desa`);
  b.push("", "| Desa | Kecamatan | Penjelasan | Penyebab (dasar) |", "| --- | --- | --- | --- |");
  for (const d of hasil.desa) {
    if (!d.penjelasan) continue;
    const sebab = d.penjelasan.penyebab.map((p) => `${p.nama} (${p.dasar})`).join("; ") || "-";
    b.push(`| ${d.nama} | ${d.kecamatan ?? "-"} | ${JENIS_PENJELASAN[d.penjelasan.jenis] ?? d.penjelasan.jenis} | ${sebab} |`);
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
