<script setup>
import { ref, onMounted } from "vue";
import { Search } from "@lucide/vue";
import { api, pakaiAksi } from "../api.js";

const { memuat, pesan, kerjakan } = pakaiAksi();
const kata = ref("");
const obat = ref(null);

const cari = () =>
  kerjakan(async () => {
    obat.value = await api("/obat?q=" + encodeURIComponent(kata.value));
  });
onMounted(cari);
</script>

<template>
  <div class="space-y-5">
    <div>
      <h2 class="judul">Pencarian Obat</h2>
      <p class="subjudul">
        Cari berdasarkan nama obat, zat aktif, atau kondisi.
      </p>
    </div>
    <form class="flex gap-2" @submit.prevent="cari">
      <div class="relative flex-1">
        <Search
          class="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
        />
        <input
          v-model="kata"
          class="isian w-full py-2.5 pl-10"
          aria-label="Kata kunci"
          placeholder="Contoh: Bodrex, Paracetamol, Batuk"
        />
      </div>
      <button class="tombol" :disabled="memuat">Cari</button>
    </form>
    <p v-if="pesan" class="pesan-error" role="alert">{{ pesan }}</p>

    <template v-if="obat">
      <p class="text-sm text-slate-500">
        {{
          obat.length
            ? `${obat.length} obat ditemukan`
            : "Tidak ada obat yang cocok. Coba kata lain."
        }}
      </p>
      <div class="grid items-start gap-4 lg:grid-cols-2">
        <article v-for="o in obat" :key="o.nama" class="kartu kartu-hidup">
          <div class="flex items-start justify-between gap-3">
            <h3 class="text-lg font-bold text-slate-900">{{ o.nama }}</h3>
            <div class="flex shrink-0 flex-wrap justify-end gap-1">
              <span
                v-for="k in o.kondisi"
                :key="k"
                class="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800"
                >{{ k }}</span
              >
            </div>
          </div>
          <p class="mt-2 text-sm text-slate-600">
            {{ o.indikasi || "Kegunaan tidak tercatat." }}
          </p>
          <div class="mt-3 flex flex-wrap gap-1.5">
            <span
              v-for="z in o.zat"
              :key="z"
              class="rounded-full bg-violet-50 px-2.5 py-0.5 text-xs font-medium text-violet-700"
              >{{ z }}</span
            >
            <span v-if="!o.zat.length" class="text-xs text-slate-500"
              >Data zat aktif tidak tersedia</span
            >
          </div>
          <details class="mt-4 border-t border-slate-100 pt-3 text-sm">
            <summary class="cursor-pointer font-semibold text-teal-700">
              Lihat efek samping
            </summary>
            <p class="mt-2 text-slate-600">
              {{
                o.efek.join(", ") ||
                "Data tidak tersedia, bukan berarti tidak ada efek samping."
              }}
            </p>
          </details>
        </article>
      </div>
    </template>
  </div>
</template>
