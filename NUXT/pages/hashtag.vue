<template>
  <div class="background">
    <div v-if="info" class="px-4 pt-3 caption">{{ info }}</div>
    <div v-if="tabs.length > 1" class="hashtag-tabs">
      <v-chip
        v-for="(tab, index) in tabs"
        :key="index"
        :variant="tab.selected ? 'flat' : 'tonal'"
        :color="tab.selected ? 'primary' : undefined"
        @click="!tab.selected && load(tab.endpoint?.browseEndpoint?.params)"
      >
        {{ tab.title }}
      </v-chip>
    </div>
    <vid-load-renderer v-if="!renderer" />
    <section-list-renderer v-else :render="renderer" />
    <vid-load-renderer v-if="loading" :count="1" />
    <observer v-if="!loading && renderer" @intersect="paginate" />
  </div>
</template>

<script>
import sectionListRenderer from "~/components/ListRenderers/sectionListRenderer.vue";
import VidLoadRenderer from "~/components/vidLoadRenderer.vue";

export default {
  components: {
    sectionListRenderer,
    VidLoadRenderer,
  },

  data() {
    return {
      response: null,
      renderer: null,
      loading: false,
    };
  },

  computed: {
    tabs() {
      return (this.response?.contents?.singleColumnBrowseResultsRenderer?.tabs || []).map((tab) => tab.tabRenderer);
    },
    info() {
      const header = this.response?.header?.pageHeaderRenderer?.content?.elementRenderer?.newElement?.type
        ?.componentType?.model?.youtubeModel?.viewModel?.pageHeaderViewModel;
      return header?.metadata?.contentMetadataViewModel?.metadataRows
        ?.flatMap((row) => row.metadataParts || [])
        .map((part) => part.text?.content)
        .join(" · ");
    },
  },

  watch: {
    "$route.query.params"(params) {
      if (this.$route.path === "/hashtag" && params) this.load(params);
    },
  },

  mounted() {
    this.load(this.$route.query.params);
  },

  methods: {
    async load(params) {
      this.renderer = null;
      const response = await this.$youtube.getHashtag(params);
      this.response = response;
      const tab = this.tabs.find((tab) => tab.selected) || this.tabs[0];
      this.renderer = tab?.content?.sectionListRenderer || { contents: [] };
    },
    async paginate() {
      const continuation = this.renderer.continuations?.find((item) => item.nextContinuationData)
        ?.nextContinuationData.continuation;
      if (!continuation) return;
      this.loading = true;
      const response = await this.$youtube.getContinuation(continuation, "browse");
      this.loading = false;
      const page = response.data?.continuationContents?.sectionListContinuation;
      if (!page) return;
      this.renderer.contents.push(...(page.contents || []));
      this.renderer.continuations = page.continuations;
    },
  },
};
</script>

<style scoped>
.hashtag-tabs {
  display: flex;
  gap: 0.5rem;
  padding: 0.5rem 1rem;
  overflow-x: auto;
}
.hashtag-tabs > * {
  flex-shrink: 0;
}
</style>
