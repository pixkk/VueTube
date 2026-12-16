//⚠️🚧 WARNING: PARTS OF THIS FILE IS IN MAINTENANCE MODE 🚧⚠️
// PARTS OF THIS FILE WILL BE REPLACED WITH A SEPARATE LIBRARY
// contribute to the library here: https://github.com/VueTubeApp/Vuetube-Extractor

//---   Modules/Imports   ---//
import { CapacitorHttp as Http } from "@capacitor/core";
import Innertube from "~/lib/innertube";
import constants from "~/lib/constants";
import rendererUtils from "~/lib/renderers";
import {Buffer} from "buffer";
import {Toast} from "@capacitor/toast";
import {refreshAccountInfo} from "~/plugins/auth";

function getEncoding(contentType) {
  // console.warn(contentType);
  let re = /charset=([^()<>@,;:\"/[\]?.=\s]*)/i;
  let content = re.exec(contentType);
  if (!content) {
    re = /charset=([A-Za-z0-9-]+)/gm;
    content = re.exec(contentType);
  }
  // console.log(content);
  return content[1].toLowerCase();
}

const searchModule = {
  logs: [],
  //---   Get YouTube's Search Auto Complete   ---//
  autoComplete(text, callback) {
    Http.get({
      url: `${constants.URLS.YT_SUGGESTIONS}/search?q=${encodeURIComponent(
        text
      )}&client=youtube&ds=yt`,
      responseType: "arraybuffer",
      headers: {
        "Cache-Control": "no-cache",
        Pragma: "no-cache",
        Expires: "0",
      },
    })
      .then((res) => {
          const contentType = res.headers["Content-Type"];
          // make a new buffer object from res.data
          try {

              const buffer = Buffer.from(res.data, "base64");
              const decoder = new TextDecoder(getEncoding(contentType));
              const data = decoder.decode(buffer);
              callback(data);
          }
          catch (e) {
              callback(res.data);
          }
      })
      .catch((err) => {
        callback(err);
      });
  },

  getReturnYoutubeDislike(id, callback) {
    Http.request({
      method: "GET",
      url: `https://returnyoutubedislikeapi.com/votes`,
      params: { videoId: id },
    })
      .then((res) => {
        callback(res.data);
      })
      .catch((err) => {
        callback(err);
      });
  },
  async getSponsorBlock(id, callback) {
    async function sha256(content) {
      const encoder = new TextEncoder();
      const data = encoder.encode(content);
      const hashBuffer = await crypto.subtle.digest("SHA-256", data);
      return Array.from(new Uint8Array(hashBuffer))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    }

    let hashedVideoId = (await sha256(id)).slice(0, 8);
    Http.request({
      method: "GET",
      url:
        `https://sponsor.ajay.app/api/skipSegments/` +
        hashedVideoId +
        // "?categories=%5B%22sponsor%22%2C%22poi_highlight%22%2C%22exclusive_access%22%2C%22chapter%22%2C%22selfpromo%22%2C%22interaction%22%2C%22intro%22%2C%22outro%22%2C%22preview%22%2C%22filler%22%2C%22music_offtopic%22%5D&actionTypes=%5B%22skip%22%2C%22poi%22%2C%22chapter%22%2C%22mute%22%2C%22full%22%5D&userAgent=mnjggcdmjocbbbhaepdhchncahnbgone",
        "?categories=%5B%22sponsor%22%2C%22poi_highlight%22%2C%22exclusive_access%22%2C%22chapter%22%2C%22selfpromo%22%2C%22interaction%22%2C%22intro%22%2C%22outro%22%2C%22preview%22%2C%22filler%22%2C%22music_offtopic%22%5D&actionTypes=%5B%22skip%22%2C%22mute%22%2C%22full%22%5D&userAgent=mnjggcdmjocbbbhaepdhchncahnbgone",
      // params: { videoID: hashedVideoId },
    })
      .then((res) => {
        // console.warn(res.data);
        res.data.forEach((item) => {
          // console.warn("WE HERE - " + JSON.stringify(item));
          if (item.videoID == id) {
            // console.warn("IT IS IT - " + JSON.stringify(item));
            callback(item);
          }
        });
      })
      .catch((err) => {
        callback(err);
      });
  },
  showToast(text) {
    Toast.show({ text: text });
  },
};

//---   Recommendations   ---//

// Converts a TV-client lockupViewModel tile (used in TV search/recommendations shelves)
// into the legacy tileRenderer shape the UI renderer components already understand.
// function lockupViewModelToTileRenderer(lv) {
//   const overlays = (lv.contentImage?.thumbnailViewModel?.overlays || [])
//     .map((ov) => {
//       const badge = ov.thumbnailBottomOverlayViewModel?.badges?.[0]?.thumbnailBadgeViewModel;
//       if (!badge) return null;
//       return {
//         thumbnailOverlayTimeStatusRenderer: {
//           text: { simpleText: badge.text },
//           style: badge.badgeStyle === "THUMBNAIL_OVERLAY_BADGE_STYLE_LIVE" ? "LIVE" : "DEFAULT",
//         },
//       };
//     })
//     .filter(Boolean);
//   const rows = lv.metadata?.lockupMetadataViewModel?.metadata?.contentMetadataViewModel?.metadataRows || [];
//   return {
//     contentId: lv.contentId,
//     onSelectCommand: lv.rendererContext?.commandContext?.onTap?.innertubeCommand || {},
//     header: {
//       tileHeaderRenderer: {
//         thumbnail: { thumbnails: lv.contentImage?.thumbnailViewModel?.image?.sources || [] },
//         thumbnailOverlays: overlays,
//       },
//     },
//     metadata: {
//       tileMetadataRenderer: {
//         title: { simpleText: lv.metadata?.lockupMetadataViewModel?.title?.content || "" },
//         lines: rows.map((row) => ({
//           lineRenderer: {
//             items: (row.metadataParts || []).map((part) => ({
//               lineItemRenderer: { text: { simpleText: part.text?.content || "" } },
//             })),
//           },
//         })),
//       },
//     },
//   };
// }

// function normalizeTVSearchItems(items) {
//   return (items || [])
//     .filter((item) => item.lockupViewModel || item.tileRenderer)
//     .map((item) => item.tileRenderer ? item : { tileRenderer: lockupViewModelToTileRenderer(item.lockupViewModel) });
// }

let InnertubeAPI;

// Loads Innertube object. This will be the object used in all future Innertube API calls. getAPI Code provided by Lightfire228 (https://github.com/Lightfire228)
// These are just a way for the backend Javascript to communicate with the front end Vue scripts. Essentially a wrapper inside a wrapper
const innertubeModule = {
  async getAPI() {
    if (!InnertubeAPI) {
      InnertubeAPI = await Innertube.createAsync(
        (message, isError, shortMessage) => {
          if (shortMessage) {
            Toast.show({ text: shortMessage });
          }
        }
      );
    }
    return InnertubeAPI;
  },

  // Drops the cached Innertube session so the next getAPI() rebuilds it (TV session when signed in, web session when anonymous)
  async resetAPI() {
    InnertubeAPI = undefined;
    return await this.getAPI();
  },

  // onPage: the watch page data from /next, before the playback from /player
  async getVid(id, playlistID = null, tvParams = null, onPage = null) {
    try {
      return await InnertubeAPI.VidInfoAsync(id, playlistID, tvParams, null, onPage);
    } catch (error) {
      if (error.playability) throw error;
      await this.getAPI();
      return await InnertubeAPI.VidInfoAsync(id, playlistID, tvParams, null, onPage);
    }
  },

  async getUpcomingState(id) {
    return await InnertubeAPI.getUpcomingState(id);
  },

  async getHashtag(params) {
    const response = await InnertubeAPI.browseAsync("hashtag", { browseId: "FEhashtag", params });
    if (!response.success)
      throw new Error(`Could not open hashtag: ${response.status_code} - ${response.message}`);
    return response.data;
  },

  async getPlaylistFirstVideo(playlistId) {
    return await InnertubeAPI.getPlaylistFirstVideoAsync(playlistId);
  },

  tvMessage(key, fallback, vars) {
    return InnertubeAPI ? InnertubeAPI.tvMessage(key, fallback, vars) : fallback;
  },

  async getComments(continuation, source, parentId = null) {
    return await InnertubeAPI.getCommentsAsync(continuation, source, parentId);
  },

  async getLiveChat(id) {
    return await InnertubeAPI.getLiveChatAsync(id);
  },

  async getLiveChatMessages(continuation) {
    return await InnertubeAPI.getLiveChatMessagesAsync(continuation);
  },

  async getLiveChatReplay(continuation, offsetMs) {
    return await InnertubeAPI.getLiveChatReplayAsync(continuation, offsetMs);
  },

  async getCommentDetail(detailToken, source, commentId) {
    return await InnertubeAPI.getCommentDetailAsync(detailToken, source, commentId);
  },

  isSignedIn() {
    return !!InnertubeAPI?.isAuthedUser();
  },

  async performCommentAction(action, source) {
    return await InnertubeAPI.performCommentActionAsync(action, source);
  },

  async rateVideo(videoId, rating) {
    return await InnertubeAPI.rateVideoAsync(videoId, rating);
  },

  canTranslateComments(source) {
    return !!InnertubeAPI?.canTranslateComments(source);
  },

  async translateComment(text, source) {
    return await InnertubeAPI.translateCommentAsync(text, localStorage.getItem("language") || "en", source);
  },

  async getThumbnail(id, resolution, backupThumbnail) {
    if (resolution === "max" || resolution === "resmax") {
      let maxResUrl = `https://img.youtube.com/vi/${id}/maxresdefault.jpg`;
      try {
        let xhr = new XMLHttpRequest();
        xhr.responseType = 'blob';
        return new Promise((resolve, reject) => {
          xhr.open('GET', maxResUrl, true);
          xhr.onload = () => {
            if (xhr.status === 200) {
              resolve(URL.createObjectURL(xhr.response));
            } else {
              resolve(backupThumbnail[backupThumbnail.length - 1]?.url);
            }
          };
          xhr.send();
        });
      } catch (error) {
        return backupThumbnail[backupThumbnail.length - 1]?.url;
      }
    }
    return backupThumbnail[backupThumbnail.length - 1]?.url;
  },


  async getChannel(url, tab="main", continuation = null) {
    if (tab === "aboutChannelInfo") {
      const response = await InnertubeAPI.browseAsync("aboutChannelInfo", { browseId: url, continuation: continuation });
      return response.data;
    }
    else {
      try {
        const response = await InnertubeAPI.getChannelAsync(url, tab);

        // console.log(response.data);
        return response.data;
      } catch (error) {
        console.error(error)
      }
    }
  },
  async getChannelTab(url, continuation = null, params = null) {
    const response = await InnertubeAPI.browseAsync("aboutChannelInfo", { browseId: url, continuation: continuation, params: params });
    return response.data;
  },
  // It just works™
  // Front page recommendation
  async recommend() {
    if (!InnertubeAPI) {
      await this.getAPI();
    }
    let response = await InnertubeAPI.getRecommendationsAsync();
    if (!response.success) {
      if (response.status_code === 401) {
        await refreshAccountInfo().catch(() => {});
        response = await InnertubeAPI.getRecommendationsAsync();
      }
      if (!response.success) {
        throw new Error("An error occurred and innertube failed to respond");
      }
    }

    let final = [];
    // TV client response: tvBrowseRenderer
    const tvBrowse = response.data.contents?.tvBrowseRenderer;
    if (tvBrowse) {
      const shelves = tvBrowse.content?.tvSurfaceContentRenderer?.content?.sectionListRenderer?.contents || [];
      for (const shelf of shelves) {
        const list = shelf.shelfRenderer?.content?.horizontalListRenderer;
        const items = (list?.items || [])
          .filter((i) => i.tileRenderer?.contentType === "TILE_CONTENT_TYPE_VIDEO")
          .map((i) => ({ tileRenderer: i.tileRenderer }));
        if (items.length) {
          // Same shape as recommendContinuation: home.vue renders contents[0].items
          return { continuations: list.continuations || [], contents: [{ items }] };
        }
      }
      return { continuations: [], contents: [{ items: [] }] };
    }

    // Non-TV path (unchanged)
    let contents = response.data.contents.singleColumnBrowseResultsRenderer
      .tabs[0].tabRenderer.content.sectionListRenderer?.contents[0]
      .itemSectionRenderer?.contents[0]?.elementRenderer?.newElement
      ? null
      : response.data.contents.singleColumnBrowseResultsRenderer.tabs[0]
          .tabRenderer.content.sectionListRenderer?.contents;

    if (contents === null) {
      contents = response.data.contents.singleColumnBrowseResultsRenderer
        .tabs[0].tabRenderer.content.richGridRenderer?.contents
        ? response.data.contents.singleColumnBrowseResultsRenderer.tabs[0]
            .tabRenderer.content.richGridRenderer?.contents
        : null;
    }
    if (contents !== null) {
      final = contents.map((shelves) => {
        // if (shelves.shelfRenderer) {
        const video = shelves.shelfRenderer?.content?.horizontalListRenderer
          ? shelves.shelfRenderer?.content?.horizontalListRenderer
          : shelves.richItemRenderer?.content;
        // }
        //const video = shelves.itemSectionRenderer?.contents[0].videoWithContextRenderer;
        // if (video
        if (video) {
          return video;
        } else {
          return null;
        }
      });
      const continuations =
        response.data.contents.singleColumnBrowseResultsRenderer.tabs[0]
          .tabRenderer.content.sectionListRenderer.continuations;
      // console.warn({ continuations: continuations, contents: final });

      return { continuations: continuations, contents: final };
    } else {
      // const title = response.data.contents.singleColumnBrowseResultsRenderer.tabs[0]
      //   .tabRenderer.content.sectionListRenderer.contents[0].itemSectionRenderer.contents[0].elementRenderer.newElement.type.componentType.model.feedNudgeModel.context
      let title;
      response.data.contents.singleColumnBrowseResultsRenderer.tabs[0].tabRenderer.content.sectionListRenderer.contents.forEach(
        (tab) => {
          if (tab.itemSectionRenderer) {
            if (
              tab.itemSectionRenderer.contents[0].elementRenderer.newElement
                .type.componentType.model.feedNudgeModel
            ) {
              // console.warn(tab.itemSectionRenderer);
              title =
                tab.itemSectionRenderer.contents[0].elementRenderer.newElement
                  .type.componentType.model.feedNudgeModel.nudgeData.title
                  .content;
            }
          } else {
            title =
              tab.tabRenderer.content.richGridRenderer.contents[1]
                .richSectionRenderer.content.feedNudgeRenderer.title.runs[0]
                .text;
          }
        }
      );

      let subtitle;

      response.data.contents.singleColumnBrowseResultsRenderer.tabs[0].tabRenderer.content.sectionListRenderer.contents.forEach(
        (tab) => {
          if (tab.itemSectionRenderer) {
            if (
              tab.itemSectionRenderer.contents[0].elementRenderer.newElement
                .type.componentType.model.feedNudgeModel
            ) {
              // console.warn(tab.itemSectionRenderer);
              subtitle =
                tab.itemSectionRenderer.contents[0].elementRenderer.newElement
                  .type.componentType.model.feedNudgeModel.nudgeData.subtitle
                  .content;
            }
          } else {
            subtitle =
              tab.tabRenderer.content.richGridRenderer.contents[1]
                .richSectionRenderer.content.feedNudgeRenderer.subtitle.runs[0]
                .text;
          }
        }
      );

      return { title: title, subtitle: subtitle };
    }
  },
  async channelVideos(response) {
    // const response = await InnertubeAPI.getRecommendationsAsync();
    let final;
    // if (!response.success)
    //   throw new Error("An error occurred and innertube failed to respond");
    // console.warn(response);
    let contents =
      response.contents.singleColumnBrowseResultsRenderer.tabs[1].tabRenderer
        .content.richGridRenderer.contents;

    if (contents !== null) {
      final = contents;
      const continuations =
        response.contents.singleColumnBrowseResultsRenderer.tabs[0].tabRenderer
          .content.sectionListRenderer.continuations;
      // console.log({ continuations: continuations, contents: final });
      // console.warn({ continuations: continuations, contents: final });

      return { continuations: continuations, contents: final };
    } else {
      // const title = response.contents.singleColumnBrowseResultsRenderer.tabs[0]
      //   .tabRenderer.content.sectionListRenderer.contents[0].itemSectionRenderer.contents[0].elementRenderer.newElement.type.componentType.model.feedNudgeModel.context
      let title;
        response.contents.singleColumnBrowseResultsRenderer.tabs[0].tabRenderer.content.sectionListRenderer.contents.forEach(
          (tab) => {
              if (tab.itemSectionRenderer) {
                if (
                  tab.itemSectionRenderer.contents[0].elementRenderer.newElement
                    .type.componentType.model.feedNudgeModel
                ) {
                  // console.warn(tab.itemSectionRenderer);
                  title =
                    tab.itemSectionRenderer.contents[0].elementRenderer.newElement
                      .type.componentType.model.feedNudgeModel.nudgeData.title
                      .content;
                }
              } else {
                title =
                  tab.tabRenderer.content.richGridRenderer.contents[1]
                    .richSectionRenderer.content.feedNudgeRenderer.title.runs[0]
                    .text;
              }
          }
        );

      let subtitle;

        response.contents.singleColumnBrowseResultsRenderer.tabs[0].tabRenderer.content.sectionListRenderer.contents.forEach(
          (tab) => {
              if (tab.itemSectionRenderer) {
                if (
                  tab.itemSectionRenderer.contents[0].elementRenderer.newElement
                    .type.componentType.model.feedNudgeModel
                ) {
                  // console.warn(tab.itemSectionRenderer);
                  subtitle =
                    tab.itemSectionRenderer.contents[0].elementRenderer.newElement
                      .type.componentType.model.feedNudgeModel.nudgeData.subtitle
                      .content;
                }
              } else {
                subtitle =
                  tab.tabRenderer.content.richGridRenderer.contents[1]
                    .richSectionRenderer.content.feedNudgeRenderer.subtitle.runs[0]
                    .text;
              }
          }
        );

      // title = response.data.contents.singleColumnBrowseResultsRenderer.tabs[0]
      //   .tabRenderer.content.sectionListRenderer
      //   ? response.data.contents.singleColumnBrowseResultsRenderer.tabs[0]
      //       .tabRenderer.content.sectionListRenderer.contents[0]
      //       .itemSectionRenderer.contents[0].elementRenderer.newElement.type
      //       .componentType.model.feedNudgeModel.nudgeData.title.content
      //   : response.data.contents.singleColumnBrowseResultsRenderer.tabs[0]
      //       .tabRenderer.content.richGridRenderer.contents[1]
      //       .richSectionRenderer.content.feedNudgeRenderer.title.runs[0].text;

      // const title =
      // response.data.contents.singleColumnBrowseResultsRenderer.tabs[0]
      //   .tabRenderer.content.richGridRenderer
      //   ? response.data.contents.singleColumnBrowseResultsRenderer.tabs[0]
      //   .tabRenderer.content.richGridRenderer
      //     .contents[1].richSectionRenderer.content.feedNudgeRenderer.title.runs[0].text : "null";

      // const subtitle = response.data.contents.singleColumnBrowseResultsRenderer
      //   .tabs[0].tabRenderer.content.sectionListRenderer
      //   ? response.data.contents.singleColumnBrowseResultsRenderer.tabs[0]
      //       .tabRenderer.content.sectionListRenderer.contents[0]
      //       .itemSectionRenderer.contents[0].elementRenderer.newElement.type
      //       .componentType.model.feedNudgeModel.nudgeData.subtitle.content
      //   : response.data.contents.singleColumnBrowseResultsRenderer.tabs[0]
      //       .tabRenderer.content.richGridRenderer.contents[1]
      //       .richSectionRenderer.content.feedNudgeRenderer.subtitle.runs[0]
      //       .text;
      // const subtitle =
      // response.data.contents.singleColumnBrowseResultsRenderer.tabs[0]
      //   .tabRenderer.content.richGridRenderer
      //   ? response.data.contents.singleColumnBrowseResultsRenderer.tabs[0]
      //   .tabRenderer.content.richGridRenderer
      //     .contents[1].richSectionRenderer.content.feedNudgeRenderer.subtitle.runs[0].text : "null";

      // console.log(response.data.contents.singleColumnBrowseResultsRenderer.tabs[0]
      //   .tabRenderer.content.richGridRenderer);
        return { title: title, subtitle: subtitle };
    }
  },

  async getCaptions(id) {
    return (await this.getAPI()).getCaptions(id);
  },
  async recommendContinuation(continuation, endpoint) {
    const response = await this.getContinuation(continuation, endpoint);
    const continuationContents = response.data.continuationContents;

    // TV continuation: horizontalListContinuation
    if (continuationContents?.horizontalListContinuation) {
      const hlc = continuationContents.horizontalListContinuation;
      const items = (hlc.items || [])
        .filter((i) => i.tileRenderer?.contentType === "TILE_CONTENT_TYPE_VIDEO")
        .map((i) => ({ tileRenderer: i.tileRenderer }));
      const continuations = hlc.continuations || null;
      return { continuations, contents: [{ items }] };
    }

    // Non-TV continuation: sectionListContinuation
    const contents = continuationContents.sectionListContinuation.contents;
    const final = contents.map((shelves) => {
      const video = shelves.shelfRenderer?.content?.horizontalListRenderer;
      if (video) return video;
    });
    const continuations = continuationContents.sectionListContinuation.continuations
      ? continuationContents.sectionListContinuation.continuations
      : null;
    return { continuations: continuations, contents: final };
  },
  async recommendContinuationForChannel(continuation, endpoint) {
    const response = await this.getContinuation(continuation, endpoint, "web");
    let final;
    let continuations;
    if (response.data.onResponseReceivedActions) {
      const contents =
          response.data.onResponseReceivedActions[0].appendContinuationItemsAction
              .continuationItems;
      final = contents.map((shelves) => {
        const video = shelves;
        if (video) return video;
      });
      continuations =
          response.data.onResponseReceivedActions[0].appendContinuationItemsAction
              .continuationItems[
          response.data.onResponseReceivedActions[0].appendContinuationItemsAction
              .continuationItems.length - 1
              ];
    }
    else if(response.data.onResponseReceivedEndpoints) {
      const contents =
          response.data.onResponseReceivedEndpoints[0].appendContinuationItemsAction
              .continuationItems;
      final = contents.map((shelves) => {
        const video = shelves;
        if (video) return video;
      });
      continuations =
          response.data.onResponseReceivedEndpoints[0].appendContinuationItemsAction
              .continuationItems[
          response.data.onResponseReceivedEndpoints[0].appendContinuationItemsAction
              .continuationItems.length - 1
              ];
    }
    return { continuations: continuations, contents: final };
  },

  async getContinuation(continuation, endpoint, mode = "android") {
    let contextAdditional = {};
    console.log("mode: ", mode);
    if (mode.toLowerCase() === "web") {
      contextAdditional = {
        ...contextAdditional,
        ...{
          client: {
            clientName: "MWEB",
            clientVersion: constants.YT_API_VALUES.VERSION_WEB,
          },
        },
      };
    }
    return await InnertubeAPI.getContinuationsAsync(
      continuation,
      endpoint,
      contextAdditional
    );
  },

  // params: the search filters (sp= of a search url), from a chip or encodeSearchParams
  async search(query, params = null) {
    try {
      const response = await InnertubeAPI.getSearchAsync(query, params);
      const slr = response.contents.sectionListRenderer;
      // TV: the results are the first shelf, its list holds the continuation of the search
      if (!slr.continuations) slr.continuations = this.searchShelfContinuations(slr.contents);
      slr.estimatedResults = response.estimatedResults;
      // Android: the filter sheet with the chosen options, and the chips above the results
      slr.filterGroups = response.header?.searchMobileHeaderRenderer?.filters
        ?.simpleSearchFilterGroupRenderer?.searchFilterGroups;
      slr.chips = slr.contents
        ?.flatMap((content) => content.itemSectionRenderer?.contents || [])
        .find((item) => item.chipCloudRenderer)?.chipCloudRenderer.chips
        .map((chip) => chip.chipCloudChipRenderer);
      return slr;
    } catch (err) {}
  },

  async searchContinuation(continuation) {
    const response = await this.getContinuation(continuation, "search");
    const cc = response.data?.continuationContents;
    if (!cc?.sectionListContinuation) return null;

    const slc = cc.sectionListContinuation;
    // TV: every page comes as another "Search results" shelf, it goes on the list without a header
    slc.contents?.forEach((content) => {
      if (content.shelfRenderer) delete content.shelfRenderer.headerRenderer;
    });
    return {
      contents: slc.contents,
      continuations: slc.continuations || this.searchShelfContinuations(slc.contents),
    };
  },

  searchShelfContinuations(contents) {
    const continuations = contents?.[0]?.shelfRenderer?.content?.horizontalListRenderer?.continuations;
    if (!continuations) return undefined;
    return Array.isArray(continuations) ? continuations : [continuations];
  },

  async saveApiStats(query, url) {
    await InnertubeAPI.apiStats(query, url);
  },
};

//---   Start   ---//
export default defineNuxtPlugin(() => {
  return {
    provide: {
      youtube: { ...searchModule, ...innertubeModule },
      rendererUtils: rendererUtils,
    },
  };
});
