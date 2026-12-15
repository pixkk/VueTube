<script>
export default {
  name: "voting",
  // answers: [{ value, text, image }]
  props: ["question", "answers"],
};
</script>

<template>
  <div class="d-flex flex-column ga-2 my-2">
    <div v-if="question" v-text="question" />
    <div
      v-for="(answer, i) in answers"
      :key="i"
      class="answer d-flex flex-row align-center pa-3"
      :style="{ borderRadius: `${$store.state.tweaks.roundTweak / 3}rem` }"
    >
      <img
        v-if="answer.image"
        :src="answer.image"
        class="mr-3"
        style="height: 4rem"
        :style="{ borderRadius: `${$store.state.tweaks.roundTweak / 6}rem` }"
      />
      <span v-text="answer.text" />
    </div>
  </div>
</template>

<style scoped>
.answer {
  border: 1px solid rgba(var(--v-theme-on-background), var(--v-border-opacity));
}
</style>
