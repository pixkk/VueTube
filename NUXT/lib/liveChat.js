import { textOf } from "./comments";

function findRenderer(node, key) {
  if (!node || typeof node !== "object") return null;
  if (node[key]) return node[key];
  for (const value of Object.values(node)) {
    const found = findRenderer(value, key);
    if (found) return found;
  }
  return null;
}

// The chat wherever the /next response holds it.
// isReplay: the chat of a finished stream,
// played back along with the video
export function findLiveChat(responseNext) {
  const renderer = findRenderer(responseNext, "liveChatRenderer");
  if (!renderer) return null;
  const continuation = renderer.continuations?.[0]?.reloadContinuationData?.continuation;
  if (!continuation) return null;
  return { continuation, isReplay: !!renderer.isReplay };
}

function colorOf(argb) {
  if (argb === undefined || argb === null) return null;
  const value = Number(argb) >>> 0;
  return `rgba(${(value >>> 16) & 255}, ${(value >>> 8) & 255}, ${value & 255}, ${((value >>> 24) & 255) / 255})`;
}

function lastThumbnail(image) {
  const thumbnails = image?.thumbnails || [];
  return thumbnails[thumbnails.length - 1]?.url || "";
}

function runsOf(message) {
  return (message?.runs || [{ text: message?.simpleText || "" }]).map((run) => {
    if (!run.emoji) return run;
    if (run.emoji.isCustomEmoji) return { ...run, text: run.emoji.shortcuts?.[0] || "" };
    return { text: run.emoji.emojiId || run.emoji.shortcuts?.[0] || "" };
  });
}

function badgesOf(renderer) {
  const badges = { owner: false, moderator: false, verified: false, member: null };
  for (const badge of renderer.authorBadges || []) {
    const badgeRenderer = badge.liveChatAuthorBadgeRenderer;
    const icon = badgeRenderer?.icon?.iconType;
    if (icon === "OWNER") badges.owner = true;
    else if (icon === "MODERATOR") badges.moderator = true;
    else if (icon === "VERIFIED" || icon === "CHECK_CIRCLE_THICK") badges.verified = true;
    else if (badgeRenderer?.customThumbnail) {
      badges.member = { url: lastThumbnail(badgeRenderer.customThumbnail), label: badgeRenderer.tooltip || "" };
    }
  }
  return badges;
}

function messageOf(item) {
  const [type, renderer] = Object.entries(item || {})[0] || [];
  if (!renderer?.id) return null;
  const base = {
    id: renderer.id,
    author: textOf(renderer.authorName),
    authorChannelId: renderer.authorExternalChannelId || null,
    avatar: lastThumbnail(renderer.authorPhoto),
    badges: badgesOf(renderer),
    runs: runsOf(renderer.message),
  };
  switch (type) {
    case "liveChatTextMessageRenderer":
      return { ...base, kind: "text" };
    case "liveChatPaidMessageRenderer":
      return {
        ...base,
        kind: "paid",
        amount: textOf(renderer.purchaseAmountText),
        headerColor: colorOf(renderer.headerBackgroundColor),
        headerTextColor: colorOf(renderer.headerTextColor),
        bodyColor: colorOf(renderer.bodyBackgroundColor),
        bodyTextColor: colorOf(renderer.bodyTextColor),
      };
    case "liveChatPaidStickerRenderer":
      return {
        ...base,
        kind: "sticker",
        amount: textOf(renderer.purchaseAmountText),
        sticker: lastThumbnail(renderer.sticker),
        headerColor: colorOf(renderer.backgroundColor),
        headerTextColor: colorOf(renderer.moneyChipTextColor),
      };
    case "liveChatMembershipItemRenderer":
      return {
        ...base,
        kind: "membership",
        headerText: textOf(renderer.headerPrimaryText) || textOf(renderer.headerSubtext),
        headerSubtext: renderer.headerPrimaryText ? textOf(renderer.headerSubtext) : "",
      };
    case "liveChatViewerEngagementMessageRenderer":
      return { ...base, kind: "system" };
    default:
      return null;
  }
}

function parseActions(actions) {
  const messages = [];
  const removedIds = [];
  // undefined: unchanged, null: unpinned
  let pinned;
  for (const action of actions || []) {
    const added = messageOf(action.addChatItemAction?.item);
    if (added) messages.push(added);
    const removed = action.markChatItemAsDeletedAction?.targetItemId
      || action.removeChatItemAction?.targetItemId
      || action.removeChatItemByAuthorAction?.externalChannelId;
    if (removed) removedIds.push(removed);
    const banner = action.addBannerToLiveChatCommand?.bannerRenderer?.liveChatBannerRenderer;
    if (banner) {
      const pinnedMessage = messageOf(banner.contents);
      if (pinnedMessage) pinned = { ...pinnedMessage, label: textOf(banner.header?.liveChatBannerHeaderRenderer?.text) };
    }
    if (action.removeBannerForLiveChatCommand) pinned = null;
  }
  return { messages, removedIds, pinned };
}

// Top chat / Live chat. The tokens in /next lack the video and are refused,
// the ones in the header of the chat answer are whole
function viewsOf(chat) {
  return (chat?.header?.liveChatHeaderRenderer?.viewSelector
    ?.sortFilterSubMenuRenderer?.subMenuItems || [])
    .map((item) => ({
      title: item.title,
      subtitle: item.subtitle || "",
      continuation: item.continuation?.reloadContinuationData?.continuation,
      selected: !!item.selected,
    }))
    .filter((view) => view.continuation);
}

export function parseLiveChatPage(data) {
  const chat = data?.continuationContents?.liveChatContinuation;
  const next = chat?.continuations?.[0];
  const nextData = next && Object.values(next)[0];
  return {
    ...parseActions(chat?.actions),
    views: viewsOf(chat),
    continuation: nextData?.continuation || null,
    timeoutMs: Number(nextData?.timeoutMs) || null,
  };
}

export function parseLiveChatReplayPage(data) {
  const chat = data?.continuationContents?.liveChatContinuation;
  const items = (chat?.actions || [])
    .map((action) => action.replayChatItemAction)
    .filter(Boolean)
    .map((replay) => ({
      offsetMs: Number(replay.videoOffsetTimeMsec) || 0,
      ...parseActions(replay.actions),
    }))
    .sort((a, b) => a.offsetMs - b.offsetMs);
  const continuations = chat?.continuations || [];
  return {
    items,
    views: viewsOf(chat),
    continuation: continuations.find((item) => item.liveChatReplayContinuationData)
      ?.liveChatReplayContinuationData.continuation || null,
    seekContinuation: continuations.find((item) => item.playerSeekContinuationData)
      ?.playerSeekContinuationData.continuation || null,
  };
}
