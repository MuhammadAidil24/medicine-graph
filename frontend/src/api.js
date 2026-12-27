import { ref } from "vue";

// Panggil backend. Kalau gagal, lempar pesan yang bisa dibaca pengguna.
export async function api(alamat, metode = "GET", isi) {
  const res = await fetch("/api" + alamat, {
    method: metode,
    headers: { "Content-Type": "application/json" },
    body: isi && JSON.stringify(isi),
  });
  const data = await res.json().catch(() => null); // backend mati: balasannya bukan JSON
  if (!res.ok)
    throw new Error(
      data?.pesan ??
        "Backend tidak bisa dihubungi. Pastikan npm run dev di folder backend masih jalan.",
    );
  return data;
}

// Dipakai semua halaman: menyimpan status "sedang memuat" dan pesan error
export function pakaiAksi() {
  const memuat = ref(false);
  const pesan = ref("");
  async function kerjakan(aksi) {
    memuat.value = true;
    pesan.value = "";
    try {
      await aksi();
    } catch (e) {
      pesan.value = e.message;
    }
    memuat.value = false;
  }
  return { memuat, pesan, kerjakan };
}
