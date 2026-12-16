<template>
  <div>
    <v-bottom-sheet
      v-model="sheet"
      v-bind="panel"
      style="z-index: 777777"
    >
      <template #activator="{ props: activatorProps }">
        <v-card
          v-ripple
          variant="flat"
          rounded="0"
          class="comment-renderer px-3 bg-background"
          :class="
            $store.state.tweaks.roundWatch && $store.state.tweaks.roundTweak > 0
              ? theme.global.current.value.dark
                ? 'lighten-1'
                : 'darken-1'
              : ''
          "
          :style="{
            borderRadius: $store.state.tweaks.roundWatch
              ? `${$store.state.tweaks.roundTweak / 2}rem !important`
              : '0',
            margin:
              $store.state.tweaks.roundWatch && $store.state.tweaks.roundTweak > 0
                ? '1rem'
                : '0',
          }"
          v-bind="activatorProps"
        >
          <v-card-text class="comment-count keep-spaces px-0">
            <v-icon v-if="isReplay" size="small">mdi-history</v-icon>
            <v-icon v-else size="small" color="error">mdi-access-point</v-icon>
            <span>{{ title }}</span>
          </v-card-text>
          <v-icon size="small">mdi-unfold-more-horizontal</v-icon>
        </v-card>
      </template>

      <v-card class="bg-background d-flex flex-column" :style="{ height: panel.attach ? '100%' : '70vh', flex: '0 0 auto' }">
        <div
          v-touch="{ down: () => (sheet = false) }"
          class="d-flex align-center px-4 py-2"
        >
          <h3 class="text-subtitle-1 font-weight-bold">{{ title }}</h3>
          <v-menu v-if="views.length > 1" style="z-index: 777778">
            <template #activator="{ props: menuProps }">
              <v-btn
                v-bind="menuProps"
                variant="tonal"
                size="small"
                rounded="pill"
                class="ml-3 text-none"
                prepend-icon="mdi-filter-variant"
                append-icon="mdi-menu-down"
              >
                {{ currentView?.title }}
              </v-btn>
            </template>
            <v-list density="compact">
              <v-list-item
                v-for="view in views"
                :key="view.title"
                :active="view.selected"
                :title="view.title"
                :subtitle="view.subtitle"
                @click="selectView(view)"
              />
            </v-list>
          </v-menu>
          <v-spacer />
          <v-btn elevation="0" icon variant="text" size="small" @click="sheet = false">
            <v-icon>mdi-close</v-icon>
          </v-btn>
        </div>
        <v-divider />

        <div v-if="pinned" class="live-chat-pinned px-4 py-2">
          <div class="d-flex align-center caption mb-1" style="opacity: 0.7">
            <v-icon size="x-small" class="mr-1">mdi-pin</v-icon>
            <span v-text="pinned.label" />
          </div>
          <live-chat-message :message="pinned" />
        </div>

        <div class="flex-grow-1" style="position: relative; min-height: 0">
          <div
            ref="list"
            class="live-chat-list py-2"
            @scroll.passive="onScroll"
          >
            <live-chat-message
              v-for="message in messages"
              :key="message.id"
              :message="message"
            />
          </div>

          <div
            v-if="loading && !messages.length"
            class="live-chat-state"
          >
            <v-progress-circular indeterminate size="28" />
          </div>
          <div v-else-if="state" class="live-chat-state flex-column caption">
            <span v-text="state" />
            <v-btn v-if="error" class="mt-2" variant="tonal" size="small" @click="restart">
              <v-icon>mdi-refresh</v-icon>
            </v-btn>
          </div>

          <v-btn
            v-if="!atBottom && messages.length"
            class="live-chat-jump text-none"
            color="primary"
            size="small"
            rounded="pill"
            prepend-icon="mdi-arrow-down"
            @click="scrollToBottom"
          >
            {{ lang.newMessages }}
          </v-btn>
        </div>
      </v-card>
    </v-bottom-sheet>
  </div>
</template>

<script>
import { useTheme } from "vuetify";
import { useWatchPanel } from "~/composables/useWatchPanel";
import backType from "~/lib/classes/backType";
import LiveChatMessage from "./liveChatMessage.vue";

export default {
  components: { LiveChatMessage },
  setup() {
    const sheet = ref(false);
    return { theme: useTheme(), sheet, panel: useWatchPanel(() => (sheet.value = false)) };
  },
  props: {
    videoId: { type: String, required: true },
    // { continuation, isReplay } from the /next of the watch page, if it had the chat
    chat: { type: Object, default: null },
    // null until the player has answered
    liveNow: { type: Boolean, default: null },
  },
  data() {
    return {
      lang: this.$lang("liveChat"),
      resolvedChat: this.chat,
      continuation: null,
      views: [],
      chosenView: null,
      messages: [],
      pinned: null,
      loading: false,
      error: false,
      unavailable: false,
      atBottom: true,
      timer: null,
      replay: {
        clock: null,
        buffer: [],
        cursor: null,
        seekToken: null,
        fetchedUntil: -1,
        fetching: false,
        retryAt: 0,
        lastTimeMs: null,
        epoch: 0,
      },
      // Answers of a poll for a chat that has since been reopened or switched are dropped
      generation: 0,
    };
  },
  computed: {
    isReplay() {
      return this.resolvedChat ? this.resolvedChat.isReplay : this.liveNow === false;
    },
    title() {
      return this.isReplay ? this.lang.replayTitle : this.lang.title;
    },
    currentView() {
      return this.views.find((view) => view.selected) || null;
    },
    state() {
      if (this.error) return this.lang.loadFailed;
      if (this.unavailable) return this.lang.unavailable;
      if (!this.loading && !this.messages.length) return this.lang.empty;
      return "";
    },
  },
  watch: {
    sheet(open) {
      if (open) {
        this.$vuetube.addBackAction(new backType(() => (this.sheet = false), () => this.sheet));
        this.restart();
      } else {
        this.stop();
      }
    },
    chat(value) {
      if (value && !this.resolvedChat) this.resolvedChat = value;
    },
  },
  beforeUnmount() {
    this.stop();
  },
  methods: {
    stop() {
      this.generation++;
      clearTimeout(this.timer);
      this.timer = null;
      clearInterval(this.replay.clock);
      this.replay.clock = null;
      this.loading = false;
    },
    async restart() {
      this.stop();
      const generation = this.generation;
      this.error = false;
      this.unavailable = false;
      this.messages = [];
      this.pinned = null;
      this.atBottom = true;
      this.loading = true;
      try {
        if (!this.resolvedChat) this.resolvedChat = await this.$youtube.getLiveChat(this.videoId);
      } catch (error) {
        console.error(error);
        if (generation !== this.generation) return;
        this.error = true;
        this.loading = false;
        return;
      }
      if (generation !== this.generation) return;
      if (!this.resolvedChat) {
        this.unavailable = true;
        this.loading = false;
        return;
      }
      this.continuation = this.chosenView?.continuation || this.resolvedChat.continuation;
      if (this.resolvedChat.isReplay) this.startReplay(generation);
      else this.poll(generation);
    },
    selectView(view) {
      if (view.selected) return;
      this.chosenView = view;
      this.restart();
    },
    startReplay(generation) {
      Object.assign(this.replay, {
        buffer: [],
        cursor: this.continuation,
        seekToken: null,
        fetchedUntil: -1,
        fetching: false,
        retryAt: 0,
        lastTimeMs: null,
      });
      this.replay.clock = setInterval(() => this.tickReplay(generation), 250);
      this.tickReplay(generation);
    },
    tickReplay(generation) {
      const video = document.getElementById("playerVideo");
      if (!video) return;
      const replay = this.replay;
      const timeMs = video.currentTime * 1000;
      if (replay.lastTimeMs !== null && (timeMs < replay.lastTimeMs - 1000 || timeMs > replay.lastTimeMs + 5000)) {
        replay.epoch++;
        replay.buffer = [];
        replay.cursor = replay.seekToken || this.continuation;
        replay.fetchedUntil = -1;
        replay.fetching = false;
        replay.retryAt = 0;
        this.messages = [];
        this.pinned = null;
        this.atBottom = true;
        this.loading = true;
      }
      replay.lastTimeMs = timeMs;

      const due = [];
      while (replay.buffer.length && replay.buffer[0].offsetMs <= timeMs) due.push(replay.buffer.shift());
      if (due.length) {
        const pinned = due.map((item) => item.pinned).filter((item) => item !== undefined).pop();
        this.apply({
          messages: due.flatMap((item) => item.messages),
          removedIds: due.flatMap((item) => item.removedIds),
          pinned,
        });
      }

      if (replay.cursor && !replay.fetching && Date.now() >= replay.retryAt
        && replay.fetchedUntil - timeMs < 10000) {
        this.fetchReplay(generation, timeMs);
      }
    },
    async fetchReplay(generation, timeMs) {
      const replay = this.replay;
      const epoch = replay.epoch;
      replay.fetching = true;
      try {
        const page = await this.$youtube.getLiveChatReplay(replay.cursor, timeMs);
        if (generation !== this.generation || epoch !== replay.epoch) return;
        this.error = false;
        if (page.views.length) this.views = page.views;
        replay.buffer.push(...page.items);
        replay.cursor = page.continuation;
        replay.seekToken = page.seekContinuation || replay.seekToken;
        // Nothing more in this stretch: ask again once the video gets near its end
        replay.fetchedUntil = page.items.length
          ? page.items[page.items.length - 1].offsetMs
          : timeMs + 30000;
        this.loading = false;
      } catch (error) {
        console.error(error);
        if (generation !== this.generation || epoch !== replay.epoch) return;
        if (!this.messages.length) this.error = true;
        this.loading = false;
        replay.retryAt = Date.now() + 10000;
      } finally {
        if (epoch === replay.epoch) replay.fetching = false;
      }
      this.tickReplay(generation);
    },
    async poll(generation) {
      let delay;
      try {
        const page = await this.$youtube.getLiveChatMessages(this.continuation);
        if (generation !== this.generation) return;
        this.error = false;
        if (page.views.length) this.views = page.views;
        this.apply(page);
        if (!page.continuation) {
          this.loading = false;
          return;
        }
        this.continuation = page.continuation;
        // The web client is told to wait 10s for a push it does not get
        delay = Math.min(page.timeoutMs || 5000, 5000);
      } catch (error) {
        console.error(error);
        if (generation !== this.generation) return;
        // Shown only while there is nothing to read
        if (!this.messages.length) this.error = true;
        delay = 10000;
      }
      this.loading = false;
      this.timer = setTimeout(() => this.poll(generation), delay);
    },
    apply(page) {
      if (page.pinned !== undefined) this.pinned = page.pinned;
      const removed = new Set(page.removedIds);
      const known = new Set(this.messages.map((message) => message.id));
      const fresh = page.messages.filter((message) => !known.has(message.id));
      if (!fresh.length && !removed.size) return;
      const stick = this.atBottom;
      this.messages = this.messages
        .concat(fresh)
        .filter((message) => !removed.has(message.id) && !removed.has(message.authorChannelId))
        .slice(-250);
      if (stick) this.$nextTick(this.scrollToBottom);
    },
    onScroll() {
      const list = this.$refs.list;
      if (!list) return;
      this.atBottom = list.scrollHeight - list.scrollTop - list.clientHeight < 48;
    },
    scrollToBottom() {
      const list = this.$refs.list;
      if (!list) return;
      list.scrollTop = list.scrollHeight;
      this.atBottom = true;
    },
  },
};
</script>

<style scoped>
.live-chat-list {
  position: absolute;
  inset: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.live-chat-state {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  opacity: 0.7;
  pointer-events: none;
}

.live-chat-state .v-btn {
  pointer-events: auto;
}

.live-chat-pinned {
  border-bottom: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}

.live-chat-jump {
  position: absolute;
  bottom: 12px;
  left: 50%;
  transform: translateX(-50%);
}
</style>
