import express from "express";
import cors from "cors";
import * as db from "./queries.js";
import { jawabPertanyaan } from "./tanya.js";

const app = express();
app.use(cors({ origin: "http://localhost:5173" })); // hanya tampilan web kita yang boleh mengakses
app.use(express.json());

const teks = (x) => String(x ?? "").trim();

// BACA
app.get("/api/obat", async (req, res) =>
  res.json(await db.cariObat(teks(req.query.q))),
);
app.get("/api/nama", async (req, res) => res.json(await db.semuaNama()));

// TULIS
app.post("/api/obat", async (req, res) => {
  const [nama, indikasi, kondisi] = [
    teks(req.body?.nama),
    teks(req.body?.indikasi),
    teks(req.body?.kondisi),
  ];
  if (!nama || !kondisi)
    return res.status(400).json({ pesan: "Nama dan kondisi wajib diisi." });
  const [hasil] = await db.tambahObat(nama, indikasi, kondisi);
  if (!hasil)
    return res.status(404).json({ pesan: `Kondisi "${kondisi}" tidak ada.` });
  res.status(201).json(hasil);
});
app.put("/api/obat/:nama", async (req, res) => {
  const [hasil] = await db.ubahObat(req.params.nama, teks(req.body?.indikasi));
  if (!hasil)
    return res
      .status(403)
      .json({ pesan: "Hanya obat buatan pengguna yang bisa diubah." });
  res.json(hasil);
});
app.delete("/api/obat/:nama", async (req, res) => {
  const [hasil] = await db.hapusObat(req.params.nama);
  if (!hasil)
    return res
      .status(403)
      .json({ pesan: "Hanya obat buatan pengguna yang bisa dihapus." });
  res.json(hasil);
});

// AGREGASI, MULTI-HOP, JALUR, GDS
app.get("/api/statistik", async (req, res) => res.json(await db.statistik()));
app.get("/api/mirip", async (req, res) =>
  res.json(await db.obatMirip(teks(req.query.obat))),
);
app.get("/api/jalur", async (req, res) => {
  const { awal, tujuan, mode } = req.query;
  if (!awal || !tujuan || awal === tujuan)
    return res.status(400).json({ pesan: "Isi awal dan tujuan yang berbeda." });
  res.json(
    mode === "semua"
      ? await db.semuaJalur(awal, tujuan)
      : await db.jalurTerpendek(awal, tujuan),
  );
});
app.get("/api/pagerank", async (req, res) => res.json(await db.pageRankZat()));
app.get("/api/komunitas", async (req, res) => res.json(await db.komunitas()));

// LLM
app.post("/api/tanya", async (req, res) => {
  const pertanyaan = teks(req.body?.pertanyaan);
  if (!pertanyaan || pertanyaan.length > 500)
    return res
      .status(400)
      .json({ pesan: "Pertanyaan wajib diisi, maksimal 500 karakter." });
  res.json(await jawabPertanyaan(pertanyaan));
});

// Semua error berakhir di sini
app.use((err, req, res, next) => {
  if (err.code === "Neo.ClientError.Schema.ConstraintValidationFailed")
    return res.status(409).json({ pesan: "Nama obat itu sudah ada." });
  console.error(err);
  res
    .status(500)
    .json({ pesan: "Terjadi kesalahan di server. Lihat terminal backend." });
});

const port = process.env.PORT || 3000;
app.listen(port, () =>
  console.log(`Backend jalan di http://localhost:${port}`),
);
