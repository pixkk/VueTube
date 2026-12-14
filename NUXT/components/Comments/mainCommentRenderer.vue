<template>
  <div class="comments-list">
    <template v-if="header">
      <comments-header-renderer :comment="header" />
      <v-divider />
    </template>
    <template v-for="comment in comments" :key="comment.id">
      <div class="px-4">
        <comment-thread-renderer :comment="comment" :source="source" />
      </div>
      <v-divider />
    </template>

    <observer v-if="continuation && !loading && !error" @intersect="paginate" />

    <div v-if="loading">
      <v-skeleton-loader
        v-for="i in comments.length === 0 ? 5 : 1"
        :key="i"
        type="list-item-avatar-three-line"
        class="bg-background"
      />
    </div>
    <div v-else-if="error" class="d-flex flex-column align-center pa-4">
      <span class="text-error mb-2">{{ lang.loadFailed }}</span>
      <v-btn variant="tonal" size="small" @click="paginate">
        <v-icon>mdi-refresh</v-icon>
      </v-btn>
    </div>
  </div>
</template>

<script>
import commentThreadRenderer from "~/components/Comments/commentThreadRenderer.vue";
import commentsHeaderRenderer from "~/components/Comments/commentsHeaderRenderer.vue";
import observer from "~/components/observer.vue";

export default {
  components: {
    commentThreadRenderer,
    commentsHeaderRenderer,
    observer,
  },
  props: {
    defaultContinuation: { type: String, default: null },
    // Client that produced the continuation: "tv" (signed in) or "mweb" (anonymous)
    source: { type: String, default: "mweb" },
  },

  data() {
    return {
      lang: this.$lang("comments"),
      loading: false,
      error: false,
      comments: [],
      header: null,
      continuation: this.defaultContinuation,
    };
  },

  mounted() {
    this.paginate();
  },

  methods: {
    async paginate() {
      if (this.loading || !this.continuation) return;
      this.loading = true;
      this.error = false;
      try {
        const page = await this.$youtube.getComments(this.continuation, this.source);
        const known = new Set(this.comments.map((comment) => comment.id));
        this.comments.push(...page.comments.filter((comment) => !known.has(comment.id)));
        this.continuation = page.continuation;
        if (!this.header && page.header) this.header = page.header;
      } catch (error) {
        console.error(error);
        this.error = true;
      } finally {
        this.loading = false;
      }
    },
  },
};
</script>
