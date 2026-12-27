import * as db from "./queries.js";
import { tanyaLLM } from "./llm.js";

// Daftar tugas yang boleh dipilih LLM. "butuh" = isian wajib, "boleh" = isian pilihan.
// Nilai di sebelah kanan adalah label node yang harus cocok.
const TUGAS = {
  obat_mirip: {
    untuk:
      "mencari obat yang kandungannya mirip atau sama dengan suatu obat, termasuk alternatif dan risiko dosis ganda",
    butuh: { obat: "Obat" },
    jalankan: async ({ obat }) => ({
      keterangan: "Hanya 10 yang paling mirip, bukan semuanya",
      obat: await db.obatMirip(obat),
    }),
  },
  obat_tanpa_efek: {
    untuk:
      "mencari obat untuk suatu kondisi yang TIDAK punya efek samping tertentu",
    butuh: { kondisi: "Kondisi", efek: "EfekSamping" },
    jalankan: async ({ kondisi, efek }) => {
      const obat = await db.obatTanpaEfek(kondisi, efek);
      const cocok = obat.filter((o) => o.ada_data_efek).map((o) => o.nama);
      const ragu = obat.filter((o) => !o.ada_data_efek).map((o) => o.nama);
      return {
        jumlah_cocok: cocok.length,
        cocok,
        jumlah_tidak_bisa_dipastikan: ragu.length,
        tidak_bisa_dipastikan_karena_data_efek_kosong: ragu,
      };
    },
  },
  obat_dengan: {
    untuk:
      "mencari daftar obat berdasarkan kondisi, zat aktif, dan/atau efek samping yang dimiliki",
    boleh: { kondisi: "Kondisi", zat: "ZatAktif", efek: "EfekSamping" },
    jalankan: async ({ kondisi = null, zat = null, efek = null }) => {
      const obat = await db.obatDengan(kondisi, zat, efek);
      return { jumlah: obat.length, obat: obat.map((o) => o.nama) };
    },
  },
  detail_obat: {
    untuk: "menjelaskan satu obat: kegunaan, kandungan, efek samping",
    butuh: { obat: "Obat" },
    jalankan: ({ obat }) => db.detailObat(obat),
  },
  jalur_obat: {
    untuk: "mencari hubungan atau jalur terpendek antara dua obat",
    butuh: { awal: "Obat", tujuan: "Obat" },
    jalankan: ({ awal, tujuan }) =>
      awal === tujuan ? [] : db.jalurTerpendek(awal, tujuan),
  },
  pagerank_zat: {
    untuk: "zat aktif paling penting, sentral, atau berpengaruh (PageRank)",
    jalankan: () => db.pageRankZat(),
  },
  komunitas_obat: {
    untuk: "kelompok atau komunitas obat (Louvain)",
    jalankan: () => db.komunitas(),
  },
};

// ---------- LANGKAH 1: LLM memilih tugas ----------
function instruksiMemilih(daftarNama) {
  const tugas = Object.entries(TUGAS).map(
    ([nama, t]) =>
      `- ${nama}: ${t.untuk}. Isian wajib: ${Object.keys(t.butuh ?? {}).join(", ") || "tidak ada"}. Isian pilihan: ${Object.keys(t.boleh ?? {}).join(", ") || "tidak ada"}.`,
  );
  const nama = ["Obat", "Kondisi", "ZatAktif", "EfekSamping"].map(
    (label) =>
      `${label}: ${daftarNama
        .filter((n) => n.label === label)
        .map((n) => n.nama)
        .join("; ")}`,
  );
  return `Tugasmu memilih SATU tugas yang paling cocok untuk pertanyaan pengguna tentang obat bebas.
Balas HANYA dengan JSON, contoh: {"tugas": "obat_tanpa_efek", "isian": {"kondisi": "Batuk", "efek": "Mengantuk"}}

Tugas yang tersedia:
${tugas.join("\n")}
- tidak_ada: pertanyaan di luar topik, atau nama yang ditanyakan tidak ada di daftar.

Isian harus disalin persis dari daftar nama ini, walaupun pengguna salah ketik atau menyingkat:
${nama.join("\n")}`;
}

async function pilihTugas(pertanyaan) {
  const daftarNama = await db.semuaNama();
  const balasan = await tanyaLLM(instruksiMemilih(daftarNama), pertanyaan);

  // LLM kadang membungkus JSON dengan teks lain, jadi ambil bagian { ... } saja
  let pilihan;
  try {
    pilihan = JSON.parse(balasan.match(/\{[\s\S]*\}/)[0]);
  } catch {
    return null;
  }

  // Jangan percaya begitu saja: tugas dan semua isian harus benar-benar ada
  if (!Object.hasOwn(TUGAS, pilihan.tugas)) return null;
  const { butuh = {}, boleh = {} } = TUGAS[pilihan.tugas];
  const isian = {};
  for (const [kunci, label] of Object.entries({ ...butuh, ...boleh })) {
    const nilai = pilihan.isian?.[kunci];
    if (!nilai) {
      if (kunci in butuh) return null;
      continue;
    }
    if (!daftarNama.some((n) => n.label === label && n.nama === nilai))
      return null;
    isian[kunci] = nilai;
  }
  // tanpa satu pun syarat, obat_dengan akan mengembalikan semua obat
  if (Object.keys(boleh).length && !Object.keys(isian).length) return null;
  return { tugas: pilihan.tugas, isian };
}

// ---------- LANGKAH 3: LLM menyusun jawaban dari data ----------
const INSTRUKSI_MENJAWAB = `Kamu asisten informasi obat bebas. Jawab dalam Bahasa Indonesia yang ringkas dan jelas.
Aturan:
- Gunakan HANYA isi DATA. Jangan menambah fakta dari pengetahuanmu sendiri.
- Kalau DATA berisi daftar, sebutkan jumlahnya dan SEMUA namanya. Jangan ada yang dilewat.
- Kalau ada obat yang tidak bisa dipastikan karena datanya kosong, sebutkan terpisah.
- "Tidak tercatat" bukan berarti pasti aman. Ingatkan ini kalau relevan.
- Obat dengan zat aktif yang sama berisiko dosis ganda kalau diminum bersamaan. Ingatkan ini kalau membahas obat mirip.
- PageRank dan komunitas menggambarkan struktur graf, bukan khasiat atau keamanan.
- Jangan mendiagnosis, meresepkan, atau menyarankan dosis.
- Tulis teks biasa tanpa format Markdown.`;

export async function jawabPertanyaan(pertanyaan) {
  const pilihan = await pilihTugas(pertanyaan); // 1. LLM memilih tugas
  if (!pilihan)
    return {
      pertanyaan,
      tugas: null,
      isian: {},
      data: null,
      jawaban:
        "Maaf, pertanyaan itu tidak bisa dijawab dari data yang ada. Coba tanyakan obat batuk, flu, pilek, atau maag, zat aktif, atau efek sampingnya.",
    };

  const data = await TUGAS[pilihan.tugas].jalankan(pilihan.isian); // 2. Neo4j mengambil data
  const jawaban = await tanyaLLM(
    INSTRUKSI_MENJAWAB, // 3. LLM menyusun kalimat
    `PERTANYAAN: ${pertanyaan}\nTUGAS: ${pilihan.tugas} ${JSON.stringify(pilihan.isian)}\nDATA: ${JSON.stringify(data)}`,
  );
  return { pertanyaan, ...pilihan, data, jawaban };
}
