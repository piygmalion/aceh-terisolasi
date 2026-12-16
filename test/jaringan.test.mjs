import { test } from "node:test";
import assert from "node:assert/strict";
import { uraiOverpass, analisisJaringan, ringkasanMarkdown, sederhanakan, jarakM, median } from "../lib/jaringan.mjs";
import { kueri, ambil } from "../scripts/ambil-jaringan-osm.mjs";

// Graf sintetis kecil (bukan data nyata):
// Takengon(n1) — n2 —[jembatan]— n3 — n4 —[Jalan Z]— n7
//               n2 — n5 — n6 — n3   (jalan memutar)
const N = { 1: [97.0, 4.5], 2: [97.02, 4.5], 3: [97.04, 4.5], 4: [97.06, 4.5], 5: [97.02, 4.53], 6: [97.04, 4.53], 7: [97.08, 4.5] };
const way = (id, nodes, tags) => ({ type: "way", id, nodes, tags, geometry: nodes.map((n) => ({ lon: N[n][0], lat: N[n][1] })) });
const overpass = {
  elements: [
    way(1, [1, 2], { highway: "residential" }),
    way(2, [2, 3], { highway: "unclassified", bridge: "yes", name: "Jembatan Uji" }),
    way(3, [3, 4], { highway: "track" }),
    way(4, [2, 5, 6, 3], { highway: "unclassified", name: "Jalan Memutar" }),
    way(5, [4, 7], { highway: "track", name: "Jalan Z" }),
    way(6, [7, 1], { highway: "footway" }), // bukan jalan kendaraan: diabaikan
    { type: "node", id: 100, lon: 97.0, lat: 4.5, tags: { place: "town", name: "Takengon" } },
    { type: "node", id: 101, lon: 97.0801, lat: 4.5, tags: { place: "village", name: "Desa Z" } },
    { type: "node", id: 102, lon: 97.081, lat: 4.5005, tags: { place: "village", name: "Kampung Lain" } },
    { type: "node", id: 103, lon: 97.0601, lat: 4.5001, tags: { place: "hamlet", name: "Dusun Empat" } },
  ],
};
const desa = (id, nama, c, status = "terputus") => ({
  type: "Feature", geometry: { type: "Point", coordinates: c },
  properties: { id, jenis: "desa", nama, kabupaten: "Aceh Tengah", kecamatan: "Uji", status_akses: status },
});
const ruas = (id, jenis, nama, c, status = "terputus") => ({
  type: "Feature", geometry: { type: "Point", coordinates: c },
  properties: { id, jenis, nama, kabupaten: "Aceh Tengah", status_akses: status },
});
const fitur = [
  desa("aceh-tengah/uji/x", "Desa X", [97.04, 4.5003]),
  desa("aceh-tengah/uji/z", "Desa Z", [97.0798, 4.5002]),
  desa("aceh-tengah/uji/dekat", "Desa Dekat", [97.01, 4.5002]),
  ruas("ruas/aceh-tengah/jembatan-uji", "jembatan", "Jembatan Uji", [97.03, 4.5004]),
  ruas("ruas/aceh-tengah/jalan-z", "ruas_jalan", "Jalan Z", [97.07, 4.5003]),
  ruas("ruas/aceh-tengah/jauh", "ruas_jalan", "Jalan Jauh", [98.0, 5.0]),
];

test("uraiOverpass memecah way di persimpangan dan mengabaikan jalan setapak", () => {
  const j = uraiOverpass(overpass);
  assert.equal(j.ruas.length, 5);
  assert.ok(!j.ruas.some((r) => r.way === 6));
  const memutar = j.ruas.find((r) => r.way === 4);
  assert.equal(memutar.a, "n2");
  assert.equal(memutar.b, "n3");
  assert.equal(j.ruas.find((r) => r.way === 2).jembatan, true);
  assert.deepEqual(j.pusat.map((p) => p.slug), ["aceh-tengah"]);
  assert.equal(j.desa_osm.length, 2);
  assert.equal(j.tempat.length, 4);
});

test("uraiOverpass menolak respons kosong", () => {
  assert.throws(() => uraiOverpass({ elements: [] }), /tidak berisi jalan/);
  assert.throws(() => uraiOverpass({}), /elements/);
});

// Jalan Z dicocokkan lewat dua tempat yang disebut sumber, bukan sekadar jalan terdekat.
const manualZ = { "ruas/aceh-tengah/jalan-z": { antara: ["Dusun Empat", "Desa Z"], catatan: "uji" } };

test("analisis: jembatan putus memaksa rute memutar, Jalan Z putus mengisolasi Desa Z", () => {
  const h = analisisJaringan({ jaringan: uraiOverpass(overpass), fitur, manual: manualZ });
  const d = Object.fromEntries(h.desa.map((x) => [x.nama, x]));
  assert.equal(d["Desa X"].penilaian, "rute_memutar");
  assert.ok(d["Desa X"].setelah_putus.km > d["Desa X"].normal.km);
  assert.equal(d["Desa Z"].penilaian, "terputus_menurut_model");
  assert.equal(d["Desa Dekat"].penilaian, "masih_terhubung_menurut_model");
  const p = Object.fromEntries(h.potongan.map((x) => [x.nama, x]));
  assert.equal(p["Jembatan Uji"].cara, "jembatan OSM terdekat");
  assert.equal(p["Jembatan Uji"].keyakinan, "sedang");
  assert.equal(p["Jalan Z"].keyakinan, "tinggi");
  assert.equal(p["Jalan Z"].cara, "antara Dusun Empat–Desa Z");
  assert.equal(p["Jalan Z"].nama_jalan_osm, "Jalan Z");
  assert.deepEqual(p["Jalan Z"].desa_pulih_bila_dibuka, ["aceh-tengah/uji/z"]);
  assert.equal(p["Jalan Jauh"].dipotong, false);
  assert.match(p["Jalan Jauh"].alasan, /melebihi ambang/);
  assert.equal(h.potongan[0].nama, "Jalan Z", "diurutkan menurut dampak");
  // Desa Z OSM = desa laporan (senama, dekat) sehingga tidak dihitung dua kali
  assert.deepEqual(h.desa_osm_dugaan_terputus.map((x) => x.nama), ["Kampung Lain"]);
  assert.equal(h.desa_osm_dugaan_terputus[0].status, "perlu_verifikasi");
});

test("status terbatas tidak dipotong di skenario utama", () => {
  const f = fitur.map((x) => (x.properties.nama === "Jalan Z" ? { ...x, properties: { ...x.properties, status_akses: "terbatas" } } : x));
  const h = analisisJaringan({ jaringan: uraiOverpass(overpass), fitur: f, manual: manualZ });
  const z = h.desa.find((x) => x.nama === "Desa Z");
  assert.equal(z.setelah_putus.terjangkau, true);
  assert.equal(z.jika_terbatas_ikut_putus.terjangkau, false);
});

test("pencocokan 'jalan terdekat' berkeyakinan rendah tidak dipakai di skenario utama", () => {
  const h = analisisJaringan({ jaringan: uraiOverpass(overpass), fitur });
  const p = h.potongan.find((x) => x.nama === "Jalan Z");
  assert.equal(p.keyakinan, "rendah");
  assert.equal(p.dipakai_di_skenario_utama, false);
  const z = h.desa.find((x) => x.nama === "Desa Z");
  assert.notEqual(z.penilaian, "terputus_menurut_model");
  assert.equal(z.jika_terbatas_ikut_putus.terjangkau, false);
});

test("antara: tempat yang tidak ada di OSM tidak ditebak", () => {
  const manual = { "ruas/aceh-tengah/jalan-z": { antara: ["Dusun Empat", "Tidak Ada"] } };
  const h = analisisJaringan({ jaringan: uraiOverpass(overpass), fitur, manual });
  const p = h.potongan.find((x) => x.nama === "Jalan Z");
  assert.equal(p.dipotong, false);
  assert.match(p.alasan, /Tidak Ada/);
});

test("potong-manual menimpa pencocokan otomatis", () => {
  const manual = { ...manualZ, "ruas/aceh-tengah/jauh": { way: [3], catatan: "uji" } };
  const h = analisisJaringan({ jaringan: uraiOverpass(overpass), fitur, manual });
  const p = h.potongan.find((x) => x.nama === "Jalan Jauh");
  assert.equal(p.dipotong, true);
  assert.equal(p.cara, "manual");
  // way 3 (n3–n4) putus juga: Desa Z tetap terputus
  assert.equal(h.desa.find((x) => x.nama === "Desa Z").penilaian, "terputus_menurut_model");
});

test("tanpa ibu kota kabupaten di OSM, analisis menolak berjalan", () => {
  const j = uraiOverpass({ elements: overpass.elements.filter((e) => e.id !== 100) });
  assert.throws(() => analisisJaringan({ jaringan: j, fitur }), /Ibu kota/);
});

test("ringkasan Markdown memuat prioritas dan peringatan verifikasi", () => {
  const md = ringkasanMarkdown(analisisJaringan({ jaringan: uraiOverpass(overpass), fitur, manual: manualZ }));
  assert.match(md, /Prioritas pembukaan ruas/);
  assert.match(md, /Kampung Lain/);
  assert.match(md, /ODbL/);
});

test("sederhanakan mempertahankan ujung dan membuang titik segaris", () => {
  const g = [[97, 4.5], [97.01, 4.5], [97.02, 4.5]];
  assert.deepEqual(sederhanakan(g, 5), [[97, 4.5], [97.02, 4.5]]);
  assert.ok(Math.abs(jarakM([97, 4.5], [97.01, 4.5]) - 1109) < 5);
});

test("kueri Overpass menyebut keempat kabupaten", () => {
  const q = kueri();
  for (const k of ["Aceh Tengah", "Bener Meriah", "Gayo Lues", "Aceh Tenggara"]) assert.ok(q.includes(k));
});

test("ambil mencoba ulang saat Overpass penuh lalu pindah ke server cadangan", async () => {
  const panggilan = [];
  const fetchPalsu = async (url) => {
    panggilan.push(new URL(url).host);
    if (url.includes("utama")) return new Response("# 502 Gateway Timeout", { status: 502 });
    return new Response(JSON.stringify(overpass), { status: 200 });
  };
  const j = await ambil(fetchPalsu, { urls: ["https://utama.test/api", "https://cadangan.test/api"], percobaan: 2, jedaAwalMs: 1 });
  assert.deepEqual(panggilan, ["utama.test", "utama.test", "cadangan.test"]);
  assert.equal(j.ruas.length, 5);
});

test("ambil melempar galat bila semua server gagal", async () => {
  const fetchPalsu = async () => new Response("penuh", { status: 429 });
  await assert.rejects(ambil(fetchPalsu, { urls: ["https://a.test/x"], percobaan: 2, jedaAwalMs: 1 }), /Semua server Overpass gagal/);
});

test("sambungCelah menyambung ujung buntu jalan utama yang berdekatan di komponen berbeda", async () => {
  const { sambungCelah } = await import("../lib/jaringan.mjs");
  const j = {
    simpul: { a: [97, 4], b: [97.01, 4], c: [97.0105, 4], d: [97.02, 4], e: [97.05, 4], f: [97.06, 4] },
    ruas: [
      { id: "1", a: "a", b: "b", m: 1100, kelas: "trunk", nama: "Lintas", g: [[97, 4], [97.01, 4]] },
      { id: "2", a: "c", b: "d", m: 1050, kelas: "trunk", nama: "Lintas", g: [[97.0105, 4], [97.02, 4]] },
      { id: "3", a: "e", b: "f", m: 1100, kelas: "track", g: [[97.05, 4], [97.06, 4]] },
    ],
  };
  const s = sambungCelah(j, 200);
  assert.equal(s.length, 1);
  assert.equal(s[0].a + s[0].b, "bc");
  assert.equal(s[0].kelas, "sambungan");
  assert.ok(s[0].m < 60);
});

test("ruas kritis, rute per desa, ringkasan per kabupaten, dan lapisan peta", () => {
  const h = analisisJaringan({ jaringan: uraiOverpass(overpass), fitur, manual: {} });
  const x = h.desa.find((d) => d.nama === "Desa X");
  assert.ok(Array.isArray(x.rute_normal) && x.rute_normal.length > 0);
  // Jembatan Uji (sedang) dipakai: rute X berubah ke jalan memutar
  assert.ok(Array.isArray(x.rute_setelah_putus));
  assert.ok(x.rute_setelah_putus.some((id) => id.startsWith("w4:")));
  // Ruas Takengon–n2 (w1:0) dilalui semua desa; bila putus, desa yang masih terjangkau ikut terputus
  const k = h.ruas_kritis.find((r) => r.ruas === "w1:0");
  assert.ok(k, "w1:0 harus kritis");
  assert.ok(k.desa_terputus_bila_putus.includes("aceh-tengah/uji/x"));
  assert.equal(h.per_kabupaten["Aceh Tengah"].desa_laporan, 3);
  const lap = h.lapisan.features;
  assert.ok(lap.some((f) => f.properties.lapis === "pusat" && f.properties.nama === "Takengon"));
  assert.ok(lap.some((f) => f.properties.lapis === "ruas" && f.properties.putus === "ruas/aceh-tengah/jembatan-uji" && f.properties.keyakinan === "sedang"));
  assert.ok(lap.some((f) => f.properties.lapis === "ruas" && f.properties.kritis >= 1));
  assert.equal(lap.filter((f) => f.properties.lapis === "tempel").length, 3);
});

test("ruas kritis diambil dari rute saat ini, termasuk jalan memutar", () => {
  // Jembatan Uji putus: Desa X dan Desa Empat kini lewat Jalan Memutar (w4), yang tidak ada di rute normal.
  const f2 = [...fitur, desa("aceh-tengah/uji/empat", "Desa Empat", [97.06, 4.5002])];
  const h = analisisJaringan({ jaringan: uraiOverpass(overpass), fitur: f2, manual: {} });
  // Di rute normal, Jalan Memutar hanya dilalui 1 desa (Desa X menempel di ujungnya), jadi dulu tidak diuji.
  assert.equal(h.desa.filter((d) => d.rute_normal?.includes("w4:0")).length, 1);
  const k = h.ruas_kritis.find((r) => r.ruas === "w4:0");
  assert.ok(k, "Jalan Memutar harus masuk ruas kritis");
  assert.equal(k.dilalui_desa, 3);
  assert.deepEqual([...k.desa_terputus_bila_putus].sort(), ["aceh-tengah/uji/empat", "aceh-tengah/uji/x", "aceh-tengah/uji/z"]);
});

test("median merata-rata dua nilai tengah bila jumlahnya genap", () => {
  assert.equal(median([1, 2, 3]), 2);
  assert.equal(median([1, 2, 3, 10]), 2.5);
  assert.equal(median([]), null);
});

test("penjelasan per desa: penyebab dari model, jalan memutar, dan sumber tanpa OSM", () => {
  const f = [
    ...fitur,
    desa("aceh-tengah/uji/dekat-2", "Desa Dekat Dua", [97.011, 4.5002]),
    { ...ruas("ruas/aceh-tengah/jembatan-tanpa-osm", "jembatan", "Jembatan Tanpa OSM", [97.011, 4.5004]),
      properties: { ...ruas("x", "jembatan", "x", [0, 0]).properties, id: "ruas/aceh-tengah/jembatan-tanpa-osm", nama: "Jembatan Tanpa OSM", desa_terdampak: ["aceh-tengah/uji/dekat-2"] } },
  ];
  const manual = { ...manualZ, "ruas/aceh-tengah/jembatan-tanpa-osm": { tanpa_osm: true, catatan: "uji" } };
  const h = analisisJaringan({ jaringan: uraiOverpass(overpass), fitur: f, manual });
  const d = Object.fromEntries(h.desa.map((x) => [x.nama, x]));
  assert.equal(d["Desa Z"].penjelasan.jenis, "terputus_dijelaskan");
  assert.deepEqual(d["Desa Z"].penjelasan.penyebab.map((p) => [p.nama, p.dasar]), [["Jalan Z", "model"]]);
  assert.equal(d["Desa X"].penjelasan.jenis, "memutar_lewat_jalan_lain");
  assert.equal(d["Desa X"].penjelasan.penyebab[0].nama, "Jembatan Uji");
  assert.equal(d["Desa Dekat Dua"].penjelasan.jenis, "dijelaskan_sumber");
  assert.equal(d["Desa Dekat Dua"].penjelasan.penyebab[0].dasar, "sumber");
  const p = h.potongan.find((x) => x.nama === "Jembatan Tanpa OSM");
  assert.equal(p.dipotong, false);
  assert.equal(p.tanpa_osm, true);
  assert.equal(h.ringkasan.penjelasan.terputus_dijelaskan, 1);
});

test("potong-manual boleh menurunkan keyakinan menjadi 'sedang' (lokasi dugaan)", () => {
  const manual = { "ruas/aceh-tengah/jalan-z": { way: [5], keyakinan: "sedang", catatan: "uji" } };
  const h = analisisJaringan({ jaringan: uraiOverpass(overpass), fitur, manual });
  const p = h.potongan.find((x) => x.nama === "Jalan Z");
  assert.equal(p.keyakinan, "sedang");
  assert.match(p.cara, /dugaan/);
  assert.equal(p.dipakai_di_skenario_utama, true);
});

test("dugaan titik putus: klaster desa laporan yang penyebabnya belum terpetakan", () => {
  // Desa Z dilaporkan terputus, tetapi Jalan Z tidak ada di laporan: model menunjuk ruas buntu ke Desa Z.
  const f = fitur.filter((x) => !["Jalan Z", "Jembatan Uji"].includes(x.properties.nama));
  const h = analisisJaringan({ jaringan: uraiOverpass(overpass), fitur: f });
  const z = h.desa.find((x) => x.nama === "Desa Z");
  assert.equal(z.penjelasan.jenis, "belum_terjelaskan");
  assert.ok(z.penjelasan.dugaan, "desa Z mendapat dugaan");
  const g = h.dugaan_titik_putus.find((x) => x.ruas === z.penjelasan.dugaan.ruas);
  assert.ok(g.desa_laporan.includes("aceh-tengah/uji/z"));
  // ruas dengan permukiman lain paling sedikit dipilih: Kampung Lain (bukan laporan) ikut di belakang Jalan Z
  assert.ok(g.desa_osm_lain.length <= 1);
  assert.match(z.penjelasan.teks, /Dugaan model/);
  assert.equal(h.ringkasan.dugaan_titik_putus, h.dugaan_titik_putus.length);
});

test("antara menghormati keyakinan 'sedang'", () => {
  const manual = { "ruas/aceh-tengah/jalan-z": { antara: ["Dusun Empat", "Desa Z"], keyakinan: "sedang" } };
  const h = analisisJaringan({ jaringan: uraiOverpass(overpass), fitur, manual });
  const p = h.potongan.find((x) => x.nama === "Jalan Z");
  assert.equal(p.keyakinan, "sedang");
  assert.match(p.cara, /lokasi dugaan/);
});

test("petaDarurat: potongan satu way disambung, yang tidak bersambung dipisah, jalan permukiman dilewati", async () => {
  const { petaDarurat } = await import("../lib/jaringan.mjs");
  const ruas = (id, way, kelas, g) => ({ id, way, kelas, g });
  const fc = petaDarurat({ ruas: [
    ruas("w1:1", 1, "secondary", [[97.001, 4.0], [97.002, 4.0]]),
    ruas("w1:0", 1, "secondary", [[97.0, 4.0], [97.001, 4.0]]),
    ruas("w2:0", 2, "track", [[97.0, 4.1], [97.0, 4.11]]),
    ruas("w2:1", 2, "track", [[97.5, 4.1], [97.5, 4.11]]),
    ruas("w3:0", 3, "residential", [[97.0, 4.2], [97.0, 4.21]]),
  ] });
  const kelas = Object.fromEntries(fc.features.map((f) => [f.properties.kelas, f.geometry.coordinates]));
  assert.deepEqual(Object.keys(kelas), ["secondary", "track"]);
  assert.deepEqual(kelas.secondary, [[[97, 4], [97.002, 4]]], "satu garis lurus, titik tengah disederhanakan");
  assert.equal(kelas.track.length, 2, "dua potongan berjauhan tidak disambung");
});
