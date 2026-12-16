//⚠️🚧 WARNING: THIS FILE IS IN MAINTENANCE MODE 🚧⚠️
// NEW FEATURES FROM THIS FILE WILL BE TRASFERRED TO INNERTUBE.JS - A SEPARATE LIBRARY
// New library: https://github.com/pixkk/Vuetube-Extractor (currently is not active)

// Code specific to working with the innertube API
// https://www.youtube.com/youtubei/v1

import {Capacitor, CapacitorHttp as Http} from "@capacitor/core";
import {delay, getBetweenStrings, getCpn, getThumbnailUtil, httpGetText} from "./utils";
import rendererUtils from "./renderers";
import constants, {clientConfigs} from "./constants";
import {encodeTranslateAction, parseCommentsHeader, parseCommentsPage, tvCommentsContinuation} from "./comments";
import {findLiveChat, parseLiveChatPage, parseLiveChatReplayPage} from "./liveChat";
import * as acorn from "acorn";
import {generate} from "astring";
import {
  collectDependencies,
  collectPrototypeMethods,
  dedupeDeclarations,
  ensureVarDeclaration,
  findDecipherFunction,
  findGlobalArray,
  findMethodByName,
  findNFunctionCallSite,
  findUrlBuilderCtorSite
} from "~/lib/ast/ast";
import {getContentPoToken, getPoToken, getSessionPoToken} from "./potoken";

class Innertube {
  //--- Initiation ---//

  constructor(ErrorCallback) {
    this.ErrorCallback = ErrorCallback || undefined;
    this.retry_count = 0;
    this.playerParams = "";
    this.signatureTimestamp = 0;
    this.nfunction = "";
    this.visitorData = "";
    this.ytConfig = null;
    this.isTcl = false;
    this.tvConfig = null;
    this.tvMessages = {};
    this.recommendationsFix = !(JSON.parse(localStorage.getItem("recommendationsFix")) === false);
  }

  checkErrorCallback() {
    return typeof this.ErrorCallback === "function";
  }

  initTimeStamp(baseJs) {
    let signatureIntValue = /.sts="[0-9]+";/.exec(baseJs.data);
    // Get signature timestamp
    this.signatureTimestamp = parseInt(
      signatureIntValue[0].replace(/\D/g, "")
    );
  }
  parseBaseJsString(baseJsUrl) {
    const regex = /\/player\/([a-f0-9]{8})\/player/;
    const match = baseJsUrl.match(regex);
    if (match) {
      return match[1];
    }
    return null;
  }
  saveBaseJSVersion(baseJsUrl) {
    localStorage.setItem("baseJsVersion", this.parseBaseJsString(baseJsUrl));
  }
  getBaseJSVersion(){
    return localStorage.getItem("baseJsVersion");
  }
  processBaseJSUrl(url) {
    let baseJSUrl = constants.URLS.YT_MOBILE + url;
    baseJSUrl = baseJSUrl.replace(
      /player_embed_es6\.vflset\/([a-zA-Z_-]+)\/base\.js$/,
      'player-plasma-ias-phone-$1.vflset/base.js'
    )
    baseJSUrl = baseJSUrl.replace(
      /player_es6\.vflset\/([a-zA-Z_-]+)\/base\.js$/,
      'player-plasma-ias-phone-$1.vflset/base.js'
    )
    baseJSUrl = baseJSUrl.replace(
      /player_embed\.vflset\/([a-zA-Z_-]+)\/base\.js$/,
      'player-plasma-ias-phone-$1.vflset/base.js'
    )
    baseJSUrl = baseJSUrl.replace(
      "tcl-",
      ''
    )
    baseJSUrl = baseJSUrl.replaceAll("-es6", "-ias")
    return baseJSUrl;
  }
  /**
   * Parses the ytcfg object out of a YouTube page without storing it.
   * @returns {YTClient}
   */
  parseYTConfig(html) {
    return JSON.parse(
      "{" + getBetweenStrings(html, "ytcfg.set({", ");")
    );
  }
  /**
   * @returns {YTClient}
   */
  processYTConfig(html) {
    this.ytConfig = this.parseYTConfig(html);
    return this.ytConfig;
  }
  /**
   * @returns {YTClient}
   */
  getYTConfig() {
    return this.ytConfig;
  }

  parseTvMessages(html) {
    const json = html?.match(/setMessage\((\{.*?\})\);/s)?.[1];
    if (!json) return;
    try {
      this.tvMessages = JSON.parse(json);
    } catch (e) {
      console.warn("Could not parse /tv messages", e);
    }
  }

  async loadTvMessages() {
    const html = await httpGetText({
      url: "https://www.youtube.com/tv",
      params: { hl: localStorage.getItem("language") || "en" },
      headers: { "user-agent": clientConfigs.tvApiVal.USER_AGENT },
      useDevProxy: true,
    }).catch((error) => error);
    if (!(html instanceof Error)) this.parseTvMessages(html.data);
  }

  // A /tv message with its ${name} placeholders filled from vars
  tvMessage(key, fallback, vars = {}) {
    const text = this.tvMessages[key] || fallback;
    return text.replace(/\$\{(\w+)\}/g, (match, name) => vars[name] ?? match);
  }

  async initAsync() {
    const html = await httpGetText({
      url: this.isAuthedUser() ? "https://www.youtube.com/tv" : constants.URLS.YT_URL,
      params: { hl: localStorage.getItem("language") || "en", },
      headers: {
        ...this.authHeader(),
        "user-agent": clientConfigs.tvApiVal.USER_AGENT,
      },
      useDevProxy: true,
    }).catch((error) => error);

    try {
      if (html instanceof Error) throw html;

      const ytClient = this.processYTConfig(html.data);
      if (this.isAuthedUser()) this.parseTvMessages(html.data);
      else this.loadTvMessages();
      // Get url of base.js file
      console.warn(ytClient)
      let baseJsUrl = this.processBaseJSUrl(ytClient.PLAYER_JS_URL || ytClient.WEB_PLAYER_CONTEXT_CONFIGS?.WEB_PLAYER_CONTEXT_CONFIG_ID_EMBEDDED_PLAYER?.jsUrl || ytClient.WEB_PLAYER_CONTEXT_CONFIGS?.WEB_PLAYER_CONTEXT_CONFIG_ID_LIVING_ROOM_WATCH?.jsUrl);

      if (this.isAuthedUser()) {
        let ytTvConfig = await httpGetText({
          url: "https://www.youtube.com/tv_config?action_get_config=true&client=lb4&theme=cl",
          headers: {
            "device-memory": "16",
            ...this.authHeader(),
          },
        });
        ytTvConfig = JSON.parse(ytTvConfig.data.replace(/^[)\]}'\s]+/, ""));
        console.log(ytTvConfig)
        this.tvConfig = ytTvConfig;
        const livingRoomConfig = ytTvConfig.webPlayerContextConfig.WEB_PLAYER_CONTEXT_CONFIG_ID_LIVING_ROOM_WATCH;
        if (livingRoomConfig.jsUrl.indexOf("-tcl.js") > -1) {
          baseJsUrl = this.processBaseJSUrl(livingRoomConfig.jsUrl);
          this.isTcl = true;
        }
        else {
          // Use web base.js
          baseJsUrl = this.processBaseJSUrl(livingRoomConfig.jsUrl.replace(/tv-player-(?:ias|es6)\.vflset\/tv-player-(?:ias|es6)\.js/,"player-plasma-ias-phone-" + livingRoomConfig.hl + ".vflset/base.js"));
        }
      }
      this.saveBaseJSVersion(baseJsUrl);

      // Get base.js content
      const baseJsContent = await Http.get({
        url: baseJsUrl,
      }).catch((error) => error);

      this.initTimeStamp(baseJsContent);

      // TODO: cache nFunction, decipherFunction and refresh when base.js is updated (commit hash and "tcl" part)
      // Decipher function creation disabled - SABR doesn't require it
      await this.makeDecipherFunctionWithAst(baseJsContent, true);
      console.warn("Decipher function created");
      const parsedBaseJs = acorn.parse(baseJsContent.data, {ecmaVersion: 2020});
      await this.getNFunctionAst(baseJsContent, this.isTcl, parsedBaseJs);
      console.warn("N-function created");

      this.visitorData = ytClient.SBOX_SETTINGS?.VISITOR_DATA || ytClient?.EOM_VISITOR_DATA || ytClient?.INNERTUBE_CONTEXT.client?.visitorData || ytClient?.VISITOR_DATA;

      if (ytClient.INNERTUBE_CONTEXT) {
        this.key = ytClient.INNERTUBE_API_KEY;
        this.context = ytClient.INNERTUBE_CONTEXT;
        this.logged_in = ytClient.LOGGED_IN;

        if (this.recommendationsFix) {
          console.log("Applying patch for Emulators (recommendation page fix)");
          this.context.client.userAgent = constants.YT_API_VALUES.USER_AGENT;
        }
        this.context.client = constants.INNERTUBE_CLIENT(this.context.client);
        this.header = constants.INNERTUBE_HEADER(this.context.client);
      }
    } catch (err) {
      console.error(err);
      if (this.checkErrorCallback()) {
        if (html?.data) this.ErrorCallback(html.data, true);
        this.ErrorCallback(err, true);
      }
      await this.retryInit();
    }
  }

  async retryInit() {
    if (this.retry_count < 3) {
      this.retry_count += 1;
      if (this.checkErrorCallback())
        this.ErrorCallback(
          `retry count: ${this.retry_count}`,
          false,
          `An error occurred while trying to init the innertube API. Retrial number: ${this.retry_count}/${3}`
        );
      await delay(5000);
      await this.initAsync();
    } else if (this.checkErrorCallback()) {
      this.ErrorCallback(
        "Failed to retrieve Innertube session",
        true,
        "An error occurred while retrieving the innertube session. Check the Logs for more information."
      );
    }
  }

  static async createAsync(ErrorCallback) {
    const created = new Innertube(ErrorCallback);
    await created.initAsync();
    return created;
  }

  isAuthedUser() {
    return !!localStorage.getItem("vt_active_access_token");
  }

  //--- Helpers ---//

  authHeader() {
    return this.isAuthedUser()
      ? { "authorization": `Bearer ${localStorage.getItem("vt_active_access_token")}` }
      : {};
  }

  // Client used for channel and playlist pages
  channelClient() {
    return {
      ...constants.INNERTUBE_CLIENT_FOR_CHANNEL(this.context.client),
      clientFormFactor: "LARGE_FORM_FACTOR",
    };
  }

  // A request that rejected (caught into an Error) or came back with an error object.
  isHttpError(response) {
    return response instanceof Error || !!response?.error;
  }

  // Uniform result of an API call: { success, status_code, data | message }
  wrapResponse(response) {
    if (this.isHttpError(response) || response.data?.error) {
      return {
        success: false,
        status_code: response.status,
        message: response.message || response.data?.error?.message || response.data?.message,
      };
    }
    return {
      success: true,
      status_code: response.status,
      data: response.data,
    };
  }

  // /next as the mobile web client: description, comments, engagement panels
  mobileNextRequest(id, playlistID = null) {
    const client = this.context.client;
    return Http.post({
      url: `${constants.URLS.YT_BASE_API}/next?key=${this.key}`,
      data: {
        context: {
          client: {
            ...constants.INNERTUBE_VIDEO(client),
            clientName: constants.YT_API_VALUES.CLIENT_WEB_M,
            clientVersion: constants.YT_API_VALUES.VERSION_WEB,
            gl: client.gl,
            hl: client.hl,
            remoteHost: client.remoteHost,
          },
        },
        videoId: id,
        ...(playlistID ? { playlistId: playlistID } : {}),
      },
      headers: constants.INNERTUBE_HEADER(client, false),
    }).catch((error) => error);
  }

  async getPlaylistFirstVideoAsync(playlistId) {
    const response = await this.browseAsync("playlistPage", { browseId: `VL${playlistId}` });
    if (!response.success)
      throw new Error(`Could not open playlist: ${response.status_code} - ${response.message}`);
    const find = (node) => {
      if (!node || typeof node !== "object") return null;
      if (node.watchEndpoint?.videoId && node.watchEndpoint.playlistId === playlistId)
        return node.watchEndpoint.videoId;
      for (const key in node) {
        const found = find(node[key]);
        if (found) return found;
      }
      return null;
    };
    return find(response.data);
  }

  //--- API Calls ---//

  async browseAsync(action_type, args = {}) {
    const isAuthed = this.isAuthedUser();
    let headers = constants.INNERTUBE_HEADER(this.context.client, isAuthed);
    let data = {
      context: {
        client: isAuthed
          ? constants.INNERTUBE_CLIENT_TV(this.context.client)
          : constants.INNERTUBE_CLIENT(this.context.client),
      },
    };
    switch (action_type) {
      case "recommendations":
        args.browseId = isAuthed ? "default" : "FEwhat_to_watch";
        break;
      //   Trending was removed from the YT:
      //   https://support.google.com/youtube/thread/356702168/changes-to-discovering-trending-content-on-youtube
      // case "trending":
      //   args.browseId = "FEtrending";
      //   break;
      case "channel":
        if (!args?.browseId) {
          throw new ReferenceError("No browseId provided");
        }
      // falls through
      case "playlist":
      case "aboutChannelInfo":
        data = {
          context: {
            client: this.channelClient(),
            request: constants.INNERTUBE_REQUEST(),
          },
        };
        headers = constants.INNERTUBE_HEADER(this.context.client, false);
        break;
      default:
    }
    data = { ...data, ...args };

    // console.log(data);

    const response = await Http.post({
      url: `${constants.URLS.YT_BASE_API}/browse?key=${this.key}`,
      data: data,
      headers: headers,
    }).catch((error) => error);
    console.log(response);

    return this.wrapResponse(response);
  }

  async getContinuationsAsync(continuation, type, contextAdditional = {}) {
    let isAuthed = this.isAuthedUser();
    let data = {
      context: { ...contextAdditional },
      continuation: continuation,
    };
    const isMweb = contextAdditional.client?.clientName === "MWEB";
    if (isMweb) {
      data.context.client = {
        ...constants.INNERTUBE_VIDEO(this.context.client),
        clientName: contextAdditional.client.clientName,
        clientVersion: contextAdditional.client.clientVersion,
      };
    } else {
      data.context.client = isAuthed
        ? { ...constants.INNERTUBE_CLIENT_TV(this.context.client) }
        : { ...constants.INNERTUBE_CLIENT(this.context.client) };
    }
    let url;
    switch (type.toLowerCase()) {
      case "browse":
        url = `${constants.URLS.YT_BASE_API}/browse?key=${this.key}`;
        break;
      case "search":
        url = `${constants.URLS.YT_BASE_API}/search?key=${this.key}`;
        break;
      case "next":
        url = `${constants.URLS.YT_BASE_API}/next?key=${this.key}`;
        isAuthed = false; //TEMPORARY
        break;
      default:
        throw "Invalid type";
    }

    const response = await Http.post({
      url: url,
      data: data,
      headers: constants.INNERTUBE_HEADER(this.context.client, isAuthed),
    }).catch((error) => error);
    return this.wrapResponse(response);
  }

  commentClient(source) {
    const isAuthed = this.isAuthedUser();
    if (source === "tv") {
      return {
        client: constants.INNERTUBE_CLIENT_TV(this.context.client),
        headers: constants.INNERTUBE_HEADER(this.context.client, isAuthed),
      };
    }
    return {
      client: {
        ...constants.INNERTUBE_VIDEO(this.context.client),
        clientName: "MWEB",
        clientVersion: constants.YT_API_VALUES.VERSION_WEB,
      },
      headers: {
        ...constants.INNERTUBE_HEADER(this.context.client, false),
        ...this.authHeader(),
      },
    };
  }

  async getCommentsAsync(continuation, source, parentId = null) {
    const { client, headers } = this.commentClient(source);
    const response = this.wrapResponse(await Http.post({
      url: `${constants.URLS.YT_BASE_API}/next?key=${this.key}`,
      data: { context: { client }, continuation },
      headers,
    }).catch((error) => error));
    if (!response.success) {
      throw new Error(`Could not get comments: ${response.status_code} - ${response.message}`);
    }
    return parseCommentsPage(response.data, parentId);
  }

  async getCommentDetailAsync(detailToken, source, commentId) {
    const page = await this.getCommentsAsync(detailToken, source, commentId);
    return page.parent;
  }

  async performCommentActionAsync(action, source) {
    const { client, headers } = this.commentClient(source);
    const response = this.wrapResponse(await Http.post({
      url: `${constants.URLS.YT_BASE_API}/comment/perform_comment_action?key=${this.key}`,
      data: { context: { client }, actions: [action] },
      headers,
    }).catch((error) => error));
    if (!response.success || response.data?.actionResults?.some((result) => result.status === "STATUS_FAILED")) {
      throw new Error(`Comment action failed: ${response.status_code} - ${response.message || JSON.stringify(response.data?.actionResults)}`);
    }
    return response.data;
  }

  // rating: "like", "dislike" or "removelike" (back to neither)
  async rateVideoAsync(videoId, rating) {
    const response = this.wrapResponse(await Http.post({
      url: `${constants.URLS.YT_BASE_API}/like/${rating}?key=${this.key}`,
      data: {
        context: { client: constants.INNERTUBE_CLIENT_TV(this.context.client) },
        target: { videoId },
      },
      headers: constants.INNERTUBE_HEADER(this.context.client, true),
    }).catch((error) => error));
    if (!response.success) {
      throw new Error(`Could not rate video: ${response.status_code} - ${response.message}`);
    }
    return response.data;
  }

  canTranslateComments(source) {
    return source !== "tv" && this.isAuthedUser();
  }

  async translateCommentAsync(text, targetLanguage, source) {
    const cleanText = text.replace(/[^\p{L}\p{N}\p{P}\p{Z}]/gu, "");
    const { client, headers } = this.commentClient(source);
    const response = await Http.post({
      url: `${constants.URLS.YT_BASE_API}/comment/perform_comment_action?key=${this.key}`,
      data: {
        context: { client },
        action: encodeTranslateAction(cleanText, targetLanguage),
      },
      headers,
    }).catch((error) => error);
    const translated = this.wrapResponse(response).data?.frameworkUpdates?.entityBatchUpdate?.mutations
      ?.find((mutation) => mutation.payload?.commentEntityPayload?.translatedContent)
      ?.payload.commentEntityPayload.translatedContent.content;
    if (!translated) {
      throw new Error(`Could not translate comment: ${response?.status} - ${response?.message || response?.data?.error?.message}`);
    }
    return translated;
  }

  // Desktop web client
  webChatRequest(path, data) {
    const client = this.context.client;
    return Http.post({
      url: `${constants.URLS.YT_BASE_API}/${path}?key=${this.key}`,
      data: {
        context: {
          client: {
            hl: localStorage.getItem("language") || client.hl,
            gl: client.gl,
            visitorData: client.visitorData,
            clientName: clientConfigs.webApiVal.CLIENTNAME,
            clientVersion: clientConfigs.webApiVal.VERSION_WEB,
          },
        },
        ...data,
      },
      headers: {
        "content-type": "application/json",
        "user-agent": clientConfigs.webApiVal.USER_AGENT,
        "x-goog-visitor-id": client.visitorData || "",
      },
    }).catch((error) => error);
  }

  async getLiveChatAsync(id) {
    const response = this.wrapResponse(await this.webChatRequest("next", { videoId: id }));
    if (!response.success) {
      throw new Error(`Could not get live chat: ${response.status_code} - ${response.message}`);
    }
    return findLiveChat(response.data);
  }

  // The TV client gets no Top chat / Live chat switch
  async getLiveChatMessagesAsync(continuation) {
    const response = this.wrapResponse(await this.webChatRequest("live_chat/get_live_chat", { continuation }));
    if (!response.success) {
      throw new Error(`Could not get live chat messages: ${response.status_code} - ${response.message}`);
    }
    return parseLiveChatPage(response.data);
  }

  // The TV client is refused here
  async getLiveChatReplayAsync(continuation, offsetMs) {
    const response = this.wrapResponse(await this.webChatRequest("live_chat/get_live_chat_replay", {
      continuation,
      currentPlayerState: { playerOffsetMs: String(Math.floor(offsetMs)) },
    }));
    if (!response.success) {
      throw new Error(`Could not get chat replay: ${response.status_code} - ${response.message}`);
    }
    return parseLiveChatReplayPage(response.data);
  }

  async getCaptions(id) {
    const clientConfig = this.getYTConfig();
    const response = await Http.post({
      url: `${constants.URLS.YT_URL}/youtubei/v1/player?key=${this.key}&prettyPrint=false`,
      data: constants.WEB_CLIENT(clientConfig, id, this.signatureTimestamp),
      headers: {
        ...constants.CLIENT_HEADER(clientConfig),
        "user-agent": clientConfigs.webApiVal.USER_AGENT,
        "x-youtube-client-name": String(clientConfigs.webApiVal.CLIENT_ID),
        "x-youtube-client-version": clientConfigs.webApiVal.VERSION_WEB,
      },
    });
    return response.data;
  }

// Currently, VISION_OS and TVHTML5 are fully playable, WEB_EMBEDDED_PLAYER for fallback is good.
  async playerRequest(id, playlistID = null, reloadPlaybackContext = null) {
    let url = `${constants.URLS.YT_BASE_API}/player?key=${this.key}`;
    let clientConfig = this.getYTConfig();
    let clientName = this.isAuthedUser() ? "TVHTML5" : (!Capacitor.isNativePlatform() ? "VISION_OS" : "VISION_OS");
    let postData = {};
    let poToken;
    try {
      poToken = await getSessionPoToken(clientConfig.LIVING_ROOM_PO_TOKEN_ID, this.tvConfig);
    } catch (e) {
      console.error(e)
    }

    switch (clientName) {
      case "WEB_EMBEDDED_PLAYER": {
        const html = await httpGetText({
          url: constants.URLS.YT_EMBED + `${id}`,
          params: { hl: localStorage.getItem("language") || "en", html5: "1" },
          headers: {
            referer: "https://www.reddit.com/",
            "user-agent": clientConfigs.webEmbeddedApiVal.USER_AGENT,
          },
          useDevProxy: true,
        }).catch((error) => error);
        // The embed page config is used for this request only
        clientConfig = this.parseYTConfig(html.data);
        postData = {
          url: url,
          data: constants.WEB_EMBED_CLIENT(clientConfig, id, reloadPlaybackContext, this.signatureTimestamp),
          headers: constants.CLIENT_HEADER(clientConfig),
        }
        break;
      }
      case "VISION_OS":
        postData = {
          url: url,
          data: constants.VISION_OS_CLIENT(clientConfig, id, reloadPlaybackContext, this.signatureTimestamp),
          headers: {
            ...constants.CLIENT_HEADER(clientConfig),
            "user-agent": constants.VISION_OS_API_VALUES.USER_AGENT,
            "x-youtube-client-name": String(constants.VISION_OS_API_VALUES.CLIENT_ID),
            "x-youtube-client-version": constants.VISION_OS_API_VALUES.VERSION_WEB,
          },
        }
        break;
      case "TVHTML5":
        postData = {
          url: url,
          data: constants.TVHTML5_CLIENT(clientConfig, id, playlistID, reloadPlaybackContext, this.signatureTimestamp, poToken, clientConfig.LIVING_ROOM_PO_TOKEN_ID),
          headers: {
            ...constants.CLIENT_HEADER(clientConfig),
            "x-youtube-client-version": clientConfigs.tvApiVal.VERSION_WEB,
            "x-youtube-client-name": "7",
            ...this.authHeader(),

            "content-type": "application/json",
            "device-memory": "16",
            "x-goog-visitor-id": clientConfig.INNERTUBE_CONTEXT.client.visitorData,
          },
        }
        break;
    }
    this.sabrClient = postData.data?.context?.client || null;
    // console.warn(this.nfunction);
    return Http.post({
      ...postData
    }).catch((error) => error);
  }

  // /next of the watch page: the TV client for a signed-in user, the mobile web one otherwise
  nextRequest(id, playlistID = null, tvParams = null) {
    const isAuthed = this.isAuthedUser();
    if (!isAuthed) return this.mobileNextRequest(id, playlistID);
    return Http.post({
      url: `${constants.URLS.YT_BASE_API}/next?key=${this.key}`,
      data: {
        context: {
          client: constants.INNERTUBE_CLIENT_TV(this.context.client),
          user: { enableSafetyMode: false },
          request: { internalExperimentFlags: [], consistencyTokenJars: [] },
        },
        videoId: id,
        playlistId: playlistID || `RD${id}`,
        playlistIndex: 0,
        racyCheckOk: true,
        contentCheckOk: true,
        playbackContext: { lactMilliseconds: "-1" },
        autonavState: "STATE_NONE",
        ...(tvParams ? { params: tvParams } : {}),
      },
      headers: constants.INNERTUBE_HEADER(this.context.client, isAuthed),
    }).catch((error) => error);
  }

  // params: the filters and the sorting, protobuf in base64 as in the sp= of a search url
  async searchAsync(query, params = null) {
    const isAuthed = this.isAuthedUser();
    const client = isAuthed
      ? constants.INNERTUBE_CLIENT_TV(this.context.client)
      : constants.INNERTUBE_CLIENT(this.context.client);
    let data = { context: { ...this.context, client }, query: query, ...(params ? { params } : {}) };

    const response = await Http.post({
      url: `${constants.URLS.YT_BASE_API}/search?key=${this.key}`,
      data: data,
      headers: constants.INNERTUBE_HEADER(this.context.client, isAuthed),
    }).catch((error) => error);

    return this.wrapResponse(response);
  }

  async getEndPoint(url) {
    // console.warn("DATA" , data);
    const response = await Http.post({
      url: `${constants.URLS.YT_BASE_API}/browse?key=${this.key}`,
      data: {
        context: { client: this.channelClient() },
        browseId: url,
      },
      headers: constants.INNERTUBE_HEADER(this.context.client, false),
    }).catch((error) => error);

    return this.wrapResponse(response);
  }

  // WARNING: This is tracking the user's activity, but is required for recommendations to properly work
  async apiStats(params, url) {
    // console.warn(params);
    params = {
      ...params,
      ...{
        ver: 2,
        c: constants.clientConfigs.tvApiVal.CLIENTNAME,
        cbrver: constants.clientConfigs.tvApiVal.VERSION,
        cver: constants.clientConfigs.tvApiVal.VERSION,
      },
    };
    const queryParams = new URLSearchParams(params);
    const urlWithParams = url + "&" + queryParams.toString();

    await Http.post({
      url: urlWithParams,
      headers: constants.INNERTUBE_HEADER(this.context.client, this.isAuthedUser()),
    });
  }

  // Static methods

  static async getThumbnail(id, resolution) {
    return getThumbnailUtil(id, resolution);
  }

  // Simple Wrappers
  async getRecommendationsAsync(recommendationsType = "recommendations") {
    return await this.browseAsync(recommendationsType);
  }

  async getChannelAsync(url, tab="main") {
    const channelEndpoint = await this.getEndPoint(url);
    const tabs = channelEndpoint.data?.contents?.singleColumnBrowseResultsRenderer?.tabs;
    if (!channelEndpoint.success || !tabs?.[1]?.tabRenderer.endpoint?.browseEndpoint) {
      throw new ReferenceError("Cannot find channel");
    }
    const tabEndpoint = (index) => tabs[index].tabRenderer.endpoint?.browseEndpoint;

    switch (tab) {
      case "main":
      case "videos":
        return await this.browseAsync("channel", tabEndpoint(1));
      case "community":
        if (tabs.length <= 2) {
          // console.warn("Community null")
          return null;
        }
        return await this.browseAsync("channel", tabEndpoint(tabs.length - 2));
      case "aboutChannelInfo":
        return await this.browseAsync("channel", tabEndpoint(tabs.length - 2));
    }
  }

  extractRecommendations(responseNext) {
    const columnUI = responseNext?.contents?.singleColumnWatchNextResults?.results?.results;
    const isTVResponse = !!columnUI?.contents?.[0]?.itemSectionRenderer?.contents?.find(
      (c) => c.videoMetadataRenderer
    );
    if (isTVResponse) {
      const shelves = responseNext.contents.singleColumnWatchNextResults.pivot?.sectionListRenderer?.contents || [];
      const items = shelves
        .filter((s) => s.shelfRenderer?.content?.horizontalListRenderer)
        .flatMap((s) =>
          (s.shelfRenderer.content.horizontalListRenderer.items || [])
            .filter((i) => i.tileRenderer?.contentType === "TILE_CONTENT_TYPE_VIDEO")
            .map((i) => ({ tileRenderer: i.tileRenderer }))
        );
      return { contents: items.slice(1) };
    }
    return {
      contents: columnUI?.contents
        ?.filter((c) => c.itemSectionRenderer?.contents)
        ?.flatMap((c) =>
          c.itemSectionRenderer.contents.filter(
            (item) =>
              !item.videoMetadataCarouselViewModel &&
              !item.compactRadioRenderer
          )
        ),
    };
  }

  extractNextVideo(responseNext, isTVResponse, recommendations) {
    const textOf = (text) => text?.simpleText || text?.runs?.map((r) => r.text).join("") || "";
    const lastThumb = (thumbnail) => thumbnail?.thumbnails?.[thumbnail.thumbnails.length - 1]?.url || "";
    const durationOf = (overlays) => textOf(
      overlays?.find((o) => o.thumbnailOverlayTimeStatusRenderer)?.thumbnailOverlayTimeStatusRenderer?.text
    );
    const fromEndpoint = (watchEndpoint, info) => watchEndpoint?.videoId
      ? {
        videoId: watchEndpoint.videoId,
        playlistId: watchEndpoint.playlistId || null,
        params: watchEndpoint.params || null,
        title: textOf(info.title),
        channel: textOf(info.channel),
        duration: info.duration || "",
        thumbnail: lastThumb(info.thumbnail),
      }
      : null;

    if (isTVResponse) {
      const set = responseNext?.contents?.singleColumnWatchNextResults?.autoplay?.autoplay?.sets?.[0];
      const nextRenderer = set?.nextVideoRenderer;
      const item = nextRenderer?.maybeHistoryEndpointRenderer
        || nextRenderer?.autoplayEndpointRenderer
        || nextRenderer?.autoplayVideoWrapperRenderer?.primaryEndpointRenderer?.autoplayEndpointRenderer;
      const preview = item?.item?.previewButtonRenderer;
      const fromSet = fromEndpoint(item?.endpoint?.watchEndpoint, {
        title: preview?.title,
        channel: preview?.byline,
        thumbnail: preview?.thumbnail,
      });
      if (fromSet) {
        const tile = recommendations?.contents?.find(
          (i) => i.tileRenderer?.onSelectCommand?.watchEndpoint?.videoId === fromSet.videoId
        )?.tileRenderer;
        fromSet.duration = durationOf(tile?.header?.tileHeaderRenderer?.thumbnailOverlays);
        return fromSet;
      }
    }

    const playlistItems = responseNext?.contents?.singleColumnWatchNextResults?.playlist?.playlist?.contents;
    const playlistNext = responseNext?.contents?.singleColumnWatchNextResults?.autoplay?.autoplay?.sets?.[0]
      ?.autoplayVideo?.watchEndpoint;
    if (playlistItems && playlistNext) {
      const video = playlistItems.find(
        (i) => i.playlistPanelVideoRenderer?.videoId === playlistNext.videoId
      )?.playlistPanelVideoRenderer;
      return fromEndpoint(playlistNext, {
        title: video?.title,
        channel: video?.shortBylineText,
        duration: textOf(video?.lengthText),
        thumbnail: video?.thumbnail,
      });
    }

    for (const item of recommendations?.contents || []) {
      const video = item.videoWithContextRenderer || item.compactVideoRenderer;
      if (video?.videoId) {
        return fromEndpoint({ videoId: video.videoId }, {
          title: video.headline || video.title,
          channel: video.shortBylineText,
          duration: textOf(video.lengthText) || durationOf(video.thumbnailOverlays),
          thumbnail: video.thumbnail,
        });
      }
      const tile = item.tileRenderer;
      const next = fromEndpoint(tile?.onSelectCommand?.watchEndpoint, {
        title: tile?.metadata?.tileMetadataRenderer?.title,
        channel: tile?.metadata?.tileMetadataRenderer?.lines?.[0]?.lineRenderer?.items?.[0]?.lineItemRenderer?.text,
        duration: durationOf(tile?.header?.tileHeaderRenderer?.thumbnailOverlays),
        thumbnail: tile?.header?.tileHeaderRenderer?.thumbnail,
      });
      if (next) return next;
    }
    return null;
  }

  //--- Video info parts ---//

  buildPlayabilityError(failedRequest, playability, responseNext) {
    const response = failedRequest || {};
    const interstitial = playability?.errorScreen?.playerInterstitialRenderer?.content?.interstitialViewModel;
    const error = new Error(
      `Could not get information for video: ${
        response.status || playability?.status
      } - ${response.message || playability?.reason}`
    );
    error.playability = {
      status: playability?.status || null,
      code: playability?.errorCode || null,
      title: interstitial?.title?.content || playability?.reason || response.message || null,
      description: interstitial?.description?.content || interstitial?.errorCode?.content || null,
      buttonTitle: interstitial?.primaryButton?.buttonViewModel?.title || null,
      buttonUrl: interstitial?.primaryButton?.buttonViewModel?.onTap?.innertubeCommand?.urlEndpoint?.url || null,
      recommendations: null,
    };
    try {
      error.playability.recommendations = this.extractRecommendations(responseNext);
    } catch (e) {
      console.warn("Could not extract recommendations for unavailable video", e);
    }
    return error;
  }

  // Decodes the n param of the SABR url (TCL n-function takes the whole url, the web one only the n value)
  decodeSabrUrl(serverAbrStreamingUrl) {
    if (!serverAbrStreamingUrl) return null;
    const sabrN = new URLSearchParams(new URL(serverAbrStreamingUrl).search).get("n");
    if (!sabrN) return serverAbrStreamingUrl;
    try {
      const sabrNDecoded = this.nfunction(this.isTcl ? serverAbrStreamingUrl : sabrN);
      return serverAbrStreamingUrl.replace(/&n=[^&]*/, "&n=" + sabrNDecoded);
    } catch (e) {
      console.warn("[SABR] Failed to decode n param in serverAbrStreamingUrl", e);
      return serverAbrStreamingUrl;
    }
  }

  // Merges formats + adaptiveFormats and makes their urls playable (signature, n, cver, cpn)
  decipherFormats(streamingData) {
    const formats = streamingData?.formats
      ? streamingData.formats.concat(streamingData.adaptiveFormats)
      : streamingData?.adaptiveFormats;
    let isLive = false;

    formats?.forEach((source) => {
      if (source.isLive) {
        isLive = true;
      }
      if (source.signatureCipher) {
        const params = new URLSearchParams(source.signatureCipher);
        const s = params.get("s");
        if (s) {
          let decipheredValue;
          try {
            decipheredValue = this.decodeUrl(decodeURIComponent(s));
          } catch (e) {}
          source["url"] = (params.get("url") + "&sig=" + decipheredValue).replace(/&amp;/g, "&");
        }
      }

      const n = new URLSearchParams(source.url).get("n");
      let nValue = "";
      if (n !== null) {
        try {
          nValue = "&n=" + this.nfunction(n);
        } catch (e) {}
      }

      try {
        source["url"] = source["url"].replace(/&n=[^&]*/g, "");
        source["url"] = source["url"] + nValue;
        source["url"] = source["url"] + "&cver=" + constants.YT_API_VALUES.VERSION_WEB;
        source["url"] = source["url"] + "&cpn=" + getCpn();
      } catch (e) {
        console.error(e)
      }
    });

    return { formats, isLive };
  }

  // TV /next has no slimVideoMetadataSectionRenderer, so build the same shape from videoMetadataRenderer
  buildTvVideoMetadata(tvVidMeta, mobileNext) {
    const descHeader = mobileNext.engagementPanels
      ?.find((p) => p.engagementPanelSectionListRenderer?.panelIdentifier === "video-description-ep-identifier")
      ?.engagementPanelSectionListRenderer?.content?.structuredDescriptionContentRenderer?.items
      ?.find((i) => i.videoDescriptionHeaderRenderer)
      ?.videoDescriptionHeaderRenderer;
    // A scheduled live stream: the waiting viewers come as runs, the date has no accessibility label
    const tvViewCount = tvVidMeta.viewCount?.videoViewCountRenderer?.viewCount;
    const viewsText = descHeader?.views?.simpleText
      || tvViewCount?.simpleText
      || tvViewCount?.runs?.map((run) => run.text).join("")
      || "";
    const accessibilityLabel = tvVidMeta.dateText?.accessibility?.accessibilityData?.label || "";
    const dateText = accessibilityLabel || tvVidMeta.dateText?.simpleText || "";
    return {
      contents: [
        {
          slimVideoInformationRenderer: {
            title: { runs: [{ text: tvVidMeta.title?.runs?.[0]?.text || "" }] },
            collapsedSubtitle: {
              runs: [
                { text: viewsText },
                ...(dateText ? [{ text: " • " }, { text: dateText }] : []),
              ],
            },
            expandedSubtitle: { runs: [{ text: accessibilityLabel }] },
          },
        },
      ],
    };
  }

  buildMobileVideoMetadata(section) {
    const contents = section?.contents || [];
    const meta = contents.find((c) => c.videoMetadataViewModel)?.videoMetadataViewModel;
    if (!meta) return section;
    const subtitle = meta.videoSubtitle?.videoSubtitleViewModel;
    const viewsText = subtitle?.viewCount?.content || "";
    const dateText = subtitle?.dateA11yLabel || subtitle?.date?.content || "";
    return {
      contents: [
        {
          slimVideoInformationRenderer: {
            title: { runs: [{ text: meta.title?.content || "" }] },
            collapsedSubtitle: {
              runs: [
                { text: viewsText },
                ...(dateText ? [{ text: " • " }, { text: dateText }] : []),
              ],
            },
            expandedSubtitle: { runs: [{ text: dateText }] },
          },
        },
        ...contents,
      ],
    };
  }

  findSlimTitle(vidMetadata) {
    let title;
    vidMetadata?.contents?.forEach((content) => {
      const text = content?.slimVideoInformationRenderer?.title.runs[0].text;
      if (text !== undefined) { title = text; }
    });
    return title;
  }

  // Likes from the TV transport controls
  extractTvLikes(responseNext) {
    const metadata = {};
    // The like button of the video wherever it is (not the one of the RD playlist)
    const likeButtons = [];
    const collect = (node) => {
      if (!node || typeof node !== "object") return;
      if (node.likeButtonRenderer) likeButtons.push(node.likeButtonRenderer);
      Object.values(node).forEach(collect);
    };
    collect(responseNext.transportControls);
    collect(responseNext.contents);
    const likeBtn = likeButtons.find((button) => button.target?.videoId);
    const videoId = likeBtn?.target?.videoId;

    if (likeBtn?.likeCount !== undefined) {
      metadata.likes = likeBtn.likeCount.toLocaleString();
      // Which of the texts holds the count depends on the rating of the user; the others say "Like"
      metadata.likesShort = [likeBtn.likeCountText, likeBtn.likeCountWithLikeText, likeBtn.likeCountWithUnlikeText]
        .map((text) => text?.simpleText)
        .find((text) => /\d/.test(text || "")) || metadata.likes;
    }

    // LIKE, DISLIKE or INDIFFERENT: the rating of the signed-in user. The entity first: its key
    // is the one of the button or a protobuf in base64 with the video id in it
    const keyHasVideo = (key) => {
      if (!key || !videoId) return false;
      try {
        return atob(decodeURIComponent(key).replace(/-/g, "+").replace(/_/g, "/")).includes(videoId);
      } catch {
        return false;
      }
    };
    const entity = (responseNext.frameworkUpdates?.entityBatchUpdate?.mutations || [])
      .map((mutation) => mutation.payload?.likeStatusEntity)
      .filter(Boolean)
      .find((entity) => (likeBtn?.likeStatusEntityKey && entity.key === likeBtn.likeStatusEntityKey) || keyHasVideo(entity.key));
    const likeStatus = entity?.likeStatus || likeBtn?.likeStatus;
    if (likeStatus) metadata.likeStatus = likeStatus;
    if (likeBtn) metadata.likesAllowed = likeBtn.likesAllowed !== false;
    return metadata;
  }

  // Likes from the mobile action bar
  extractMobileLikes(vidMetadata) {
    const metadata = {};
    vidMetadata?.contents?.forEach((content) => {
      const likeButton = content?.slimVideoActionBarRenderer?.buttons[0].slimMetadataButtonRenderer.button.segmentedLikeDislikeButtonViewModel.likeButtonViewModel.likeButtonViewModel
        || content?.compactifyVideoActionBarViewModel?.buttons?.[0]?.buttonViewModel?.likeButtonViewModel;
      const likesText = likeButton?.toggleButtonViewModel?.toggleButtonViewModel?.defaultButtonViewModel?.buttonViewModel?.accessibilityText;
      const likesCount = parseInt(likesText?.replaceAll(/\D+/gm, ""));
      if (!isNaN(likesCount)) metadata.likes = likesCount.toLocaleString();
    });
    return metadata;
  }

  extractChannelInfo(isTVResponse, tvOwner, vidMetadata) {
    if (isTVResponse) {
      return {
        channelName: tvOwner?.title?.simpleText || tvOwner?.title?.runs.map(r => r.text).join('') || "",
        channelSubs: tvOwner?.subscriberCountText?.simpleText || "",
        channelUrl: tvOwner?.navigationEndpoint?.browseEndpoint?.browseId || "",
        channelImg: tvOwner?.thumbnail?.thumbnails?.[0]?.url || "",
      };
    }
    const ownerData = vidMetadata?.contents?.find((content) => content.slimOwnerRenderer)?.slimOwnerRenderer;
    if (ownerData) {
      return {
        channelName: ownerData.title?.runs?.[0]?.text || "",
        channelSubs: ownerData.collapsedSubtitle?.runs?.[0]?.text || "",
        channelUrl: rendererUtils.getNavigationEndpoints(ownerData.navigationEndpoint),
        channelImg: ownerData.thumbnail?.thumbnails?.[0]?.url || "",
      };
    }
    const channelBar = vidMetadata?.contents
      ?.find((content) => content.compactifyVideoActionBarViewModel)
      ?.compactifyVideoActionBarViewModel.channelBar?.compactChannelBarViewModel
      ?.channelBarHeader?.channelBarHeaderViewModel;
    return {
      channelName: channelBar?.title || "",
      channelSubs: channelBar?.titleAccessibilityText?.replace(channelBar.title, "").trim() || channelBar?.subtitle || "",
      channelUrl: rendererUtils.getNavigationEndpoints(channelBar?.onTap?.innertubeCommand),
      channelImg: channelBar?.avatar?.avatarViewModel?.image?.sources?.[0]?.url || "",
    };
  }

  // Badges of the mobile watch page subtitle, next to the channel name. Until the mobile web
  // /next of a signed-in user comes, the same badges from the TV videoMetadataRenderer
  extractSubtitleBadges(mobileNext, tvVidMeta = null) {
    const section = mobileNext.contents?.singleColumnWatchNextResults?.results?.results?.contents
      ?.find((content) => content.slimVideoMetadataSectionRenderer)?.slimVideoMetadataSectionRenderer;
    const subtitle = section?.contents
      ?.find((content) => content.videoMetadataViewModel)
      ?.videoMetadataViewModel.videoSubtitle?.videoSubtitleViewModel;
    const badges = (subtitle?.badges || [])
      .map((badge) => badge.badgeViewModel)
      .filter((badge) => badge?.badgeText)
      .map((badge) => ({
        text: badge.badgeText,
        label: badge.rendererContext?.accessibilityContext?.label || badge.badgeText,
      }));
    if (badges.length || !tvVidMeta) return badges;
    return (tvVidMeta.badges || [])
      .map((badge) => badge.metadataBadgeRenderer)
      .filter((badge) => badge?.label)
      .map((badge) => ({
        text: badge.label,
        label: badge.accessibilityData?.label || badge.label,
      }));
  }

  extractCollaborators(responseNext, mobileNext) {
    const panels = [...(responseNext.engagementPanels || []), ...(mobileNext.engagementPanels || [])]
      .map((p) => p.engagementPanelSectionListRenderer);
    const list = panels.find((p) => p?.identifier?.tag === "channel-actions-panel")
      ?.content?.itemSectionRenderer?.contents || [];
    return list
      .map((c) => c.compactLinkRenderer)
      .filter(Boolean)
      .map((link) => {
        const panelTag = link.navigationEndpoint?.showEngagementPanelEndpoint?.identifier?.tag || "";
        const channelId = panelTag.replace("channel-actions-panel-", "");
        return {
          name: link.title?.simpleText || "",
          img: link.thumbnail?.thumbnails?.[1]?.url || link.thumbnail?.thumbnails?.[0]?.url || "",
          channelUrl: channelId,
        };
      });
  }

  findEngagementPanel(responseNext, panelIdentifier) {
    return responseNext.engagementPanels
      ?.find((panel) => panel.engagementPanelSectionListRenderer?.panelIdentifier === panelIdentifier)
      ?.engagementPanelSectionListRenderer;
  }

  extractDescription(responseNext) {
    const descItems = this.findEngagementPanel(responseNext, "video-description-ep-identifier")
      ?.content?.structuredDescriptionContentRenderer?.items || [];
    return descItems.find(
      (item) => item?.expandableVideoDescriptionBodyRenderer
    )?.expandableVideoDescriptionBodyRenderer || null;
  }

  extractCommentContinuation(responseNext) {
    return this.findEngagementPanel(responseNext, "engagement-panel-comments-section")
      ?.content?.sectionListRenderer?.contents
      ?.find((content) => content.itemSectionRenderer)
      ?.itemSectionRenderer?.contents
      ?.find((content) => content.continuationItemRenderer)
      ?.continuationItemRenderer?.continuationEndpoint?.continuationCommand?.token || null;
  }

  // /next and /player go out together. onPage gets what the page under the player
  // shows (from /next) as soon as it is there, the result adds the playback (/player).
  async VidInfoAsync(id, playlistID = null, tvParams = null, reloadPlaybackContext = null, onPage = null) {
    const nextRequest = this.nextRequest(id, playlistID, tvParams);
    // The signed-in TV /next has the description as plain text. The mobile web one,
    // with its links, completes the page when it comes and holds nothing back
    const mobileNextRequest = this.isAuthedUser() ? this.mobileNextRequest(id) : null;
    const playerRequest = this.playerRequest(id, playlistID, reloadPlaybackContext);

    const responseNext = await nextRequest;
    const nextFailed = this.isHttpError(responseNext);
    let page = nextFailed ? null : { id, ...this.parseVidPage(responseNext.data) };
    if (page) {
      onPage?.(page);
      mobileNextRequest?.then((mobileNext) => {
        if (this.isHttpError(mobileNext)) return;
        page = { id, ...this.parseVidPage(responseNext.data, mobileNext.data) };
        onPage?.(page);
      });
    }

    const response = await playerRequest;
    const playerFailed = this.isHttpError(response);
    const playability = playerFailed ? null : response.data?.playabilityStatus;
    if (playerFailed || nextFailed || ["ERROR", "LOGIN_REQUIRED", "UNPLAYABLE", undefined].includes(playability?.status)) {
      throw this.buildPlayabilityError(
        playerFailed ? response : nextFailed ? responseNext : null,
        playability,
        responseNext?.data
      );
    }

    const video = this.withPlayback(page, response.data);
    if (playability.status === "LIVE_STREAM_OFFLINE") video.upcoming = this.parseUpcoming(playability);
    return video;
  }

  // A scheduled live stream
  parseUpcoming(playability) {
    const liveStreamability = playability.liveStreamability?.liveStreamabilityRenderer;
    const slate = liveStreamability?.offlineSlate?.liveStreamOfflineSlateRenderer;
    return {
      startTime: Number(slate?.scheduledStartTime) * 1000 || null,
      subtitle: slate?.subtitleText?.simpleText
        || slate?.subtitleText?.runs?.map((run) => run.text).join("")
        || playability.reason
        || "",
      pollDelayMs: Number(liveStreamability?.pollDelayMs) || 15000,
    };
  }

  async getUpcomingState(id) {
    const response = await this.playerRequest(id);
    if (this.isHttpError(response)) return null;
    const playability = response.data?.playabilityStatus;
    return {
      status: playability?.status,
      upcoming: playability?.status === "LIVE_STREAM_OFFLINE" ? this.parseUpcoming(playability) : null,
    };
  }

  // Everything of the watch page that comes from /next. mobileNext: the mobile web
  // /next next to the signed-in TV one
  parseVidPage(responseNext, mobileNext = responseNext) {
    const columnUI = responseNext.contents.singleColumnWatchNextResults.results.results;

    // TV response uses videoMetadataRenderer directly inside itemSectionRenderer
    const tvVidMeta = columnUI.contents[0]?.itemSectionRenderer?.contents?.find(
      (c) => c.videoMetadataRenderer
    )?.videoMetadataRenderer;
    const isTVResponse = !!tvVidMeta;

    const vidMetadata = isTVResponse
      ? this.buildTvVideoMetadata(tvVidMeta, mobileNext)
      : this.buildMobileVideoMetadata(columnUI.contents.find(
        (content) => content.slimVideoMetadataSectionRenderer
      )?.slimVideoMetadataSectionRenderer);

    const tvPivotSectionList = responseNext.contents?.singleColumnWatchNextResults?.pivot?.sectionListRenderer;
    const recommendations = this.extractRecommendations(responseNext);

    const tvOwner = isTVResponse ? tvVidMeta.owner?.videoOwnerRenderer : null;

    const collaborators = this.extractCollaborators(responseNext, mobileNext);
    const tvCommentsToken = isTVResponse ? tvCommentsContinuation(responseNext) : null;

    return {
      title: isTVResponse
        ? (tvVidMeta.title?.runs?.[0]?.text || "")
        : this.findSlimTitle(vidMetadata),
      ...this.extractChannelInfo(isTVResponse, tvOwner, vidMetadata),
      subtitleBadges: this.extractSubtitleBadges(mobileNext, tvVidMeta),
      collaborators: collaborators.length > 1 ? collaborators : [],
      nextVideo: this.extractNextVideo(responseNext, isTVResponse, recommendations),
      // The TV view count replaces the /player one
      tvViewCount: isTVResponse
        ? tvVidMeta.viewCount?.videoViewCountRenderer?.viewCount?.simpleText
          || tvVidMeta.viewCount?.videoViewCountRenderer?.viewCount?.runs?.map((run) => run.text).join("")
          || null
        : null,
      isTVResponse,
      metadata: {
        contents: vidMetadata?.contents || [],
        ...(isTVResponse ? this.extractTvLikes(responseNext) : this.extractMobileLikes(vidMetadata)),
      },
      renderedData: {
        description: this.extractDescription(mobileNext),
        recommendations: recommendations,
        recommendationsContinuation: isTVResponse
          ? (tvPivotSectionList?.continuations?.[0]?.nextContinuationData?.continuation || null)
          : (recommendations?.contents?.[recommendations.contents.length - 1]
            ?.continuationItemRenderer?.continuationEndpoint?.continuationCommand?.token || null),
      },
      engagementPanels: mobileNext.engagementPanels || [],
      commentData: parseCommentsHeader(isTVResponse ? responseNext : null, mobileNext, columnUI),
      commentContinuation: tvCommentsToken || this.extractCommentContinuation(mobileNext),
      commentSource: tvCommentsToken ? "tv" : "mweb",
      liveChat: findLiveChat(responseNext) || findLiveChat(mobileNext),
    };
  }

  // The page from /next completed with the playback from /player
  withPlayback(page, responseInfo) {
    const details = responseInfo.videoDetails;
    const streamingData = responseInfo.streamingData;

    const captions = responseInfo.captions?.playerCaptionsTracklistRenderer?.captionTracks;
    captions?.unshift({
      baseUrl: null,
      name: {
        runs: [{ text: "Disable captions" }],
      },
    });

    const { formats: resolutions, isLive } = this.decipherFormats(streamingData);

    return {
      ...page,
      id: details.videoId,
      title: details.title || page.title,
      isLive: details.isLiveContent,
      isLiveDvrEnabled: details.isLiveDvrEnabled,
      isLiveNow: !!details.isLive,
      captions: captions,
      endscreen: responseInfo.endscreen,
      storyboards: responseInfo.storyboards?.playerStoryboardSpecRenderer?.spec || null,
      availableResolutions: resolutions,
      availableResolutionsAdaptive: resolutions,
      // hls: streamingData?.hlsManifestUrl || null,
      // dash: streamingData?.dashManifestUrl || null,
      metadata: {
        ustreamerConfig: responseInfo?.playerConfig?.mediaCommonConfig?.mediaUstreamerRequestConfig?.videoPlaybackUstreamerConfig || null,
        serverAbrStreamingUrl: this.decodeSabrUrl(streamingData?.serverAbrStreamingUrl || null),
        publishDate: responseInfo?.microformat?.playerMicroformatRenderer?.publishDate,
        description: details.shortDescription,
        thumbnails: details.thumbnail?.thumbnails,
        isPrivate: details.isPrivate,
        viewCount: page.isTVResponse
          ? (page.tvViewCount || details.viewCount) + " · "
          : details.viewCount,
        lengthSeconds: details.lengthSeconds,
        isLive: isLive,
        ...page.metadata,
      },
      playbackTracking: responseInfo.playbackTracking,
    };
  }

  async getSearchAsync(query, params = null) {
    const search = await this.searchAsync(query, params);
    if (search.success == false)
      throw new Error(
        `Could not get search results: ${search.status_code} - ${search.message}`
      );
    console.log(search.data);
    return search.data;
  }

  async makeDecipherFunctionWithAst(baseJs, isTcl) {
    if (isTcl) {
      return null;
    }
    // let decipherFunctionRegex = /;[A-z0-9$]+\.set\("alr","yes"\);[A-z0-9$]+&&\([A-z0-9$]+=([A-z0-9$]+)\(([0-9]+).*decodeURIComponent\([A-z0-9]+\)\),/gm;
    let parsedBaseJs = acorn.parse(baseJs.data, {ecmaVersion: 2020})
    let decipherFunctionRegex = /;[A-z0-9$]+\.set\("alr","yes"\);.*?([A-z0-9$]+)\(([0-9]+),([0-9]+),([A-z0-9$]+\(.*?([A-z0-9$]+)\))\),/gm;
    let decipherFunction = decipherFunctionRegex.exec(baseJs.data);

    let decipherFunctionSecondArg = decipherFunction[3];
    let decipherFunctionLastArgOfThirdPart = decipherFunction[5];
    let decipherFunctionThirdPart = decipherFunction[4].replaceAll(decipherFunctionLastArgOfThirdPart, "sigValue");

    let decipherFunctionFirstArg = decipherFunction[2];
    let decipherFunctionName = decipherFunction[1];

    // console.warn("decipherFunction", decipherFunction);
    // console.warn("decipherFunctionSecondArg", decipherFunctionSecondArg);
    // console.warn("decipherFunctionThirdPart", decipherFunctionThirdPart);
    // console.warn("decipherFunctionFirstArg", decipherFunctionFirstArg);
    // console.warn("decipherFunctionName", decipherFunctionName);
    let globalArray = findGlobalArray(parsedBaseJs);

    let startFunc = findDecipherFunction(parsedBaseJs, decipherFunctionName)
    // console.warn("startFunc", startFunc);
    let {r, url, gph, gphProtoMethods} = this.generateResultString(globalArray, startFunc, decipherFunctionName, baseJs, parsedBaseJs, isTcl);

    let prePart = "let newObjectWithUrlObject = new " + gph + "('"+url + "', true); \n";
    // "\n newObjectWithUrlObject['set']('n', nValue);\n";
    let finalPart =
      r +
      gphProtoMethods +
      "\nvar decodeUrl=function(sigValue) { " + prePart + " return " + decipherFunctionName + "(" + decipherFunctionFirstArg + "," + decipherFunctionSecondArg + "," + decipherFunctionThirdPart + "); };" +
      "\nreturn decodeUrl;";
    // const finalPart =
    //   "var g = {};\n var " + globalArray.globalArrayName + "=" + JSON.stringify(globalArray.globalArrayData)+ "; var decodeUrl=function(nValue) { return " + decipherFunctionName + "(" + decipherFunctionFirstArg + "," + decipherFunctionSecondArg + ", nValue); };" + generate(startFunc) + "; \n" + additionalCode + "\nreturn decodeUrl;";
    //console.warn(finalPart);
    let decodeUrlFunction = new Function(finalPart);
    this.decodeUrl = decodeUrlFunction();
    // localStorage.setItem("decodeUrl", finalPart);
  }


  async getNFunctionAst(baseJs, isTcl, parsedBaseJs = acorn.parse(baseJs.data, {ecmaVersion: 2020})) {
  // TEMP caching
  //   if (localStorage.getItem("nFunctionAst")) {
  //     let nFunction = new Function(localStorage.getItem("nFunctionAst"));
  //     this.nfunction = nFunction();
  //     return this.nfunction;
  //   }
    let site = findNFunctionCallSite(parsedBaseJs, isTcl);

    let funcArgs = site.funcArgs;
    let funcName = site.funcName;

    let globalArray = findGlobalArray(parsedBaseJs);
    let startFunc = findMethodByName(parsedBaseJs, funcName);

    let {r, url, gph, gphProtoMethods} = this.generateResultString(globalArray, startFunc, funcName, baseJs, parsedBaseJs, isTcl);

    let prePart = "let newObjectWithUrlObject = new " + gph + (url ? `("${url}", true)` : "(nValue, true)") + "; \n" + "\n" +
      // "\n newObjectWithUrlObject['set']('n', nValue); newObjectWithUrlObject['set']('scheme', 'https');\n";
      "";

    if (!isTcl) {
      prePart += "newObjectWithUrlObject['set']('n', nValue);\n \n";
    }
    let finalPart =
      r +
      gphProtoMethods;
    if (isTcl) {
      finalPart +=
        "\nvar nFunction=function(nValue) { " + prePart + "; " + funcName + "(" + funcArgs + ", newObjectWithUrlObject); return newObjectWithUrlObject['get']('n') };" +
        "\nreturn nFunction;";
    }
    else {
      finalPart += "\nvar nFunction=function(nValue) { " + prePart + " return /&n=([A-z0-9-]+)/.exec(" + funcName + "(" + funcArgs + ", newObjectWithUrlObject))[1]; };" +
        "\nreturn nFunction;";
    }

    // finalPart = finalPart.replaceAll(/throw .*;/g, "1===1");
    finalPart = dedupeDeclarations(finalPart);
    //console.warn(finalPart)
    let nFunction = new Function(finalPart);
    this.nfunction = nFunction();
    try {
    // TEMP caching
      localStorage.setItem("nFunctionAst", finalPart);
    }
    catch (e) {
      console.error(e)
    }
    return this.nfunction;
  }


  generateResultString(globalArray, startFunc, entryName, baseJs, parsedBaseJs, isTcl) {
    let url = isTcl ? null : "https://youtube.com/watch?v=abcd123-";

    const ctorSite = findUrlBuilderCtorSite(parsedBaseJs, isTcl);
    const gph = ctorSite.ctorName;

    // Explicitly include the constructor definition
    const ctorNode = findMethodByName(parsedBaseJs, gph);
    const ctorCode = ctorNode
      ? ensureVarDeclaration(ctorNode, generate(ctorNode).replace("};;", "};").replace("};\n;", "};\n"))
      : "";

    const protoMethodsCode = collectPrototypeMethods(
      parsedBaseJs,
      gph,
      globalArray.globalArrayData,
      globalArray.globalArrayName
    ).map(n => {
      const rawCode = generate(n).replace("};;", "};").replace("};\n;", "};\n");
      return ensureVarDeclaration(n, rawCode);
    }).join("\n");

    // Shared call so deps common to both entry points are emitted once.
    const mergedDeps = collectDependencies(
      [generate(startFunc), ctorCode + "\n" + protoMethodsCode],
      [entryName, gph],
      parsedBaseJs
    );

    let r = "var g = {}; \n var " + globalArray.globalArrayName + "=" + JSON.stringify(globalArray.globalArrayData) + ";\n" + generate(startFunc) + "\n" + mergedDeps + "\n";
    let gphProtoMethods = ctorCode + "\n" + protoMethodsCode;
    return {r, url, gph, gphProtoMethods};
  }
}

export default Innertube;
