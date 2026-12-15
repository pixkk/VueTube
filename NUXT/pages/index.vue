<template>
  <div
    class="d-flex flex-column flex-grow-1 justify-center align-center"
  >
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="10rem"
      height="10rem"
      xml:space="preserve"
      viewBox="0 0 512 512"
      class="intro iconsvgstuff"
      :class="{ 'text-primary': $store.state.tweaks.launchIconTheme }"
    >
      <g>
        <path
          d="M157.768,142.391C168.454,136.236 168.454,120.814 157.766,114.66L157.761,114.658L121.527,93.811L161.399,75.218L175.714,83.453L175.736,83.466L216.392,106.857C233.102,116.471 233.102,140.582 216.392,150.196L175.743,173.582L175.714,173.599L158.778,183.343L118.905,164.75L157.761,142.395L157.768,142.391ZM36,163.605L36,184.79C36.005,197.092 49.314,204.788 59.979,198.652L82.89,185.471L122.763,204.063L77.932,229.856L77.903,229.873L37.467,253.137C20.801,262.726 0,250.695 0,231.467L0,146.818L36,163.605ZM125.384,54.497L85.512,73.09L59.979,58.4L59.964,58.392C49.3,52.27 36,59.968 36,72.269L36,96.178L0,112.965L0,25.585C0,6.357 20.801,-5.673 37.467,3.916L77.917,27.187L77.932,27.196L125.384,54.497Z"
          transform="matrix(1.99234,0,0,1.99234,52.4337,-0.543689)"
          style="fill: currentColor"
        />
      </g>
    </svg>
    <div
      :style="{
        height: $store.state.tweaks.launchTheme === 1 ? '7rem' : '5rem',
      }"
    />
    <v-progress-linear
      :rounded="$store.state.tweaks.launchTheme === 0"
      height="8"
      indeterminate
      color="primary"
      :style="
        $store.state.tweaks.launchTheme === 1
          ? 'position: fixed; bottom: env(safe-area-inset-bottom); left: env(safe-area-inset-left); right: env(safe-area-inset-right);'
          : 'width: 10rem;'
      "
    />
    <div
      :style="
        $store.state.tweaks.launchTheme === 1
          ? 'position: fixed; bottom: calc(1rem + env(safe-area-inset-bottom)); left: env(safe-area-inset-left); right: env(safe-area-inset-right);'
          : ''
      "
      class="pt-2 mx-auto text-center"
    >
      {{ progressMsg }}...
    </div>

    <updateChecker />
  </div>
</template>

<script setup>
definePageMeta({ layout: 'empty' });
</script>

<script>
import UpdateChecker from "../components/updateChecker.vue";
import {useRuntimeConfig} from "nuxt/app";
export default {
  components: {UpdateChecker},
  layout: "empty",

  data: () => ({
    progressMsg: "...",
  }),
  async mounted() {


    const config = useRuntimeConfig();
    //---   Init Stuff   ---//
    this.progressMsg = this.$lang("index").connecting;
    this.$store.commit("initTelemetryPreference");
    this.$store.commit("initRecommendationsFixPreference");
    this.$store.commit("tweaks/initTweaks");
    this.$store.commit("player/initPlayer");
    this.$store.commit("history/initHistory");
    this.$store.commit("playlist/initPlaylists");
    await this.$vuetube.launchBackHandling();

    // return 1
    //---   Load Theming   ---//
    // await this.theming();

    //---   Update Screen   ---//
    if (
      localStorage.getItem("lastRunVersion") != null &&
      localStorage.getItem("lastRunVersion") != config.public.version
    )
      return this.$router.replace("/activities/update");

    //---   Start Innertube Connection   ---//
    try {
      // throw "e";
      await this.$youtube.getAPI();
    }
    catch (e) {
      if (localStorage.getItem("lastRunVersion") === "dev-local") {
        throw e;
      }
      this.progressMsg = "Error: " + e + ". Checking for updates";
      setTimeout(() => {
        this.$router.replace("/mods/updates");
      }, 3000);
      return ;
    }
    this.progressMsg = this.$lang("index").launching;

    if (localStorage.getItem("firstTimeSetupComplete")) {
      this.$router.replace("/" + (localStorage.getItem("startPage") || "home")); // Normal Load
    } else {
      this.$router.replace("/activities/install"); // Load Into Setup
    }
  },
  methods: {
    isLightColor(hex) {
      hex = hex.replace("#", "");
      let r = parseInt(hex.substring(0, 2), 16);
      let g = parseInt(hex.substring(2, 4), 16);
      let b = parseInt(hex.substring(4, 6), 16);

      let brightness = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      return brightness > 128;
    },
  },
};
</script>

<style>
.invert {
  filter: invert(1);
}
.iconsvgstuff {
  fill-rule: evenodd;
  clip-rule: evenodd;
  stroke-linejoin: round;
  stroke-miterlimit: 2;
}
.intro {
  opacity: 0;
  transform: scale(0.5);
  transition-property: opacity, transform;
  animation: bounce 0.33s 0.33s ease 1 forwards;
}
/* triangles aren't very good at spinning :c */
@keyframes bounce {
  0% {
    opacity: 0;
    transform: scale(0.5);
  }
  100% {
    opacity: 1;
    transform: scale(1);
  }
}

@keyframes fadein {
  0% {
    opacity: 0;
  }
  100% {
    opacity: 1;
  }
}

/* reduced-motion animations */
@media (prefers-reduced-motion) {
  .intro {
    opacity: 0;
    transform: scale(1);
    transition-property: opacity, transform;
    animation: fadein 0.5s ease 1 forwards;
  }
}

/* page transition */
.slide-up-enter-active,
.slide-up-leave-active,
.slide-down-enter-active,
.slide-down-leave-active {
  transition-duration: 0.1s;
  transition-property: opacity, transform;
  /* overflow: hidden; */
}

.slide-up-enter,
.slide-down-leave-active {
  opacity: 0;
  transform: translateY(3rem);
}

.slide-up-leave-active,
.slide-down-enter {
  opacity: 0;
  transform: translateY(-1rem);
}
</style>
