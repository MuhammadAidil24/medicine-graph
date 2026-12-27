<script setup>
import { ref, watch, onMounted, onBeforeUnmount, onActivated } from "vue";
import cytoscape from "cytoscape";
import {
  forceSimulation,
  forceLink,
  forceManyBody,
  forceCollide,
  forceX,
  forceY,
} from "d3-force";
import { Plus, Minus, Maximize, X } from "@lucide/vue";
import { WARNA } from "../graf.js";

const props = defineProps({ graf: { type: Object, required: true } });
const wadah = ref(null);
const dipilih = ref(null); // isi panel detail: { nama, label, tetangga }
const NAMA_RELASI = {
  Kondisi: "INDIKASI_UNTUK",
  ZatAktif: "MENGANDUNG",
  EfekSamping: "MEMILIKI_EFEK",
};
const tanpaAnimasi = matchMedia("(prefers-reduced-motion: reduce)").matches;

const ukuranNode = (n) => Math.max(n.ukuran ?? 0, 64);
// Huruf dikecilkan kalau ada kata panjang, supaya "Dextromethorphan" tetap muat di lingkaran
const ukuranHuruf = (n) =>
  Math.min(
    9,
    (ukuranNode(n) - 6) /
      (0.6 * Math.max(...n.nama.split(" ").map((k) => k.length))),
  );

let cy = null; // cytoscape: menggambar graf
let simulasi = null; // d3-force: menghitung gerakannya

function gambar() {
  simulasi?.stop();
  cy?.destroy();
  dipilih.value = null;

  // ---------- 1. Siapkan node dan relasi ----------
  const id = (label, nama) => `${label}|${nama}`; // Guaifenesin adalah nama obat sekaligus nama zat
  const unik = [
    ...new Map(props.graf.node.map((n) => [id(n.label, n.nama), n])),
  ];
  const relasi = props.graf.relasi.map((r) => ({
    source: id(...r.dari),
    target: id(...r.ke),
    tipe: NAMA_RELASI[r.ke[0]],
  }));
  const ramai = relasi.length > 20; // graf ramai: nama relasi hanya muncul saat disorot

  cy = cytoscape({
    container: wadah.value,
    elements: [
      ...unik.map(([kunci, n]) => ({
        data: {
          id: kunci,
          nama: n.nama,
          label: n.label,
          warna: WARNA[n.label],
          ukuran: ukuranNode(n),
          huruf: ukuranHuruf(n),
        },
      })),
      ...relasi.map((r) => ({ data: { ...r } })),
    ],
    style: [
      {
        selector: "node",
        style: {
          width: "data(ukuran)",
          height: "data(ukuran)",
          "background-color": "data(warna)",
          label: "data(nama)",
          color: "#fff",
          "font-size": "data(huruf)",
          "font-weight": 600,
          "text-valign": "center",
          "text-wrap": "wrap",
          "text-max-width": (n) => n.data("ukuran") - 6,
          "overlay-opacity": 0,
          "border-width": 0,
          "border-color": "data(warna)",
          "border-opacity": 0.35,
          "transition-property": "border-width opacity",
          "transition-duration": "150ms",
        },
      },
      {
        selector: "edge",
        style: {
          width: 1.5,
          "line-color": "#cbd5e1",
          "target-arrow-color": "#cbd5e1",
          "target-arrow-shape": "triangle",
          "curve-style": "bezier",
          label: ramai ? "" : "data(tipe)",
          "font-size": 7,
          color: "#64748b",
          "text-rotation": "autorotate",
          "text-background-color": "#f8fafc",
          "text-background-opacity": 1,
          "text-background-padding": 2,
          "transition-property": "line-color target-arrow-color width opacity",
          "transition-duration": "150ms",
        },
      },
      { selector: "node.sorot", style: { "border-width": 7 } },
      {
        selector: "edge.sorot",
        style: {
          width: 3,
          "line-color": "#0f766e",
          "target-arrow-color": "#0f766e",
          label: "data(tipe)",
        },
      },
      { selector: ".pudar", style: { opacity: 0.15 } },
    ],
    layout: { name: "preset" },
    minZoom: 0.2,
    maxZoom: 2.5,
  });

  // ---------- 2. Gerakan: node saling menolak, relasi menarik seperti pegas ----------
  const tengah = (i) => (i - (unik.length - 1) / 2) * 150; // posisi berjajar untuk gambar jalur
  const titik = unik.map(([kunci, n], i) => ({
    id: kunci,
    jari: ukuranNode(n) / 2,
    // mulai berkumpul di tengah, lalu menyebar
    x: props.graf.lurus
      ? tengah(i) * 0.3
      : Math.cos(i * 2.4) * 8 * Math.sqrt(i),
    y: props.graf.lurus
      ? i % 2
        ? 40
        : -40
      : Math.sin(i * 2.4) * 8 * Math.sqrt(i),
  }));
  simulasi = forceSimulation(titik)
    .force(
      "relasi",
      forceLink(relasi.map((r) => ({ ...r })))
        .id((t) => t.id)
        .distance(130)
        .strength(props.graf.lurus ? 0.1 : 0.35),
    )
    .force("tolak", forceManyBody().strength(-650))
    .force(
      "tabrakan",
      forceCollide((t) => t.jari + 10),
    )
    .force(
      "x",
      forceX((_, i) => (props.graf.lurus ? tengah(i) : 0)).strength(
        props.graf.lurus ? 0.5 : 0.06,
      ),
    )
    .force("y", forceY(0).strength(props.graf.lurus ? 0.3 : 0.09))
    .stop();

  let ikutiKamera = true; // berhenti begitu pengguna menggeser atau memperbesar sendiri
  const terapkan = () => {
    cy.batch(() =>
      titik.forEach((t) =>
        cy.getElementById(t.id).position({ x: t.x, y: t.y }),
      ),
    );
    if (ikutiKamera) cy.fit(undefined, 30);
  };
  if (tanpaAnimasi) {
    simulasi.tick(300);
    terapkan();
  } else {
    terapkan();
    simulasi.on("tick", terapkan).restart();
  }

  // ---------- 3. Geser node: yang terhubung ikut tertarik ----------
  const cariTitik = (node) => titik.find((t) => t.id === node.id());
  cy.on("grab", "node", (e) => {
    ikutiKamera = false;
    const t = cariTitik(e.target);
    [t.fx, t.fy] = [t.x, t.y]; // fx dan fy = posisi yang dikunci
    if (!tanpaAnimasi) simulasi.alphaTarget(0.3).restart();
  });
  cy.on("drag", "node", (e) => {
    const t = cariTitik(e.target);
    ({ x: t.fx, y: t.fy } = e.target.position());
    [t.x, t.y] = [t.fx, t.fy];
  });
  cy.on("free", "node", (e) => {
    const t = cariTitik(e.target);
    t.fx = t.fy = null;
    simulasi.alphaTarget(0);
  });
  cy.on("scrollzoom dragpan pinchzoom", () => {
    ikutiKamera = false;
  });

  // ---------- 4. Hover dan klik ----------
  let terkunci = null; // node yang diklik tetap tersorot
  const sorot = (node) =>
    cy.batch(() => {
      cy.elements().removeClass("sorot pudar");
      if (!node) return;
      const dekat = node.closedNeighborhood();
      cy.elements().not(dekat).addClass("pudar");
      node.addClass("sorot");
      node.connectedEdges().addClass("sorot");
    });
  cy.on("mouseover", "node", (e) => {
    wadah.value.style.cursor = "pointer";
    sorot(e.target);
  });
  cy.on("mouseout", "node", () => {
    wadah.value.style.cursor = "";
    sorot(terkunci);
  });
  cy.on("tap", (e) => {
    terkunci = e.target === cy || e.target.isEdge() ? null : e.target;
    sorot(terkunci);
    dipilih.value = terkunci && {
      nama: terkunci.data("nama"),
      label: terkunci.data("label"),
      tetangga: terkunci.neighborhood("node").map((n) => n.data("nama")),
    };
  });
  tutupPanel = () => {
    terkunci = null;
    dipilih.value = null;
    sorot(null);
  };
  aturZoom = (kali) => {
    ikutiKamera = false;
    cy.animate({
      zoom: {
        level: cy.zoom() * kali,
        renderedPosition: { x: cy.width() / 2, y: cy.height() / 2 },
      },
      duration: 200,
    });
  };
  pasLayar = () => {
    cy.animate({ fit: { padding: 30 }, duration: 300 });
  };
}
let tutupPanel, aturZoom, pasLayar;

onMounted(gambar);
watch(() => props.graf, gambar); // gambar ulang saat datanya berganti
onActivated(() => cy?.resize()); // kembali dari menu lain
onBeforeUnmount(() => {
  simulasi?.stop();
  cy?.destroy();
});
</script>

<template>
  <div class="kartu">
    <div class="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
      <span
        v-for="(warna, label) in WARNA"
        :key="label"
        class="flex items-center gap-1.5"
      >
        <i class="h-3 w-3 rounded-full" :style="{ background: warna }"></i
        >{{ label }}
      </span>
    </div>
    <div class="relative overflow-hidden rounded-lg bg-slate-50">
      <div ref="wadah" class="h-[460px]"></div>

      <Transition name="panel">
        <aside
          v-if="dipilih"
          class="absolute top-3 right-3 max-h-[calc(100%-1.5rem)] w-52 overflow-y-auto rounded-lg border border-slate-200 bg-white p-3.5 text-sm shadow-lg"
        >
          <div class="flex items-start justify-between gap-2">
            <span
              class="rounded-full px-2.5 py-0.5 text-xs font-medium text-white"
              :style="{ background: WARNA[dipilih.label] }"
              >{{ dipilih.label }}</span
            >
            <button
              class="cursor-pointer text-slate-400 transition hover:text-slate-900"
              aria-label="Tutup detail"
              @click="tutupPanel()"
            >
              <X class="h-4 w-4" />
            </button>
          </div>
          <p class="mt-2 font-bold text-slate-900">{{ dipilih.nama }}</p>
          <p class="mt-2 text-xs text-slate-500">
            Terhubung ke {{ dipilih.tetangga.length }} node di gambar ini
          </p>
          <ul class="mt-1 space-y-0.5 text-xs text-slate-700">
            <li v-for="t in dipilih.tetangga" :key="t">{{ t }}</li>
          </ul>
        </aside>
      </Transition>

      <div
        class="absolute right-3 bottom-3 flex overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm"
      >
        <button
          class="tombol-graf"
          aria-label="Perbesar"
          @click="aturZoom(1.3)"
        >
          <Plus class="h-4 w-4" />
        </button>
        <button
          class="tombol-graf"
          aria-label="Perkecil"
          @click="aturZoom(1 / 1.3)"
        >
          <Minus class="h-4 w-4" />
        </button>
        <button
          class="tombol-graf"
          aria-label="Paskan ke layar"
          @click="pasLayar()"
        >
          <Maximize class="h-4 w-4" />
        </button>
      </div>
    </div>
  </div>
</template>
