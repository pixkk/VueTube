<template>
  <v-app style="background: transparent !important">
    <topNavigation
      :search="search"
      :page="page"
      style="z-index: 696969"
      @search-btn="searchBtn"
      @text-changed="textChanged"
      @close-search="search = !search"
      @scroll-to-top="$refs.pgscroll.scrollTop = 0"
    />

    <!-- channel-tabs (deprecated) -->
    <!--    -->

    <div
      style="
        height: 100%;
        padding-bottom: calc(4rem + env(safe-area-inset-bottom));
        padding-left: env(safe-area-inset-left);
        padding-right: env(safe-area-inset-right);
      "
      :style="{
        paddingTop: 'calc(4rem + env(safe-area-inset-top))',
      }"
    >
      <div v-show="!search" style="height: 100%">
        <!-- class="scrollcontainer" -->
        <!-- style="overflow: hidden; height: calc(100vh - 8rem)" -->
        <!-- element above removes artifacting from things like v-ripple by -->
        <!-- scrollbox below must be a standalone div -->
        <div ref="pgscroll" style="height: 100%">
          <slot />
        </div>
      </div>

      <div
        v-show="search"
        class="scrollcontainer"
        style="overflow: hidden; height: calc(100vh - 4rem - env(safe-area-inset-top))"
      >
        <div ref="searchScroll" class="scroll-y" style="height: 100%">
          <div v-if="search" style="min-width: 180px">
            <v-list-item v-for="item in response" :key="item[0]" class="pa-0 min-height-0">
              <v-btn
                elevation="0"
                variant="text"
                rounded="0"
                height="40"
                class="searchButton text-left text-none no-spacing"
                @click="youtubeSearch(item)"
              >
                <v-icon class="mr-5">{{
                  item[1] && item[1].isHistory ? "mdi-history" : "mdi-magnify"
                }}</v-icon>
                <span v-emoji="item[0]" />
              </v-btn>
            </v-list-item>
          </div>
        </div>
      </div>
    </div>

    <bottomNavigation v-if="!search" />

  </v-app>
</template>

<script>
import { App as CapacitorApp } from "@capacitor/app";
import { linkParser } from "~/lib/utils";
import backType from "~/lib/classes/backType";
import TopNavigation from "../components/topNavigation.vue";
import { useTweaksStore } from "~/stores/tweaks";

function fromBinary(str) {
  // Going backwards: from bytestream, to percent-encoding, to original string.
  return decodeURIComponent(
    atob(str)
      .split("")
      .map(function (c) {
        return "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2);
      })
      .join("")
  );
}

export default {
  components: {TopNavigation},
  data: () => ({
    search: false,
    response: [],
    channelTabs: [
      { name: "Home", to: "/channel" },
      { name: "Videos", to: "/channel/videos" },
      { name: "Playlists", to: "/channel/playlists" },
      { name: "Community", to: "/channel/community" },
      { name: "Channels", to: "/channel/channels" },
      { name: "About", to: "/channel/about" },
    ],
    lang: {}
  }),

  computed: {
    roundTweak() {
      return useTweaksStore().roundTweak;
    },
    page: function () {
      const splitPath = this.$route.path.split("/");
      // console.log(splitPath);
      let pageName = splitPath[splitPath.length - 1];
      pageName = pageName.charAt(0).toUpperCase() + pageName.slice(1);
      switch (true) {
        case this.$route.path.includes("mods/sponsorblock"):
          pageName = "SponsorBlock";
          break;
        case this.$route.path.includes("mods/theme"):
          pageName = this.lang.theme;
          break;
        case this.$route.path.includes("mods/player"):
          pageName = this.lang.player;
          break;
        case this.$route.path.includes("home"):
          pageName = this.lang.home;
          break;
        case this.$route.path.includes("subscriptions"):
          pageName = this.lang.subscriptions;
          break;
        case this.$route.path.includes("library"):
          pageName = this.lang.library;
          break;
        case this.$route.path.includes("settings"):
          pageName = this.lang.settings;
          break;
        case this.$route.path.includes("hashtag"):
          pageName = this.$route.query.title;
          break;
      }
          console.log(pageName);
      return pageName || "Home";
    },
  },

  watch: {
    // Watch for any changes in the route string
    // When change is detected, scroll main div back to the top
    $route() {
      this.$refs.pgscroll.scrollTop = 0; // scroll back to top when moving to new route
      // Exit fullscreen if currently in fullscreen
      this.$vuetube.statusBar.show();
      this.$vuetube.navigationBar.show();
    },
  },

  mounted() {
    // Pages with this layout never use the fullscreen player
    this.$vuetube.statusBar.show();
    this.$vuetube.navigationBar.show();
    const searchHistory = this.getSearchHistory();
    this.response = searchHistory
      .slice()
      .reverse()
      .map((entry) => [entry, { isHistory: true }]);
    this.$vuetube.resetBackActions();

    const lang = this.$lang("pages");
    this.lang = lang;
    // ---   External URL Handling   --- //
    CapacitorApp.addListener("appUrlOpen", (event) => {
      // We only push to the route if there is a url present
      const result = linkParser(event.url);
      if (result) this.$router.push(result.pathname + result.search);
    });

    // ---   Import Twemoji   ---///
    [
      "//unpkg.com/twemoji@latest/dist/twemoji.min.js",
      // "https://cdn.jsdelivr.net/npm/hls.js@1",
      // "https://cdn.dashjs.org/latest/dash.all.min.js",
    ].forEach((src) => {
      // the layout can be mounted again, don't stack duplicate tags in <head>
      if (document.querySelector(`script[src="${src}"]`)) return;
      const plugin = document.createElement("script");
      plugin.setAttribute("src", src);
      plugin.setAttribute("crossorigin", "anonymous");
      document.head.appendChild(plugin);
    });
  },

  beforeUnmount() {
    if (this.backHandler) this.backHandler.remove();
  },

  methods: {
    getSearchHistory() {
      let searchHistory;
      try {
        searchHistory = JSON.parse(localStorage.getItem("searchHistory"));
      } catch (e) {
        searchHistory = [];
      }
      return Array.isArray(searchHistory) ? searchHistory : [];
    },

    textChanged(text) {
      const searchHistory = this.getSearchHistory();
      if (text.length <= 0) {
        // Show full history, most recent first, marked as history entries
        this.response = searchHistory
          .slice()
          .reverse()
          .map((entry) => [entry, { isHistory: true }]);
        return;
      } // No text found, no point in calling API
      const isLink = linkParser(text);
      if (!isLink) {
        //---   Auto Suggest   ---//
        const lowerText = text.toLowerCase();
        const matchingHistory = searchHistory
          .filter((entry) => entry.toLowerCase().startsWith(lowerText))
          .reverse()
          .map((entry) => [entry, { isHistory: true }]);

        this.$youtube.autoComplete(text, (res) => {
          // console.log(res);
          let suggestions;
          try {
            const data = res.replace(/^.*?\(/, "").replace(/\)$/, ""); //Format Response
            suggestions = JSON.parse(data)[1];
          } catch (e) {
            const data = Buffer.from(fromBinary(res), "utf-8")
              .toString()
              .replace(/^.*?\(/, "")
              .replace(/\)$/, ""); //Format Response
            // console.warn(data);
            suggestions = JSON.parse(data)[1];
          }
          // Prepend matching history entries, avoiding duplicates
          const historyTerms = new Set(
            matchingHistory.map(([term]) => term.toLowerCase())
          );
          const filteredSuggestions = suggestions.filter(
            ([term]) => !historyTerms.has(term.toLowerCase())
          );
          this.response = [...matchingHistory, ...filteredSuggestions];
        });
      } else {
        //---   User Pastes Link, Direct Them To Video   ---//
        this.response = [
          [
            `Watch Video from ID: ${isLink.searchParams.get("v")}`,
            { id: isLink.searchParams.get("v") },
          ],
        ];
        console.log("this.response: ", this.response);
        return;
        //---   End User Pastes Link, Direct Them To Video   ---//
      }
    },

    saveToHistory(term) {
      if (!term) return;
      const searchHistory = this.getSearchHistory().filter(
        (entry) => entry.toLowerCase() !== term.toLowerCase()
      );
      searchHistory.push(term);
      if (searchHistory.length > 50) searchHistory.shift();
      localStorage.setItem("searchHistory", JSON.stringify(searchHistory));
    },

    youtubeSearch(item) {
      const link = item[1].id
        ? `/watch?v=${item[1].id}` // link pasted
        : { path: "/search", query: { q: item[0] } }; // regular suggestion
      if (!item[1].id) this.saveToHistory(item[0]);
      this.$router.push(link);
      this.search = false;
    },

    searchBtn(text) {
      const query = text;

      if (this.search === true) {
        if (query) {
          this.saveToHistory(query);
          this.$router.push({ path: "/search", query: { q: query } });
          this.search = false;
        }
      } else {
        this.search = true;
        this.textChanged("");
        this.$nextTick(() => (this.$refs.searchScroll.scrollTop = 0));

        // Adds to the back stack
        const closeSearch = new backType(
          () => {
            this.search = false;
          },
          () => {
            return this.search;
          }
        );
        this.$vuetube.addBackAction(closeSearch);
      }
    },
  },
};
</script>

<style>
*{
  font-family:Arial,Helvetica,sans-serif!important
}
*:focus::before {
  opacity: 0 !important;
}
.v-slide-group__prev {
  display: none !important;
}
.v-slide-group__next {
  display: none !important;
}
.v-input--selection-controls__input {
  margin-right: 0 !important;
}
.v-input__slot {
  margin: 0 !important;
}
.v-slider {
  margin: 0 !important;
}

.container-max-height {
  min-height: calc(
    100vh - 8rem - env(safe-area-inset-top) - env(safe-area-inset-bottom)
  ) !important;
}
.background-opaque {
  background: linear-gradient(rgb(var(--v-theme-background)) -1000%, #00000000 1000%);
}
.border-primary {
  border: 2px solid rgb(var(--v-theme-primary)) !important;
}
.glassy {
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
}
.transparent-lighten-1 {
  background: #ffffff22;
}
.transparent-darken-1 {
  background: #00000022;
}
.debug {
  outline: 1px solid red;
}

.v-card--reveal {
  bottom: 0;
  opacity: 1 !important;
  position: absolute !important;
  width: 100%;
}

.scrollcontainer {
  overflow: hidden;
  /* top and side insets are already applied by the parent container */
  padding-bottom: env(safe-area-inset-bottom) !important;
}

.scroll-y {
  overflow-y: scroll !important;
  /* has to be scroll, not auto */
  overflow-x: hidden !important;
  -webkit-overflow-scrolling: touch !important;
}
html,
body {
  -webkit-overflow-scrolling: touch !important;
  overflow-x: hidden !important;
}

p,
span,
div {
  -webkit-user-select: none; /* Safari */
  -moz-user-select: none; /* Firefox */
  -ms-user-select: none; /* IE10+/Edge */
  user-select: none; /* Standard */
}

.invert {
  filter: invert(100%);
}

.emoji {
  display: inline-block;
  width: 1em;
  height: 1em;
  vertical-align: -0.1em;
  margin: 0 2px;
}

.min-height-0 {
  min-height: 0 !important;
}

.fill-width {
  width: 100% !important;
}

.container {
  display: block;
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
}

.no-spacing {
  letter-spacing: 0px !important;
}
</style>

<style scoped>
.searchButton {
  width: 100%;
  justify-content: left !important;
}
</style>
