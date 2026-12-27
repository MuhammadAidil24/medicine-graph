<script setup>
import { ref, computed, onMounted } from "vue";
import { Route } from "@lucide/vue";
import { api, pakaiAksi } from "../api.js";
import { bentukJalur } from "../graf.js";
import GambarGraf from "../komponen/GambarGraf.vue";

const { memuat, pesan, kerjakan } = pakaiAksi();
const namaObat = ref([]);
const awal = ref("Komix Herbal Tube");
const tujuan = ref("Bodrex Flu Batuk PE");
const mode = ref("pendek");
const jalur = ref(null);
const terpilih = ref(0);

onMounted(() =>
  kerjakan(async () => {
    namaObat.value = (await api("/nama"))
      .filter((n) => n.label === "Obat")
      .map((n) => n.nama);
  }),
);
const cari = () =>
  kerjakan(async () => {
    jalur.value = await api(
      "/jalur?" +
        new URLSearchParams({
          awal: awal.value,
          tujuan: tujuan.value,
          mode: mode.value,
        }),
    );
    terpilih.value = 0;
  });
const graf = computed(() =>
  jalur.value?.length ? bentukJalur(jalur.value[terpilih.value]) : null,
);
</script>

<template>
  <div class="space-y-5">
    <div>
      <h2 class="judul">Jalur Graf</h2>
      <p class="subjudul">
        Lihat bagaimana dua obat terhubung lewat zat aktifnya.
      </p>
    </div>
    <form
      class="kartu grid items-end gap-4 md:grid-cols-2 xl:grid-cols-[1fr_1fr_1fr_auto]"
      @submit.prevent="cari"
    >
      <label class="grid gap-1.5 text-xs font-medium text-slate-600"
        >Obat awal
        <select v-model="awal" class="isian">
          <option v-for="n in namaObat" :key="n">{{ n }}</option>
        </select>
      </label>
      <label class="grid gap-1.5 text-xs font-medium text-slate-600"
        >Obat tujuan
        <select v-model="tujuan" class="isian">
          <option v-for="n in namaObat" :key="n">{{ n }}</option>
        </select>
      </label>
      <label class="grid gap-1.5 text-xs font-medium text-slate-600"
        >Jenis jalur
        <select v-model="mode" class="isian">
          <option value="pendek">Shortest path</option>
          <option value="semua">Variable-length (1 sampai 4 relasi)</option>
        </select>
      </label>
      <button class="tombol" :disabled="memuat">
        <Route class="h-4 w-4" /> Cari jalur
      </button>
    </form>
    <p v-if="pesan" class="pesan-error" role="alert">{{ pesan }}</p>
    <p v-if="!jalur" class="kartu text-center text-sm text-slate-500">
      Pilih dua obat, lalu klik Cari jalur.
    </p>
    <p
      v-else-if="!jalur.length"
      class="kartu text-center text-sm text-slate-500"
    >
      Kedua obat tidak terhubung lewat zat aktif.
    </p>
    <div v-if="graf" class="grid gap-6 xl:grid-cols-12">
      <div class="space-y-2 xl:col-span-5">
        <p class="judul-kartu">
          {{ jalur.length }} jalur{{
            jalur.length === 10 ? " (maksimal 10 ditampilkan)" : ""
          }}
        </p>
        <button
          v-for="(j, i) in jalur"
          :key="i"
          @click="terpilih = i"
          class="block w-full cursor-pointer rounded-lg border px-4 py-3 text-left text-sm transition"
          :class="
            i === terpilih
              ? 'border-teal-600 bg-teal-50 text-teal-900'
              : 'border-slate-200 bg-white hover:translate-x-1 hover:border-teal-400'
          "
        >
          {{ j.node.map((n) => n.nama).join(" → ") }}
        </button>
      </div>
      <GambarGraf class="min-w-0 self-start xl:col-span-7" :graf="graf" />
    </div>
  </div>
</template>
