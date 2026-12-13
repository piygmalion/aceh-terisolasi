// Halaman "Kata warganet": kabar media sosial soal isolasi, dibaca dari data/percakapan-warganet.json.
// Semua isi belum diverifikasi; data tidak memuat nama akun pribadi, nomor telepon, atau alamat.
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const tgl = (t) => (t ? new Date(`${t.slice(0, 10)}T12:00:00+07:00`).toLocaleDateString("id-ID", { day: "numeric", month: "short" }) : "");
const PLATFORM = [["tiktok.com", "TikTok"], ["x.com", "X"], ["twitter.com", "X"], ["facebook.com", "Facebook"], ["instagram.com", "Instagram"], ["youtube.com", "YouTube"], ["youtu.be", "YouTube"]];
/** Satu tautan rusak tidak boleh menggagalkan seluruh halaman: tautan yang tak terbaca dilewati. */
const host = (u) => { try { return new URL(u).hostname; } catch { return null; } };
const aman = (u) => (typeof u === "string" && /^https:\/\//.test(u) && host(u) ? u : null);
const platform = (u) => PLATFORM.find(([h]) => host(u).endsWith(h))?.[1] ?? host(u).replace(/^www\./, "");

/** Tautan sumber ditulis dengan nama platformnya saja, bukan nama akun. */
const sumberHtml = (daftar) => {
  const ok = (daftar ?? []).map(aman).filter(Boolean);
  return ok.length ? `<p class="sumber-medsos">Unggahan: ${ok.map((u) => `<a href="${esc(u)}" target="_blank" rel="noopener nofollow">${esc(platform(u))}</a>`).join(", ")}</p>` : "";
};

try { if (localStorage.getItem("operasi.tema") === "gelap") document.body.classList.add("tema-gelap"); } catch {}

try {
  const res = await fetch("../data/percakapan-warganet.json");
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const d = await res.json();
  const m = d.metadata ?? {};
  const [awal, akhir] = String(m.periode_unggahan ?? "").split("/");
  $("pembuka").textContent = `Kabar soal desa yang kembali terisolasi di ${(m.wilayah ?? []).join(", ")}, dari unggahan ${tgl(awal)}–${tgl(akhir)} 2026. Dirangkum ${new Date(m.diperbarui).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} WIB.`;
  $("peringatan").textContent = "Belum dicek di lapangan. Pastikan ke BPBD atau relawan setempat sebelum dipakai untuk keputusan.";

  const perKab = new Map();
  for (const l of d.lokasi ?? []) {
    if (!perKab.has(l.kabupaten)) perKab.set(l.kabupaten, []);
    perKab.get(l.kabupaten).push(l);
  }
  $("tempat").innerHTML = [...perKab].map(([kab, daftar]) => `
    <h3>${esc(kab)} <span class="hitung">${daftar.length} tempat</span></h3>
    <ul class="tempat">${daftar.map((l) => `<li>
      <div class="tempat-kepala">
        <strong>${esc(l.nama)}</strong>
        ${l.di_peta && l.id_peta ? `<a class="lencana-peta ada" href="../#${encodeURIComponent(l.id_peta)}">Lihat di peta</a>` : l.id_medsos && l.lat != null ? `<a class="lencana-peta medsos" href="../#${encodeURIComponent(l.id_medsos)}">Di peta sebagai kabar medsos</a>` : `<span class="lencana-peta belum">Belum ada di peta</span>`}
      </div>
      ${l.kecamatan ? `<p class="kecil">Kecamatan ${esc(l.kecamatan)}${l.tanggal_terakhir ? ` · kabar terakhir ${esc(tgl(l.tanggal_terakhir))}` : ""}</p>` : l.tanggal_terakhir ? `<p class="kecil">Kabar terakhir ${esc(tgl(l.tanggal_terakhir))}</p>` : ""}
      <p>${esc(l.kabar_warganet)}</p>
      ${sumberHtml(l.sumber)}
    </li>`).join("")}</ul>`).join("");

  $("tema").innerHTML = (d.tema ?? []).map((t) => `<li><strong>${esc(t.judul)}</strong><p>${esc(t.ringkasan)}</p></li>`).join("");
  $("angka-beredar").innerHTML = (d.angka_beredar ?? []).map((a) => `<li><span class="kecil">${esc(a.wilayah)}</span><strong>${esc(a.angka)}</strong>${sumberHtml([a.sumber])}</li>`).join("");
  $("cakupan").innerHTML = `<p><strong>Dicari di:</strong> ${esc((m.platform_dicakup ?? []).join(", "))}.</p>
    <p><strong>Tidak terjangkau:</strong> ${esc((m.platform_tidak_dicakup ?? []).join(", "))}.</p>
    <p>${esc(m.privasi ?? "")}</p>
    <p>Bukan situs resmi pemerintah. <a href="../">Kembali ke peta operasi</a></p>`;
} catch (e) {
  $("pembuka").textContent = `Kabar warganet gagal dimuat (${e.message}). Periksa sinyal lalu muat ulang halaman.`;
}
