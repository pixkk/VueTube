//⚠️🚧 WARNING: THIS FILE IS IN MAINTENANCE MODE 🚧⚠️
// NEW FEATURES FROM THIS FILE WILL BE TRASFERRED TO INNERTUBE.JS - A SEPARATE LIBRARY
// New library: https://github.com/pixkk/Vuetube-Extractor (currently is not active)

// Code specific to working with the innertube API
// https://www.youtube.com/youtubei/v1

import {Capacitor, CapacitorHttp as Http} from "@capacitor/core";
import {delay, getBetweenStrings, getCpn, getThumbnailUtil, httpGetText} from "./utils";
import rendererUtils from "./renderers";
import constants, {clientConfigs} from "./constants";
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
    this.getPot = "";
    this.ytConfig = null;
    this.pot = "";
    this.isTcl = false;
    this.tvConfig = null;
    this.secretArrayName = "";
    this.recommendationsFix = !(JSON.parse(localStorage.getItem("recommendationsFix")) === false);
  }

  checkErrorCallback() {
    return typeof this.ErrorCallback === "function";
  }

  async initTimeStamp(baseJs) {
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
    baseJSUrl = baseJSUrl.replaceAll("-es6-", "-ias-")
    return baseJSUrl;
  }
  /**
   * @returns {YTClient}
   */
  processYTConfig(html) {
    this.ytConfig = JSON.parse(
      "{" + getBetweenStrings(html, "ytcfg.set({", ");")
    );
    return this.ytConfig;
  }
  /**
   * @returns {YTClient}
   */
  getYTConfig() {
    return this.ytConfig;
  }

  async initAsync() {
    const html = await httpGetText({
      url: this.isAuthedUser() ? "https://www.youtube.com/tv" : constants.URLS.YT_URL,
      params: { hl: localStorage.getItem("language") || "en", },
      headers: {
        ...(this.isAuthedUser()
          ? { "authorization": `Bearer ${localStorage.getItem("vt_active_access_token")}` }
          : {}),
        "user-agent": clientConfigs.tvApiVal.USER_AGENT,
      },
      useDevProxy: true,
    }).catch((error) => error);

    try {
      if (html instanceof Error && this.checkErrorCallback)
        this.ErrorCallback(html.message, true);

      try {
        const ytClient = this.processYTConfig(html.data);
        // Get url of base.js file
        console.warn(ytClient)
        let baseJsUrl = this.processBaseJSUrl(ytClient.PLAYER_JS_URL || ytClient.WEB_PLAYER_CONTEXT_CONFIGS?.WEB_PLAYER_CONTEXT_CONFIG_ID_EMBEDDED_PLAYER?.jsUrl || ytClient.WEB_PLAYER_CONTEXT_CONFIGS?.WEB_PLAYER_CONTEXT_CONFIG_ID_LIVING_ROOM_WATCH?.jsUrl);
        // baseJsUrl = "https://www.youtube.com/s/player/b7457b7c/tv-player-ias-tcl.vflset/tv-player-ias-tcl.js";

        if (this.isAuthedUser()) {
          let ytTvConfig = await httpGetText({
            url: "https://www.youtube.com/tv_config?action_get_config=true&client=lb4&theme=cl",
            headers: {
              "device-memory": "16",
              ...(this.isAuthedUser()
                ? { "authorization": `Bearer ${localStorage.getItem("vt_active_access_token")}` }
                : {}),
            },
          });
          ytTvConfig = JSON.parse(ytTvConfig.data.replace(/^[)\]}'\s]+/, ""));
          console.log(ytTvConfig)
          this.tvConfig = ytTvConfig;
          if (ytTvConfig.webPlayerContextConfig.WEB_PLAYER_CONTEXT_CONFIG_ID_LIVING_ROOM_WATCH.jsUrl.indexOf("-tcl.js") > -1) {
            baseJsUrl = this.processBaseJSUrl(ytTvConfig.webPlayerContextConfig.WEB_PLAYER_CONTEXT_CONFIG_ID_LIVING_ROOM_WATCH.jsUrl);
            this.isTcl = true;
          }
          else {
            // Use web base.js
            baseJsUrl = this.processBaseJSUrl(ytTvConfig.webPlayerContextConfig.WEB_PLAYER_CONTEXT_CONFIG_ID_LIVING_ROOM_WATCH.jsUrl.replace("tv-player-ias.vflset/tv-player-ias.js", "player-plasma-ias-phone-"+ ytTvConfig.webPlayerContextConfig.WEB_PLAYER_CONTEXT_CONFIG_ID_LIVING_ROOM_WATCH.hl + ".vflset/base.js"));
          }
        }
        this.saveBaseJSVersion(baseJsUrl);

        // Get base.js content
        const baseJsContent = await Http.get({
          url: baseJsUrl,
        }).catch((error) => error);

        await this.initTimeStamp(baseJsContent);
        // if (lastBaseJSVersion !== this.getBaseJSVersion() || (localStorage.getItem("nFunctionAst") === "undefined" || localStorage.getItem("nFunctionAst") === undefined || localStorage.getItem("nFunctionAst") === null)) {

        // TODO: cache nFunction, decipherFunction and refresh when base.js is updated (commit hash and "tcl" part)
        if (true) {
          // Decipher function creation disabled - SABR doesn't require it
          await this.makeDecipherFunctionWithAst(baseJsContent, true);
          console.warn("Decipher function created");
          await this.getNFunctionAst(baseJsContent, this.isTcl);
          console.warn("N-function created");
        }
        else {
          // this.nfunction = new Function(localStorage.getItem("nFunctionAst"))();
          // this.decodeUrl = new Function(localStorage.getItem("decodeUrl"))();
        }
        // console.warn(this.nfunction)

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
        if (this.checkErrorCallback) {
          this.ErrorCallback(html.data, true);
          this.ErrorCallback(err, true);
        }
        if (this.retry_count < 3) {
          this.retry_count += 1;
          if (this.checkErrorCallback)
            this.ErrorCallback(
              `retry count: ${this.retry_count}`,
              false,
              `An error occurred while trying to init the innertube API. Retrial number: ${this.retry_count}/10`
            );
          await delay(5000);
          await this.initAsync();
        } else {
          if (this.checkErrorCallback)
            this.ErrorCallback(
              "Failed to retrieve Innertube session",
              true,
              "An error occurred while retrieving the innertube session. Check the Logs for more information."
            );
        }
      }
    } catch (error) {
      this.ErrorCallback(error, true);
      console.error(error);
    }
  }

  static async createAsync(ErrorCallback) {
    const created = new Innertube(ErrorCallback);
    await created.initAsync();
    return created;
  }

  isAuthedUser() {
    return !!localStorage.getItem("vt_active_access_token") || false;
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
        args.browseId = "FEwhat_to_watch";
        if (isAuthed) {
          args.browseId = "default"
        }
        else {
          // headers = constants.
        }
        break;
      //   Trending was removed from the YT:
      //   https://support.google.com/youtube/thread/356702168/changes-to-discovering-trending-content-on-youtube
      // case "trending":
      //   args.browseId = "FEtrending";
      //   break;
      case "playlist":
      case "aboutChannelInfo":
        data = {
          context: {
            client: constants.INNERTUBE_CLIENT_FOR_CHANNEL(this.context.client),
          },
        };
        data.context.client = {
          ...data.context.client,
          clientFormFactor: "LARGE_FORM_FACTOR",
        };
        data.context = {
          ...data.context,
          request: constants.INNERTUBE_REQUEST(),
        };
        headers = constants.INNERTUBE_HEADER(this.context.client, false);
        break;
      case "channel":
        data = {
          context: {
            client: constants.INNERTUBE_CLIENT_FOR_CHANNEL(this.context.client),
          },
        };
        data.context.client = {
          ...data.context.client,
          clientFormFactor: "LARGE_FORM_FACTOR",
        };
        data.context = {
          ...data.context,
          request: constants.INNERTUBE_REQUEST(),
        };
        headers = constants.INNERTUBE_HEADER(this.context.client, false);
        if (args && args.browseId) {
          break;
        } else {
          throw new ReferenceError("No browseId provided");
        }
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

    if (response instanceof Error || response.data.error)
      return {
        success: false,
        status_code: response.status,
        message: response.data.message,
      };

    return {
      success: true,
      status_code: response.status,
      data: response.data,
    };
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
    if (response instanceof Error) {
      return {
        success: false,
        status_code: response.status,
        message: response.message,
      };
    }
    return {
      success: true,
      status_code: response.status,
      data: response.data,
    };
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
    let oldYTConfig = clientConfig;
    let clientName = this.isAuthedUser() ? "TVHTML5" : (!Capacitor.isNativePlatform() ? "VISION_OS" : "WEB_EMBEDDED_PLAYER");
    let postData = {};
    let poToken;
    try {
      poToken = await getSessionPoToken(clientConfig.LIVING_ROOM_PO_TOKEN_ID, this.tvConfig);
    }catch (e) {
     // poToken = "MlOfLj4-UoGu758VG0i2NDMjKqEVEZSZG8eIT_hBr7R3vXBI1vw3hFD0cle_iwJ-qCITfvjYs-Y8BvJ5xNnPUoZKBbyWph-GK60di9HJ-QWdo_zTMQ=="
     // poToken = "MlVvM8xubjHDlW8Oxrtx-7H3VDGQBfwZt5KTfOgQet-g3FgX1u2rdZbNUQkOO3SPaIq_cdjkcp7yNebB90SQ1XFm99mhpO7bpoMEGsN4ZJs_GUL91gqu"
      console.error(e)
    }

    switch (clientName) {
      case "WEB_EMBEDDED_PLAYER":
        const html = await Http.get({
          url: constants.URLS.YT_EMBED + `${id}`,
          params: { hl: localStorage.getItem("language") || "en" },
          headers: {}
        }).catch((error) => error);
        clientConfig = this.processYTConfig(html.data);
        // clientConfig = this.getYTConfig()
        postData = {
          url: url,
          data: constants.WEB_EMBED_CLIENT(clientConfig, id, reloadPlaybackContext, this.signatureTimestamp),
          headers: constants.CLIENT_HEADER(clientConfig),
        }
        break;
      case "VISION_OS":
        postData = {
          url: url,
          data: constants.VISION_OS_CLIENT(clientConfig, id, reloadPlaybackContext, this.signatureTimestamp),
          headers: constants.CLIENT_HEADER(clientConfig),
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
            ...(this.isAuthedUser()
              ? { "authorization": `Bearer ${localStorage.getItem("vt_active_access_token")}` }
              : {}),

            "content-type": "application/json",
            "device-memory": "16",
            "x-goog-visitor-id": clientConfig.INNERTUBE_CONTEXT.client.visitorData,
          },
        }
        break;
    }
    this.sabrClient = postData.data?.context?.client || null;
    this.ytConfig = oldYTConfig;
    // console.warn(this.nfunction);
    return Http.post({
      ...postData
    }).catch((error) => error);
  }

  async getVidAsync(id, reloadPlaybackContext = null, playlistID = null, tvParams = null) {
    const isAuthed = this.isAuthedUser();
    let responseNext;
    let response;

    if (isAuthed) {
      const tvContext = {
        client: constants.INNERTUBE_CLIENT_TV(this.context.client),
        user: { enableSafetyMode: false },
        request: { internalExperimentFlags: [], consistencyTokenJars: [] },
      };

      responseNext = await Http.post({
        url: `${constants.URLS.YT_BASE_API}/next?key=${this.key}`,
        data: {
          context: tvContext,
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

      const [responsePlayer, responseNextMobile] = await Promise.all([
        this.playerRequest(id, playlistID, reloadPlaybackContext),
        Http.post({
          url: `${constants.URLS.YT_BASE_API}/next?key=${this.key}`,
          data: {
            context: {
              client: {
                ...constants.INNERTUBE_VIDEO(this.context.client),
                clientName: constants.YT_API_VALUES.CLIENT_WEB_M,
                clientVersion: constants.YT_API_VALUES.VERSION_WEB,
                gl: this.context.client.gl,
                hl: this.context.client.hl,
                remoteHost: this.context.client.remoteHost,
              },
            },
            videoId: id,
          },
          headers: constants.INNERTUBE_HEADER(this.context.client, false),
        }).catch((error) => error),
      ]);
      response = responsePlayer;
      responseNext.data._mobileNext = responseNextMobile.error ? null : responseNextMobile.data;
    } else {
      responseNext = await Http.post({
        url: `${constants.URLS.YT_BASE_API}/next?key=${this.key}`,
        data: {
          context: {
            client: {
              ...constants.INNERTUBE_VIDEO(this.context.client),
              clientName: constants.YT_API_VALUES.CLIENT_WEB_M,
              clientVersion: constants.YT_API_VALUES.VERSION_WEB,
              gl: this.context.client.gl,
              hl: this.context.client.hl,
              remoteHost: this.context.client.remoteHost,
            },
          },
          videoId: id,
        },
        headers: constants.INNERTUBE_HEADER(this.context.client),
      }).catch((error) => error);

      response = await this.playerRequest(id, playlistID, reloadPlaybackContext);
    }

    if (response.error) {
      return {
        success: false,
        status_code: response.status,
        message: response.message,
      };
    } else if (responseNext.error) {
      return {
        success: false,
        status_code: responseNext.status,
        message: responseNext.message,
      };
    }

    return {
      success: true,
      status_code: response.status,
      data: { output: response.data, outputNext: responseNext.data },
    };
  }

  async searchAsync(query) {
    const isAuthed = this.isAuthedUser();
    const client = isAuthed
      ? constants.INNERTUBE_CLIENT_TV(this.context.client)
      : constants.INNERTUBE_CLIENT(this.context.client);
    let data = { context: { ...this.context, client }, query: query };

    const response = await Http.post({
      url: `${constants.URLS.YT_BASE_API}/search?key=${this.key}`,
      data: data,
      headers: constants.INNERTUBE_HEADER(this.context.client, isAuthed),
    }).catch((error) => error);

    if (response instanceof Error)
      return {
        success: false,
        status_code: response.status,
        message: response.message,
      };

    return {
      success: true,
      status_code: response.status,
      data: response.data,
    };
  }

  async getEndPoint(url) {
    const isAuthed = this.isAuthedUser();
    let data;
    let response;
    data = { context: this.context, browseId: url };
    data.context = {
      ...data.context,
      request: constants.INNERTUBE_REQUEST(),
    };
    data = {
      ...data,
      browseId: url,
      context: {
        client: constants.INNERTUBE_CLIENT_FOR_CHANNEL(this.context.client),
      },
    };
    data.context.client = {
      ...data.context.client,
      clientFormFactor: "LARGE_FORM_FACTOR",
    };

    // console.warn("DATA" , data);
    response = await Http.post({
      // url: `${constants.URLS.YT_BASE_API}/navigation/resolve_url?key=${this.key}`,
      url: `${constants.URLS.YT_BASE_API}/browse?key=${this.key}`,
      data: data,
      headers: { ...constants.INNERTUBE_HEADER(this.context.client, false) },
    }).catch((error) => error);

    if (response instanceof Error)
      return {
        success: false,
        status_code: response.status,
        message: response.message,
      };

    return {
      success: true,
      status_code: response.status,
      data: response.data,
    };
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
    if (
      channelEndpoint.success &&
      channelEndpoint.data.contents.singleColumnBrowseResultsRenderer.tabs[1].tabRenderer.endpoint?.browseEndpoint
    ) {
      switch (tab) {
        case "main":
          return await this.browseAsync(
            "channel",
            channelEndpoint.data.contents.singleColumnBrowseResultsRenderer.tabs[1].tabRenderer.endpoint?.browseEndpoint
          );
        case "community":
          if (channelEndpoint.data.contents.singleColumnBrowseResultsRenderer.tabs.length <= 2) {
            // console.warn("Community null")
            return null;
          }
          return await this.browseAsync(
            "channel",
            channelEndpoint.data.contents.singleColumnBrowseResultsRenderer.tabs[channelEndpoint.data.contents.singleColumnBrowseResultsRenderer.tabs.length-2].tabRenderer.endpoint?.browseEndpoint
          );
        case "videos":
          return await this.browseAsync(
            "channel",
            channelEndpoint.data.contents.singleColumnBrowseResultsRenderer.tabs[1].tabRenderer.endpoint?.browseEndpoint
          );
        case "aboutChannelInfo":
          return await this.browseAsync(
            "channel",
            channelEndpoint.data.contents.singleColumnBrowseResultsRenderer.tabs[channelEndpoint.data.contents.singleColumnBrowseResultsRenderer.tabs.length-2].tabRenderer.endpoint?.browseEndpoint
          );
      }
    } else {
      throw new ReferenceError("Cannot find channel");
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

  async VidInfoAsync(id, playlistID = null, tvParams = null, reloadPlaybackContext = null) {
    // TODO: OPTIMIZE IT !!!
    let response = await this.getVidAsync(id, reloadPlaybackContext, playlistID, tvParams);

    const playability = response.data?.output?.playabilityStatus;
    if (
      response.success == false ||
      ["ERROR", "LOGIN_REQUIRED", "UNPLAYABLE", undefined].includes(playability?.status)
    ) {
      const interstitial = playability?.errorScreen?.playerInterstitialRenderer?.content?.interstitialViewModel;
      const error = new Error(
        `Could not get information for video: ${
          response.status_code || playability?.status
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
        error.playability.recommendations = this.extractRecommendations(response.data?.outputNext);
      } catch (e) {
        console.warn("Could not extract recommendations for unavailable video", e);
      }
      throw error;
    }

    const responseInfo = response.data.output;
    const responseNext = response.data.outputNext;

    let details = responseInfo.videoDetails;
    const publishDate =
      responseInfo?.microformat?.playerMicroformatRenderer?.publishDate;
    let resolutions = responseInfo.streamingData;
    let ustreamerConfig = responseInfo?.playerConfig?.mediaCommonConfig?.mediaUstreamerRequestConfig?.videoPlaybackUstreamerConfig || null;
    let serverAbrStreamingUrl = responseInfo?.streamingData?.serverAbrStreamingUrl || null;
    if (serverAbrStreamingUrl) {
      const sabrParams = new URLSearchParams(new URL(serverAbrStreamingUrl).search);
      const sabrN = sabrParams.get("n");
      try {
        if (sabrN && this.isTcl) {
          const sabrNDecoded = this.nfunction(serverAbrStreamingUrl);
          serverAbrStreamingUrl = serverAbrStreamingUrl.replace(/&n=[^&]*/, "&n=" + sabrNDecoded);
        }
        else if (sabrN && !this.isTcl) {
          const sabrNDecoded = this.nfunction(sabrN);
          serverAbrStreamingUrl = serverAbrStreamingUrl.replace(/&n=[^&]*/, "&n=" + sabrNDecoded);
        }
      } catch (e) {
        console.warn("[SABR] Failed to decode n param in serverAbrStreamingUrl", e);
      }
    }
    let hls = responseInfo.streamingData?.hlsManifestUrl ? responseInfo.streamingData?.hlsManifestUrl : null;
    let dash = responseInfo.streamingData?.dashManifestUrl ? responseInfo.streamingData?.dashManifestUrl : null;

    // let hls = responseInfo.streamingData?.hlsManifestUrl && responseInfo.videoDetails.isLiveContent ? responseInfo.streamingData?.hlsManifestUrl : null;
    // let dash = responseInfo.streamingData?.dashManifestUrl && responseInfo.videoDetails.isLiveContent ? responseInfo.streamingData?.dashManifestUrl : null;
    if (details.isPostLiveDvr) {
      // hls = null;
      // dash = null;
    }
    // console.warn(hls)
    // `_mobileNext` is only present when getVidAsync fetched an authenticated TV /next
    // response (responseNext itself is then the TV-shaped response) — falls back to
    // responseNext itself for the anonymous (non-TV) path.
    const mobileNext = responseNext._mobileNext || responseNext;
    const columnUI =
      responseNext.contents.singleColumnWatchNextResults.results.results;

    // TV response uses videoMetadataRenderer directly inside itemSectionRenderer
    const tvVidMeta = columnUI.contents[0]?.itemSectionRenderer?.contents?.find(
      (c) => c.videoMetadataRenderer
    )?.videoMetadataRenderer;
    const isTVResponse = !!tvVidMeta;

    const vidMetadata = isTVResponse
      ? (() => {
        const descHeader = mobileNext.engagementPanels
          ?.find((p) => p.engagementPanelSectionListRenderer?.panelIdentifier === "video-description-ep-identifier")
          ?.engagementPanelSectionListRenderer?.content?.structuredDescriptionContentRenderer?.items
          ?.find((i) => i.videoDescriptionHeaderRenderer)
          ?.videoDescriptionHeaderRenderer;
        const viewsText = descHeader?.views?.simpleText
          || tvVidMeta.viewCount?.videoViewCountRenderer?.viewCount?.simpleText
          || "";
        const dateText = tvVidMeta.dateText?.accessibility.accessibilityData.label
          || tvVidMeta.dateText?.simpleText
          || "";
        const accessibilityLabel = tvVidMeta.dateText?.accessibility.accessibilityData.label || "";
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
      })()
      : columnUI.contents.find(
        (content) => content.slimVideoMetadataSectionRenderer
      )?.slimVideoMetadataSectionRenderer;

    const tvPivotSectionList = responseNext.contents?.singleColumnWatchNextResults?.pivot?.sectionListRenderer;
    const recommendations = this.extractRecommendations(responseNext);

    // console.warn(recommendations);

    let metadata = {};
    if (isTVResponse) {
      if (!details.title) {
        details.title = tvVidMeta.title?.runs?.[0]?.text || "";
      }
      // likes from transportControls
      try {
        const likeBtn = responseNext.transportControls?.transportControlsRenderer?.buttons
          ?.find((b) => b.type === "TRANSPORT_CONTROLS_BUTTON_TYPE_LIKE_BUTTON")
          ?.button?.likeButtonRenderer;
        if (likeBtn) {
          metadata.likes = likeBtn.likeCount.toLocaleString();
          metadata.likesShort = likeBtn?.likeCountWithLikeText?.simpleText || metadata.likes;
        }
      } catch (e) {}
    } else {
      if (!details.title) {
        vidMetadata?.contents?.forEach((content) => {
          const text = content?.slimVideoInformationRenderer?.title.runs[0].text;
          if (text !== undefined) { details.title = text; }
        });
      }
      vidMetadata?.contents?.forEach((content) => {
        let likesCount = content?.slimVideoActionBarRenderer?.buttons[0].slimMetadataButtonRenderer.button.segmentedLikeDislikeButtonViewModel.likeButtonViewModel.likeButtonViewModel.toggleButtonViewModel.toggleButtonViewModel.defaultButtonViewModel.buttonViewModel.accessibilityText;
        if (likesCount !== undefined) {
          likesCount = likesCount.replaceAll(/\D+/gm, "");
          likesCount = parseInt(likesCount);
          metadata.likes = likesCount.toLocaleString();
        }
      });
    }

    const tvOwner = isTVResponse ? tvVidMeta.owner?.videoOwnerRenderer : null;
    const ownerData = isTVResponse
      ? null
      : vidMetadata?.contents?.find((content) => content.slimOwnerRenderer)?.slimOwnerRenderer;

    let isLive = false;
    const captions = responseInfo.captions?.playerCaptionsTracklistRenderer?.captionTracks;
    captions?.unshift({
      baseUrl: null,
      name: {
        runs: [{ text: "Disable captions" }],
      },
    });
    try {
      if (!isTVResponse) {
        this.playerParams = ownerData.navigationEndpoint.watchEndpoint.playerParams;
      }
    } catch (e) {}
    // Deciphering urls
    resolutions = resolutions?.formats ? resolutions?.formats.concat(resolutions.adaptiveFormats) : resolutions?.adaptiveFormats;
    resolutions?.forEach((source) => {
      if (source.isLive) {
        isLive = true;
      }
      if (source.signatureCipher) {
        const params = new Proxy(
          new URLSearchParams(source.signatureCipher),
          {
            get: (searchParams, prop) => searchParams.get(prop),
          }
        );
        if (params.s) {
          let cipher = decodeURIComponent(params.s);
          // console.warn(cipher)
          let decipheredValue;
          try {
            decipheredValue = this.decodeUrl(cipher);
          }catch (e) {
            // decipheredValue = this.decodeUrl(parseInt(this.decodeUrlFirstArg), cipher);
          }
          // console.log("decipheredValue", decipheredValue);
          source["url"] = (params.url + "&sig=" + decipheredValue).replace(
            /&amp;/g,
            "&"
          );
        }
      }

      const searchParams = new URLSearchParams(source.url);
      //Iterate the search parameters.
      let n = searchParams.get("n");
      //let clen = searchParams.get("clen");
      let nValue = "";
      if (n !== null) {
        try {
          nValue = "&n=" + this.nfunction(n)
        }
        catch (e) {}
      }
      searchParams.delete("n");

      try {
        source["url"] = source["url"].replace(/&n=[^&]*/g, "");
        source["url"] = source["url"] + nValue;
        // source["url"] = source["url"] + "&alr=yes";
        source["url"] = source["url"] + "&cver=" + constants.YT_API_VALUES.VERSION_WEB;
        // source["url"] = source["url"] + "&ump=1";
        // source["url"] = source["url"] + "&srfvp=1";
        source["url"] = source["url"] + "&cpn=" + getCpn();
        // source["url"] = source["url"] + "&pot=" + encodeURIComponent(this.pot);
        // source["url"] = source["url"] + "&range=0-" + source.contentLength;
      }catch (e) {
        console.error(e)
      }

    });
    const channelName = isTVResponse
      ? (tvOwner?.title?.simpleText || tvOwner?.title?.runs.map(r => r.text).join('') || "")
      : (ownerData?.title?.runs?.[0]?.text || "");
    const channelSubs = isTVResponse
      ? (tvOwner?.subscriberCountText?.simpleText || "")
      : (ownerData?.collapsedSubtitle?.runs?.[0]?.text || "");
    const channelUrl = isTVResponse
      ? (tvOwner?.navigationEndpoint?.browseEndpoint?.browseId || "")
      : rendererUtils.getNavigationEndpoints(ownerData?.navigationEndpoint);
    const channelImg = isTVResponse
      ? (tvOwner?.thumbnail?.thumbnails?.[0]?.url || "")
      : (ownerData?.thumbnail?.thumbnails?.[0]?.url || "");

    const collaborators = (() => {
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
    })();

    const descPanel = mobileNext.engagementPanels
      ?.find(
        (panel) =>
          panel.engagementPanelSectionListRenderer?.panelIdentifier ===
          "video-description-ep-identifier"
      );
    const descItems = descPanel
      ?.engagementPanelSectionListRenderer?.content
      ?.structuredDescriptionContentRenderer?.items || [];
    const descriptionRenderer = descItems.find(
      (item) => item?.expandableVideoDescriptionBodyRenderer
    )?.expandableVideoDescriptionBodyRenderer || null;

    const vidData = {
      id: details.videoId,
      title: details.title,
      isLive: details.isLiveContent,
      isLiveDvrEnabled: details.isLiveDvrEnabled,
      channelName,
      channelSubs,
      channelUrl,
      channelImg,
      collaborators: collaborators.length > 1 ? collaborators : [],
      captions: captions,
      endscreen: responseInfo.endscreen,
      storyboards: responseInfo.storyboards?.playerStoryboardSpecRenderer?.spec || null,
      availableResolutions: resolutions?.formats ? resolutions.formats : resolutions,
      availableResolutionsAdaptive: resolutions?.adaptiveFormats ? resolutions.adaptiveFormats : resolutions,
      hls: hls,
      dash: dash,
      metadata: {
        ustreamerConfig: ustreamerConfig,
        serverAbrStreamingUrl: serverAbrStreamingUrl,
        publishDate: publishDate,
        contents: vidMetadata?.contents || [],
        description: details.shortDescription,
        thumbnails: details.thumbnails?.thumbnails,
        isPrivate: details.isPrivate,
        viewCount: isTVResponse
          ? (tvVidMeta.viewCount?.videoViewCountRenderer?.viewCount?.simpleText  + " · " || details.viewCount + " · ")
          : details.viewCount,
        lengthSeconds: details.lengthSeconds,
        isLive: isLive,
        ...metadata,
      },
      renderedData: {
        description: descriptionRenderer,
        recommendations: recommendations,
        recommendationsContinuation: isTVResponse
          ? (tvPivotSectionList?.continuations?.[0]?.nextContinuationData?.continuation || null)
          : (recommendations?.contents?.[recommendations.contents.length - 1]
            ?.continuationItemRenderer?.continuationEndpoint?.continuationCommand?.token || null),
      },
      engagementPanels: mobileNext.engagementPanels || [],
      commentData: (() => {
        const col = isTVResponse
          ? mobileNext.contents?.singleColumnWatchNextResults?.results?.results
          : columnUI;
        return col?.contents
          ?.find((content) => content.itemSectionRenderer?.contents)
          ?.itemSectionRenderer?.contents?.[0]?.videoMetadataCarouselViewModel || null;
      })(),
      playbackTracking: responseInfo.playbackTracking,
      commentContinuation: mobileNext.engagementPanels
        ?.find(
          (panel) =>
            panel.engagementPanelSectionListRenderer?.panelIdentifier ===
            "engagement-panel-comments-section"
        )
        ?.engagementPanelSectionListRenderer?.content?.sectionListRenderer?.contents
        ?.find((content) => content.itemSectionRenderer)
        ?.itemSectionRenderer?.contents
        ?.find((content) => content.continuationItemRenderer)
        ?.continuationItemRenderer?.continuationEndpoint?.continuationCommand?.token || null,
    };

    return vidData;
  }

  async getSearchAsync(query) {
    const search = await this.searchAsync(query);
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


  async getNFunctionAst(baseJs, isTcl) {
  // TEMP caching
  //   if (localStorage.getItem("nFunctionAst")) {
  //     let nFunction = new Function(localStorage.getItem("nFunctionAst"));
  //     this.nfunction = nFunction();
  //     return this.nfunction;
  //   }
    let parsedBaseJs = acorn.parse(baseJs.data, {ecmaVersion: 2020});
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
