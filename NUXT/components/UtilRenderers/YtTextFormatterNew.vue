<template>
  <span class="yt-text-formatter">
    <template v-for="(part, index) in parts" :key="index">
      <a
        v-if="part.command"
        :class="{ 'yt-text-formatter__chip': part.highlight }"
        @click.stop.prevent="open(part.command)"
      >
        <template v-for="(piece, i) in part.pieces" :key="i">
          <img v-if="piece.image" class="yt-text-formatter__icon" :src="piece.image" alt="" />
          <template v-else>{{ piece.text }}</template>
        </template>
      </a>
      <template v-else>
        <template v-for="(piece, i) in part.pieces" :key="i">
          <img v-if="piece.image" class="yt-text-formatter__icon" :src="piece.image" alt="" />
          <template v-else>{{ piece.text }}</template>
        </template>
      </template>
    </template>
  </span>
</template>

<script>
export default {
  props: {
    textRuns: {
      type: Object,
      default: () => ({}),
    },
  },
  computed: {
    parts() {
      const content = this.textRuns?.content || "";
      const commands = (this.textRuns?.commandRuns || []).filter((run) => run.onTap?.innertubeCommand);
      const highlights = (this.textRuns?.decorationRuns || [])
        .map((run) => run.textDecorator?.highlightTextDecorator)
        .filter(Boolean);
      const attachments = (this.textRuns?.attachmentRuns || [])
        .map((run) => ({
          start: run.startIndex || 0,
          end: (run.startIndex || 0) + (run.length || 0),
          image: run.element?.type?.imageType?.image?.sources?.[0]?.url,
        }))
        .filter((attachment) => attachment.image);

      const bounds = new Set([0, content.length]);
      for (const run of [...commands, ...highlights]) {
        bounds.add(run.startIndex || 0);
        bounds.add((run.startIndex || 0) + (run.length || 0));
      }
      for (const attachment of attachments) {
        bounds.add(attachment.start);
        bounds.add(attachment.end);
      }
      const points = [...bounds].filter((point) => point <= content.length).sort((a, b) => a - b);
      const covering = (runs, at) =>
        runs.find((run) => run.startIndex <= at && at < run.startIndex + run.length);

      const parts = [];
      points.forEach((start, index) => {
        const end = points[index + 1];
        const command = covering(commands, start) || null;
        let part = parts[parts.length - 1];
        if (!part || part.command !== command) {
          part = { command, highlight: !!covering(highlights, start), pieces: [] };
          parts.push(part);
        }
        for (const attachment of attachments) {
          if (attachment.start === start) part.pieces.push({ image: attachment.image });
        }
        // An attachment with a length stands in for its text
        if (end === undefined || attachments.some((a) => a.start <= start && end <= a.end && a.end > a.start)) return;
        part.pieces.push({ text: content.slice(start, end) });
      });
      // The chip text has spaces around its icon where YouTube draws its own padding
      for (const part of parts.filter((part) => part.highlight)) {
        const texts = part.pieces.filter((piece) => piece.text !== undefined);
        if (!texts.length) continue;
        texts[0].text = texts[0].text.trimStart();
        texts[texts.length - 1].text = texts[texts.length - 1].text.trimEnd();
      }
      return parts;
    },
  },
  methods: {
    open(run) {
      const command = run.onTap.innertubeCommand;
      const browseId = command.browseEndpoint?.browseId;
      if (command.watchEndpoint || command.reelWatchEndpoint) {
        const url = command.commandMetadata?.webCommandMetadata?.url
          || `/watch?v=${(command.watchEndpoint || command.reelWatchEndpoint).videoId}`;
        this.$rendererUtils.openInternal(this.$router, url);
      } else if (browseId?.startsWith("UC")) {
        this.$store.dispatch("channel/fetchChannel", browseId);
        this.$router.push("/channel");
      } else if (browseId === "FEhashtag") {
        const text = (this.textRuns.content || "").substring(run.startIndex, run.startIndex + run.length).trim();
        this.$router.push({ path: "/search", query: { q: text } });
      } else if (command.urlEndpoint) {
        // youtube.com/redirect?q=<target>
        const url = command.urlEndpoint.url;
        const target = new URL(url, "https://www.youtube.com").searchParams.get("q");
        this.$vuetube.openExternal(target || url);
      }
    },
  },
};
</script>

<style>
.yt-text-formatter a {
  color: rgb(var(--v-theme-primary));
  text-decoration: none;
  cursor: pointer;
}

.yt-text-formatter .yt-text-formatter__chip {
  color: inherit;
  white-space: nowrap;
  padding: 0 0.3em;
  border-radius: 8px;
  background: rgba(var(--v-theme-on-surface), 0.08);
}

.yt-text-formatter__icon {
  height: 0.75em;
  margin-right: 0.25em;
  vertical-align: baseline;
}
</style>
