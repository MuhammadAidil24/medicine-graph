<script setup>
import { ref, nextTick, onMounted } from "vue";
import { Bot, Send } from "@lucide/vue";
import { api, pakaiAksi } from "../api.js";
import { grafDariJawaban } from "../graf.js";
import GambarGraf from "../komponen/GambarGraf.vue";

const CONTOH = [
  "Obat batuk apa saja yang tidak tercatat menyebabkan kantuk?",
  "Obat apa yang kandungannya mirip dengan Bodrex Flu Batuk PE?",
  "Zat aktif apa yang memiliki nilai PageRank tertinggi?",
];
const { memuat, pesan, kerjakan } = pakaiAksi();
const pertanyaan = ref("");
const chat = ref([]); // { dari: 'saya' | 'ai', teks, query }
const graf = ref(null);
const judulGraf = ref("");
const kotakChat = ref(null);

async function gulirKeBawah() {
  await nextTick();
  kotakChat.value.scrollTop = kotakChat.value.scrollHeight;
}

async function tanya(teks) {
  if (memuat.value) return;
  chat.value.push({ dari: "saya", teks });
  pertanyaan.value = "";
  gulirKeBawah();
  await kerjakan(async () => {
    const h = await api("/tanya", "POST", { pertanyaan: teks });
    const isian = Object.values(h.isian).join(", ");
    chat.value.push({
      dari: "ai",
      teks: h.jawaban,
      query: h.tugas && h.tugas + (isian && ` (${isian})`),
    });
    const baru = h.tugas ? grafDariJawaban(h) : null;
    if (baru?.node.length) {
      // graf di kiri mengikuti jawaban terakhir
      graf.value = baru;
      judulGraf.value = teks;
    }
  });
  gulirKeBawah();
}

// Graf awal diambil langsung dari Neo4j, tanpa memakai kuota LLM
onMounted(() =>
  kerjakan(async () => {
    const obat = "Bodrex Flu Batuk PE";
    graf.value = grafDariJawaban({
      tugas: "obat_mirip",
      isian: { obat },
      data: { obat: await api("/mirip?obat=" + encodeURIComponent(obat)) },
    });
    judulGraf.value = `Contoh: obat yang kandungannya mirip ${obat}`;
  }),
);

// LLM kadang menulis **tebal** ala Markdown: potongan bernomor ganjil adalah teks di antara dua **
const potong = (teks) => teks.split("**");
</script>

<template>
  <div class="space-y-5">
    <div>
      <h2 class="judul">Graf & AI Assistant</h2>
      <p class="subjudul">
        Tanya di kanan, lalu lihat data yang dipakai menjawab di kiri.
      </p>
    </div>

    <div class="grid gap-6 xl:grid-cols-12">
      <div class="min-w-0 space-y-3 xl:col-span-7">
        <p class="judul-kartu">{{ judulGraf }}</p>
        <GambarGraf v-if="graf" :graf="graf" />
        <p class="text-xs text-slate-500">
          Sorot node untuk melihat hubungannya, klik untuk detail, geser untuk
          memindahkan.
        </p>
      </div>

      <div
        class="flex h-[600px] min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm xl:col-span-5"
      >
        <div
          class="flex items-center gap-3 border-b border-slate-100 bg-slate-50 px-4 py-3"
        >
          <div
            class="flex h-9 w-9 items-center justify-center rounded-full bg-teal-700 text-white"
          >
            <Bot class="h-5 w-5" />
          </div>
          <div>
            <h3 class="text-sm font-bold text-slate-900">AI Assistant</h3>
            <p class="text-xs text-slate-500">
              Menjawab hanya dari data di Neo4j
            </p>
          </div>
        </div>

        <div
          ref="kotakChat"
          class="flex-1 space-y-3 overflow-y-auto p-4"
          aria-live="polite"
        >
          <div v-if="!chat.length" class="space-y-2">
            <p class="mb-3 text-sm text-slate-600">
              Tanyakan obat batuk, flu, pilek, atau maag. Bisa mulai dari sini:
            </p>
            <button
              v-for="c in CONTOH"
              :key="c"
              @click="tanya(c)"
              :disabled="memuat"
              class="block w-full cursor-pointer rounded-lg border border-teal-200 bg-teal-50/60 px-3.5 py-2.5 text-left text-sm text-teal-900 transition hover:translate-x-1 hover:border-teal-600 hover:bg-teal-50"
            >
              {{ c }}
            </button>
          </div>

          <div
            v-for="(c, i) in chat"
            :key="i"
            class="balon flex"
            :class="c.dari === 'saya' ? 'justify-end' : 'justify-start'"
          >
            <div
              class="max-w-[90%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed"
              :class="
                c.dari === 'saya'
                  ? 'rounded-br-sm bg-teal-700 text-white'
                  : 'rounded-bl-sm bg-slate-100'
              "
            >
              <p class="break-words whitespace-pre-line">
                <template v-for="(p, j) in potong(c.teks)" :key="j"
                  ><strong v-if="j % 2">{{ p }}</strong
                  ><template v-else>{{ p }}</template></template
                >
              </p>
              <p
                v-if="c.query"
                class="mt-2 border-t border-slate-200 pt-2 text-xs text-slate-500"
              >
                Query:
                <span class="font-medium text-teal-700">{{ c.query }}</span>
              </p>
            </div>
          </div>

          <div
            v-if="memuat && chat.length"
            class="balon flex items-center gap-3 text-xs text-slate-500"
          >
            <span
              class="titik flex gap-1 rounded-2xl rounded-bl-sm bg-slate-100 px-4 py-3.5"
              ><i></i><i></i><i></i
            ></span>
            Mengambil data dan menyusun jawaban
          </div>
          <p v-if="pesan" class="pesan-error" role="alert">{{ pesan }}</p>
        </div>

        <form
          class="flex gap-2 border-t border-slate-100 p-3"
          @submit.prevent="tanya(pertanyaan)"
        >
          <input
            v-model="pertanyaan"
            class="isian flex-1"
            maxlength="500"
            required
            aria-label="Pertanyaan"
            placeholder="Tulis pertanyaanmu"
          />
          <button class="tombol" :disabled="memuat">
            <Send class="h-4 w-4" /> Tanya
          </button>
        </form>
      </div>
    </div>
  </div>
</template>
