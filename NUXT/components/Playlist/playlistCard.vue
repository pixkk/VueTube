<template>
  <v-btn
      elevation="0"
    v-ripple
    variant="text"
    class="background d-flex flex-row overflow-hidden mb-4 mx-7 mainCard px-0"
    to="/playlist"
    style="height: 6rem !important"
    :class="
      $store.state.tweaks.roundThumb && $store.state.tweaks.roundTweak > 0
        ? theme.global.current.value.dark
          ? 'lighten-1'
          : 'darken-1'
        : ''
    "
    :style="{
      borderRadius: $store.state.tweaks.roundThumb
        ? `${$store.state.tweaks.roundTweak / 3}rem`
        : '0',
    }"
    @click="clickHandler"
  >
    <v-img
      contain
      :src="thumbnail"
      class="background"
      style="position: relative; max-width: 8rem !important"
      :class="theme.global.current.value.dark ? 'lighten-3' : 'darken-3'"
      :style="{
        borderRadius: $store.state.tweaks.roundThumb
          ? `${$store.state.tweaks.roundTweak / 3}rem`
          : '0',
      }"
    >
      <div
        class="d-flex flex-column justify-center align-center background-opaque"
        style="position: absolute; top: 0; right: 0; width: 50%; height: 100%"
      >
        <div>{{ playlist.videos.length }}</div>
        <v-icon>mdi-playlist-play</v-icon>
      </div>
    </v-img>
    <div v-emoji class="pa-4 text-left" style="font-size: 0.75rem !important">
      <b>{{ playlist.name }}</b>

      <div
        class="background--text caption mt-2"
        :class="theme.global.current.value.dark ? 'text--lighten-4' : 'text--darken-4'"
      >
        Updated: {{ getTimeOfPlaylist(playlist?.time) }} <br />
        {{ playlist.videos.length }} videos
      </div>
    </div>
    <v-spacer></v-spacer>
    <div class="d-flex flex-column">
      <!-- <v-btn
      elevation="0"
        variant="text"
        tile
        elevation="0"
        class="flex-grow-1"
        style="width: 2rem !important"
      >
        <v-icon>mdi-share-outline</v-icon>
      </v-btn>
      <v-btn
      elevation="0"
        variant="text"
        tile
        elevation="0"
        class="flex-grow-1"
        style="width: 2rem !important"
      >
        <v-icon>mdi-playlist-plus</v-icon>
      </v-btn> -->
    </div>
  </v-btn>
</template>

<script>
import {useTheme} from "vuetify";

export default {
  setup() {
    const theme = useTheme()

    return {
      theme
    }
  },
  props: {
    playlist: { type: Object, required: true },
  },
  computed: {
    thumbnail() {
      try {
        const videoId =
          this.playlist.videos.length === 0 ? "" : this.playlist.videos[0].id;
        return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
      } catch (e) {
        alert(e.message);
        return `https://img.youtube.com/vi//hqdefault.jpg`;
      }
    },
  },
  methods: {
    clickHandler() {
      this.$emit("click");
    },
    getTimeOfPlaylist(timestamp) {
      if (timestamp == null) return "-";
      let date = new Date(timestamp);
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const hours = String(date.getHours()).padStart(2, '0');
      const minutes = String(date.getMinutes()).padStart(2, '0');
      const seconds = String(date.getSeconds()).padStart(2, '0');

      return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
    }
  },
};
</script>

<style scoped>
.mainCard {
  text-transform: none !important;
  letter-spacing: normal !important;
}
</style>
