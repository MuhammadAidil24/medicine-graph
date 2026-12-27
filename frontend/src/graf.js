export const WARNA = {
  Obat: "#0f766e",
  Kondisi: "#d97706",
  ZatAktif: "#7c3aed",
  EfekSamping: "#dc2626",
};

// Bentuk graf: { node: [{nama, label}], relasi: [{dari: [label, nama], ke: [label, nama]}] }

// Relasi MENGANDUNG selalu dari Obat ke ZatAktif
export const bentukJalur = (jalur) => ({
  node: jalur.node,
  relasi: jalur.relasi.map((r) => ({
    dari: ["Obat", r.dari],
    ke: ["ZatAktif", r.ke],
  })),
  lurus: true, // digambar berjajar dari kiri ke kanan
});

// Ubah data jawaban AI menjadi graf, sesuai tugas yang dipilih LLM
export function grafDariJawaban({ tugas, isian, data }) {
  const node = [],
    relasi = [];
  const sambung = (obat, label, nama) => {
    node.push({ nama: obat, label: "Obat" }, { nama, label });
    relasi.push({ dari: ["Obat", obat], ke: [label, nama] });
  };
  if (tugas === "obat_mirip") {
    const zat = new Set(data.obat.flatMap((o) => o.zat));
    zat.forEach((z) => sambung(isian.obat, "ZatAktif", z));
    data.obat.forEach((o) =>
      o.zat.forEach((z) => sambung(o.nama, "ZatAktif", z)),
    );
  } else if (tugas === "obat_tanpa_efek") {
    data.cocok.forEach((o) => sambung(o, "Kondisi", isian.kondisi));
  } else if (tugas === "obat_dengan") {
    data.obat.forEach((o) => {
      if (isian.kondisi) sambung(o, "Kondisi", isian.kondisi);
      if (isian.zat) sambung(o, "ZatAktif", isian.zat);
      if (isian.efek) sambung(o, "EfekSamping", isian.efek);
    });
  } else if (tugas === "detail_obat") {
    data.forEach((o) => {
      o.kondisi.forEach((x) => sambung(o.nama, "Kondisi", x));
      o.zat.forEach((x) => sambung(o.nama, "ZatAktif", x));
      o.efek.forEach((x) => sambung(o.nama, "EfekSamping", x));
    });
  } else if (tugas === "jalur_obat" && data.length) {
    return bentukJalur(data[0]);
  } else if (tugas === "pagerank_zat") {
    data.forEach((z) =>
      node.push({ nama: z.nama, label: "ZatAktif", ukuran: z.skor * 14 }),
    ); // makin sentral makin besar
  }
  return { node, relasi };
}
