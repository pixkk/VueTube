<template>
  <div class="comment-thread" :class="{ 'is-reply': depth > 0 }">
    <div class="comment-row">
      <div class="avatar-col">
        <v-btn
          v-if="comment.authorEndpoint"
          elevation="0"
          icon
          variant="text"
          to="/channel"
          class="avatar-link"
          :style="avatarStyle"
          @click.prevent="
            $store.dispatch(
              'channel/fetchChannel',
              $rendererUtils.getNavigationEndpoints(comment.authorEndpoint)
            )
          "
        >
          <v-img class="avatar-thumbnail" :style="avatarStyle" :src="comment.avatar" />
        </v-btn>
        <v-img v-else class="avatar-thumbnail" :style="avatarStyle" :src="comment.avatar" />
      </div>
      <div v-if="repliesOpen" class="branch-trunk" :style="{ left: `${avatarSize / 2 - 1}px`, top: `${avatarSize + 14}px` }" />

      <div class="comment-content">
        <div v-if="comment.pinnedLabel" class="pinned">
          <v-icon size="16px">mdi-pin</v-icon>
          <span>{{ comment.pinnedLabel }}</span>
        </div>
        <div class="comment-content--header">
          <div class="author-badge-name mr-2" :class="{ 'channel-badge-name': comment.isOwner }">
            <div class="author-name--wrapper">
              <span v-emoji class="author-name mr-1">{{ comment.author }}</span>
            </div>
            <author-comment-badge-renderer
              v-for="(badge, index) in comment.authorBadges"
              :key="`a${index}`"
              :metadata="badge"
            />
            <sponsor-comment-badge-renderer
              v-for="(badge, index) in comment.sponsorBadges"
              :key="`s${index}`"
              :metadata="badge"
            />
          </div>
          &middot;
          <span class="comment-timestamp ml-2">{{ comment.published }}</span>
        </div>

        <collapsable-text
          v-if="comment.plainText.trim() || showTranslated"
          :lines="3"
          :expand-text="comment.expandText || lang.readMore"
          :collapse-text="comment.collapseText || lang.showLess"
        >
          <div v-if="showTranslated" class="comment-text translated-text">{{ translatedText }}</div>
          <yt-text-formatter v-else class="comment-text" :text-runs="comment.contentRuns" />
        </collapsable-text>

        <template v-if="comment.attachment">
          <img
            v-if="comment.attachment.url"
            class="comment-image mt-1"
            :src="comment.attachment.url"
            :width="comment.attachment.width"
            :height="comment.attachment.height"
            loading="lazy"
            alt=""
          />
          <div v-else class="comment-image-missing caption mt-1">
            <v-icon size="small" class="mr-1">mdi-file-gif-box</v-icon>{{ comment.attachment.unavailableText }}
          </div>
        </template>

        <div class="toolbar mt-1">
          <div class="toolbar--item mr-4" :class="{ 'can-vote': canVote }">
            <v-icon
              :key="`like-${voteStatus === 'LIKE'}`"
              size="small"
              :icon="voteStatus === 'LIKE' ? 'mdi-thumb-up' : 'mdi-thumb-up-outline'"
              @click.stop="vote('LIKE')"
            />
            <span v-if="likesText" class="like-count caption ml-1">{{ likesText }}</span>
            <v-icon
              :key="`dislike-${voteStatus === 'DISLIKE'}`"
              class="ml-3"
              size="small"
              :icon="voteStatus === 'DISLIKE' ? 'mdi-thumb-down' : 'mdi-thumb-down-outline'"
              @click.stop="vote('DISLIKE')"
            />
          </div>
          <a
            v-if="canTranslate"
            class="translate-button caption"
            @click.stop="toggleTranslation"
          >
            <v-icon size="small" class="mr-1">mdi-translate</v-icon>
            <template v-if="translating">{{ lang.translating }}</template>
            <template v-else-if="showTranslated">{{ lang.showOriginal }}</template>
            <template v-else>{{ lang.translate }}</template>
          </a>
        </div>
        <div v-if="translateError" class="error-text caption">{{ lang.translateFailed }}</div>
        <div v-if="voteNeedsChannel" class="error-text caption">{{ lang.voteNeedsChannel }}</div>
        <div v-else-if="voteError" class="error-text caption">{{ lang.voteFailed }}</div>

        <a v-if="hasReplies" class="replies-toggle" @click.stop="toggleReplies">
          <v-icon size="small" class="mr-1" :icon="repliesOpen ? 'mdi-chevron-up' : 'mdi-chevron-down'" />
          {{ repliesOpen ? lang.hideReplies : repliesLabel }}
        </a>
      </div>
    </div>

    <div v-if="repliesOpen" class="replies" :style="{ marginLeft: `${avatarSize / 2 - 1}px` }">
      <div class="reply-list">
        <comment-thread-renderer
          v-for="node in replyNodes"
          :key="node.comment.id"
          :comment="node.comment"
          :child-nodes="node.children"
          :source="source"
          :depth="depth + 1"
        />
      </div>
      <template v-if="depth === 0">
        <v-skeleton-loader v-if="repliesLoading" type="list-item-avatar-two-line" class="bg-background" />
        <div v-else-if="repliesError" class="error-text caption ml-3">{{ lang.loadFailed }}</div>
        <a
          v-else-if="repliesContinuation"
          class="replies-toggle ml-3"
          @click.stop="loadReplies"
        >
          <v-icon size="small" class="mr-1">mdi-subdirectory-arrow-right</v-icon>
          {{ repliesMoreLabel || lang.moreReplies }}
        </a>
      </template>
    </div>
  </div>
</template>

<script>
import collapsableText from "~/components/UtilRenderers/collapsableText.vue";
import YtTextFormatter from "~/components/UtilRenderers/YtTextFormatter.vue";
import AuthorCommentBadgeRenderer from "~/components/Comments/authorCommentBadgeRenderer.vue";
import SponsorCommentBadgeRenderer from "~/components/Comments/sponsorCommentBadgeRenderer.vue";
import $rendererUtils from "~/lib/renderers";
import { buildReplyTree } from "~/lib/comments";

export default {
  name: "commentThreadRenderer",
  components: {
    collapsableText,
    YtTextFormatter,
    AuthorCommentBadgeRenderer,
    SponsorCommentBadgeRenderer,
  },
  props: {
    comment: { type: Object, required: true },
    // Client that produced the comment ("tv" or "mweb"); replies must be fetched with the same one
    source: { type: String, default: "mweb" },
    depth: { type: Number, default: 0 },
    // Nested replies of a reply, already loaded by the top-level comment
    childNodes: { type: Array, default: () => [] },
  },

  data() {
    return {
      lang: this.$lang("comments"),
      repliesOpen: false,
      replies: [],
      repliesContinuation: this.comment.repliesToken,
      repliesMoreLabel: "",
      repliesLoading: false,
      repliesError: false,
      voteStatus: this.comment.voteStatus,
      voteButtons: this.comment.voteButtons,
      voteNeedsChannel: false,
      likes: this.comment.likes,
      voting: false,
      voteError: false,
      translatedText: "",
      showTranslated: false,
      translating: false,
      translateError: false,
    };
  },

  computed: {
    $rendererUtils() {
      return $rendererUtils;
    },
    avatarSize() {
      return this.depth > 0 ? 26 : 36;
    },
    avatarStyle() {
      return { width: `${this.avatarSize}px`, height: `${this.avatarSize}px` };
    },
    // Top-level comments fetch their replies; replies only show children found by @mention
    hasReplies() {
      return this.depth === 0 ? !!this.comment.repliesToken : this.childNodes.length > 0;
    },
    repliesLabel() {
      if (this.depth > 0) return `${this.lang.replies}: ${this.childNodes.length}`;
      return this.comment.repliesLabel || `${this.lang.replies}: ${this.comment.replyCount}`;
    },
    replyNodes() {
      return this.depth === 0 ? buildReplyTree(this.replies) : this.childNodes;
    },
    canVote() {
      if (this.voteNeedsChannel) return false;
      return !!this.voteButtons || (!!this.comment.detailToken && this.$youtube.isSignedIn());
    },
    likesText() {
      return this.likes && this.likes !== "0" ? this.likes : "";
    },
    canTranslate() {
      return !!this.comment.plainText.trim() && this.$youtube.canTranslateComments(this.source);
    },
  },

  methods: {
    toggleReplies() {
      this.repliesOpen = !this.repliesOpen;
      if (this.repliesOpen && this.depth === 0 && this.replies.length === 0) this.loadReplies();
    },

    async loadReplies() {
      if (this.repliesLoading || !this.repliesContinuation) return;
      this.repliesLoading = true;
      this.repliesError = false;
      try {
        const page = await this.$youtube.getComments(this.repliesContinuation, this.source, this.comment.id);
        const known = new Set(this.replies.map((reply) => reply.id));
        this.replies.push(...page.comments.filter((reply) => !known.has(reply.id)));
        this.repliesContinuation = page.continuation;
        this.repliesMoreLabel = page.moreLabel;
        if (!this.voteButtons && page.parent?.voteButtons) this.voteButtons = page.parent.voteButtons;
        if (page.parent?.voteNeedsChannel) this.voteNeedsChannel = true;
      } catch (error) {
        console.error(error);
        this.repliesError = true;
      } finally {
        this.repliesLoading = false;
      }
    },

    async vote(kind) {
      if (!this.canVote || this.voting) return;
      const previous = this.voteStatus;
      // Show the result at once; the request below confirms it or rolls it back
      const target = previous === kind ? "INDIFFERENT" : kind;
      this.voteStatus = target;
      this.voting = true;
      this.voteError = false;
      try {
        let current = previous;
        if (!this.voteButtons) {
          const detail = await this.$youtube.getCommentDetail(this.comment.detailToken, this.source, this.comment.id);
          if (detail?.voteNeedsChannel) {
            this.voteNeedsChannel = true;
            this.voteStatus = previous;
            return;
          }
          this.voteButtons = detail?.voteButtons || null;
          if (!this.voteButtons) throw new Error(`No vote commands for comment ${this.comment.id}`);
          if (this.voteButtons.like.isToggled) current = "LIKE";
          else if (this.voteButtons.dislike.isToggled) current = "DISLIKE";
        }
        if (current === target) return;
        const removing = target === "INDIFFERENT";
        const button = (removing ? current : target) === "LIKE" ? this.voteButtons.like : this.voteButtons.dislike;
        const command = removing ? button.off : button.on;
        await this.$youtube.performCommentAction(command.action, this.source);
        if (command.likesAfter !== null) this.likes = command.likesAfter;
      } catch (error) {
        console.error(error);
        this.voteStatus = previous;
        this.voteError = true;
      } finally {
        this.voting = false;
      }
    },

    async toggleTranslation() {
      if (this.translating) return;
      if (this.translatedText) {
        this.showTranslated = !this.showTranslated;
        return;
      }
      this.translating = true;
      this.translateError = false;
      try {
        this.translatedText = await this.$youtube.translateComment(this.comment.plainText, this.source);
        this.showTranslated = true;
      } catch (error) {
        console.error(error);
        this.translateError = true;
      } finally {
        this.translating = false;
      }
    },
  },
};
</script>

<style scoped lang="scss">
.comment-thread {
  position: relative;
  // Opaque (pre-mixed with the background): overlapping segments keep the same shade
  --branch-color: color-mix(in srgb, rgb(var(--v-theme-on-background)) 22%, rgb(var(--v-theme-background)));
  --branch-width: 2px;
}

.comment-row {
  position: relative;
  display: flex;
  flex-direction: row;
  padding: 10px 0 4px;
}

.avatar-col {
  flex-shrink: 0;
  margin-right: 12px;
}

.avatar-link {
  min-width: 0;
}

.avatar-thumbnail {
  margin: 0;
  border-radius: 50%;
}

.branch-trunk,
.reply-list > .is-reply::before,
.reply-list > .is-reply:not(:last-child)::after {
  position: absolute;
  content: "";
  border-color: var(--branch-color);
  border-style: solid;
  border-width: 0;
}

// Vertical line from the parent avatar down to its replies
.branch-trunk {
  bottom: 0;
  border-left-width: var(--branch-width);
}

.replies {
  position: relative;
}

.reply-list {
  padding-left: 14px;

  > .is-reply {
    position: relative;

    // Curved connector into the reply avatar
    &::before {
      left: -14px;
      top: 0;
      width: 12px;
      height: 24px;
      border-left-width: var(--branch-width);
      border-bottom-width: var(--branch-width);
      border-bottom-left-radius: 12px;
    }

    // Trunk continuing to the next reply
    &:not(:last-child)::after {
      left: -14px;
      top: 0;
      bottom: 0;
      border-left-width: var(--branch-width);
    }
  }
}

.comment-content {
  min-width: 0;
  display: flex;
  flex-direction: column;
  flex-grow: 1;

  .pinned {
    font-size: 0.8rem;
    opacity: 0.8;
  }

  .comment-content--header {
    display: flex;
    align-items: baseline;
    font-size: 0.8rem;
    opacity: 0.85;

    .comment-timestamp {
      white-space: nowrap;
    }
  }
}

.comment-text {
  font-size: 0.9rem;
}

.comment-image {
  display: block;
  max-width: min(100%, 240px);
  height: auto;
  border-radius: 12px;
}

.comment-image-missing {
  display: flex;
  align-items: center;
  opacity: 0.7;
}

.translated-text {
  white-space: pre-wrap;
}

.toolbar {
  display: flex;
  flex-direction: row;
  align-items: center;
  .toolbar--item {
    display: flex;
    align-items: center;

    &:not(.can-vote) .v-icon {
      opacity: 0.6;
    }

    &.can-vote .v-icon {
      cursor: pointer;
    }
  }
}

.translate-button,
.replies-toggle {
  display: inline-flex;
  align-items: center;
  cursor: pointer;
  font-weight: 500;
  color: rgb(var(--v-theme-primary));
}

.replies-toggle {
  align-self: flex-start;
  margin: 6px 0 2px;
  font-size: 0.85rem;
}

.error-text {
  color: rgb(var(--v-theme-error));
}

.channel-badge-name {
  background-color: rgb(var(--v-theme-primary), 0.18);
  border-radius: 1em;
  padding: 2px 8px !important;
  font-weight: bold;
}

.author-badge-name {
  display: flex;
  flex-direction: row;
  min-width: 0;

  .author-name--wrapper {
    min-width: 0;
    text-overflow: ellipsis;
    white-space: nowrap;
    overflow: hidden;
  }
}
</style>
