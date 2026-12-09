/** Nama kabupaten bebas ("Kab. Aceh Tengah", "Kota Subulussalam") ke slug rujukan. */
export function slugKabupaten(nama) {
  if (typeof nama !== "string") return null;
  return nama
    .toLowerCase()
    .replace(/^(kabupaten|kab\.?|kota)\s+/, "")
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function indeksKabupaten(rujukan) {
  const peta = new Map();
  for (const k of rujukan.kabupaten_kota) peta.set(k.slug, k);
  return peta;
}
