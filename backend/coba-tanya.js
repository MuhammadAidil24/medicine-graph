// Menguji 3 pertanyaan bisnis. Jalankan saat backend hidup: node coba-tanya.js
// Pertanyaan lain: node coba-tanya.js "apa kandungan Promag?"
const daftar = process.argv[2]
  ? [process.argv[2]]
  : [
      "Obat batuk apa saja yang tidak tercatat menyebabkan kantuk?",
      "Obat apa yang kandungannya mirip dengan Bodrex Flu Batuk PE?",
      "Zat aktif apa yang memiliki nilai PageRank tertinggi?",
    ];
for (const pertanyaan of daftar) {
  const res = await fetch("http://localhost:3000/api/tanya", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ pertanyaan }),
  });
  const h = await res.json();
  console.log(`\nTANYA  : ${pertanyaan}`);
  console.log(
    res.ok
      ? `TUGAS  : ${h.tugas} ${JSON.stringify(h.isian)}\nJAWABAN: ${h.jawaban}`
      : `GAGAL  : ${h.pesan}`,
  );
}
