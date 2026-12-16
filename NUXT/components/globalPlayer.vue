<template>
  <div
    v-if="session.videoId && !session.error"
    v-show="!session.closing"
    ref="root"
    class="global-player"
    :class="{
      'global-player--full': !mini && !isFullscreen,
      'global-player--fullscreen': !mini && isFullscreen,
      'global-player--mini': mini,
      'global-player--loading': !session.ready && !isFullscreen,
    }"
    :style="miniStyle"
    @play.capture="paused = false"
    @pause.capture="paused = true"
    @loadeddata.capture="session.ready = true"
  >
    <player
      v-if="session.video"
      ref="player"
      :video="session.video"
      :streams="session.streams"
      :storyboards="session.storyboards"
      :list="session.list"
      :start-time="session.startTime"
      :mini="mini"
      :has-previous="session.previous.length > 0"
      @ready="startWatchTime"
      @next="playNext"
      @minimize="leaveWatch"
      @close="close"
      @fullscreen="isFullscreen = $event"
      @autoplay-countdown="autoplayCountdown"
      @previous="playPrevious"
    />

    <img
      v-if="!session.ready && session.thumbnail"
      class="global-player__thumbnail"
      :class="{ 'global-player__thumbnail--contain': isFullscreen }"
      :src="session.thumbnail"
      alt=""
    />

    <!-- Mini-player: the next video is about to start -->
    <div v-if="mini && nextCountdown" class="global-player__loading">
      <v-progress-circular
        :model-value="((nextCountdownTotal - nextCountdown + 1) / nextCountdownTotal) * 100"
        color="white"
        size="48"
        width="3"
      >
        <v-icon color="white">mdi-skip-next</v-icon>
      </v-progress-circular>
    </div>

    <!-- Until the first frame-->
    <div v-else-if="!session.ready" class="global-player__loading">
      <!-- A scheduled live stream -->
      <div v-if="session.upcoming" class="global-player__upcoming">
        <template v-if="upcomingCountdown">
          <div v-if="!mini" class="text-body-2">{{ lang.liveIn }}</div>
          <div :class="mini ? 'text-subtitle-1' : 'text-h4'" class="font-weight-bold">{{ upcomingCountdown }}</div>
        </template>
        <template v-else>
          <v-progress-circular indeterminate color="white" :size="mini ? 32 : 40" width="3" />
          <div v-if="!mini" class="text-body-2 mt-2">{{ lang.waitingForLive }}</div>
        </template>
        <div v-if="!mini && session.upcoming.subtitle" class="text-caption">{{ session.upcoming.subtitle }}</div>
      </div>
      <v-progress-circular v-else indeterminate color="white" :size="mini ? 40 : 56" width="3" />
      <template v-if="!mini">
        <div class="global-player__loading-top d-flex px-2">
          <minimize @click="leaveWatch" />
          <v-spacer />
          <close @click="close" />
        </div>
        <v-btn
          elevation="0" icon variant="text" color="white"
          class="global-player__loading-previous"
          :disabled="!session.previous.length"
          @click="playPrevious"
        >
          <v-icon size="2rem">mdi-skip-previous</v-icon>
        </v-btn>
        <v-btn
          elevation="0" icon variant="text" color="white"
          class="global-player__loading-next"
          :disabled="!nextVideo"
          @click="playNextVideo"
        >
          <v-icon size="2rem">mdi-skip-next</v-icon>
        </v-btn>
      </template>
    </div>

    <!-- Reads the safe-area insets for moveMini() -->
    <div ref="safeArea" class="global-player__safe-area" />

    <!-- A tap shows the controls, a tap outside them hides them again -->
    <div
      v-if="mini"
      class="global-player__mini-overlay"
      :class="{
        'global-player__mini-overlay--controls': miniControls,
        'global-player__mini-overlay--draggable': $store.state.player.miniPlayerDrag,
      }"
      @pointerdown="pointerDown"
      @pointermove="pointerMove"
      @pointerup="pointerUp"
      @pointercancel="pointer = null"
      @click="overlayClick"
    >
      <div class="global-player__mini-corner">
        <v-btn
          elevation="0" icon variant="text" size="small" color="white"
          @pointerdown.stop
          @click.stop="togglePlay"
        >
          <v-icon>{{ paused ? "mdi-play" : "mdi-pause" }}</v-icon>
        </v-btn>
        <v-btn
          elevation="0" icon variant="text" size="small" color="white"
          @pointerdown.stop
          @click.stop="close"
        >
          <v-icon>mdi-close</v-icon>
        </v-btn>
      </div>
      <div class="global-player__mini-center">
        <v-btn
          elevation="0" icon variant="text" size="small" color="white"
          :disabled="!session.previous.length"
          @pointerdown.stop
          @click.stop="playPrevious"
        >
          <v-icon>mdi-skip-previous</v-icon>
        </v-btn>
        <v-btn
          elevation="0" icon variant="text" color="white"
          @pointerdown.stop
          @click.stop="expand"
        >
          <v-icon size="x-large">mdi-arrow-expand</v-icon>
        </v-btn>
        <v-btn
          elevation="0" icon variant="text" size="small" color="white"
          :disabled="!nextVideo"
          @pointerdown.stop
          @click.stop="playNextVideo"
        >
          <v-icon>mdi-skip-next</v-icon>
        </v-btn>
      </div>
      <div
        v-for="corner in ['tl', 'tr', 'bl', 'br']"
        :key="corner"
        class="global-player__mini-resize"
        :class="'global-player__mini-resize--' + corner"
        @pointerdown.stop="resizeStart($event, corner)"
        @click.stop
        @pointermove="resizeMove"
        @pointerup="resizeEnd"
        @pointercancel="resizeEnd"
      />
    </div>
  </div>
</template>

<script>
import player from "~/components/Player/index.vue";
import minimize from "~/components/Player/minimize.vue";
import close from "~/components/Player/close.vue";
import { getCpn, leaveWatch } from "~/lib/utils";
import { usePlayerSessionStore } from "~/stores/playerSession";

export default {
  components: { player, minimize, close },

  setup() {
    return { session: usePlayerSessionStore(), nuxtApp: useNuxtApp() };
  },

  data: () => ({
    isFullscreen: false,
    paused: false,
    miniControls: false,
    nextCountdown: 0,
    nextCountdownTotal: 0,
    miniPosition: null,
    pointer: null,
    resize: null,
    // Ticks every second while a scheduled live stream counts down
    now: Date.now(),
  }),

  computed: {
    mini() {
      return this.$route.path !== "/watch";
    },
    nextVideo() {
      return this.session.page?.nextVideo || null;
    },
    lang() {
      return this.$lang("global");
    },
    upcomingCountdown() {
      const startTime = this.session.upcoming?.startTime;
      if (!startTime || startTime <= this.now) return null;
      const total = Math.floor((startTime - this.now) / 1000);
      const hours = Math.floor(total / 3600);
      const minutes = Math.floor((total % 3600) / 60);
      const seconds = String(total % 60).padStart(2, "0");
      return hours
        ? `${hours}:${String(minutes).padStart(2, "0")}:${seconds}`
        : `${minutes}:${seconds}`;
    },
    miniStyle() {
      if (!this.mini) return null;
      const style = {};
      const width = this.resize?.width || this.$store.state.player.miniPlayerWidth;

      if (width) style.width = `min(${width}px, 100vw - 1rem)`;
      if (this.miniPosition && this.$store.state.player.miniPlayerDrag) {
        Object.assign(style, {
          left: this.miniPosition.x + "px",
          top: this.miniPosition.y + "px",
          right: "auto",
          bottom: "auto",
        });
      }
      return style;
    },
  },

  watch: {
    // The sheets of the player open under it, but over the screen in fullscreen
    isFullscreen(value) {
      this.session.fullscreen = value;
    },
    miniControls() {
      this.scheduleMiniControlsHide();
    },
    paused() {
      this.scheduleMiniControlsHide();
    },
    mini() {
      this.miniControls = false;
      this.pointer = null;
      const launch = this.launch;
      this.launch = null;
      if (this.isFullscreen) return;
      const from = !this.mini && launch && performance.now() - launch.time < 3000
        ? launch.rect
        : this.$refs.root?.getBoundingClientRect();
      if (from) this.$nextTick(() => this.animateFrom(from));
    },
    $route: {
      immediate: true,
      handler(route) {
        if (route.path !== "/watch" || !route.query.v) return;
        // The same video keep playing, ?t= is not applied
        if (route.query.v === this.session.videoId && !this.session.error) {
          this.session.list = route.query.list || null;
          return;
        }
        const t = route.query.t ? parseInt(String(route.query.t).replace(/[^0-9]/g, "")) || 0 : null;
        // Returning to a previous video must not put the current one back on top of it
        const back = this.returningTo === route.query.v;
        this.returningTo = null;
        this.load(route.query.v, route.query.list || null, t, back);
      },
    },
  },

  mounted() {
    this.removePageFinishHook = this.nuxtApp.hook("page:finish", () => {
      if (this.session.closing && this.$route.path !== "/watch") this.session.close();
      // The new page may have no bottom navigation or a new one
      else if (this.mini && this.miniPosition) this.moveMini(this.miniPosition.x, this.miniPosition.y);
    });
    this.resizeObserver = new ResizeObserver(() => {
      if (!this.mini && !this.isFullscreen && this.$refs.root?.offsetHeight) {
        this.session.playerHeight = this.$refs.root.offsetHeight;
      }
    });
    this.observeRoot();
    this.onWindowResize = () => {
      if (this.miniPosition) this.moveMini(this.miniPosition.x, this.miniPosition.y);
    };
    window.addEventListener("resize", this.onWindowResize);
    // Remembers where a video was tapped, the full player then opens from there
    this.onLaunchClick = (event) => {
      if (this.$refs.root?.contains(event.target)) return;
      const item = event.target.closest?.("a, button, .v-card, [role='button']");
      if (!item) return;
      const thumbnail = item.querySelector(".v-img, img") || item;
      this.launch = { rect: thumbnail.getBoundingClientRect(), time: performance.now() };
    };
    document.addEventListener("click", this.onLaunchClick, true);
  },

  updated() {
    this.observeRoot();
  },

  beforeUnmount() {
    clearTimeout(this.miniControlsTimer);
    this.removePageFinishHook();
    window.removeEventListener("resize", this.onWindowResize);
    document.removeEventListener("click", this.onLaunchClick, true);
    clearInterval(this.watchInterval);
    this.stopUpcoming();
    this.resizeObserver.disconnect();
  },

  methods: {
    observeRoot() {
      if (this.$refs.root === this.observedRoot) return;
      this.resizeObserver.disconnect();
      this.observedRoot = this.$refs.root;
      if (this.observedRoot) this.resizeObserver.observe(this.observedRoot);
    },

    getElement() {
      return this.$refs.player?.getPlayer();
    },

    // Plays the switch between the mini and the full player
    animateFrom(from) {
      const root = this.$refs.root;
      if (!root) return;
      const to = root.getBoundingClientRect();
      if (!from.width || !to.width || !to.height) return;
      root.style.transition = "none";
      root.style.transformOrigin = "0 0";
      root.style.transform =
        `translate(${from.left - to.left}px, ${from.top - to.top}px) ` +
        `scale(${from.width / to.width}, ${from.height / to.height})`;
      root.getBoundingClientRect(); // apply the start before the transition is set
      root.style.transition = "transform 0.25s ease";
      root.style.transform = "";
      const end = (event) => {
        if (event.target !== root) return; // the children's own transitions bubble up here
        root.style.transition = "";
        root.removeEventListener("transitionend", end);
      };
      root.addEventListener("transitionend", end);
    },

    pointerDown(event) {
      const rect = this.$refs.root.getBoundingClientRect();
      this.pointer = {
        id: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        originX: rect.left,
        originY: rect.top,
        moved: false,
      };
      event.currentTarget.setPointerCapture(event.pointerId);
    },

    pointerMove(event) {
      const pointer = this.pointer;
      if (!pointer || pointer.id !== event.pointerId) return;
      const dx = event.clientX - pointer.startX;
      const dy = event.clientY - pointer.startY;
      if (!pointer.moved && Math.hypot(dx, dy) < 8) return;
      pointer.moved = true;
      if (this.$store.state.player.miniPlayerDrag) this.moveMini(pointer.originX + dx, pointer.originY + dy);
    },

    pointerUp() {
      const pointer = this.pointer;
      this.pointer = null;
      this.dragged = !!pointer?.moved;
    },

    overlayClick() {
      if (this.dragged) return;
      this.miniControls = !this.miniControls;
    },

    // Keeps the whole mini-player inside the free part of the screen
    moveMini(x, y, width = this.$refs.root?.offsetWidth, height = this.$refs.root?.offsetHeight) {
      const root = this.$refs.root;
      if (!root) return;
      const safeArea = getComputedStyle(this.$refs.safeArea);
      const top = parseFloat(safeArea.paddingTop);
      let bottom = window.innerHeight - parseFloat(safeArea.paddingBottom);
      const left = parseFloat(safeArea.paddingLeft);
      const right = window.innerWidth - parseFloat(safeArea.paddingRight);
      const bottomNav = document.querySelector(".bottomNav")?.getBoundingClientRect();
      if (bottomNav?.height) bottom = Math.min(bottom, bottomNav.top);
      this.miniPosition = {
        x: Math.min(Math.max(left, x), right - width),
        y: Math.min(Math.max(top, y), bottom - height),
      };
    },

    resizeStart(event, corner) {
      const root = this.$refs.root;
      const rect = root.getBoundingClientRect();
      clearTimeout(this.miniControlsTimer);
      this.resize = {
        corner,
        startX: event.clientX,
        startY: event.clientY,
        rect,
        ratio: rect.height / rect.width,
        width: rect.width,
      };
      event.currentTarget.setPointerCapture(event.pointerId);
    },

    resizeMove(event) {
      const resize = this.resize;
      if (!resize) return;
      const dx = (event.clientX - resize.startX) * (resize.corner.includes("l") ? -1 : 1);
      const dy = ((event.clientY - resize.startY) * (resize.corner.includes("t") ? -1 : 1)) / resize.ratio;
      const delta = Math.abs(dx) > Math.abs(dy) ? dx : dy;
      const width = Math.min(Math.max(resize.rect.width + delta, 160), window.innerWidth - 16);
      resize.width = width;
      if (!this.$store.state.player.miniPlayerDrag) return;
      const { rect, corner } = resize;
      const height = width * resize.ratio;
      this.moveMini(
        corner.includes("l") ? rect.right - width : rect.left,
        corner.includes("t") ? rect.bottom - height : rect.top,
        width,
        height,
      );
    },

    resizeEnd() {
      if (!this.resize) return;
      this.$store.commit("player/setMiniPlayerWidth", Math.round(this.resize.width));
      this.resize = null;
      this.scheduleMiniControlsHide();
    },

    // refresh: the scheduled live stream on screen has started, its page and thumbnail stay
    async load(videoId, list, startTime, back = false, refresh = false) {
      if (!back && this.session.videoId && this.session.videoId !== videoId) {
        this.session.previous.push({ videoId: this.session.videoId, list: this.session.list });
      }
      clearInterval(this.watchInterval);
      this.stopUpcoming();
      let thumbnail = Promise.resolve(this.session.thumbnail);
      if (!refresh) {
        this.$refs.player?.resetStream();
        this.session.begin({ videoId, list, startTime });
        thumbnail = this.$youtube.getThumbnail(videoId, "max", []);
        thumbnail.then((url) => {
          if (url && this.session.videoId === videoId) this.session.setThumbnail(url);
        });
      }

      let result;
      try {
        result = await this.$youtube.getVid(videoId, list, this.$store.state.pendingTvParams, (page) => {
          // Called again when the mobile web /next completes the page
          if (this.session.videoId !== videoId) return;
          page.title = page.title || "null";
          page.channelName = page.channelName || "null";
          const first = !this.session.page;
          this.session.setPage(page);
          if (first) this.loadVotes(videoId, page);
        });
      } catch (error) {
        if (this.session.videoId !== videoId) return;
        console.error("Video load error", error);
        this.isFullscreen = false;
        this.nextCountdown = 0;
        this.session.setError(
          error.playability || { title: "Could not load video", description: error.message }
        );
        return;
      }
      if (this.session.videoId !== videoId) return;
      console.log("Video info data", result);

      result.title = result.title || "null";
      result.channelName = result.channelName || "null";

      if (result.upcoming) {
        // No streams before the start: the page is shown, the player waits
        this.session.setUpcoming(result);
      } else {
        // TODO: sourt "tiny" (no qualityLabel) as audio and rest as video
        // Drop premium/alt-track (xtags) variants from the video candidates, and keep
        // the audio filter on its own line so no video-only or duplicate formats leak in.
        const videoSources = result.availableResolutionsAdaptive
          .filter((s) => !s.xtags && s.mimeType.includes("video"));
        const audioSources = result.availableResolutionsAdaptive
          .filter((s) => s.mimeType.includes("audio"));

        this.session.setResult({
          video: result,
          streams: videoSources.concat(audioSources),
          storyboards: result.storyboards,
        });
      }

      thumbnail.then(async (url) => {
        if (url) return;
        const fallback = await this.$youtube.getThumbnail(videoId, "", result.metadata.thumbnails || []);
        if (fallback && this.session.videoId === videoId) this.session.setThumbnail(fallback);
      });

      if (!refresh) {
        this.$store.commit("history/addHistory", {
          id: result.id,
          title: result.title,
          channel: result.channelName,
        });
      }

      if (result.upcoming) {
        this.watchUpcoming(videoId);
        return;
      }

      this.playbackTracking = result.playbackTracking;
      this.cpn = getCpn();
    },

    // Asks /player again until the scheduled live stream starts, then loads it in place
    watchUpcoming(videoId) {
      clearTimeout(this.upcomingTimer);
      const upcoming = this.session.upcoming;
      if (!upcoming) return;
      // The countdown ticks until stopUpcoming()
      if (!this.clockTimer) {
        this.now = Date.now();
        this.clockTimer = setInterval(() => {
          this.now = Date.now();
        }, 1000);
      }
      // Far from the start one check a few minutes before it, not one every pollDelayMs
      const untilStart = upcoming.startTime ? upcoming.startTime - Date.now() : 0;
      const delay = Math.max(upcoming.pollDelayMs, Math.min(untilStart - 5 * 60 * 1000, 30 * 60 * 1000));
      this.upcomingTimer = setTimeout(async () => {
        const state = await this.$youtube.getUpcomingState(videoId).catch(() => null);
        if (this.session.videoId !== videoId || !this.session.upcoming) return;
        if (!state || state.upcoming) {
          if (state) this.session.upcoming = state.upcoming;
          this.watchUpcoming(videoId);
          return;
        }
        this.load(videoId, this.session.list, null, true, true);
      }, delay);
    },

    stopUpcoming() {
      clearTimeout(this.upcomingTimer);
      clearInterval(this.clockTimer);
      this.clockTimer = null;
    },

    loadVotes(videoId, page) {
      this.$youtube.getReturnYoutubeDislike(videoId, (data) => {
        if (this.session.videoId !== videoId) return;
        this.session.setVotes({
          likes: page.metadata.likesShort || page.metadata.likes || data.likes,
          dislikes: data.dislikes,
        });
      });
    },

    playNext(next) {
      this.$store.commit("setPendingTvParams", next.params);
      const list = this.session.list && next.playlistId ? next.playlistId : null;
      if (this.mini) {
        this.load(next.videoId, list, null);
        return;
      }
      this.$router.push({
        path: "/watch",
        query: list ? { v: next.videoId, list } : { v: next.videoId },
      });
    },

    playNextVideo() {
      const next = this.nextVideo;
      if (next) this.playNext(next);
    },

    playPrevious() {
      const previous = this.session.previous.pop();
      if (!previous) return;
      this.$store.commit("setPendingTvParams", null);
      if (this.mini) {
        this.load(previous.videoId, previous.list, null, true);
        return;
      }
      this.returningTo = previous.videoId;
      this.$router.push({
        path: "/watch",
        query: previous.list ? { v: previous.videoId, list: previous.list } : { v: previous.videoId },
      });
    },

    expand() {
      const query = { v: this.session.videoId };
      if (this.session.list) query.list = this.session.list;
      const time = this.getElement()?.currentTime;
      if (time) query.t = Math.floor(time);
      this.$router.push({ path: "/watch", query });
    },

    leaveWatch() {
      if (this.$route.path === "/watch") leaveWatch(this.$router);
    },

    close() {
      clearInterval(this.watchInterval);
      this.stopUpcoming();
      this.nextCountdown = 0;
      if (this.$route.path !== "/watch") {
        this.isFullscreen = false;
        this.session.close();
        return;
      }
      // stop and hide the player now, clear it after the next page is shown
      this.getElement()?.pause();
      if (this.isFullscreen) this.$refs.player?.exitFullscreen();
      this.session.closing = true;
      leaveWatch(this.$router);
    },

    autoplayCountdown(value) {
      if (value && !this.nextCountdown) this.nextCountdownTotal = value;
      this.nextCountdown = value;
    },

    // the controls go away after a while, but stay while paused
    scheduleMiniControlsHide() {
      clearTimeout(this.miniControlsTimer);
      if (!this.miniControls || this.paused) return;
      this.miniControlsTimer = setTimeout(() => {
        this.miniControls = false;
      }, 2345);
    },

    togglePlay() {
      const element = this.getElement();
      if (!element) return;
      if (element.paused) element.play().catch(() => {});
      else element.pause();
    },

    startWatchTime() {
      this.watchLengthSec = parseFloat(this.session.video.lengthSeconds) || 0;
      this.watchOldPositionSec = 0;
      this.watchRecordOpen = false;
      this.watchRecordUpdatedAt = 0;
      this.updateWatchTime();
      clearInterval(this.watchInterval);
      this.watchInterval = setInterval(this.updateWatchTime, 10000);
    },

    updateWatchTime() {
      const element = this.getElement();
      if (!element || !this.playbackTracking) return;
      const positionSec = element.currentTime;
      const lengthSec = this.watchLengthSec;

      const startPointTime = 30;
      const outdatedRecordTime = 30 * 60 * 1000; // create new history record if last watchtime request was 30 minutes ago
      const endRecordTime = lengthSec * 0.02; // if video is almost watched (more than 98% watched),

      const oldPositionSec = this.watchRecordOpen
        ? this.watchOldPositionSec
        : (positionSec < startPointTime ? 0 : positionSec);

      const isVideoAlmostWatched = lengthSec > 0 && lengthSec - positionSec < endRecordTime;

      if (isVideoAlmostWatched) {
        this.sendPlaybackStats({ cpn: this.cpn, final: 1 });
        this.sendWatchtimeStats({ cpn: this.cpn, final: 1, st: lengthSec, et: lengthSec, cmt: lengthSec });
        this.watchOldPositionSec = lengthSec;
      } else {
        const needNewRecord = !this.watchRecordOpen || Date.now() - this.watchRecordUpdatedAt > outdatedRecordTime;
        if (needNewRecord) {
          this.sendPlaybackStats({ cpn: this.cpn, len: lengthSec, cmt: oldPositionSec });
        }
        this.sendWatchtimeStats({ cpn: this.cpn, len: lengthSec, st: oldPositionSec, et: positionSec, cmt: positionSec });
        this.watchOldPositionSec = positionSec;
      }
      this.watchRecordOpen = true;
      this.watchRecordUpdatedAt = Date.now();
    },

    sendPlaybackStats(params) {
      this.$youtube.saveApiStats(
        { ver: 2, ...params },
        this.playbackTracking.videostatsPlaybackUrl.baseUrl,
      );
    },

    sendWatchtimeStats(params) {
      this.$youtube.saveApiStats(
        { ver: 2, ...params },
        this.playbackTracking.videostatsWatchtimeUrl.baseUrl,
      );
    },
  },
};
</script>

<style>
.global-player {
  position: fixed;
  background: black;
}

/* Over the top of /watch - the page reserves this height under it */
.global-player--full {
  top: env(safe-area-inset-top);
  left: env(safe-area-inset-left);
  right: env(safe-area-inset-right);
  z-index: 5;
}

/* Below the player's own bottom sheets and the page dialogs */
.global-player--fullscreen {
  inset: 0;
  z-index: 1000;
}

/* Above the top navigation (z-index 696969, it may be dragged over it),
   below the app's bottom sheets (777777) */
.global-player--mini {
  right: calc(0.5rem + env(safe-area-inset-right));
  bottom: calc(4.5rem + env(safe-area-inset-bottom));
  width: min(50vw, 20rem);
  z-index: 700000;
  overflow: hidden;
  border-radius: 0.5rem;
  box-shadow: 0 0.25rem 1rem rgba(0, 0, 0, 0.5);
}

/* 16:9 until the first frame gives the element its own size; clipped, so the
   empty element inside does not make it taller */
.global-player--loading {
  aspect-ratio: 16 / 9;
  overflow: hidden;
}

/* Over the empty element, below the player's controls (z-index 20) */
.global-player__thumbnail {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  z-index: 10;
  pointer-events: none;
}

.global-player__thumbnail--contain {
  object-fit: contain;
}

/* Covers the player's own controls */
.global-player__mini-overlay {
  position: absolute;
  inset: 0;
  z-index: 100000;
  background: rgba(0, 0, 0, 0);
  transition: background 0.15s ease;
}

.global-player__loading {
  position: absolute;
  inset: 0;
  z-index: 25;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.35);
}

.global-player__upcoming {
  display: flex;
  flex-direction: column;
  align-items: center;
  color: #fff;
  text-align: center;
  text-shadow: 0 0 0.5rem #000;
}

.global-player__loading-top {
  position: absolute;
  top: 0.5rem;
  left: 0;
  right: 0;
  filter: drop-shadow(0 0 0.5rem #000);
}

.global-player__loading-previous,
.global-player__loading-next {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
}

.global-player__loading-previous {
  left: 15%;
}

.global-player__loading-next {
  right: 15%;
}

.global-player__safe-area {
  position: absolute;
  width: 0;
  height: 0;
  visibility: hidden;
  padding: env(safe-area-inset-top) env(safe-area-inset-right)
    env(safe-area-inset-bottom) env(safe-area-inset-left);
}

.global-player__mini-overlay--draggable {
  touch-action: none;
}

.global-player__mini-overlay--controls {
  background: rgba(0, 0, 0, 0.45);
}

/* Away from the very corner, which is the resize handle */
.global-player__mini-corner {
  position: absolute;
  top: 0.25rem;
  right: 1rem;
  display: flex;
}

.global-player__mini-resize {
  position: absolute;
  width: 1.25rem;
  height: 1.25rem;
  touch-action: none;
  border: 0 solid white;
}

.global-player__mini-resize--tl {
  top: 0;
  left: 0;
  border-top-width: 3px;
  border-left-width: 3px;
  border-top-left-radius: 0.5rem;
  cursor: nwse-resize;
}

.global-player__mini-resize--tr {
  top: 0;
  right: 0;
  border-top-width: 3px;
  border-right-width: 3px;
  border-top-right-radius: 0.5rem;
  cursor: nesw-resize;
}

.global-player__mini-resize--bl {
  bottom: 0;
  left: 0;
  border-bottom-width: 3px;
  border-left-width: 3px;
  border-bottom-left-radius: 0.5rem;
  cursor: nesw-resize;
}

.global-player__mini-resize--br {
  bottom: 0;
  right: 0;
  border-bottom-width: 3px;
  border-right-width: 3px;
  border-bottom-right-radius: 0.5rem;
  cursor: nwse-resize;
}

.global-player__mini-center {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

.global-player__mini-corner,
.global-player__mini-center,
.global-player__mini-resize {
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.15s ease;
}

.global-player__mini-overlay--controls .global-player__mini-corner,
.global-player__mini-overlay--controls .global-player__mini-center,
.global-player__mini-overlay--controls .global-player__mini-resize {
  opacity: 1;
  pointer-events: auto;
}
</style>
