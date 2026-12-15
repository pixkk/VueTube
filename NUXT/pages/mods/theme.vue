<template>
  <client-only>
    <div class="container-max-height pb-6">
      <v-dialog v-model="pickerState" width="300" content-class="rounded-lg">
        <v-color-picker
          v-model="pickerColor"
          :class="isDark ? 'bg-background-lighten-1' : 'bg-background-darken-1'"
          style="min-width: 100%"
          hide-mode-switch
          dot-size="50"
          mode="hex"
          :modes="['hex']"
          elevation="0"
        />
      </v-dialog>

      <!-- ----Background: picking one also picks light or dark mode---- -->
      <div class="section-title px-4 pt-4">{{ lang.background }}</div>
      <template v-for="group in backgroundGroups" :key="group.mode">
        <div class="group-title px-4 mt-3" :class="secondaryText">
          {{ group.title }}
        </div>
        <div class="tiles px-2">
          <button
            v-for="tile in group.tiles"
            :key="tile.name"
            class="tile"
            @click="selectBackground(group.mode, tile.color)"
          >
            <span
              class="swatch"
              :class="{ selected: group.mode === mode && sameColor(background, tile.color) }"
              :style="{ background: tile.color, borderRadius: swatchRadius }"
            >
              <v-icon
                v-if="group.mode === mode && sameColor(background, tile.color)"
                :color="isDarkColor(tile.color) ? 'white' : 'black'"
              >
                mdi-check
              </v-icon>
            </span>
            <span class="tile-label">{{ tile.name }}</span>
          </button>
        </div>
      </template>
      <div class="tiles px-2 mt-1">
        <button class="tile" @click="openPicker('background')">
          <span
            class="swatch"
            :class="isCustomBackground ? 'selected' : 'swatch--empty'"
            :style="{
              background: isCustomBackground ? background : '',
              borderRadius: swatchRadius,
            }"
          >
            <v-icon :color="isCustomBackground ? (isDark ? 'white' : 'black') : undefined">
              {{ isCustomBackground ? "mdi-pencil" : "mdi-plus" }}
            </v-icon>
          </span>
          <span class="tile-label">{{ lang.custom }}</span>
        </button>
      </div>

      <!-- ----Accent: each mode keeps its own---- -->
      <div class="section-title px-4 pt-6">{{ lang.accent }}</div>
      <div class="group-title px-4 mt-1" :class="secondaryText">
        {{ isDark ? lang.accentfordark : lang.accentforlight }}
      </div>
      <div class="d-flex flex-wrap ga-3 px-4 mt-3">
        <button
          v-for="color in isDark ? primaryDark : primaryLight"
          :key="color"
          class="accent"
          :class="{ selected: sameColor(primary, color) }"
          :style="{ background: color }"
          @click="primary = color"
        >
          <v-icon v-if="sameColor(primary, color)" :color="isDarkColor(color) ? 'white' : 'black'">
            mdi-check
          </v-icon>
        </button>
        <button
          class="accent"
          :class="isCustomPrimary ? 'selected' : 'swatch--empty'"
          :style="{ background: isCustomPrimary ? primary : '' }"
          @click="openPicker('primary')"
        >
          <v-icon :color="isCustomPrimary ? (isDarkColor(primary) ? 'white' : 'black') : undefined">
            {{ isCustomPrimary ? "mdi-pencil" : "mdi-plus" }}
          </v-icon>
        </button>
      </div>
    </div>
  </client-only>
</template>

<script>
import { useTheme } from "vuetify";

export default {
  setup() {
    return { theme: useTheme() };
  },
  data() {
    return {
      primaryLight: ["#6b0406", "#E57373", "#34495E", "#6e0ba3", "#016a49", "#8b5f37"],
      primaryDark: ["#dc2626", "#FFBBFF", "#AAAFFF", "#AAFFFF", "#7CD6AF", "#FEC89B"],
      pickerState: false,
      pickerMode: "primary",
      lang: this.$lang("mods").theme,
    };
  },
  computed: {
    mode() {
      return this.theme.name.value;
    },
    isDark() {
      return this.theme.current.value.dark;
    },
    // The active theme's own colors; theme.current also holds generated variations and is read-only
    colors() {
      return this.theme.themes.value[this.mode].colors;
    },
    background() {
      return this.colors.background;
    },
    primary: {
      get() {
        return this.colors.primary;
      },
      set(value) {
        if (!value) return;
        // An adaptive background follows the new accent color
        const followsAccent = this.sameColor(this.background, this.adaptive(this.mode));
        this.colors.primary = value;
        if (followsAccent) this.colors.background = this.adaptive(this.mode);
      },
    },
    backgroundGroups() {
      return [
        {
          mode: "light",
          title: this.lang.lightthemes,
          tiles: [
            { name: this.lang.normal, color: "#ffffff" },
            { name: this.lang.cold, color: "#e2e8f0" },
            { name: this.lang.warm, color: "#e7e5e4" },
            { name: this.lang.adaptive, color: this.adaptive("light") },
          ],
        },
        {
          mode: "dark",
          title: this.lang.darkthemes,
          tiles: [
            { name: this.lang.dark, color: "#181818" },
            { name: this.lang.warm, color: "#1c1917" },
            { name: this.lang.black, color: "#000000" },
            { name: this.lang.adaptive, color: this.adaptive("dark") },
          ],
        },
      ];
    },
    isCustomBackground() {
      const group = this.backgroundGroups.find((g) => g.mode === this.mode);
      return !group.tiles.some((tile) => this.sameColor(tile.color, this.background));
    },
    isCustomPrimary() {
      const palette = this.isDark ? this.primaryDark : this.primaryLight;
      return !palette.some((color) => this.sameColor(color, this.primary));
    },
    secondaryText() {
      return this.isDark ? "text-background-lighten-4" : "text-background-darken-4";
    },
    swatchRadius() {
      return `${Math.max(this.$store.state.tweaks.roundTweak, 2) / 3}rem`;
    },
    pickerColor: {
      get() {
        return this.pickerMode === "primary" ? this.primary : this.background;
      },
      set(value) {
        if (!value) return;
        if (this.pickerMode === "primary") this.primary = value;
        else this.selectBackground(this.isDarkColor(value) ? "dark" : "light", value);
      },
    },
  },
  methods: {
    // Background generated from the accent color of the given mode
    adaptive(mode) {
      return this.theme.computedThemes.value[mode].colors[
        mode === "dark" ? "primary-darken-4" : "primary-lighten-4"
      ];
    },
    selectBackground(mode, color) {
      this.theme.themes.value[mode].colors.background = color;
      if (mode !== this.mode) this.theme.change(mode);
      this.$vuetube.haptics.hapticsImpactLight(1);
    },
    openPicker(mode) {
      this.pickerMode = mode;
      this.pickerState = true;
    },
    sameColor(a, b) {
      return a?.toLowerCase() === b?.toLowerCase();
    },
    isDarkColor(hex) {
      const rgb = parseInt(hex.slice(1, 7), 16);
      return 0.299 * (rgb >> 16) + 0.587 * ((rgb >> 8) & 255) + 0.114 * (rgb & 255) < 128;
    },
  },
};
</script>

<style scoped>
.section-title {
  font-size: 1rem;
  font-weight: 600;
}

.group-title {
  font-size: 0.75rem;
}

.tiles {
  display: flex;
  flex-wrap: wrap;
}

.tile {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 25%;
  padding: 0.5rem;
  font-size: 0.75rem;
}

.swatch {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  aspect-ratio: 1;
  border: 2px solid rgba(var(--v-border-color), 0.2);
  transition: border-color 0.2s;
}

.tile-label {
  margin-top: 0.35rem;
  text-align: center;
}

.accent {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2.75rem;
  height: 2.75rem;
  border-radius: 50%;
  border: 2px solid rgba(var(--v-border-color), 0.2);
}

.selected {
  border: 3px solid rgb(var(--v-theme-primary));
}

.accent.selected {
  border-color: transparent;
  outline: 2px solid rgb(var(--v-theme-on-background));
  outline-offset: 2px;
}

.swatch--empty {
  border-style: dashed;
  border-color: rgba(var(--v-border-color), 0.4);
}
</style>
