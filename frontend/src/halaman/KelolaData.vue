<script setup>
import { ref, onMounted } from "vue";
import { Plus, Save, Trash2 } from "@lucide/vue";
import { api, pakaiAksi } from "../api.js";

const { memuat, pesan, kerjakan } = pakaiAksi();
const kondisi = ref([]);
const milikku = ref([]);
const baru = ref({ nama: "", indikasi: "", kondisi: "" });

async function muatUlang() {
  milikku.value = (await api("/obat?q=")).filter(
    (o) => o.sumber === "pengguna",
  );
}
const alamat = (o) => "/obat/" + encodeURIComponent(o.nama);

const tambah = () =>
  kerjakan(async () => {
    await api("/obat", "POST", baru.value);
    baru.value = { ...baru.value, nama: "", indikasi: "" };
    await muatUlang();
  });
const simpan = (o) =>
  kerjakan(async () => {
    await api(alamat(o), "PUT", { indikasi: o.indikasi });
    await muatUlang();
  });
const hapus = (o) =>
  kerjakan(async () => {
    await api(alamat(o), "DELETE");
    await muatUlang();
  });

onMounted(() =>
  kerjakan(async () => {
    kondisi.value = (await api("/nama"))
      .filter((n) => n.label === "Kondisi")
      .map((n) => n.nama);
    baru.value.kondisi = kondisi.value[0];
    await muatUlang();
  }),
);
</script>

<template>
  <div class="space-y-5">
    <div>
      <h2 class="judul">Data Pengguna</h2>
      <p class="subjudul">
        Hanya obat yang kamu tambahkan sendiri yang bisa diubah atau dihapus.
      </p>
    </div>
    <form
      class="kartu grid items-end gap-4 md:grid-cols-2 xl:grid-cols-[1fr_1.5fr_10rem_auto]"
      @submit.prevent="tambah"
    >
      <label class="grid gap-1.5 text-xs font-medium text-slate-600"
        >Nama obat
        <input v-model="baru.nama" class="isian" required maxlength="100" />
      </label>
      <label class="grid gap-1.5 text-xs font-medium text-slate-600"
        >Kegunaan
        <input v-model="baru.indikasi" class="isian" maxlength="300" />
      </label>
      <label class="grid gap-1.5 text-xs font-medium text-slate-600"
        >Kondisi
        <select v-model="baru.kondisi" class="isian">
          <option v-for="k in kondisi" :key="k">{{ k }}</option>
        </select>
      </label>
      <button class="tombol" :disabled="memuat">
        <Plus class="h-4 w-4" /> Tambah obat
      </button>
    </form>
    <p v-if="pesan" class="pesan-error" role="alert">{{ pesan }}</p>
    <div
      class="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm"
    >
      <table class="w-full text-left text-sm">
        <thead class="bg-slate-50 text-xs text-slate-500">
          <tr>
            <th class="px-4 py-3">Nama</th>
            <th class="px-4 py-3">Kegunaan</th>
            <th class="px-4 py-3">Kondisi</th>
            <th class="px-4 py-3">Aksi</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          <tr v-for="o in milikku" :key="o.nama">
            <td class="px-4 py-3 font-medium">{{ o.nama }}</td>
            <td class="px-4 py-3">
              <input
                v-model="o.indikasi"
                class="isian w-full min-w-40"
                :aria-label="`Kegunaan ${o.nama}`"
              />
            </td>
            <td class="px-4 py-3">{{ o.kondisi.join(", ") }}</td>
            <td class="px-4 py-3 whitespace-nowrap">
              <button
                class="mr-4 inline-flex cursor-pointer items-center gap-1 font-medium text-teal-700 hover:text-teal-900"
                :disabled="memuat"
                @click="simpan(o)"
              >
                <Save class="h-4 w-4" /> Simpan
              </button>
              <button
                class="inline-flex cursor-pointer items-center gap-1 font-medium text-red-600 hover:text-red-800"
                :disabled="memuat"
                @click="hapus(o)"
              >
                <Trash2 class="h-4 w-4" /> Hapus
              </button>
            </td>
          </tr>
          <tr v-if="!milikku.length">
            <td colspan="4" class="px-4 py-8 text-center text-slate-500">
              Belum ada. Tambahkan obat lewat formulir di atas.
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
