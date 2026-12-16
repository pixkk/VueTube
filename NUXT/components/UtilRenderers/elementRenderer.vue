<template>
  <compact-channel-renderer v-if="model.compactChannelModel" :video="channel" />
  <base-video-renderer
    v-else-if="videoData"
    :vidId="videoId"
    :thumbnails="videoData.videoData?.thumbnail?.image?.sources || []"
    :thumbnailOverlayText="videoData.videoData?.thumbnail?.timestampText"
    :thumbnailOverlayStyle="videoData.videoData?.thumbnail?.timestampStyle || 'DEFAULT'"
    :channelUrl="null"
    :channelIcon="null"
    :titles="metadata?.title?.content"
    :bottomText="videoBottomText"
  />
  <v-card
    v-else-if="hashtag"
    flat
    class="hashtag-tile background d-flex align-center pa-3"
    :class="roundThumb && roundTweak > 0 ? (theme.global.current.value.dark ? 'lighten-1' : 'darken-1') : ''"
    :style="{
      borderRadius: roundThumb ? `${roundTweak / 2}rem` : '0',
      margin: roundThumb && roundTweak > 0 ? '0 1rem 1rem 1rem' : '0 0 0.25rem 0',
    }"
    :to="{
      path: '/hashtag',
      query: { params: hashtag.onTapCommand?.browseEndpoint?.params, title: hashtag.hashtag?.elementsAttributedString?.content },
    }"
  >
    <v-icon size="40" class="mr-3">mdi-pound</v-icon>
    <div>
      <div class="font-weight-bold">{{ hashtag.hashtag?.elementsAttributedString?.content }}</div>
      <div class="caption">{{ hashtag.hashtagInfoText?.elementsAttributedString?.content }}</div>
    </div>
  </v-card>
</template>

<script>
import { useTheme } from "vuetify";
import compactChannelRenderer from "~/components/CompactRenderers/compactChannelRenderer.vue";
import baseVideoRenderer from "~/components/UtilRenderers/baseVideoRenderer.vue";
import { fixUrl } from "~/lib/utils";

export default {
  props: ["video"],

  components: {
    compactChannelRenderer,
    baseVideoRenderer,
  },

  setup() {
    return { theme: useTheme() };
  },

  computed: {
    model() {
      return this.video?.newElement?.type?.componentType?.model || {};
    },
    channel() {
      const data = this.model.compactChannelModel.compactChannelData;
      const avatars = data.avatar?.image?.sources || [];
      return {
        channelId: data.onTap?.innertubeCommand?.browseEndpoint?.browseId,
        navigationEndpoint: data.onTap?.innertubeCommand,
        thumbnail: { thumbnails: avatars.map((avatar) => ({ ...avatar, url: fixUrl(avatar.url) })) },
        title: { runs: [{ text: data.title }] },
        subscriberCountText: { runs: [{ text: data.handle ? `${data.handle} · ${data.subscriberCount}` : data.subscriberCount }] },
        videoCountText: data.videoCount ? { runs: [{ text: data.videoCount }] } : null,
      };
    },
    videoData() {
      return this.model.videoWithContextModel?.videoWithContextData;
    },
    videoId() {
      const command = this.videoData.onTap?.innertubeCommand;
      return command?.watchEndpoint?.videoId || command?.reelWatchEndpoint?.videoId;
    },
    metadata() {
      return this.videoData.videoData?.lockupMetadata?.lockupMetadataViewModel;
    },
    videoBottomText() {
      return (this.metadata?.metadata?.contentMetadataViewModel?.metadataRows || [])
        .flatMap((row) => row.metadataParts || [])
        .map((part) => part.text?.content)
        .filter(Boolean)
        .join(" · ");
    },
    hashtag() {
      return this.model.hashtagTileModel?.renderer;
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
.hashtag-tile {
  width: -webkit-fill-available;
}
</style>
