<template>
  <lockup-video-model
    v-if="video.contentType == 'LOCKUP_CONTENT_TYPE_MUSIC' || video.contentType == 'LOCKUP_CONTENT_TYPE_VIDEO'"
    :video="video"
  >
  </lockup-video-model>
  <lockup-channel-model
    v-if="video.contentType == 'LOCKUP_CONTENT_TYPE_CHANNEL'"
    :video="video"
  >
  </lockup-channel-model>
  <lockup-playlist-model
    v-if="video.contentType == 'LOCKUP_CONTENT_TYPE_PLAYLIST' || video.contentType == 'LOCKUP_CONTENT_TYPE_ALBUM'"
    :video="video"
  >
  </lockup-playlist-model>
  <lockup-short-model
    v-if="video.contentType == 'LOCKUP_CONTENT_TYPE_SHORT'"
    :video="video"
  />
</template>

<script>
import baseVideoRenderer from "~/components/UtilRenderers/baseVideoRenderer.vue";
import LockupVideoModel from "./lockupVideoModel.vue";
import LockupChannelModel from "./lockupChannelModel.vue";
import LockupPlaylistModel from "./lockupPlaylistModel.vue";
import LockupShortModel from "./lockupShortModel.vue";
export default {
  props: ["video"],

  components: {
    LockupPlaylistModel,
    LockupShortModel,
    LockupChannelModel,
    LockupVideoModel,
    baseVideoRenderer,
  },

  computed: {

  },

  methods: {

  },
};
</script>
