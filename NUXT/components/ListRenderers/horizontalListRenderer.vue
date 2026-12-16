<template>
  <div>
    <template v-for="(group, index) in groups" :key="index">
      <div
        v-if="group.shorts"
        class="shorts-strip"
        :style="{ paddingInline: $store.state.tweaks.roundThumb && $store.state.tweaks.roundTweak > 0 ? '1rem' : '0.5rem' }"
      >
        <lockup-short-model
          v-for="short in group.shorts"
          :key="short.contentId"
          :video="short"
        />
      </div>
      <v-list-item v-else class="pa-0 min-height-0">
        <component
          v-if="getComponents()[Object.keys(group.item)[0]]"
          :is="Object.keys(group.item)[0]"
          :key="group.item[Object.keys(group.item)[0]].videoId"
          :video="group.item[Object.keys(group.item)[0]]"
        ></component>
      </v-list-item>
    </template>
  </div>
</template>

<script>
import compactVideoRenderer from "~/components/CompactRenderers/compactVideoRenderer.vue";
import gridVideoRenderer from "~/components/gridRenderers/gridVideoRenderer.vue";
import tileRenderer from "~/components/gridRenderers/tileRenderer.vue";
import lockupViewModel from "~/components/viewModels/lockupViewModel/lockupViewModel.vue";
import lockupShortModel from "~/components/viewModels/lockupViewModel/lockupShortModel.vue";
import elementRenderer from "~/components/UtilRenderers/elementRenderer.vue";

export default {
  components: {
    gridVideoRenderer,
    compactVideoRenderer,
    tileRenderer,
    lockupViewModel,
    lockupShortModel,
    elementRenderer,
  },
  props: ["render"],

  computed: {
    // All the shorts of the list, scattered among the videos, go into one horizontally
    // scrolled strip where the first of them is
    groups() {
      const groups = [];
      let strip = null;
      for (const item of this.render?.items || []) {
        const lockup = item.lockupViewModel || this.pivotShort(item);
        if (lockup?.contentType === "LOCKUP_CONTENT_TYPE_SHORT") {
          if (strip) strip.shorts.push(lockup);
          else groups.push((strip = { shorts: [lockup] }));
        } else {
          groups.push({ item });
        }
      }
      return groups;
    },
  },

  methods: {
    // Android shortsPivotItemModel (the Shorts tab of a hashtag) in the shape of a short lockup.
    // Its title is only in the accessibility text: "<title>, <views> - play Short"
    pivotShort(item) {
      const pivot = item.elementRenderer?.newElement?.type?.componentType?.model?.shortsPivotItemModel?.pivotItem;
      if (!pivot) return null;
      const label = pivot.accessibilityText || "";
      return {
        contentType: "LOCKUP_CONTENT_TYPE_SHORT",
        contentId: pivot.onTap?.innertubeCommand?.reelWatchEndpoint?.videoId,
        rendererContext: { commandContext: { onTap: pivot.onTap } },
        contentImage: { thumbnailViewModel: pivot.thumbnailViewModel?.thumbnailViewModel },
        metadata: {
          lockupMetadataViewModel: {
            title: { content: label.includes(", ") ? label.slice(0, label.lastIndexOf(", ")) : label },
            metadata: { contentMetadataViewModel: { metadataRows: [pivot.overlayMetadata?.secondRow] } },
          },
        },
      };
    },
    getComponents() {
      return this.$options.components;
    },
  },
};
</script>

<style scoped>
.shorts-strip {
  display: flex;
  gap: 0.5rem;
  overflow-x: auto;
  padding-block: 0.25rem 0.75rem;
  scrollbar-width: none;
}
.shorts-strip::-webkit-scrollbar {
  display: none;
}
</style>
