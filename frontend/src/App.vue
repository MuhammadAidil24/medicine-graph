<script setup>
import { shallowRef } from "vue";
import {
  LayoutDashboard,
  Search,
  Network,
  Route,
  Database,
  TriangleAlert,
} from "@lucide/vue";
import AnalitikGraf from "./halaman/AnalitikGraf.vue";
import CariObat from "./halaman/CariObat.vue";
import TanyaAI from "./halaman/TanyaAI.vue";
import JalurObat from "./halaman/JalurObat.vue";
import KelolaData from "./halaman/KelolaData.vue";

const MENU = [
  { nama: "Dashboard", ikon: LayoutDashboard, halaman: AnalitikGraf },
  { nama: "Pencarian Obat", ikon: Search, halaman: CariObat },
  { nama: "Graf & AI Assistant", ikon: Network, halaman: TanyaAI },
  { nama: "Jalur Graf", ikon: Route, halaman: JalurObat },
  { nama: "Data Pengguna", ikon: Database, halaman: KelolaData },
];
const aktif = shallowRef(MENU[0]);
</script>

<template>
  <div class="flex min-h-screen flex-col md:flex-row">
    <aside
      class="border-b border-slate-200 bg-white md:sticky md:top-0 md:h-screen md:w-64 md:shrink-0 md:border-r md:border-b-0"
    >
      <div class="flex items-center gap-3 border-b border-slate-100 px-5 py-4">
        <div
          class="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-700 text-lg font-bold text-white"
        >
          M
        </div>
        <div>
          <h1 class="font-bold text-slate-900">Medicine Graph</h1>
          <p class="text-xs text-slate-500">Asisten obat bebas</p>
        </div>
      </div>
      <nav class="flex gap-1 overflow-x-auto p-3 md:flex-col">
        <button
          v-for="m in MENU"
          :key="m.nama"
          @click="aktif = m"
          class="group flex shrink-0 cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:outline-none"
          :class="
            m === aktif
              ? 'bg-teal-50 text-teal-800 md:shadow-[inset_3px_0_0_#0f766e]'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          "
        >
          <component
            :is="m.ikon"
            class="h-4.5 w-4.5 transition-transform group-hover:scale-115"
          />
          {{ m.nama }}
        </button>
      </nav>
    </aside>

    <main class="min-w-0 flex-1 p-5 md:p-8">
      <div
        class="mb-6 flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900"
      >
        <TriangleAlert class="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <p>
          Informasi ini untuk edukasi,
          <strong>bukan pengganti saran dokter atau apoteker</strong>. Data:
          Pharma-safe Index Dataset, Mendeley Data (CC BY 4.0), sudah diolah.
        </p>
      </div>
      <!-- KeepAlive: isi chat tidak hilang saat pindah menu -->
      <Transition name="halaman" mode="out-in">
        <KeepAlive><component :is="aktif.halaman" /></KeepAlive>
      </Transition>
    </main>
  </div>
</template>
