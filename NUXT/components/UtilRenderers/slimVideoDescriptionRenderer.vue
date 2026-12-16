<template>
  <div v-if="render?.attributedDescriptionBodyText?.content" class="description">
    <yt-text-formatter :text-runs="render.attributedDescriptionBodyText">
    </yt-text-formatter>
  </div>
  <!-- TV client -->
  <div v-else-if="render?.descriptionBodyText?.runs" class="description">
    <yt-text-runs :text-runs="render.descriptionBodyText.runs" />
  </div>
</template>

<script>
import YtTextFormatter from "~/components/UtilRenderers/YtTextFormatterNew.vue";
import YtTextRuns from "~/components/UtilRenderers/YtTextFormatter.vue";

export default {
  components: {
    YtTextFormatter,
    YtTextRuns,
  },
  props: ["render"],
};
</script>

<style scoped>
.description {
  white-space: pre-line;
  font-size: 0.9rem;
}
</style>
