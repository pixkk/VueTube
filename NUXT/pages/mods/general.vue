<template>
  <div class="mainContainer pt-1">
    <!--   Language Picker   -->
    <v-card
      variant="flat"
      class="pb-5 background"
      :class="
        roundTweak > 0 ? (theme.global.current.value.dark ? 'lighten-1' : 'darken-1') : ''
      "
      :style="{ borderRadius: `${roundTweak / 2}rem` }"
    >
      <v-card-title>{{ lang.language }}</v-card-title>
      <v-card-text>
        <language />
      </v-card-text>
    </v-card>

    <!-- Personalized Recommendations / Watch Time Telemetry -->
    <v-divider v-if="!$store.state.tweaks.roundTweak" />
    <v-card
      variant="flat"
      class="d-flex flex-row mx-4 mb-4 pr-4 background"
      style="overflow: hidden; position: relative"
      :class="
        $store.state.tweaks.roundTweak > 0
          ? theme.global.current.value.dark
            ? 'lighten-1'
            : 'darken-1'
          : ''
      "
      :style="{
        borderRadius: `${$store.state.tweaks.roundTweak / 2}rem`,
        padding: !$store.state.tweaks.roundTweak ? '1rem !important' : '',
        margin: !$store.state.tweaks.roundTweak ? '0 !important' : '',
      }"
      @click="
        (watchTelemetry = !watchTelemetry),
          $vuetube.haptics.hapticsImpactLight(1)
      "
    >
      <div
        v-if="roundTweak > 0"
        class="circle"
        :class="watchTelemetry ? '' : 'moved'"
        style="width: 11rem; height: 11rem"
      ></div>
      <div
        v-if="roundTweak > 0"
        class="circle"
        :class="watchTelemetry ? '' : 'moved'"
        style="width: 7rem; height: 7rem"
      ></div>
      <v-icon
        class="pr-8 pl-4 py-12"
        style="border-radius: 0rem !important; transition: all 0.2s ease"
        :style="{
          scale: watchTelemetry ? '1.1' : '1',
          color: watchTelemetry ? 'rgb(var(--v-theme-primary))' : '',
        }"
      >
        {{
          watchTelemetry
            ? "mdi-account-card-outline"
            : "mdi-account-lock-outline"
        }}
      </v-icon>
      <div
        class="my-auto pa-4 ml-n4 background"
        :class="
          $store.state.tweaks.roundTweak > 0
            ? theme.global.current.value.dark
              ? 'lighten-1'
              : 'darken-1'
            : ''
        "
        style="position: relative; width: 100%"
        :style="{
          boxShadow:
            $store.state.tweaks.roundTweak > 0
              ? 'inset 1rem 0 1rem -1rem rgb(var(--v-theme-background))'
              : '',
          borderRadius: `${$store.state.tweaks.roundTweak / 4}rem`,
        }"
      >
        <div class="mb-4">{{ lang.personalizedrecommendations }}</div>
        <div
          class="background--text"
          :class="theme.global.current.value.dark ? 'text--lighten-4' : 'text--darken-4'"
          style="font-size: 0.75rem; margin-top: -0.25rem !important"
        >
          {{ lang.personalizedrecommendationsinfo }}
        </div>
      </div>
      <v-switch
        v-model="watchTelemetry"
        class="mt-4"
        style="pointer-events: none"
        inset
      />
    </v-card>

    <!-- SponsorBlockSettings -->
    <v-divider v-if="!$store.state.tweaks.roundTweak" />
    <v-card
      variant="flat"
      class="d-flex flex-row mx-4 mb-4 pr-4 background"
      style="overflow: hidden; position: relative"
      :class="
        $store.state.tweaks.roundTweak > 0
          ? theme.global.current.value.dark
            ? 'lighten-1'
            : 'darken-1'
          : ''
      "
      :style="{
        borderRadius: `${$store.state.tweaks.roundTweak / 2}rem`,
        padding: !$store.state.tweaks.roundTweak ? '1rem !important' : '',
        margin: !$store.state.tweaks.roundTweak ? '0 !important' : '',
      }"
      @click="$router.push('/mods/sponsorblock/general')"
    >
      <div
        v-if="roundTweak > 0"
        class="circle"
        :class="''"
        style="width: 11rem; height: 11rem"
      ></div>
      <div
        v-if="roundTweak > 0"
        class="circle"
        :class="''"
        style="width: 7rem; height: 7rem"
      ></div>
      <v-icon
        class="pr-8 pl-4 py-12"
        style="border-radius: 0rem !important; transition: all 0.2s ease"
        :style="{
          scale: '1.1',
          color: 'rgb(var(--v-theme-primary))',
        }"
      >
        {{ "mdi-account-cancel" }}
      </v-icon>
      <div
        class="my-auto pa-4 ml-n4 background ma-0"
        :class="
          $store.state.tweaks.roundTweak > 0
            ? theme.global.current.value.dark
              ? 'lighten-1'
              : 'darken-1'
            : ''
        "
        style="position: relative; width: 100%"
        :style="{
          boxShadow:
            $store.state.tweaks.roundTweak > 0
              ? 'inset 1rem 0 1rem -1rem rgb(var(--v-theme-background))'
              : '',
          borderRadius: `${$store.state.tweaks.roundTweak / 4}rem`,
        }"
      >
        <div class="mb-4">SponsorBlock Settings</div>
        <div
          class="background--text"
          :class="theme.global.current.value.dark ? 'text--lighten-4' : 'text--darken-4'"
          style="font-size: 0.75rem; margin-top: -0.25rem !important"
        >
          Open settings related with SponsorBlock integration.
        </div>
      </div>
      <v-switch
        class="mt-4"
        style="pointer-events: none; display: none !important"
        inset
        hidden
      />
    </v-card>

    <!-- Recommendations fix -->
    <v-divider v-if="!$store.state.tweaks.roundTweak" />
    <v-card
      variant="flat"
      class="d-flex flex-row mx-4 mb-4 pr-4 background"
      style="overflow: hidden; position: relative"
      :class="
        $store.state.tweaks.roundTweak > 0
          ? theme.global.current.value.dark
            ? 'lighten-1'
            : 'darken-1'
          : ''
      "
      :style="{
        borderRadius: `${$store.state.tweaks.roundTweak / 2}rem`,
        padding: !$store.state.tweaks.roundTweak ? '1rem !important' : '',
        margin: !$store.state.tweaks.roundTweak ? '0 !important' : '',
      }"
      @click="
        (recommendationsFix = !recommendationsFix),
          $vuetube.haptics.hapticsImpactLight(1)
      "
    >
      <div
        v-if="roundTweak > 0"
        class="circle"
        :class="recommendationsFix ? '' : 'moved'"
        style="width: 11rem; height: 11rem"
      ></div>
      <div
        v-if="roundTweak > 0"
        class="circle"
        :class="recommendationsFix ? '' : 'moved'"
        style="width: 7rem; height: 7rem"
      ></div>
      <v-icon
        class="pr-8 pl-4 py-12"
        style="border-radius: 0rem !important; transition: all 0.2s ease"
        :style="{
          scale: recommendationsFix ? '1.1' : '1',
          color: recommendationsFix ? 'rgb(var(--v-theme-primary))' : '',
        }"
      >
        {{
          recommendationsFix
            ? "mdi-auto-fix"
            : "mdi-auto-fix"
        }}
      </v-icon>
      <div
        class="my-auto pa-4 ml-n4 background"
        :class="
          $store.state.tweaks.roundTweak > 0
            ? theme.global.current.value.dark
              ? 'lighten-1'
              : 'darken-1'
            : ''
        "
        style="position: relative; width: 100%"
        :style="{
          boxShadow:
            $store.state.tweaks.roundTweak > 0
              ? 'inset 1rem 0 1rem -1rem rgb(var(--v-theme-background))'
              : '',
          borderRadius: `${$store.state.tweaks.roundTweak / 4}rem`,
        }"
      >
        <div class="mb-4">{{ "Recommendations fix" }}</div>
        <div
          class="background--text"
          :class="theme.global.current.value.dark ? 'text--lighten-4' : 'text--darken-4'"
          style="font-size: 0.75rem; margin-top: -0.25rem !important"
        >
          {{ "Enable only if you have problems with recommendations loading." }}
        </div>
      </div>
      <v-switch
        v-model="recommendationsFix"
        class="mt-4"
        style="pointer-events: none"
        inset
      />
    </v-card>

    <!-- Clear Watch History -->
    <!-- <v-dialog v-model="dialog" class="ma-0">
      <template #activator="{ on, attrs }">
        <v-btn
      elevation="0"
          class="mx-4"
          color="background"
          :class="theme.global.current.value.dark ? 'lighten-1' : 'darken-1'"
          style="text-transform: none !important; width: calc(100% - 2rem)"
          :style="{
            borderRadius: `${roundTweak / 4}rem`,
          }"
          v-bind="attrs"
          v-on="on"
        >
          Reset Recommendations
        </v-btn>
      </template>

      <v-card
        class="ma-0 no-shadow"
        :style="{
          borderRadius: `${roundTweak / 2}rem`,
        }"
      >
        <v-card-title class="bg-primary"> Warning </v-card-title>
        <v-card-text
          class="background--text pt-6"
          :class="theme.global.current.value.dark ? 'text--lighten-4' : 'text--darken-4'"
        >
          This will erase your watch history and reset personalized
          recommendations.
        </v-card-text>
        <v-divider></v-divider>
        <v-card-actions class="pa-none">
          <v-btn
      elevation="0"
            variant="text"
            color="primary"
            :style="{
              borderRadius: `${roundTweak / 4}rem`,
            }"
            @click="dialog = false"
            >Cancel</v-btn
          >
          <v-spacer></v-spacer>
          <v-btn
      elevation="0"
            variant="text"
            :color="
              theme.global.current.value.dark
                ? 'background-lighten-4'
                : 'background-darken-4'
            "
            :style="{
              borderRadius: `${roundTweak / 4}rem`,
            }"
            @click="(dialog = false), clearHistory()"
          >
            Proceed
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog> -->

    <!--   Backup   -->
    <v-divider v-if="!$store.state.tweaks.roundTweak" />
    <v-card
      variant="flat"
      class="d-flex flex-row mx-4 mb-4 pr-4 background"
      style="overflow: hidden; position: relative"
      :class="
        $store.state.tweaks.roundTweak > 0
          ? theme.global.current.value.dark
            ? 'lighten-1'
            : 'darken-1'
          : ''
      "
      :style="{
        borderRadius: `${$store.state.tweaks.roundTweak / 2}rem`,
        padding: !$store.state.tweaks.roundTweak ? '1rem !important' : '',
        margin: !$store.state.tweaks.roundTweak ? '0 !important' : '',
      }"
      @click="$router.push('/mods/backup')"
    >
      <div
        v-if="roundTweak > 0"
        class="circle"
        style="width: 11rem; height: 11rem"
      ></div>
      <div
        v-if="roundTweak > 0"
        class="circle"
        style="width: 7rem; height: 7rem"
      ></div>
      <v-icon
        class="pr-8 pl-4 py-12"
        style="border-radius: 0rem !important; transition: all 0.2s ease"
        :style="{ scale: '1.1', color: 'rgb(var(--v-theme-primary))' }"
      >
        mdi-backup-restore
      </v-icon>
      <div
        class="my-auto pa-4 ml-n4 background"
        :class="
          $store.state.tweaks.roundTweak > 0
            ? theme.global.current.value.dark
              ? 'lighten-1'
              : 'darken-1'
            : ''
        "
        style="position: relative; width: 100%"
        :style="{
          boxShadow:
            $store.state.tweaks.roundTweak > 0
              ? 'inset 1rem 0 1rem -1rem rgb(var(--v-theme-background))'
              : '',
          borderRadius: `${$store.state.tweaks.roundTweak / 4}rem`,
        }"
      >
        <div class="mb-4">{{ lang.backupandrestore }}</div>
        <div
          class="background--text"
          :class="theme.global.current.value.dark ? 'text--lighten-4' : 'text--darken-4'"
          style="font-size: 0.75rem; margin-top: -0.25rem !important"
        >
          {{ lang.backupinfo }}
        </div>
      </div>
    </v-card>
  </div>
</template>

<script>
import { useTheme } from 'vuetify'
import language from "~/components/Settings/language.vue";
export default {
  setup() {
    const theme = useTheme()

    return {
      theme
    }
  },
  components: {
    language,
  },
  data() {
    return {
      dialog: false,
      lang: {},
    };
  },
  computed: {
    recommendationsFix: {
      get() {
        return this.$store.state.recommendationsFix;
      },
      set(value) {
        this.$store.commit("setRecommendationsFixPreference", value);
      },
    },
    watchTelemetry: {
      get() {
        return this.$store.state.watchTelemetry;
      },
      set(value) {
        this.$store.commit("setTelemetryPreference", value);
      },
    },
    sponsorBlockIntegration: {
      get() {
        return this.$store.state.sponsorBlockIntegration;
      },
      set(value) {
        this.$store.commit("setSponsorBlockIntegration", value);
      },
    },
    roundTweak() {
      return this.$store.state.tweaks.roundTweak;
    },
  },
  mounted() {
    const lang = this.$lang();
    this.lang = lang.mods.general;
  },
  methods: {
    clearHistory() {
      const cookies = document.cookie.split(";");

      for (let i = 0; i < cookies.length; i++) {
        const cookie = cookies[i];
        const eqPos = cookie.indexOf("=");
        const name = eqPos > -1 ? cookie.substr(0, eqPos) : cookie;
        document.cookie = name + "=;expires=Thu, 01 Jan 1970 00:00:00 GMT";
      }
    },
  },
};
</script>

<style scoped>
.v-card {
  margin: 1em;
}

section {
  padding: 0 1em 1em 1em;
}
.circle {
  left: -2rem;
  bottom: -2rem;
  opacity: 0.25;
  position: absolute;
  border-radius: 50%;
  background: rgb(var(--v-theme-primary));
  transition: all 0.25s ease;
}
.moved {
  bottom: -8rem;
  left: -16rem;
}
</style>
