import { defineStore } from "pinia";

export const usePlayerStore = defineStore("player", {
  state: () => ({
    loop: null,
    speed: 1,
    speedAutosave: null,
    autoplay: true,
    miniPlayerDrag: false,
    miniPlayerWidth: null,
    preload: null,
    preloadUpTo: 100,
    removeVP9Codec: false,
    captionsEnabled: false,
    captionsLanguage: null,
    captionsKind: null,
    captionsTrackId: null,
  }),

  actions: {
    initPlayer() {
      if (localStorage.getItem("loop") === "undefined") {
        localStorage.setItem("loop", "false");
      }
      this.loop =
        localStorage.getItem("loop") !== "undefined"
          ? JSON.parse(localStorage.getItem("loop")) === "true"
          : false;
      this.speed = JSON.parse(localStorage.getItem("speed")) || 1;
      this.speedAutosave = !(
        JSON.parse(localStorage.getItem("speedAutosave")) === false
      );
      this.autoplay = localStorage.getItem("autoplay") !== "false";
      this.miniPlayerDrag = localStorage.getItem("miniPlayerDrag") === "true";
      this.miniPlayerWidth = JSON.parse(localStorage.getItem("miniPlayerWidth")) || null;
      this.preload =
        JSON.parse(localStorage.getItem("preload")) === true;
      this.preloadUpTo =
        JSON.parse(localStorage.getItem("preloadUpTo")) || 100;
      this.captionsEnabled = localStorage.getItem("captionsEnabled") === "true";
      this.captionsLanguage = localStorage.getItem("captionsLanguage") || null;
      this.captionsKind = localStorage.getItem("captionsKind") || null;
      this.captionsTrackId = localStorage.getItem("captionsTrackId") || null;
      if (
        localStorage.getItem("removeVP9Codec") !== "true" &&
        localStorage.getItem("removeVP9Codec") !== "false"
      ) {
        localStorage.setItem("removeVP9Codec", "false");
      }
      console.log("state:");
      console.log(localStorage.getItem("removeVP9Codec"));
      this.removeVP9Codec = Boolean(
        localStorage.getItem("removeVP9Codec")
      );
    },

    setLoop(payload) {
      this.loop = payload;
      localStorage.setItem("loop", payload);
    },
    setSpeed(payload) {
      this.speed = payload;
      localStorage.setItem("speed", payload);
    },
    setSpeedAutosave(payload) {
      this.speedAutosave = payload;
      localStorage.setItem("speedAutosave", payload);
    },
    setAutoplay(payload) {
      this.autoplay = payload;
      localStorage.setItem("autoplay", payload);
    },
    setMiniPlayerDrag(payload) {
      this.miniPlayerDrag = payload;
      localStorage.setItem("miniPlayerDrag", payload);
    },
    setMiniPlayerWidth(payload) {
      this.miniPlayerWidth = payload;
      localStorage.setItem("miniPlayerWidth", payload);
    },
    setPreload(payload) {
      this.preload = payload;
      localStorage.setItem("preload", payload);
    },
    setPreloadUpTo(payload) {
      this.preloadUpTo = payload;
      localStorage.setItem("preloadUpTo", payload);
    },
    // payload: the chosen caption track, or null when captions are turned off
    setCaptions(payload) {
      this.captionsEnabled = !!payload;
      localStorage.setItem("captionsEnabled", this.captionsEnabled);
      if (!payload) return;
      this.captionsLanguage = payload.languageCode || null;
      this.captionsKind = payload.kind || "";
      // vssId tells apart tracks of one language and kind; the same id comes back on other videos
      this.captionsTrackId = payload.vssId || null;
      localStorage.setItem("captionsLanguage", this.captionsLanguage || "");
      localStorage.setItem("captionsKind", this.captionsKind);
      localStorage.setItem("captionsTrackId", this.captionsTrackId || "");
    },
    setAvailiablityOfVP9Codec(payload) {
      this.removeVP9Codec = payload;
      localStorage.setItem("removeVP9Codec", payload);
    },
    getPreferedCodec() {
      return localStorage.getItem("removeVP9Codec");
    },
  },
});
