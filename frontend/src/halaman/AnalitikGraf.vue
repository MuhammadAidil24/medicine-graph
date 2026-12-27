<script setup>
import { ref, computed, onMounted } from "vue";
import {
  CircleDot,
  Share2,
  Pill,
  Thermometer,
  FlaskConical,
  Activity,
} from "@lucide/vue";
import { api, pakaiAksi } from "../api.js";
import { WARNA } from "../graf.js";
import AngkaNaik from "../komponen/AngkaNaik.vue";
import GrafikBatang from "../komponen/GrafikBatang.vue";

const { memuat, pesan, kerjakan } = pakaiAksi();
const data = ref(null);

onMounted(() =>
  kerjakan(async () => {
    const [statistik, pagerank, komunitas] = await Promise.all([
      api("/statistik"),
      api("/pagerank"),
      api("/komunitas"),
    ]);
    data.value = { ...statistik, pagerank, komunitas };
  }),
);

const jumlahNode = (label) =>
  data.value.node.find((n) => n.label === label)?.jumlah ?? 0;
const total = (daftar) => daftar.reduce((a, x) => a + x.jumlah, 0);
const kartu = computed(() => [
  {
    judul: "Total node",
    nilai: total(data.value.node),
    ikon: CircleDot,
    gaya: "bg-slate-100 text-slate-700",
  },
  {
    judul: "Total relasi",
    nilai: total(data.value.relasi),
    ikon: Share2,
    gaya: "bg-slate-100 text-slate-700",
  },
  {
    judul: "Obat",
    nilai: jumlahNode("Obat"),
    ikon: Pill,
    gaya: "bg-teal-50 text-teal-700",
  },
  {
    judul: "Kondisi",
    nilai: jumlahNode("Kondisi"),
    ikon: Thermometer,
    gaya: "bg-amber-50 text-amber-700",
  },
  {
    judul: "Zat aktif",
    nilai: jumlahNode("ZatAktif"),
    ikon: FlaskConical,
    gaya: "bg-violet-50 text-violet-700",
  },
  {
    judul: "Efek samping",
    nilai: jumlahNode("EfekSamping"),
    ikon: Activity,
    gaya: "bg-red-50 text-red-700",
  },
]);
</script>

<template>
  <div class="space-y-6">
    <div>
      <h2 class="judul">Dashboard</h2>
      <p class="subjudul">Ringkasan isi graf dan hasil analisis GDS.</p>
    </div>
    <p v-if="pesan" class="pesan-error" role="alert">{{ pesan }}</p>
    <p v-if="memuat" class="kartu text-center text-sm text-slate-500">
      Memuat data dari Neo4j...
    </p>

    <template v-if="data">
      <div class="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <div
          v-for="k in kartu"
          :key="k.judul"
          class="kartu kartu-hidup group flex items-center gap-4"
        >
          <div
            class="hidden h-11 w-11 shrink-0 items-center justify-center rounded-lg transition-transform group-hover:scale-110 sm:flex"
            :class="k.gaya"
          >
            <component :is="k.ikon" class="h-5 w-5" />
          </div>
          <div>
            <p class="text-xs font-medium text-slate-500">{{ k.judul }}</p>
            <p class="text-2xl font-bold text-slate-900">
              <AngkaNaik :nilai="k.nilai" />
            </p>
          </div>
        </div>
      </div>

      <div class="grid gap-6 xl:grid-cols-2">
        <div class="kartu">
          <h3 class="judul-kartu mb-4">Zat aktif paling sering dipakai</h3>
          <GrafikBatang
            :data="data.zat"
            kolom="jumlah"
            keterangan="Jumlah obat"
            :warna="WARNA.ZatAktif"
          />
        </div>
        <div class="kartu">
          <h3 class="judul-kartu mb-4">Efek samping paling sering tercatat</h3>
          <GrafikBatang
            :data="data.efek"
            kolom="jumlah"
            keterangan="Jumlah obat"
            :warna="WARNA.EfekSamping"
          />
        </div>
        <div class="kartu">
          <h3 class="judul-kartu">PageRank zat aktif</h3>
          <p class="mb-3 text-xs text-slate-500">
            Skor tinggi berarti sentral di graf, bukan paling manjur.
          </p>
          <table class="w-full text-left text-sm">
            <thead class="border-b border-slate-200 text-xs text-slate-500">
              <tr>
                <th class="py-2 font-medium">Zat aktif</th>
                <th class="py-2 text-right font-medium">Skor</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-for="z in data.pagerank" :key="z.nama">
                <td class="py-2 font-medium">{{ z.nama }}</td>
                <td class="py-2 text-right tabular-nums">
                  {{
                    z.skor.toLocaleString("id-ID", { minimumFractionDigits: 4 })
                  }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="kartu">
          <h3 class="judul-kartu">Kelompok obat (Louvain)</h3>
          <p class="mb-3 text-xs text-slate-500">
            Obat yang kandungannya mirip terkumpul otomatis.
          </p>
          <table class="w-full text-left text-sm">
            <thead class="border-b border-slate-200 text-xs text-slate-500">
              <tr>
                <th class="py-2 font-medium">Zat utama</th>
                <th class="py-2 text-right font-medium">Jumlah obat</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-for="k in data.komunitas" :key="k.komunitas">
                <td class="py-2.5">
                  <span
                    v-for="z in k.zat_utama"
                    :key="z"
                    class="mr-1.5 mb-1 inline-block rounded-full bg-violet-50 px-2.5 py-0.5 text-xs font-medium text-violet-700"
                    >{{ z }}</span
                  >
                </td>
                <td class="py-2.5 text-right font-semibold tabular-nums">
                  {{ k.jumlah_obat }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>
  </div>
</template>
