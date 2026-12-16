<template>
  <div id="watch-body" class="background">
    <div id="player-container">
      <!-- The global player (app.vue) is drawn over this space, also while the video loads -->
      <div
        v-if="!videoError"
        class="bg-black"
        :style="
          session.playerHeight
            ? { height: session.playerHeight + 'px' }
            : { aspectRatio: '16 / 9' }
        "
      />
      <div
        v-else
        class="bg-black d-flex flex-column align-center justify-center text-center pa-4 w-100"
        style="position: relative; aspect-ratio: 16 / 9; gap: 8px"
      >
        <v-btn
          icon
          variant="text"
          size="small"
          style="position: absolute; top: 4px; left: 4px; color: #fff"
          @click="leave"
        >
          <v-icon>mdi-arrow-left</v-icon>
        </v-btn>
        <v-btn
          icon
          variant="text"
          size="small"
          style="position: absolute; top: 4px; right: 4px; color: #fff"
          @click="close"
        >
          <v-icon>mdi-close</v-icon>
        </v-btn>
        <v-icon size="40">mdi-alert-circle-outline</v-icon>
        <div style="font-weight: bold" v-text="videoError.title" />
        <div
          v-if="videoError.description"
          class="caption"
          style="opacity: 0.7"
          v-text="videoError.description"
        />
<!--        <v-btn-->
<!--          v-if="videoError.buttonUrl"-->
<!--          variant="outlined"-->
<!--          size="small"-->
<!--          :href="videoError.buttonUrl"-->
<!--          target="_blank"-->
<!--          v-text="videoError.buttonTitle || 'Open'"-->
<!--        />-->
      </div>
    </div>

    <div id="watch-lower">
    <!-- Sheets of this page and of the player open here, under the player (useWatchPanel) -->
    <div id="watch-panels" />
    <div
      id="content-container"
      :class="{
        'overflow-y-auto': !showComments,
        'overflow-y-hidden': showComments,
      }"
    >
      <v-card v-if="loaded" class="background rounded-0" variant="flat">
        <div
          v-ripple
          class="d-flex justify-space-between align-start px-4 pt-4 w-100"
          @click="showMore = true"
        >
          <div class="w-100 title-fade" style="overflow: hidden; white-space: nowrap">
            <span
              v-emoji="video.title"
              style="font-size: 0.95rem; line-height: 1.15rem; font-weight: bold"
            />
          </div>
          <v-icon class="ml-4">mdi-chevron-down</v-icon>
        </div>

        <div class="d-flex flex-column px-4 mb-1">
          <div class="d-flex" style="gap: 8px">
            <span
              v-for="badge in video.subtitleBadges"
              :key="badge.text"
              class="subtitle-badge caption"
              :aria-label="badge.label"
              v-text="badge.text"
            />
            <div class="d-flex flex-column">
              <div class="caption background--text" v-text="video.channelName" style=" width: max-content;" />
            </div>

            <div
              class="caption background--text"
              style="text-align: justify; width: max-content; flex-shrink: 0; white-space: nowrap;"
              :class="
                  theme.global.current.value.dark ? 'text--lighten-4' : 'text--darken-4'
                "
              v-text="video.channelSubs + ''"
            />
            <div
              style="font-size: 0.75rem; overflow: hidden; white-space: nowrap; width: 100%;"
              class="background--text title-fade"
              :class="
                theme.global.current.value.dark ? 'text--lighten-4' : 'text--darken-4'
              "
            >
              <template
                v-for="text in video.metadata.contents.find(
                  (content) => content.slimVideoInformationRenderer
                )?.slimVideoInformationRenderer.collapsedSubtitle.runs"
              >{{ text?.text }}</template>
<!--              <p v-if="video.metadata.contents[0]?.videoMetadataViewModel">{{ video.metadata.contents[0]?.videoMetadataViewModel?.videoSubtitle.videoSubtitleViewModel.subtitle.content }}</p>-->
            </div>
          </div>
        </div>
        <!-- <v-bottom-sheet
          v-model="showMore"
          color="background"
          style="z-index: 9999999"
        >
          <v-sheet style="padding: 12px">
            <v-btn
      elevation="0" block @click="showMore = !showMore"
              ><v-icon>mdi-chevron-down</v-icon></v-btn
            ><br />

            <slim-video-description-renderer
              class="scroll-y"
              :render="video.renderedData.description"
            />
          </v-sheet>
        </v-bottom-sheet> -->

        <!-- <v-bottom-sheet v-model="share" color="background" style="z-index: 9999999">
          <v-sheet style="padding: 1em">
            <div class="scroll-y">
              {{ response.renderedData.description }}
            </div>
          </v-sheet>
        </v-bottom-sheet> -->
      </v-card>

<!--      <v-divider-->
<!--        v-if="-->
<!--          !$store.state.tweaks.roundTweak || !$store.state.tweaks.roundWatch-->
<!--        "-->
<!--      />-->

      <!--   Channel Bar   -->
      <div v-if="loaded">
        <v-card
          variant="flat"
          class="channel-section py-2 px-3 background"
          :class="
            $store.state.tweaks.roundWatch && $store.state.tweaks.roundTweak > 0
              ? theme.global.current.value.dark
                ? 'background lighten-1'
                : 'background darken-1'
              : ''
          "
          :style="{
            borderRadius: $store.state.tweaks.roundWatch
              ? `${$store.state.tweaks.roundTweak / 2}rem`
              : '0',
            margin:
              $store.state.tweaks.roundWatch &&
              $store.state.tweaks.roundTweak > 0
                ? '1rem'
                : '0',
          }"
        >
          <div class="d-flex flex-column" style="flex: 3;">
            <div id="details" class="w-100" style="flex-direction: row !important">
              <div
                v-if="video.collaborators?.length"
                class="avatar-link d-flex"
                @click="collabSheet = true"
              >
                <v-img
                  v-for="(person, i) in video.collaborators.slice(0, 2)"
                  :key="person.channelUrl"
                  class="avatar-thumbnail"
                  :style="i ? 'margin-left: -10px' : ''"
                  :src="person.img"
                />
              </div>
              <NuxtLink
                v-else
                to="/channel"
                class="avatar-link"
                @click="$store.dispatch('channel/fetchChannel', video.channelUrl)"
              >
                <v-img class="avatar-thumbnail" :src="video.channelImg" />
              </NuxtLink>

              <v-btn style="text-transform: uppercase; font-size: 0.8rem;" class="" color="primary">
                subscribe
              </v-btn>
            </div>
          </div>
          <div
            class="d-flex justify-space-between flex-grow-1"
            :class="
            $store.state.tweaks.roundWatch && $store.state.tweaks.roundTweak > 0
              ? theme.global.current.value.dark
                ? 'background lighten-1'
                : 'background darken-1'
              : ''
          "
            style="flex: 7;"
            :style="{
            borderRadius: $store.state.tweaks.roundWatch
              ? `${$store.state.tweaks.roundTweak / 2}rem`
              : '0',
            margin:
              $store.state.tweaks.roundWatch &&
              $store.state.tweaks.roundTweak > 0
                ? '1rem'
                : '0',
          }"
          >
            <v-btn
              elevation="0"
              v-for="(item, index) in interactions"
              :key="index"
              variant="text"
              class="vertical-button"
              style="
              padding: 8px;
              /*width: 4.2rem !important;*/
              /*height: 4.2rem !important;*/
              min-width: auto;
              text-transform: none !important;
            "
              :disabled="item.disabled"
              @click="callMethodByName(item.actionName)"
            >
              <v-icon :key="item.icon" :icon="item.icon" size="x-large" />
              <div
                class="mt-1"
                style="font-size: 0.6rem"
                v-text="item.value || item.name"
              />
            </v-btn>
            <!--   End Scrolling Div For Interactions   --->
            <!-- <hr /> -->

            <v-bottom-sheet
              v-model="moreMenu"
              v-bind="panel"
              style="z-index: 777777"
            >
              <template #activator="{ props: activatorProps }">
                <v-btn
                  elevation="0"
                  variant="text"
                  class="vertical-button"
                  style="
                    padding: 8px;
                    min-width: auto;
                    text-transform: none !important;
                  "
                  v-bind="activatorProps"
                >
                  <v-icon icon="mdi-dots-vertical" />
                </v-btn>
              </template>

              <v-card class="bg-background">
                <div class="d-flex align-center px-4 py-2">
                  <span class="text-subtitle-2">More</span>
                  <v-spacer />
                  <v-btn
                    elevation="0" icon variant="text" size="small" @click="moreMenu = false">
                    <v-icon>mdi-close</v-icon>
                  </v-btn>
                </div>
                <v-divider />

                <v-card-text style="max-height: 50vh; overflow-y: auto; height: 50vh" class="pa-0 d-flex flex-column">
                  <v-list-item
                    v-for="(item, index) in moreMenuItems"
                    :key="index"
                    :disabled="item.disabled"
                    @click="moreMenu = false; callMethodByName(item.actionName)"
                  >
                    <template #prepend>
                      <v-icon :icon="item.icon" />
                    </template>
                    <v-list-item-title v-text="item.name" />
                  </v-list-item>
                </v-card-text>
              </v-card>
            </v-bottom-sheet>
          </div>
        </v-card>

        <v-bottom-sheet v-model="collabSheet" v-bind="panel" style="z-index: 777777">
          <v-card class="bg-background">
            <div
              class="d-flex align-center px-4 py-2"
              v-touch="{
                down: () => (collabSheet = false),
              }"
            >
              <span class="text-subtitle-2">Collaborators</span>
              <v-spacer />
              <v-btn
                elevation="0" icon variant="text" size="small" @click="collabSheet = false">
                <v-icon>mdi-close</v-icon>
              </v-btn>
            </div>
            <v-divider />
            <v-card-text
              style="max-height: 50vh; overflow-y: auto; height: 50vh"
              class="pa-0 d-flex flex-column"
            >
              <NuxtLink
                v-for="person in video.collaborators"
                :key="person.channelUrl"
                to="/channel"
                style="text-decoration: none; color: inherit"
                @click="collabSheet = false, $store.dispatch('channel/fetchChannel', person.channelUrl)"
              >
                <v-list-item>
                  <template #prepend>
                    <v-img
                      class="mr-3"
                      style="border-radius: 50%; width: 40px; height: 40px; flex: 0 0 40px"
                      :src="person.img"
                    />
                  </template>
                  <v-list-item-title v-text="person.name" />
                  <template #append>
                    <v-icon>mdi-chevron-right</v-icon>
                  </template>
                </v-list-item>
                <v-divider />
              </NuxtLink>
            </v-card-text>
          </v-card>
        </v-bottom-sheet>
      </div>

      <v-divider
        v-if="
          !$store.state.tweaks.roundTweak || !$store.state.tweaks.roundWatch
        "
      />

      <!-- Description -->
      <v-bottom-sheet v-if="loaded" v-model="showMore" v-bind="panel" style="z-index: 777777">
        <v-card
          class="bg-background d-flex flex-column"
          :style="panel.attach ? { height: '100%' } : { maxHeight: '70vh' }"
        >
          <div
            class="d-flex align-center px-4 py-2"
            v-touch="{
              down: () => (showMore = false),
            }"
          >
            <span class="text-subtitle-2">Description</span>
            <v-spacer />
            <v-btn elevation="0" icon variant="text" size="small" @click="showMore = false">
              <v-icon>mdi-close</v-icon>
            </v-btn>
          </div>
          <v-divider />
          <div class="pa-4" style="flex: 1 1 0; min-height: 0; overflow-y: auto">
            <div
              v-emoji="video.title"
              class="mb-2"
              style="font-size: 1.05rem; line-height: 1.35rem; font-weight: bold; overflow-wrap: break-word"
            />
            <div class="mb-4 caption">
              <template
                v-for="text in video.metadata.contents.find(
                    (content) => content.slimVideoInformationRenderer
                  )?.slimVideoInformationRenderer.collapsedSubtitle.runs"
              >{{ text.text }}</template>
            </div>

            <slim-video-description-renderer
              :render="video.renderedData.description"
              :additionalInfo="video.metadata"
            />
          </div>
        </v-card>
      </v-bottom-sheet>

      <live-chat
        v-if="loaded && (video.liveChat || video.isLive)"
        :key="video.id"
        :video-id="video.id"
        :chat="video.liveChat"
        :live-now="video.isLiveNow"
      />

      <!-- Comments -->

      <comments
        v-if="loaded && video?.commentData?.title && video.commentContinuation && parseFloat(video.commentData.count.replace(',', '.')) >= 1"
        :commentsContinuations="video.commentContinuation"
        :comments-source="video.commentSource"
        :comments="video.commentData"
      />
<!--      <div v-if="loaded && video?.commentData?.commentCount?.runs && parseFloat(video.commentData?.commentCount?.runs[0]?.text.replace(',', '.')) >= 1" @click="toggleComment">-->
<!--        <v-card-->
<!--          v-ripple-->
<!--          flat-->
<!--          tile-->
<!--          class="comment-renderer px-3 background"-->
<!--          :class="-->
<!--            $store.state.tweaks.roundWatch && $store.state.tweaks.roundTweak > 0-->
<!--              ? theme.global.current.value.dark-->
<!--                ? 'background lighten-1'-->
<!--                : 'background darken-1'-->
<!--              : ''-->
<!--          "-->
<!--          :style="{-->
<!--            borderRadius: $store.state.tweaks.roundWatch-->
<!--              ? `${$store.state.tweaks.roundTweak / 2}rem !important`-->
<!--              : '0',-->
<!--            margin:-->
<!--              $store.state.tweaks.roundWatch &&-->
<!--              $store.state.tweaks.roundTweak > 0-->
<!--                ? '1rem'-->
<!--                : '0',-->
<!--          }"-->
<!--        >-->
<!--          <v-card-text class="comment-count keep-spaces px-0">-->
<!--            <template v-for="text in video.commentData?.headerText?.runs">-->
<!--              <template v-if="text.bold">-->
<!--                <strong :key="text.text">{{ text.text + "(" + video.commentData?.commentCount?.runs[0]?.text + ")" }}</strong>-->
<!--              </template>-->
<!--              <template v-else>{{ text.text }} {{ "(" + video.commentData?.commentCount?.runs[0]?.text + ")" }}</template>-->
<!--            </template>-->
<!--          </v-card-text>-->
<!--          <v-icon v-if="showComments" dense>mdi-unfold-less-horizontal</v-icon>-->
<!--          <v-icon v-else dense>mdi-unfold-more-horizontal</v-icon>-->
<!--        </v-card>-->
<!--      </div>-->

      <v-divider
        v-if="
          !$store.state.tweaks.roundTweak || !$store.state.tweaks.roundWatch
        "
      />

      <div
        v-if="loaded && video.commentData"
        :class="showComments ? 'comments-open' : ''"
        :style="showComments ? '' : 'display: none'"
        class="scroll-y comments"
      >
        <mainCommentRenderer
          v-if="showComments"
          :key="video.commentContinuation"
          :default-continuation="video.commentContinuation"
          :source="video.commentSource"
        ></mainCommentRenderer>
      </div>

      <!-- <swipeable-bottom-sheet
      :v-model="showComments"
      style="z-index: 9999999"
    ></swipeable-bottom-sheet> -->

      <!-- Related Videos -->
      <div v-if="!loaded && !videoError">
        <v-skeleton-loader
          type="list-item-two-line, actions, divider, list-item-avatar, divider, list-item-three-line"
        />
        <vid-load-renderer :count="5" />
      </div>
      <item-section-renderer
        v-else-if="recommends"
        :render="recommends"
        :style="{
          marginTop: $store.state.tweaks.roundTweak > 0 ? '1rem' : '0',
        }"
      />
    </div>
    </div>
    <v-dialog v-model="saveDialog" width="500">
      <v-card
        class="rounded-lg"
        :class="
          theme.global.current.value.dark ? 'background lighten-1' : 'background darken-1'
        "
      >
        <v-card-title class="text-h5">Save To Playlist</v-card-title>
        <v-spacer></v-spacer>
        <v-checkbox
          v-for="(playlist, index) in playlists"
          :key="index"
          v-model="playlistsCheckbox[index]"
          class="mx-5"
          :label="playlist.name"
          @change="updatePlaylist($event, index)"
        />
        <v-divider />
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn
      elevation="0" color="primary" variant="text" @click="saveDialog = false"> Done </v-btn>
        </v-card-actions>
      </v-card></v-dialog
    >
  </div>
</template>

<script>
import { Share } from "@capacitor/share";
import { leaveWatch } from "~/lib/utils";
import VidLoadRenderer from "~/components/vidLoadRenderer.vue";
import ItemSectionRenderer from "~/components/SectionRenderers/itemSectionRenderer.vue";
import mainCommentRenderer from "~/components/Comments/mainCommentRenderer.vue";
import SlimVideoDescriptionRenderer from "~/components/UtilRenderers/slimVideoDescriptionRenderer.vue";

import backType from "~/lib/classes/backType";
import Comments from "../components/Player/comments.vue";
import LiveChat from "~/components/Player/liveChat.vue";
import {useTheme} from "vuetify";
import { usePlayerSessionStore } from "~/stores/playerSession";
import { useAuthStore } from "~/stores/auth";
import { useWatchPanel } from "~/composables/useWatchPanel";

// The video itself is loaded and played by the global player (components/globalPlayer.vue),
// which keeps it going as a mini-player after this page is left. This page shows its details.
export default {
  setup() {
    const theme = useTheme()
    // Sheets of this page, opened under the player
    const showMore = ref(false);
    const moreMenu = ref(false);
    const collabSheet = ref(false);
    const closeSheets = () => {
      showMore.value = false;
      moreMenu.value = false;
      collabSheet.value = false;
    };

    return {
      theme,
      session: usePlayerSessionStore(),
      authStore: useAuthStore(),
      showMore,
      moreMenu,
      collabSheet,
      closeSheets,
      panel: useWatchPanel(closeSheets),
    }
  },
  components: {
    Comments,
    LiveChat,
    VidLoadRenderer,
    ItemSectionRenderer,
    mainCommentRenderer,
    SlimVideoDescriptionRenderer,
  },
  layout: "empty",
  // transition(to) { // TODO: fix layout switching
  //   return to.name == "watch"
  //     ? { name: "slide-up", mode: "" }
  //     : { name: "slide-down", mode: "" };
  // },
  data: function () {
    return this.initializeState();
  },

  computed: {
    playlists() {
      return this.$store.state.playlist.playlists;
    },
    video() {
      return this.session.page;
    },
    loaded() {
      return !!this.session.page;
    },
    videoError() {
      return this.session.error;
    },
    recommends() {
      if (this.videoError) return this.videoError.recommendations || null;
      return this.loaded ? this.video.renderedData.recommendations : null;
    },
    canRate() {
      return this.authStore.isSignedIn
        && !!this.video?.isTVResponse
        && this.video.metadata.likesAllowed !== false;
    },
    likeStatus() {
      return this.session.likeStatus || this.video?.metadata?.likeStatus || "INDIFFERENT";
    },
    interactions() {
      return [
        {
          name: "Likes",
          icon: this.likeStatus === "LIKE" ? "mdi-thumb-up" : "mdi-thumb-up-outline",
          actionName: "like",
          value: this.session.likes?.toLocaleString(),
          disabled: !this.canRate,
        },
        {
          name: "Dislikes",
          icon: this.likeStatus === "DISLIKE" ? "mdi-thumb-down" : "mdi-thumb-down-outline",
          actionName: "dislike",
          value: this.session.dislikes?.toLocaleString(),
          disabled: !this.canRate,
        },
        {
          name: "Share",
          icon: "mdi-share-outline",
          actionName: "share",
          disabled: false,
        },
        {
          name: "Save",
          icon: "mdi-plus-box-multiple-outline",
          actionName: "save",
          disabled: false,
        },
      ];
    },
  },
  watch: {
    // Another video on this page (?v=xxxxxxxx to ?v=yyyyyyyy) reuses this component instance
    $route: {
      deep: true,
      handler(newRt, oldRt) {
        if (newRt.path === "/watch" && newRt.query.v && newRt.query.v != oldRt.query.v) {
          Object.assign(this.$data, this.initializeState());
          this.closeSheets();
          this.resetPage();
        }
      },
    },
    // Immediate: the video is already loaded when the mini-player is expanded
    loaded: {
      immediate: true,
      handler(value) {
        if (!value) return;
        this.playlistsCheckbox = this.playlists?.map(
          (playlist) =>
            playlist.videos.findIndex(
              (playlistVideo) => playlistVideo.id === this.video.id
            ) !== -1
        );
      },
    },
  },

  mounted() {

    if (localStorage.getItem("devmode") === "true") {
      this.$store.commit("initTelemetryPreference");
      this.$store.commit("initRecommendationsFixPreference");
      this.$store.commit("tweaks/initTweaks");
      this.$store.commit("player/initPlayer");
      this.$store.commit("history/initHistory");
      this.$store.commit("playlist/initPlaylists");
      this.$vuetube.launchBackHandling();

      // this.$youtube.getAPI();
    }
    this.resetPage();
  },

  methods: {
    resetPage() {
      //  Reset vertical scrolling
      const scrollableList = document.querySelectorAll(".overflow-y-auto");
      scrollableList.forEach((scrollable) => {
        scrollable.scrollTo(0, 0);
      });
      // Stale back-actions from the previous video (fullscreen exit, comment
      // dismiss, etc.) would otherwise get consumed by the next back press.
      this.$vuetube.resetBackActions();
      // Back minimizes the player.
      this.$vuetube.addBackAction(
        new backType(
          () => leaveWatch(this.$router),
          () => this.$route.path === "/watch" && !window.history.state?.back
        )
      );
    },
    leave() {
      leaveWatch(this.$router);
    },
    close() {
      // Cleared by the global player once the next page is shown
      this.session.closing = true;
      leaveWatch(this.$router);
    },
    callMethodByName(name) {
      // Helper function needed because of issues when directly calling method
      // using item.action in the v-for loop
      this[name]();
    },
    like() {
      this.rate("LIKE");
    },
    dislike() {
      this.rate("DISLIKE");
    },
    // The same button again takes the rating back
    async rate(status) {
      if (!this.canRate || this.rating) return;
      const previous = this.likeStatus;
      const target = previous === status ? "INDIFFERENT" : status;
      const videoId = this.video.id;
      this.session.likeStatus = target;
      this.rating = true;
      try {
        await this.$auth.ensureFreshToken();
        await this.$youtube.rateVideo(videoId, { LIKE: "like", DISLIKE: "dislike", INDIFFERENT: "removelike" }[target]);
      } catch (error) {
        console.error(error);
        if (this.session.videoId === videoId) this.session.likeStatus = previous;
      } finally {
        this.rating = false;
      }
    },
    async pip() {
      if (document.pictureInPictureElement) {
        // await document.exitPictureInPicture();
      } else if (document.pictureInPictureEnabled) {
        // await this.$refs.player.getPlayer().requestPictureInPicture();
      }
    },
    async share() {
      // this.share = !this.share;
      const time = document.getElementById("playerVideo")?.currentTime || 0;
      await Share.share({
        title: this.video.title,
        text: this.video.title,
        url:
          "https://youtu.be/" +
          this.$route.query.v +
          "?t=" +
          Math.round(time) +
          "s",
        dialogTitle: "Share video",
      });
    },

    initializeState() {
      return {
        moreMenuItems: [
          {
            name: "PiP",
            icon: "mdi-picture-in-picture-bottom-right",
            actionName: "pip",
            disabled: true,
          },
        ],
        rating: false,
        showComments: false,
        // share: false,
        backHierarchy: [],
        saveDialog: false,
        playlistsCheckbox: [],
      };
    },

    // Toggle this.showComments to true or false. If it is true, then add the dismiss function to backStack.
    toggleComment() {
      document.getElementById("content-container").scrollTo(0, 0);
      this.showComments = !this.showComments;
      if (this.showComments) {
        const dismissComment = new backType(
          () => {
            this.showComments = false;
          },
          () => {
            return this.showComments;
          }
        );
        this.$vuetube.addBackAction(dismissComment);
      }
    },

    save() {
      this.saveDialog = true;
    },

    updatePlaylist(event, index) {
      if (event) {
        this.$store.commit("playlist/addToPlaylist", {
          video: {
            id: this.video.id,
            title: this.video.title,
            channel: this.video.channelName,
          },
          index,
        });
      } else {
        this.$store.commit("playlist/removeFromPlaylist", {
          video: this.video,
          playlistIndex: index,
        });
      }
    },
  },
};
</script>

<style>
.title-fade {
  -webkit-mask-image: linear-gradient(to right, black 85%, transparent 100%);
  mask-image: linear-gradient(to right, black 85%, transparent 100%);
}
.subtitle-badge {
  flex-shrink: 0;
  align-self: center;
  padding: 0 4px;
  border-radius: 4px;
  font-size: 0.7rem;
  line-height: 1rem;
  white-space: nowrap;
  background: rgba(128, 128, 128, 0.2);
}
.comments {
  left: 0;
  right: 0;
  bottom: 0;
  opacity: 0;
  z-index: 2;
  height: 100%;
  max-height: 100%;
  position: absolute;
  pointer-events: none;
  transform: translateY(100%);
  transition: transform 0.3s ease-in-out, opacity 0.3s ease-in-out;
}
.comments-open {
  transform: translatey(0);
  pointer-events: auto;
  opacity: 1;
}
#watch-body {
  height: 100%;
  max-height: 100vh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

#watch-lower {
  flex: 1 1 0;
  min-height: 0;
  position: relative;
}

#watch-panels {
  position: absolute;
  inset: 0;
  z-index: 10;
  overflow: hidden;
  pointer-events: none;
}

#content-container {
  height: 100%;
  position: relative;
}

.vertical-button span.v-btn__content {
  flex-direction: column;
  justify-content: space-around;
  flex: 1 1 0;
}

.channel-section,
.comment-renderer {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.channel-section #details,
.comment-renderer .comment-count {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-width: 0;
}

.channel-section .channel-byline {
  min-width: 0;
}

.channel-section .avatar-thumbnail {
  margin-top: 0;
  border-radius: 50%;
  width: 35px;
  height: 35px;
  flex: 0 0 35px;
}

.channel-section .channel-name {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.keep-spaces {
  white-space: pre-wrap;
}

.v-card__title {
  word-break: break-word;
}
</style>
