// Halaman "Kata warganet": hasil analisis media sosial, dipisah jadi keluhan warga dan percakapan.
// Dibaca dari data/percakapan-warganet.json. Semua isi belum diverifikasi; tidak memuat nama akun pribadi, nomor telepon, atau alamat.
import { kelompokPercakapan, namaPlatform } from "../lib/medsos.mjs";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const tgl = (t) => (t ? new Date(`${t.slice(0, 10)}T12:00:00+07:00`).toLocaleDateString("id-ID", { day: "numeric", month: "short" }) : "");
/** Satu tautan rusak tidak boleh menggagalkan seluruh halaman: tautan yang tak terbaca dilewati. */
const aman = (u) => { try { return typeof u === "string" && /^https:\/\//.test(u) && new URL(u) ? u : null; } catch { return null; } };

/** Tautan sumber ditulis dengan nama platformnya saja, bukan nama akun. */
const sumberHtml = (daftar) => {
  const ok = (daftar ?? []).map(aman).filter(Boolean);
  return ok.length ? `<p class="sumber-medsos">Unggahan: ${ok.map((u) => `<a href="${esc(u)}" target="_blank" rel="noopener nofollow">${esc(namaPlatform(u))}</a>`).join(", ")}</p>` : "";
};

const tempatHtml = (l) => `<li>
  <div class="tempat-kepala">
    <strong>${esc(l.nama)}</strong>
    ${l.di_peta && l.id_peta ? `<a class="lencana-peta ada" href="../#${encodeURIComponent(l.id_peta)}">Lihat di peta</a>` : l.id_medsos && l.lat != null ? `<a class="lencana-peta medsos" href="../#${encodeURIComponent(l.id_medsos)}">Di peta sebagai kabar medsos</a>` : `<span class="lencana-peta belum">Belum ada di peta</span>`}
  </div>
  <p class="kecil">${esc([l.kabupaten, l.kecamatan && `Kec. ${l.kecamatan}`].filter(Boolean).join(" · ") || "Tempat tidak disebut")}${l.tanggal_terakhir ? ` · kabar terakhir ${esc(tgl(l.tanggal_terakhir))}` : ""}</p>
  <p>${esc(l.kabar_warganet)}</p>
  ${sumberHtml(l.sumber)}
</li>`;

/** Satu pokok yang bisa diketuk: judul dan hitungan di luar, ringkasan analisis dan tempatnya di dalam. */
const pokokHtml = ({ id, judul, ringkasan, lokasi = [] }) => {
  const kab = [...new Set(lokasi.map((l) => l.kabupaten).filter(Boolean))];
  const unggahan = lokasi.reduce((n, l) => n + (l.sumber ?? []).filter(aman).length, 0);
  const meta = lokasi.length ? `${lokasi.length} tempat · ${unggahan} unggahan${kab.length ? ` · ${kab.join(", ")}` : ""}` : "Tidak terikat satu tempat";
  return `<details class="pokok" id="${esc(id)}">
    <summary><span class="pokok-judul">${esc(judul)}</span><span class="pokok-meta">${esc(meta)}</span></summary>
    <div class="pokok-isi">
      <p class="label-kecil">Ringkasan analisis</p>
      <p>${esc(ringkasan)}</p>
      ${lokasi.length ? `<p class="label-kecil">Tempat yang disebut</p><ul class="tempat">${lokasi.map(tempatHtml).join("")}</ul>` : ""}
    </div>
  </details>`;
};

const angkaHtml = (daftar) => `<details class="pokok" id="angka-beredar">
  <summary><span class="pokok-judul">Angka yang saling berbeda</span><span class="pokok-meta">${daftar.length} angka beredar · bisa berbeda dengan angka BPBD di peta</span></summary>
  <div class="pokok-isi"><ul class="angka-beredar">${daftar.map((a) => `<li><span class="kecil">${esc(a.wilayah)}</span><strong>${esc(a.angka)}</strong>${sumberHtml([a.sumber])}</li>`).join("")}</ul></div>
</details>`;

/** Tab dipilih lewat segmen; #keluhan, #percakapan, atau #id-pokok di alamat membuka tab dan pokoknya. */
function pilihTab(nama) {
  for (const t of ["keluhan", "percakapan"]) $(`panel-${t}`).hidden = t !== nama;
  document.querySelector(`input[name="tab"][value="${nama}"]`).checked = true;
}
function ikutiAlamat() {
  const h = decodeURIComponent(location.hash.slice(1));
  if (h === "keluhan" || h === "percakapan") return pilihTab(h);
  const el = h ? document.getElementById(h) : null;
  if (el?.matches("details.pokok")) {
    pilihTab(el.closest(".panel").id.replace("panel-", ""));
    el.open = true;
    el.scrollIntoView({ block: "start" });
  }
}

try { if (localStorage.getItem("operasi.tema") === "gelap") document.body.classList.add("tema-gelap"); } catch {}

try {
  const res = await fetch("../data/percakapan-warganet.json");
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const d = await res.json();
  const m = d.metadata ?? {};
  const [awal, akhir] = String(m.periode_unggahan ?? "").split("/");
  $("pembuka").textContent = `Kabar soal desa yang kembali terisolasi di ${(m.wilayah ?? []).join(", ")}, dari unggahan ${tgl(awal)}–${tgl(akhir)} 2026. Dirangkum ${new Date(m.diperbarui).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} WIB.`;
  $("peringatan").textContent = "Belum dicek di lapangan. Pastikan ke BPBD atau relawan setempat sebelum dipakai untuk keputusan.";

  const g = kelompokPercakapan(d);
  const angka = d.angka_beredar ?? [];
  const keluhan = g.tanpaTema.length ? [...g.keluhan, { id: "kabar-lain", judul: "Kabar tempat lainnya", ringkasan: "Tempat yang disebut warganet tetapi belum kami masukkan ke satu pokok.", lokasi: g.tanpaTema }] : g.keluhan;
  const nPercakapan = g.percakapan.length + (angka.length ? 1 : 0);
  $("tab-keluhan").textContent = `Keluhan warga (${keluhan.length})`;
  $("tab-percakapan").textContent = `Percakapan (${nPercakapan})`;
  $("ringkas").textContent = `${keluhan.length} pokok keluhan dari ${(d.lokasi ?? []).length} tempat · ${nPercakapan} arus percakapan`;
  $("daftar-keluhan").innerHTML = keluhan.map(pokokHtml).join("") || `<p class="kecil">Belum ada data.</p>`;
  $("daftar-percakapan").innerHTML = (g.percakapan.map(pokokHtml).join("") + (angka.length ? angkaHtml(angka) : "")) || `<p class="kecil">Belum ada data.</p>`;

  $("cakupan").innerHTML = `<p><strong>Dicari di:</strong> ${esc((m.platform_dicakup ?? []).join(", "))}.</p>
    <p><strong>Tidak terjangkau:</strong> ${esc((m.platform_tidak_dicakup ?? []).join(", "))}.</p>
    <p>${esc(m.privasi ?? "")}</p>
    <p>Bukan situs resmi pemerintah. <a href="../">Kembali ke peta operasi</a></p>`;

  document.querySelectorAll('input[name="tab"]').forEach((r) => r.addEventListener("change", () => {
    pilihTab(r.value);
    history.replaceState(null, "", `#${r.value}`);
  }));
  addEventListener("hashchange", ikutiAlamat);
  ikutiAlamat();
} catch (e) {
  $("pembuka").textContent = `Kabar warganet gagal dimuat (${e.message}). Periksa sinyal lalu muat ulang halaman.`;
}
