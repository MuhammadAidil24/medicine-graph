<script setup>
// Angka yang menghitung naik dari 0 sampai nilainya
import { ref, watch } from "vue";

const props = defineProps({ nilai: { type: Number, required: true } });
const tampil = ref(0);

watch(
  () => props.nilai,
  (tujuan) => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches)
      return (tampil.value = tujuan);
    const awal = tampil.value,
      mulai = performance.now();
    const langkah = (kini) => {
      const t = Math.max(0, Math.min((kini - mulai) / 700, 1));
      tampil.value = Math.round(awal + (tujuan - awal) * (1 - (1 - t) ** 3)); // cepat di awal, pelan di akhir
      if (t < 1) requestAnimationFrame(langkah);
    };
    requestAnimationFrame(langkah);
  },
  { immediate: true },
);
</script>

<template>{{ tampil.toLocaleString("id-ID") }}</template>
