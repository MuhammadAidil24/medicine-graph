<script setup>
import { computed } from "vue";
import { Bar } from "vue-chartjs";
import {
  Chart,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
} from "chart.js";

Chart.register(BarElement, CategoryScale, LinearScale, Tooltip);

const props = defineProps({
  data: Array,
  kolom: String,
  warna: String,
  keterangan: String,
});

const isi = computed(() => ({
  labels: props.data.map((d) => d.nama),
  datasets: [
    {
      label: props.keterangan,
      data: props.data.map((d) => d[props.kolom]),
      backgroundColor: props.warna,
      borderRadius: 5,
    },
  ],
}));
const opsi = {
  indexAxis: "y",
  responsive: true,
  maintainAspectRatio: false,
  scales: {
    x: { beginAtZero: true, grid: { color: "#f1f5f9" } },
    // nama yang terlalu panjang dipotong; nama lengkapnya muncul saat batang disorot
    y: {
      grid: { display: false },
      ticks: {
        callback(v) {
          const t = this.getLabelForValue(v);
          return t.length > 24 ? t.slice(0, 23) + "…" : t;
        },
      },
    },
  },
};
</script>

<template>
  <div class="h-72"><Bar :data="isi" :options="opsi" /></div>
</template>
