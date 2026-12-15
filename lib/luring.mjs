// Citra satelit yang bisa disimpan untuk luring: EOxCloudless (mosaik Sentinel-2 tanpa awan, 10 m).
// Lisensi CC BY-NC-SA 4.0 untuk pemakaian non-komersial, termasuk pemetaan kemanusiaan; boleh disimpan
// dan disebarkan ulang asal atribusi tampil. Citra Esri (peta dasar Satelit) tidak dimaksudkan untuk
// diekspor luring, jadi tidak diunduh massal.
export const CITRA_LURING = "https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2024_3857/default/g/{z}/{y}/{x}.jpg";
export const ATRIBUSI_LURING = 'Citra luring: <a href="https://cloudless.eox.at">EOxCloudless</a> by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2024)';
export const SIMPANAN_LURING = "luring-citra";
// Zoom 14 = resolusi asli 10 m; lebih dekat dari itu Leaflet memperbesar ubin zoom 14.
export const ZOOM_ASLI = 14;
const ZOOM_LUAS = 12; // seluruh area kerja sampai zoom ini
const RADIUS_KM = 5; // zoom 13–14 hanya sekitar tiap desa/ruas
export const KB_PER_UBIN = 20; // perkiraan untuk teks tombol; ukuran nyata dibaca dari navigator.storage

function ubinDi(lng, lat, z) {
  const n = 2 ** z, r = (lat * Math.PI) / 180;
  return [Math.floor(((lng + 180) / 360) * n), Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n)];
}

/** URL ubin citra untuk area kerja: kotak semua titik sampai zoom 12, lalu radius 5 km tiap titik di zoom 13–14. */
export function ubinAreaKerja(titik) {
  const ok = titik.filter((k) => Array.isArray(k) && Number.isFinite(k[0]) && Number.isFinite(k[1]));
  if (!ok.length) return [];
  const kotak = (z, [b, s, t, u]) => {
    const [x0, y0] = ubinDi(b, u, z), [x1, y1] = ubinDi(t, s, z), hasil = [];
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) hasil.push(`${z}/${y}/${x}`);
    return hasil;
  };
  const lng = ok.map((k) => k[0]), lat = ok.map((k) => k[1]);
  const semua = [Math.min(...lng), Math.min(...lat), Math.max(...lng), Math.max(...lat)];
  const kunci = new Set();
  for (let z = 8; z <= ZOOM_LUAS; z++) kotak(z, semua).forEach((k) => kunci.add(k));
  for (let z = ZOOM_LUAS + 1; z <= ZOOM_ASLI; z++) {
    for (const [x, y] of ok) {
      const dLat = RADIUS_KM / 111, dLng = dLat / Math.cos((y * Math.PI) / 180);
      kotak(z, [x - dLng, y - dLat, x + dLng, y + dLat]).forEach((k) => kunci.add(k));
    }
  }
  return [...kunci].map((k) => { const [z, y, x] = k.split("/"); return CITRA_LURING.replace("{z}", z).replace("{y}", y).replace("{x}", x); });
}
