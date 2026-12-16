<template>
  <v-card
    class="short-card background overflow-hidden"
    :to="`/watch?v=${videoId}`"
    :style="{ borderRadius: roundThumb ? `${roundTweak / 2}rem` : '0' }"
    flat
  >
    <v-img
      :aspect-ratio="9 / 16"
      :src="thumbnailUrl"
      cover
      class="flex-grow-0"
      :style="{ borderRadius: roundThumb ? `${roundTweak / 12}rem` : '0' }"
    />
    <div
      class="short-info background pa-2"
      :class="roundThumb && roundTweak > 0 ? (theme.global.current.value.dark ? 'lighten-1' : 'darken-1') : ''"
    >
      <div v-emoji="title" class="short-title font-weight-medium" />
      <div
        v-if="views"
        class="background--text caption"
        :class="theme.global.current.value.dark ? 'text--lighten-5' : 'text--darken-4'"
        v-text="views"
      />
    </div>
  </v-card>
</template>

<script>
import { useTheme } from "vuetify";

export default {
  props: ["video"],

  setup() {
    return { theme: useTheme() };
  },

  computed: {
    reelEndpoint() {
      return this.video.rendererContext?.commandContext?.onTap?.innertubeCommand?.reelWatchEndpoint;
    },
    videoId() {
      return this.reelEndpoint?.videoId || this.video.contentId;
    },
    thumbnailUrl() {
      const vertical = this.reelEndpoint?.thumbnail?.thumbnails;
      if (vertical?.length) return vertical[vertical.length - 1].url;
      const sources = this.video.contentImage?.thumbnailViewModel?.image?.sources || [];
      return sources[sources.length - 1]?.url;
    },
    title() {
      return this.video.metadata?.lockupMetadataViewModel?.title?.content;
    },
    views() {
      const rows = this.video.metadata?.lockupMetadataViewModel?.metadata?.contentMetadataViewModel?.metadataRows || [];
      return rows[rows.length - 1]?.metadataParts?.[0]?.text?.content;
    },
    roundTweak() {
      return this.$store.state.tweaks.roundTweak;
    },
    roundThumb() {
      return this.$store.state.tweaks.roundThumb;
    },
  },
};
</script>

<style scoped>
.short-card {
  width: 40vw;
  max-width: 180px;
  flex-shrink: 0;
  /* The info panel stretches to the tallest card of the strip */
  display: flex;
  flex-direction: column;
}
.short-info {
  flex-grow: 1;
}
.short-title {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  font-size: 0.85rem;
  line-height: 1.1rem;
}
</style>
