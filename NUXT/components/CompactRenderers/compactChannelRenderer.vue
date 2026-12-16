<template>
  <v-card
    flat
    to="/channel"
    class="entry gridVideoRenderer background"
    :class="
      roundThumb && roundTweak > 0
        ? theme.global.current.value.dark
          ? 'lighten-1'
          : 'darken-1'
        : ''
    "
    :style="{
      borderRadius: roundThumb ? `${roundTweak / 2}rem` : '0',
      margin:
        roundThumb && roundTweak > 0 ? '0 1rem 1rem 1rem' : '0 0 0.25rem 0',
    }"
    @click="$store.dispatch('channel/fetchChannel', video.channelId)"
  >
    <div id="details" class="pa-4">
      <a
        :href="
          this.$rendererUtils.getNavigationEndpoints(video.navigationEndpoint)
        "
        class="avatar-link"
      >
        <v-img
          class="avatar-thumbnail"
          :src="
            video.thumbnail.thumbnails[video.thumbnail.thumbnails.length - 1]
              .url
          "
        />
      </a>
      <v-card-text class="video-info py-0">
        <div
          v-for="title in video.title.runs"
          :key="title.text"
          v-emoji="title.text"
          class="vid-title mt-1"
        />

        <div
          v-emoji="parseBottom(video)"
          class="caption background--text"
          :class="theme.global.current.value.dark ? 'text--lighten-4' : 'text--darken-4'"
        />
      </v-card-text>
      <v-btn
      elevation="0"
        icon
        variant="text"
        :elevation="0"
        class="background--text"
        :class="theme.global.current.value.dark ? 'text--lighten-4' : 'text--darken-4'"
        style="width: 50px !important; height: 50px !important; z-index: 420"
      >
        <v-icon>mdi-share-outline</v-icon>
      </v-btn>
    </div>
  </v-card>
</template>

<script>
import { useTheme } from 'vuetify'
export default {
  setup() {
    const theme = useTheme()

    return {
      theme
    }
  },
  props: ["video"],
  computed: {
    roundTweak() {
      return this.$store.state.tweaks.roundTweak;
    },
    roundThumb() {
      return this.$store.state.tweaks.roundThumb;
    },
  },
  methods: {
    parseBottom(video) {
      const bottomText = [
        video.subscriberCountText?.runs[0].text,
        video.videoCountText?.runs.map((run) => run.text).join(" "),
      ];
      return bottomText.filter(Boolean).join(" · ");
    },
  },
};
</script>

<style scoped>
.entry {
  width: 100%; /* Prevent Loading Weirdness */
  width: -webkit-fill-available; /* minus the side margins of the rounded style */
}

.vid-title {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  text-overflow: ellipsis;
  overflow: hidden;
}

.avatar-thumbnail {
  border-radius: 50%;
  width: 50px;
  height: 50px;
}

#details {
  display: flex;
  flex-direction: row;
  flex-basis: auto;
  align-items: center;
}
.avatar-link {
  flex-shrink: 0;
}

@media screen and (orientation: landscape) {
  .entry {
    margin-bottom: 8px;
  }
}
</style>
