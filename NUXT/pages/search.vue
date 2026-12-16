<template>
  <div class="background">
    <div v-if="renderer?.filterGroups || renderer?.chips" class="search-chips">
      <v-btn
        v-if="renderer.filterGroups"
        icon="mdi-tune-variant"
        variant="tonal"
        size="small"
        @click="openFilters"
      />
      <v-chip
        v-for="(chip, index) in renderer.chips"
        :key="index"
        :variant="chip.isSelected ? 'flat' : 'tonal'"
        :color="chip.isSelected ? 'primary' : undefined"
        @click="openChip(chip)"
      >
        {{ chip.text?.runs?.map((run) => run.text).join("") }}
      </v-chip>
    </div>
    <div v-if="resultsCount" class="px-4 pb-2 caption">{{ resultsCount }}</div>
    <v-bottom-sheet v-model="filtersOpen" @update:model-value="(open) => !open && applyFilters()">
      <v-card class="pa-4 background">
        <div v-for="(group, groupIndex) in renderer?.filterGroups" :key="groupIndex" class="mb-3">
          <div class="font-weight-bold mb-1">{{ group.title?.simpleText }}</div>
          <v-chip-group
            v-model="filterSelection[groupIndex]"
            :multiple="group.allowMultipleSelections"
            :mandatory="!group.allowMultipleSelections"
            selected-class="text-primary"
            column
          >
            <v-chip
              v-for="option in group.searchFilterOptions"
              :key="option.formValue"
              :value="option.formValue"
              filter
              variant="tonal"
            >
              {{ option.label?.simpleText }}
            </v-chip>
          </v-chip-group>
        </div>
      </v-card>
    </v-bottom-sheet>
    <!--   Video Loading Animation   -->
    <vid-load-renderer v-if="!renderer || !renderer.contents" />
    <sectionListRenderer v-if="renderer" :render="renderer" />
    <vid-load-renderer v-if="loading" :count="1" />
    <observer v-if="!loading && renderer && renderer.contents" @intersect="paginate" />
  </div>
</template>

<script>
import sectionListRenderer from "~/components/ListRenderers/sectionListRenderer.vue";
import VidLoadRenderer from "~/components/vidLoadRenderer.vue";
import { encodeSearchParams } from "~/lib/utils";

export default {
  components: {
    sectionListRenderer,
    VidLoadRenderer,
  },
  data() {
    return {
      renderer: [],
      loading: false,
      filtersOpen: false,
      filterSelection: [],
      appliedFilters: "",
    };
  },
  watch: {
    // Watches for new searches while the current search page is active.
    $route: {
      deep: true,
      handler(newSearch, oldSearch) {
        if (newSearch.query.q != oldSearch.query.q || newSearch.query.sp != oldSearch.query.sp) {
          this.getSearch();
        }
      },
    },
  },
  mounted() {
    this.getSearch();
  },
  computed: {
    resultsCount() {
      const count = Number(this.renderer?.estimatedResults);
      if (!count) return null;
      const language = (localStorage.getItem("language") || "en").replace("_", "-");
      return this.$lang("search").results.replace("{count}", count.toLocaleString(language));
    },
  },
  methods: {
    getSearch() {
      this.$store.commit("search/setLoading", true);
      const { q, sp } = this.$route.query;
      const isCurrent = () => q === this.$route.query.q && sp === this.$route.query.sp;
      this.$youtube
        .search(q, sp)
        .then((response) => {
          if (isCurrent()) this.renderer = response || [];
        })
        .finally(() => {
          if (isCurrent()) this.$store.commit("search/setLoading", false);
        });
    },
    searchWith(params) {
      const query = { q: this.$route.query.q };
      if (params) query.sp = params;
      this.$router.push({ path: "/search", query });
    },
    openChip(chip) {
      if (!chip.isSelected) this.searchWith(chip.navigationEndpoint?.searchEndpoint?.params);
    },

    openFilters() {
      this.filterSelection = this.renderer.filterGroups.map((group) => {
        const chosen = group.searchFilterOptions
          .filter((option) => option.status === "SEARCH_FILTER_STATUS_SELECTED")
          .map((option) => option.formValue);
        return group.allowMultipleSelections ? chosen : chosen[0];
      });
      this.appliedFilters = this.filterSelection.flat().filter(Boolean).join();
      this.filtersOpen = true;
    },

    applyFilters() {
      const formValues = this.filterSelection.flat().filter(Boolean);
      if (formValues.join() === this.appliedFilters) return;
      this.searchWith(encodeSearchParams(formValues));
    },
    paginate() {
      this.loading = true;
      const continuationCode = this.renderer.continuations?.find(
        (element) => element.nextContinuationData
      )?.nextContinuationData.continuation;

      if (continuationCode) {
        this.$youtube.searchContinuation(continuationCode).then((result) => {
          this.loading = false;
          if (!result) return;

          // Both TV and non-TV: append new contents to the end of the list
          this.renderer.contents.push(...result.contents);
          this.renderer.continuations = result.continuations;
        });
      } else {
        this.loading = false;
      }
    },
  },
};
</script>

<style scoped>
.search-chips {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  overflow-x: auto;
  padding: 0.5rem 1rem;
  scrollbar-width: none;
}

.search-chips > * {
  flex-shrink: 0;
}
.search-chips::-webkit-scrollbar {
  display: none;
}
.entry {
  width: 100%; /* Prevent Loading Weirdness */
}
.videoRuntimeFloat {
  position: absolute;
  bottom: 10px;
  right: 10px;
  background: rgba(0, 0, 0, 0.5);
  border-radius: 5px;
  padding: 0px 4px 0px 4px;
}
</style>
