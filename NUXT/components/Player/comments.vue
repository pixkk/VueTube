<template>

  <div>
    <v-bottom-sheet
      v-model="sheet"
      v-bind="panel"
      style="z-index: 777777;"
    >
      <template #activator="{ props: activatorProps }">
        <v-card
          v-ripple
          variant="flat"
          rounded="0"
          class="comment-renderer px-3 bg-background"
          :class="
            $store.state.tweaks.roundWatch && $store.state.tweaks.roundTweak > 0
              ? theme.global.current.value.dark
                ? 'lighten-1'
                : 'darken-1'
              : ''
          "
          :style="{
            borderRadius: $store.state.tweaks.roundWatch
              ? `${$store.state.tweaks.roundTweak / 2}rem !important`
              : '0',
            margin:
              $store.state.tweaks.roundWatch &&
              $store.state.tweaks.roundTweak > 0
                ? '1rem'
                : '0',
          }"
          v-bind="activatorProps"
        >
          <v-card-text class="comment-count keep-spaces px-0">
            <span>{{ comments.title }} ({{ comments.count }})</span>
          </v-card-text>
          <v-icon size="small">mdi-unfold-more-horizontal</v-icon>
        </v-card>
      </template>
      <v-card
        class="bg-background d-flex flex-column"
        :style="panel.attach ? { height: '100%' } : { minHeight: '60vh' }"
      >
        <div
          class="d-flex align-center px-4 py-2"
          v-touch="{
            down: () => (sheet = false),
          }"
        >
          <h3 class="text-subtitle-1 font-weight-bold">
            {{ comments.title }} ({{ comments.count }})
          </h3>
          <v-spacer />
          <v-btn
      elevation="0" icon variant="text" size="small" @click="sheet = false">
            <v-icon>mdi-close</v-icon>
          </v-btn>
        </div>
        <v-divider/>
        <v-card-text
          :style="panel.attach ? 'flex: 1 1 0; min-height: 0; overflow-y: auto;' : 'max-height: 60vh; overflow-y: auto;'"
          class="pa-0 d-flex flex-column"
        >
          <mainCommentRenderer
            :key="commentsContinuations"
            :default-continuation="commentsContinuations"
            :source="commentsSource"
          ></mainCommentRenderer>

        </v-card-text>
      </v-card>
    </v-bottom-sheet>
  </div>
</template>
<script>
import {useTheme} from "vuetify";
import { useWatchPanel } from "~/composables/useWatchPanel";
import MainCommentRenderer from "../Comments/mainCommentRenderer.vue";

export default {
  components: {MainCommentRenderer},
  setup() {
    const sheet = ref(false);
    return { theme: useTheme(), sheet, panel: useWatchPanel(() => (sheet.value = false)) };
  },
  props: {
    // { title, count } of the comments section
    comments: {
      type: Object,
    },
    commentsContinuations: {
      type: String,
    },
    commentsSource: {
      type: String,
    },
  },
}
</script>
