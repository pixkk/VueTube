export function textOf(label) {
  if (!label) return "";
  if (typeof label === "string") return label;
  if (label.simpleText) return label.simpleText;
  if (label.runs) return label.runs.map((run) => run.text).join("");
  return "";
}

function detailTokenOf(commentRenderer) {
  return commentRenderer.detailViewEndpoint?.showEngagementPanelEndpoint?.engagementPanel
    ?.engagementPanelSectionListRenderer?.content?.sectionListRenderer?.contents?.[0]
    ?.itemSectionRenderer?.continuations?.[0]?.reloadContinuationData?.continuation || null;
}

function repliesTokenOf(commentRenderer, thread) {
  const mwebToken = thread?.replies?.commentRepliesRenderer?.contents
    ?.find((item) => item.continuationItemRenderer)
    ?.continuationItemRenderer;
  const fromMweb = mwebToken?.button?.buttonRenderer?.command?.continuationCommand?.token
    || mwebToken?.continuationEndpoint?.continuationCommand?.token;
  if (fromMweb) return fromMweb;
  return detailTokenOf(commentRenderer);
}

function attachmentOf(commentRenderer) {
  const attachment = commentRenderer.imageAttachmentViewModel?.commentImageAttachmentViewModel;
  if (!attachment) return null;
  const source = attachment.image?.sources?.[0];
  return {
    imageId: attachment.externalImageId,
    url: source?.url || null,
    width: attachment.width || source?.width || null,
    height: attachment.height || source?.height || null,
    unavailableText: attachment.unavailableText || attachment.unsupportedText || "",
  };
}

function performEndpointOf(endpoint) {
  if (!endpoint || typeof endpoint !== "object") return null;
  if (endpoint.performCommentActionEndpoint?.action) return endpoint.performCommentActionEndpoint;
  for (const value of Object.values(endpoint)) {
    const found = performEndpointOf(value);
    if (found) return found;
  }
  return null;
}

function voteCommandOf(endpoint) {
  const perform = performEndpointOf(endpoint);
  if (!perform) return null;
  const update = perform.clientActions?.find((action) => action.updateCommentVoteAction)?.updateCommentVoteAction;
  return { action: perform.action, likesAfter: update ? textOf(update.voteCount) : null };
}

function voteButtonsOf(commentRenderer) {
  const buttons = commentRenderer.actionButtons?.commentActionButtonsRenderer;
  const parse = (button) => {
    const toggle = button?.toggleButtonRenderer;
    const on = voteCommandOf(toggle?.defaultServiceEndpoint);
    const off = voteCommandOf(toggle?.toggledServiceEndpoint);
    return on && off ? { on, off, isToggled: !!toggle.isToggled } : null;
  };
  const like = parse(buttons?.likeButton);
  const dislike = parse(buttons?.dislikeButton);
  return like && dislike ? { like, dislike } : null;
}

function voteStatusOf(commentRenderer, voteButtons) {
  if (voteButtons?.like.isToggled) return "LIKE";
  if (voteButtons?.dislike.isToggled) return "DISLIKE";
  if (commentRenderer.voteStatus === "LIKE" || commentRenderer.isLiked) return "LIKE";
  if (commentRenderer.voteStatus === "DISLIKE") return "DISLIKE";
  return "INDIFFERENT";
}

export function normalizeComment(commentRenderer, thread = null) {
  const thumbnails = commentRenderer.authorThumbnail?.thumbnails || [];
  const contentRuns = commentRenderer.contentText?.runs
    || [{ text: commentRenderer.contentText?.simpleText || "" }];
  const replyCount = Number(commentRenderer.replyCount) || 0;
  const voteButtons = voteButtonsOf(commentRenderer);
  return {
    id: commentRenderer.commentId,
    author: textOf(commentRenderer.authorText)
      || commentRenderer.authorEndpoint?.browseEndpoint?.canonicalBaseUrl?.replace("/", "")
      || "",
    authorEndpoint: commentRenderer.authorEndpoint || null,
    isOwner: !!commentRenderer.authorIsChannelOwner,
    authorBadges: commentRenderer.authorCommentBadge ? [commentRenderer.authorCommentBadge].flat() : [],
    sponsorBadges: commentRenderer.sponsorCommentBadge ? [commentRenderer.sponsorCommentBadge].flat() : [],
    avatar: thumbnails[thumbnails.length - 1]?.url || "",
    pinnedLabel: textOf(commentRenderer.pinnedCommentBadge?.pinnedCommentBadgeRenderer?.label),
    published: textOf(commentRenderer.publishedTimeText),
    likes: textOf(commentRenderer.voteCount),
    voteButtons,
    // Signed in without a YouTube channel
    voteNeedsChannel: !!commentRenderer.actionButtons?.commentActionButtonsRenderer?.likeButton
      ?.toggleButtonRenderer?.defaultNavigationEndpoint?.channelCreationFormEndpoint,
    voteStatus: voteStatusOf(commentRenderer, voteButtons),
    contentRuns,
    plainText: contentRuns.map((run) => run.text).join(""),
    attachment: attachmentOf(commentRenderer),
    expandText: textOf(commentRenderer.expandButton?.buttonRenderer?.text),
    collapseText: textOf(commentRenderer.collapseButton?.buttonRenderer?.text),
    replyCount,
    repliesLabel: textOf(thread?.replies?.commentRepliesRenderer?.viewReplies?.buttonRenderer?.text)
      || commentRenderer.repliesCount?.accessibility?.accessibilityData?.label
      || "",
    repliesToken: replyCount > 0 ? repliesTokenOf(commentRenderer, thread) : null,
    detailToken: detailTokenOf(commentRenderer),
  };
}

export function parseCommentsPage(data, parentId = null) {
  const comments = [];
  let parent = null;
  let header = null;
  let continuation = null;
  let moreLabel = "";

  const tvSection = data?.continuationContents?.itemSectionContinuation;
  if (tvSection) {
    for (const item of tvSection.contents || []) {
      if (item.commentsHeaderRenderer) header = item.commentsHeaderRenderer;
      const thread = item.commentThreadRenderer;
      const renderer = thread?.comment?.commentRenderer || item.commentRenderer;
      if (!renderer) continue;
      if (parentId && renderer.commentId === parentId) parent = normalizeComment(renderer, thread);
      else comments.push(normalizeComment(renderer, thread));
    }
    const next = tvSection.continuations?.[0]?.nextContinuationData;
    continuation = next?.continuation || null;
    moreLabel = textOf(next?.label);
    return { comments, continuation, moreLabel, parent, header };
  }

  const items = (data?.onResponseReceivedEndpoints || []).flatMap(
    (endpoint) => (endpoint.reloadContinuationItemsCommand || endpoint.appendContinuationItemsAction)?.continuationItems || []
  );
  for (const item of items) {
    if (item.commentsHeaderRenderer) header = item.commentsHeaderRenderer;
    const thread = item.commentThreadRenderer;
    const renderer = thread?.comment?.commentRenderer || item.commentRenderer;
    if (renderer) {
      if (parentId && renderer.commentId === parentId) parent = normalizeComment(renderer, thread);
      else comments.push(normalizeComment(renderer, thread));
    }

    const next = item.continuationItemRenderer;
    if (next) {
      continuation = next.continuationEndpoint?.continuationCommand?.token
        || next.button?.buttonRenderer?.command?.continuationCommand?.token
        || null;
      moreLabel = textOf(next.button?.buttonRenderer?.text);
    }
  }
  return { comments, continuation, moreLabel, parent, header };
}

function mentionOf(comment) {
  const firstRun = (comment.contentRuns[0]?.text || "").replace(/[​-‏⁠﻿]/g, "").trim();
  return firstRun.startsWith("@") ? firstRun.split(/\s/)[0] : null;
}

export function buildReplyTree(replies, maxDepth = 3) {
  const roots = [];
  const latestByAuthor = new Map();
  for (const comment of replies) {
    const node = { comment, children: [], depth: 1 };
    let parent = latestByAuthor.get(mentionOf(comment));
    while (parent && parent.depth >= maxDepth) parent = parent.parent;
    if (parent) {
      node.parent = parent;
      node.depth = parent.depth + 1;
      parent.children.push(node);
    } else {
      roots.push(node);
    }
    latestByAuthor.set(comment.author, node);
  }
  return roots;
}

export function parseCommentsHeader(tvNext, mobileNext, columnUI) {
  const tvEntry = tvNext?.engagementPanels
    ?.find((panel) => panel.engagementPanelSectionListRenderer?.panelIdentifier === "video-description-ep-identifier")
    ?.engagementPanelSectionListRenderer?.content?.structuredDescriptionContentRenderer?.items
    ?.find((item) => item.videoDescriptionCommentsSectionRenderer)
    ?.videoDescriptionCommentsSectionRenderer?.content?.commentsEntryPointRenderer;
  if (tvEntry) {
    return { title: textOf(tvEntry.headerText), count: textOf(tvEntry.commentCount) };
  }

  const column = mobileNext?.contents?.singleColumnWatchNextResults?.results?.results || columnUI;
  const carousel = column?.contents
    ?.find((content) => content.itemSectionRenderer?.contents)
    ?.itemSectionRenderer?.contents?.[0]?.videoMetadataCarouselViewModel;
  const title = carousel?.carouselTitles?.[0]?.carouselTitleViewModel;
  return title ? { title: title.title || "", count: title.subtitle || "" } : null;
}

export function tvCommentsContinuation(tvNext) {
  return tvNext?.engagementPanels
    ?.find((panel) => panel.engagementPanelSectionListRenderer?.panelIdentifier === "comment-item-section")
    ?.engagementPanelSectionListRenderer?.content?.sectionListRenderer?.contents?.[0]
    ?.itemSectionRenderer?.continuations?.[0]?.reloadContinuationData?.continuation || null;
}

export function encodeTranslateAction(text, targetLanguage) {
  const encoder = new TextEncoder();
  const varint = (value) => {
    const bytes = [];
    while (value > 127) {
      bytes.push((value & 127) | 128);
      value >>>= 7;
    }
    bytes.push(value);
    return bytes;
  };
  const intField = (field, value) => [...varint(field << 3), ...varint(value)];
  const bytesField = (field, bytes) => [...varint((field << 3) | 2), ...varint(bytes.length), ...bytes];
  const stringField = (field, value) => bytesField(field, [...encoder.encode(value)]);

  const translateParams = [
    ...bytesField(3, bytesField(1, stringField(1, text))),
    ...stringField(2, " "),
    ...stringField(4, targetLanguage),
  ];
  const message = [
    ...intField(1, 22), // action type: translate
    ...stringField(3, " "),
    ...stringField(5, " "),
    ...intField(2, 2),
    ...stringField(23, " "),
    ...bytesField(31, translateParams),
  ];
  return encodeURIComponent(btoa(String.fromCharCode(...message)));
}
