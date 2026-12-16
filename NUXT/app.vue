<template>
  <NuxtLayout>
    <NuxtRouteAnnouncer />
    <NuxtPage />
  </NuxtLayout>
  <!-- Outside the layout - switching layouts or pages must not recreate the player -->
  <GlobalPlayer />
</template>

<script setup>
import GlobalPlayer from "~/components/globalPlayer.vue";

onMounted(() => document.addEventListener("dragstart", (event) => event.preventDefault()));
</script>
