import { run } from "./db.js";

// ---------- BACA ----------
export const cariObat = (q) =>
  run(
    `MATCH (o:Obat)
   WHERE toLower(o.nama) CONTAINS toLower($q)
      OR EXISTS { MATCH (o)-[:MENGANDUNG|INDIKASI_UNTUK]->(n) WHERE toLower(n.nama) CONTAINS toLower($q) }
   RETURN o.nama AS nama, o.indikasi AS indikasi, coalesce(o.sumber, 'dataset') AS sumber,
     COLLECT { MATCH (o)-[:INDIKASI_UNTUK]->(k) RETURN k.nama ORDER BY k.nama } AS kondisi,
     COLLECT { MATCH (o)-[:MENGANDUNG]->(z) RETURN z.nama ORDER BY z.nama } AS zat,
     COLLECT { MATCH (o)-[:MEMILIKI_EFEK]->(e) RETURN e.nama ORDER BY e.nama } AS efek
   ORDER BY sumber DESC, nama`,
    { q },
  );

// Semua nama node, dipakai LLM dan pilihan di tampilan nanti
export const semuaNama = () =>
  run(
    `MATCH (n:Obat|Kondisi|ZatAktif|EfekSamping)
   RETURN n.nama AS nama, labels(n)[0] AS label ORDER BY label, nama`,
  );

// ---------- TULIS (hanya data buatan pengguna yang boleh diubah dan dihapus) ----------
export const tambahObat = (nama, indikasi, kondisi) =>
  run(
    `MATCH (k:Kondisi {nama: $kondisi})
   CREATE (o:Obat {nama: $nama, indikasi: $indikasi, sumber: 'pengguna'})
   CREATE (o)-[:INDIKASI_UNTUK]->(k)
   RETURN o.nama AS nama, k.nama AS kondisi`,
    { nama, indikasi, kondisi },
  );

export const ubahObat = (nama, indikasi) =>
  run(
    `MATCH (o:Obat {nama: $nama, sumber: 'pengguna'})
   SET o.indikasi = $indikasi
   RETURN o.nama AS nama, o.indikasi AS indikasi`,
    { nama, indikasi },
  );

export const hapusObat = (nama) =>
  run(
    `MATCH (o:Obat {nama: $nama, sumber: 'pengguna'})
   WITH o, o.nama AS nama
   DETACH DELETE o
   RETURN nama`,
    { nama },
  );

// ---------- AGREGASI ----------
export async function statistik() {
  const node = await run(
    "MATCH (n) RETURN labels(n)[0] AS label, count(*) AS jumlah ORDER BY jumlah DESC",
  );
  const relasi = await run(
    "MATCH ()-[r]->() RETURN type(r) AS relasi, count(*) AS jumlah ORDER BY jumlah DESC",
  );
  const zat = await run(
    `MATCH (o:Obat)-[:MENGANDUNG]->(z:ZatAktif)
     RETURN z.nama AS nama, count(o) AS jumlah ORDER BY jumlah DESC, nama LIMIT 10`,
  );
  const efek = await run(
    `MATCH (o:Obat)-[:MEMILIKI_EFEK]->(e:EfekSamping)
     RETURN e.nama AS nama, count(o) AS jumlah ORDER BY jumlah DESC, nama LIMIT 10`,
  );
  return { node, relasi, zat, efek };
}

// ---------- MULTI-HOP: Obat -> ZatAktif <- Obat lain ----------
export const obatMirip = (nama) =>
  run(
    `MATCH (:Obat {nama: $nama})-[:MENGANDUNG]->(z:ZatAktif)<-[:MENGANDUNG]-(lain:Obat)
   WITH lain, z ORDER BY z.nama
   RETURN lain.nama AS nama, count(z) AS zat_sama, collect(z.nama) AS zat
   ORDER BY zat_sama DESC, nama LIMIT 10`,
    { nama },
  );

// Obat untuk suatu kondisi yang tidak tercatat punya efek tertentu
export const obatTanpaEfek = (kondisi, efek) =>
  run(
    `MATCH (o:Obat)-[:INDIKASI_UNTUK]->(:Kondisi {nama: $kondisi})
   WHERE NOT EXISTS { (o)-[:MEMILIKI_EFEK]->(:EfekSamping {nama: $efek}) }
   RETURN o.nama AS nama, EXISTS { (o)-[:MEMILIKI_EFEK]->() } AS ada_data_efek
   ORDER BY nama`,
    { kondisi, efek },
  );

// ---------- JALUR antara dua obat lewat zat aktif ----------
// Bentuk hasil: daftar node dan relasi, supaya nanti gampang digambar
const BENTUK_JALUR = `RETURN length(p) AS panjang,
   [n IN nodes(p) | {nama: n.nama, label: labels(n)[0]}] AS node,
   [r IN relationships(p) | {dari: startNode(r).nama, ke: endNode(r).nama, tipe: type(r)}] AS relasi`;

export const jalurTerpendek = (awal, tujuan) =>
  run(
    `MATCH (a:Obat {nama: $awal}), (b:Obat {nama: $tujuan})
   MATCH p = shortestPath((a)-[:MENGANDUNG*..6]-(b))
   ${BENTUK_JALUR}`,
    { awal, tujuan },
  );

export const semuaJalur = (awal, tujuan) =>
  run(
    `MATCH (a:Obat {nama: $awal}), (b:Obat {nama: $tujuan})
   MATCH p = (a)-[:MENGANDUNG*1..4]-(b)
   ${BENTUK_JALUR} ORDER BY panjang LIMIT 10`,
    { awal, tujuan },
  );

// ---------- GDS ----------
// Salinan graf di memori hilang tiap Neo4j restart, jadi dicek dulu dan dibuat kalau belum ada
async function siapkanGraf() {
  const [g] = await run(
    `CALL gds.graph.exists('graf-obat') YIELD exists RETURN exists`,
  );
  if (g.exists) return;
  await run(
    `CALL gds.graph.project('graf-obat', ['Obat', 'ZatAktif', 'Kondisi'], {
       MENGANDUNG: {orientation: 'UNDIRECTED'},
       INDIKASI_UNTUK: {orientation: 'UNDIRECTED'}
     }) YIELD graphName RETURN graphName`,
  );
}

export async function pageRankZat() {
  await siapkanGraf();
  return run(
    `CALL gds.pageRank.stream('graf-obat') YIELD nodeId, score
     WITH gds.util.asNode(nodeId) AS n, score
     WHERE n:ZatAktif
     RETURN n.nama AS nama, round(score, 4) AS skor
     ORDER BY skor DESC LIMIT 10`,
  );
}

// Nomor komunitas sudah disimpan ke node di Tahap 3, jadi di sini tinggal dibaca
export const komunitas = () =>
  run(
    `MATCH (o:Obat)-[:MENGANDUNG]->(z:ZatAktif)
   WHERE o.komunitas IS NOT NULL
   WITH o.komunitas AS komunitas, z.nama AS zat, count(*) AS n
   ORDER BY n DESC, zat
   WITH komunitas, collect(zat)[..3] AS zat_utama
   RETURN komunitas, zat_utama,
     COUNT { MATCH (x:Obat) WHERE x.komunitas = komunitas } AS jumlah_obat
   ORDER BY jumlah_obat DESC`,
  );

// ---------- UNTUK LLM ----------
export const detailObat = (nama) =>
  run(
    `MATCH (o:Obat {nama: $nama})
   RETURN o.nama AS nama, o.indikasi AS indikasi,
     COLLECT { MATCH (o)-[:INDIKASI_UNTUK]->(k) RETURN k.nama ORDER BY k.nama } AS kondisi,
     COLLECT { MATCH (o)-[:MENGANDUNG]->(z) RETURN z.nama ORDER BY z.nama } AS zat,
     COLLECT { MATCH (o)-[:MEMILIKI_EFEK]->(e) RETURN e.nama ORDER BY e.nama } AS efek`,
    { nama },
  );

// Syarat yang tidak disebut (null) diabaikan
export const obatDengan = (kondisi, zat, efek) =>
  run(
    `MATCH (o:Obat)
   WHERE ($kondisi IS NULL OR EXISTS { (o)-[:INDIKASI_UNTUK]->(:Kondisi {nama: $kondisi}) })
     AND ($zat IS NULL OR EXISTS { (o)-[:MENGANDUNG]->(:ZatAktif {nama: $zat}) })
     AND ($efek IS NULL OR EXISTS { (o)-[:MEMILIKI_EFEK]->(:EfekSamping {nama: $efek}) })
   RETURN o.nama AS nama ORDER BY nama`,
    { kondisi, zat, efek },
  );
