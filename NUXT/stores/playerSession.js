import { defineStore } from "pinia";

// The video the global player is playing, kept while the user browses other pages.
export const usePlayerSessionStore = defineStore("playerSession", {
  state: () => ({
    videoId: null,
    list: null,
    startTime: null,
    video: null,
    streams: [],
    storyboards: null,
    loading: false,
    error: null,
    likes: null,
    dislikes: null,
    // The element has the first frame of the current video
    ready: false,
    // Height of the full-size player, so /watch can reserve the space under it
    playerHeight: 0,
    // Closed from /watch: the session is cleared once the next page is shown,
    // so /watch is not redrawn empty on the way out
    closing: false,
    // Videos played before the current one in this session, the last one on top
    previous: [],
  }),

  getters: {
    loaded: (state) => !!state.video && !state.loading && !state.error,
    thumbnail: (state) => state.videoId && `https://img.youtube.com/vi/${state.videoId}/hqdefault.jpg`,
  },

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
      this.likes = null;
      this.dislikes = null;
    },

    setResult({ video, streams, storyboards }) {
      this.video = video;
      this.streams = streams;
      this.storyboards = storyboards;
      this.loading = false;
    },

    setError(error) {
      this.error = error;
      this.video = null;
      this.streams = [];
      this.loading = false;
    },

    setVotes({ likes, dislikes }) {
      this.likes = likes;
      this.dislikes = dislikes;
    },

    close() {
      this.$reset();
    },
  },
});
