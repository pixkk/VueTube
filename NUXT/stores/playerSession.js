import { defineStore } from "pinia";

// The video the global player is playing, kept while the user browses other pages.
export const usePlayerSessionStore = defineStore("playerSession", {
  state: () => ({
    videoId: null,
    list: null,
    startTime: null,
    // The player's video: the page from /next with the playback from /player
    video: null,
    // What /watch shows under the player: from /next, before /player has answered
    page: null,
    streams: [],
    storyboards: null,
    loading: false,
    error: null,
    // A scheduled live stream that has not started: { startTime, subtitle, pollDelayMs }
    upcoming: null,
    likes: null,
    dislikes: null,
    // The rating set by the user while the video is open, over the one from /next
    likeStatus: null,
    // The player is in fullscreen
    fullscreen: false,
    // Raised to close the sheets under the player (closeWatchPanels)
    panelCloseRequest: 0,
    // The element has the first frame of the current video
    ready: false,
    // Height of the full-size player, so /watch can reserve the space under it
    playerHeight: 0,
    // Closed from /watch: the session is cleared once the next page is shown,
    // so /watch is not redrawn empty on the way out
    closing: false,
    // Videos played before the current one in this session, the last one on top
    previous: [],
    // may be a blob - URL, released when replaced
    thumbnail: null,
  }),

  actions: {
    begin({ videoId, list, startTime }) {
      this.videoId = videoId;
      this.list = list;
      this.startTime = startTime;
      this.loading = true;
      this.ready = false;
      this.playerHeight = 0;
      this.closing = false;
      this.error = null;
      this.upcoming = null;
      this.likes = null;
      this.dislikes = null;
      this.likeStatus = null;
      this.page = null;
      this.setThumbnail(null);
    },

    setThumbnail(url) {
      if (this.thumbnail?.startsWith("blob:")) URL.revokeObjectURL(this.thumbnail);
      this.thumbnail = url;
    },

    setPage(page) {
      this.page = page;
    },

    setUpcoming(video) {
      this.video = null;
      this.page = video;
      this.streams = [];
      this.upcoming = video.upcoming;
      this.loading = false;
    },

    setResult({ video, streams, storyboards }) {
      this.upcoming = null;
      this.video = video;
      this.page = video;
      this.streams = streams;
      this.storyboards = storyboards;
      this.loading = false;
    },

    setError(error) {
      this.error = error;
      this.upcoming = null;
      this.video = null;
      this.page = null;
      this.streams = [];
      this.loading = false;
    },

    setVotes({ likes, dislikes }) {
      this.likes = likes;
      this.dislikes = dislikes;
    },

    close() {
      this.setThumbnail(null);
      this.$reset();
    },
  },
});
