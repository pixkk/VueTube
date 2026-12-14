// General utility functions for the renderers
import constants from "./constants";

class rendererUtils {
  // "90", "90s", "1h2m30s" -> seconds
  static parseTimeParam(value) {
    if (/^\d+s?$/.test(value)) return parseInt(value);
    const [, h = 0, m = 0, s = 0] = value.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/) || [];
    return Number(h) * 3600 + Number(m) * 60 + Number(s);
  }

  static openInternal(router, url) {
    const target = new URL(url, window.location.origin);
    const current = new URL(window.location.href);
    const time = target.searchParams.get("t");
    if (
      time !== null &&
      target.pathname === "/watch" &&
      current.pathname === "/watch" &&
      target.searchParams.get("v") === current.searchParams.get("v")
    ) {
      window.dispatchEvent(new CustomEvent(constants.SEEK_EVENT, { detail: this.parseTimeParam(time) }));
      return;
    }
    return router.push(url);
  }

  static getNavigationEndpoints(base) {
    if (!base) return;
    if (base.urlEndpoint) {
      const params = new Proxy(new URLSearchParams(base.urlEndpoint.url), {
        get: (searchParams, prop) => searchParams.get(prop),
      });
      if (params.q) return decodeURI(params.q);
      else return new URL(base.urlEndpoint.url).pathname;
    } else if (base.browseEndpoint) {
      // return base.browseEndpoint.canonicalBaseUrl;
      return base.browseEndpoint.browseId;
    } else if (base.canonicalBaseUrl) {
      return base.browseId;
    } else if (base.watchEndpoint) {
      return `/watch?v=${base.watchEndpoint.videoId}`;
    } else if (base.reelWatchEndpoint) {
      return `/watch?v=${base.reelWatchEndpoint.videoId}`;
    } else if (base.navigationEndpoint) {
      if (base.navigationEndpoint.browseEndpoint) {
        return base.navigationEndpoint.browseEndpoint.browseId; //for now
      }
      else if (base.navigationEndpoint.watchEndpoint){
        return `/watch?v=${base.navigationEndpoint.watchEndpoint.videoId}&t=${base.navigationEndpoint.watchEndpoint.startTimeSeconds}`; //for now
      }
    } else if (base.searchEndpoint) {
      return `/search?q=${encodeURI(base.searchEndpoint.query)}`;
    }
    else {
      return base;
    }
  }

  static checkInternal(base) {
    const tmp = document.createElement("a");
    tmp.href = this.getNavigationEndpoints(base);
    if (tmp.host !== window.location.host || !base.navigationEndpoint) {
      return false;
    } else {
      return true;
    }
  }
}

export default rendererUtils;
