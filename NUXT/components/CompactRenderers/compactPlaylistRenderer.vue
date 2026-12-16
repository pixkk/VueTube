<template>
  <base-video-renderer
    :vidId="watchEndpoint?.videoId"
    :link="watchLink"
    :thumbnails="video.thumbnail?.thumbnails || []"
    thumbnailOverlayStyle="MIX"
    :thumbnailOverlayText="videoCount"
    :channelUrl="null"
    :channelIcon="null"
    :titles="video.title?.runs"
    :bottomText="bottomText"
    @click="openPlaylist"
  />
</template>

<script>
import baseVideoRenderer from "~/components/UtilRenderers/baseVideoRenderer.vue";

export default {
  props: ["video"],

  components: {
    baseVideoRenderer,
  },

  computed: {
    watchEndpoint() {
      return this.video.navigationEndpoint?.watchEndpoint;
    },
    watchLink() {
      const watch = this.watchEndpoint;
      if (!watch?.videoId) return null;
      return {
        path: "/watch",
        query: watch.playlistId ? { v: watch.videoId, list: watch.playlistId } : { v: watch.videoId },
      };
    },
    videoCount() {
      const runs = this.video.thumbnailText?.runs || this.video.videoCountText?.runs;
      return runs?.map((run) => run.text).join("");
    },
    bottomText() {
      const byline = (this.video.shortBylineText || this.video.longBylineText)?.runs?.map((run) => run.text).join("");
      return [byline, this.videoCount].filter(Boolean).join(" · ");
    },
  },

  methods: {
    async openPlaylist() {
      if (this.watchLink) return;
      const browseId = this.video.navigationEndpoint?.browseEndpoint?.browseId;
      if (!browseId?.startsWith("VL")) return;
      const list = browseId.slice(2);
      const videoId = await this.$youtube.getPlaylistFirstVideo(list);
      if (videoId) this.$router.push({ path: "/watch", query: { v: videoId, list } });
    },
  },
};
</script>
