<template>
  <v-card style="display: flex" class="rounded-0 topNav background">
    <!-- opacity with vue 😉 -->
    <!-- :style="{ background: theme.global.current.value.colors.primary + '55' }" -->
    <img
      v-if="!search"
      src="/vuetube/icons/vuetube_light_icon.svg"
      style="height: 30px; width: auto"
      class="my-auto ml-4"
    />
    <h3
      v-show="!search"
      class="my-auto ml-4"
      v-text="
        $route.path.includes('channel')
          ? $store.state.channel.title
          : $route.path.includes('playlist')
          ? $store.state.playlist.currentPlaylist.name
          : page
      "
    />

    <v-btn
      elevation="0"
      v-if="search"
      icon
      variant="text"
      color="primary"
      class="mr-3 my-auto"
      @click="$emit('close-search')"
    >
      <v-icon>mdi-close</v-icon>
    </v-btn>

    <v-text-field
      v-if="search"
      v-model="text"
      variant="solo"
      density="compact"
      autofocus
      label="Search"
      style="margin-top: 7px"
      bg-color="background"
      @update:modelValue="$emit('text-changed', text)"
      @keyup.enter="$emit('search-btn', text)"
    />

    <v-spacer v-if="!search" />

    <v-btn
      elevation="0"
      v-if="!search && $route.path.includes('/home')"
      icon
      variant="text"
      color="primary"
      tile
      class="ml-3 mr-1 my-auto fill-height"
      style="border-radius: 0.25rem !important"
      @click="refreshRecommendations"
    >
      <v-icon>mdi-refresh</v-icon>
    </v-btn>
    <v-btn
      elevation="0"
      v-if="$route.name !== 'settings' && !$route.path.includes('/mods')"
      icon
      variant="text"
      color="primary"
      tile
      :loading="$store.state.search.loading"
      class="ml-3 my-auto fill-height"
      style="border-radius: 0.25rem !important"
      @click="$emit('search-btn', text)"
    >
      <v-icon>mdi-magnify</v-icon>
    </v-btn>
    <v-btn
      elevation="0"
      v-show="!search"
      icon
      variant="text"
      color="primary"
      tile
      class="ml-4 mr-2 my-auto fill-height rounded-xl"
      :style="$route.name == 'settings' ? 'transform: rotate(180deg)' : ''"
      @click="
        $route.name == 'settings' ? closeSettings() : $route.name.includes('mods') ? $router.go(-1) : $router.push('/settings')
      "
    >
      <v-icon
        >{{
          $route.name == "settings"
            ? "mdi-close"
            : $route.name.includes("mods")
            ? "mdi-arrow-left"
            : "mdi-cog-outline"
        }}
      </v-icon>
    </v-btn>
  </v-card>
</template>

<script>
import {useTheme} from "vuetify";
import {useAuthStore} from "~/stores/auth";

export default {
  setup() {
    const theme = useTheme()

    const authStore = useAuthStore()
    const isAuthed = computed(() => authStore.isSignedIn)

    return {
      theme,
      isAuthed
    }
  },
  props: {
    search: {
      type: Boolean,
      default: false,
    },
    page: {
      type: String,
      default: "Home",
    },
  },
  events: ["searchBtn", "textChanged", "closeSearch", "scrollToTop"],
  data: () => ({
    text: "",
    presettings: false,
  }),
  watch: {
    $route(next, prev) {
      if (this.$route.path == "/settings" && !prev.name.includes("mods")) {
        this.presettings = prev.path;
      }
      if (this.$route.path == "/search") {
        this.text = this.$route.query.q;
      }
    },
  },
  methods: {
    closeSettings() {
      this.presettings
        ? this.$router.push(this.presettings)
        : this.$router.go(-1);
      this.presettings = false;
    },
    refreshRecommendations() {
      this.$emit("scroll-to-top");
      if (this.isAuthed) {
        this.$store.commit("updateRecommendedVideos", []);
        this.$youtube
          .recommend()
          .then((result) => {
            if (result) {

              if (result) {
                this.$store.commit("updateRecommendedVideos", [result]);
              }

            }
          })
          .catch((error) => {
            console.error(error);
          });
      }
      else {
        // var continuations = this.$store.state.recommendedVideos[this.$store.state.recommendedVideos.length - 1].continuations;
        if (this.$store.state.recommendedVideos.length != 0) {
          console.warn(this.$store.state.recommendedVideos)
          const continuations =
            this.$store.state.recommendedVideos[
            this.$store.state.recommendedVideos.length - 1
              ].continuations;
          this.$store.commit("updateRecommendedVideos", []);
          this.$youtube
            .recommendContinuation(
              continuations.find((element) => element.reloadContinuationData)
                .reloadContinuationData.continuation,
              "browse"
            )
            .then((result) => {
              console.log(result);
              if (result) this.$store.commit("updateRecommendedVideos", [result]);
            })
            .catch((error) => {
              console.log(error);
            });
        }
        else {
          this.$router.push("/");
        }
      }

    },
  },
};
</script>

<style scoped>
.topNav {
  /* opacity with hex, wow 😉 */
  /* background: linear-gradient(rgb(var(--v-theme-background)) -1000%, #00000000 1000%); */
  /* box-shadow: inset 0 0 5rem rgb(var(--v-theme-background)) !important; */
  height: calc(4rem + env(safe-area-inset-top)) !important;
  padding-top: env(safe-area-inset-top) !important;
  padding-left: env(safe-area-inset-left) !important;
  padding-right: env(safe-area-inset-right) !important;
  box-shadow: none !important;
  border-bottom: 1px solid var(--bar-divider-color) !important;
  position: fixed;
  width: 100%;
  top: 0;
}

.topNavSearch {
  margin-bottom: -10em;
  margin-left: 2em;
}
</style>
