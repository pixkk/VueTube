<template>
  <div v-if="message.kind === 'system'" class="live-chat-system px-4 py-1 caption">
    <yt-text-formatter class="live-chat-text" :text-runs="message.runs" />
  </div>

  <div
    v-else-if="message.kind === 'text'"
    class="live-chat-row d-flex align-start px-4 py-1"
  >
    <v-img class="live-chat-avatar" :src="message.avatar" />
    <div class="live-chat-body">
      <span class="live-chat-author" :class="authorClass">
        {{ message.author }}
        <v-icon v-if="message.badges.moderator" size="12">mdi-wrench</v-icon>
        <v-icon v-if="message.badges.verified" size="12">mdi-check-circle</v-icon>
      </span>
      <img
        v-if="message.badges.member"
        class="live-chat-badge"
        :src="message.badges.member.url"
        :alt="message.badges.member.label"
      />
      <yt-text-formatter class="live-chat-text" :text-runs="message.runs" />
    </div>
  </div>

  <div v-else class="mx-3 my-1 live-chat-card">
    <div
      class="d-flex align-center px-3 py-2"
      :style="{ background: headerBackground, color: message.headerTextColor || headerText }"
    >
      <v-img class="live-chat-avatar" :src="message.avatar" />
      <div class="d-flex flex-column" style="min-width: 0">
        <span class="live-chat-card-author" v-text="message.author" />
        <span v-if="message.amount" class="font-weight-bold" v-text="message.amount" />
        <span v-if="message.headerText" class="font-weight-bold" v-text="message.headerText" />
        <span v-if="message.headerSubtext" class="caption" v-text="message.headerSubtext" />
      </div>
      <v-spacer />
      <v-img
        v-if="message.sticker"
        :src="message.sticker"
        width="48"
        height="48"
        style="flex: 0 0 48px"
      />
    </div>
    <div
      v-if="hasText"
      class="px-3 py-2"
      :style="{ background: message.bodyColor || bodyBackground, color: message.bodyTextColor || headerText }"
    >
      <yt-text-formatter class="live-chat-text" :text-runs="message.runs" />
    </div>
  </div>
</template>

<script>
import YtTextFormatter from "~/components/UtilRenderers/YtTextFormatter.vue";

export default {
  components: { YtTextFormatter },
  props: {
    message: { type: Object, required: true },
  },
  computed: {
    authorClass() {
      const badges = this.message.badges;
      if (badges.owner) return "live-chat-author--owner";
      if (badges.moderator) return "live-chat-author--moderator";
      if (badges.member) return "live-chat-author--member";
      return "";
    },
    hasText() {
      return this.message.runs.some((run) => run.text?.trim() || run.emoji);
    },
    headerBackground() {
      return this.message.headerColor || "rgb(15, 157, 88)";
    },
    bodyBackground() {
      return this.message.headerColor ? this.message.headerColor : "rgb(11, 128, 67)";
    },
    headerText() {
      return this.message.kind === "membership" ? "#fff" : "rgba(0, 0, 0, 0.87)";
    },
  },
};
</script>

<style scoped>
.live-chat-row {
  gap: 10px;
  font-size: 0.85rem;
  line-height: 1.25rem;
}

.live-chat-avatar {
  flex: 0 0 24px;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  margin-top: 1px;
}

.live-chat-card .live-chat-avatar {
  flex-basis: 32px;
  width: 32px;
  height: 32px;
  margin-right: 10px;
}

.live-chat-body {
  min-width: 0;
  overflow-wrap: anywhere;
}

.live-chat-author {
  margin-right: 6px;
  font-weight: 500;
  opacity: 0.65;
}

.live-chat-author--owner {
  opacity: 1;
  padding: 0 4px;
  border-radius: 2px;
  color: #000;
  background: #ffd600;
}

.live-chat-author--moderator {
  opacity: 1;
  color: #5e84f1;
}

.live-chat-author--member {
  opacity: 1;
  color: #2ba640;
}

.live-chat-badge {
  width: 14px;
  height: 14px;
  margin-right: 6px;
  vertical-align: middle;
}

.live-chat-text {
  display: inline;
}

.live-chat-text :deep(.emoji) {
  width: 1.4em;
  height: 1.4em;
  vertical-align: middle;
}

.live-chat-system {
  opacity: 0.7;
  font-style: italic;
}

.live-chat-card {
  overflow: hidden;
  border-radius: 6px;
  font-size: 0.85rem;
  overflow-wrap: anywhere;
}

.live-chat-card-author {
  opacity: 0.8;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
