// Collection of functions that are useful but non-specific to any particular files
import constants from "~/lib/constants";

function getBetweenStrings(data, start_string, end_string) {
  const regex = new RegExp(
    `${escapeRegExp(start_string)}(.*?)${escapeRegExp(end_string)}`,
    "s"
  );
  const match = data.match(regex);
  return match ? match[1] : undefined;
}

function escapeRegExp(string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function hexToRgb(hex) {
  var result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16),
      }
    : null;
}

function rgbToHex(r, g, b) {
  return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

function getCpn() {
  let t = randomByteGenerator(16);
  let cpn = [];
  for (let i = 0; i < t.length; i++) {
    cpn.push("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_".charAt(t[i] & 63));
  }
  return cpn.join("");
}
function randomByteGenerator(t) {
  if (window.crypto && window.crypto.getRandomValues)
    try {
      var f = Array(t)
        , H = new Uint8Array(t);
      window.crypto.getRandomValues(H);
      for (var Q = 0; Q < f.length; Q++)
        f[Q] = H[Q];
      return f
    } catch (N) {}
}
function fixUrl(src) {
  if (src.startsWith("//")) {
    src = "https:" + src;
  }
  return src;
}
function getThumbnailUtil(id, resolution = "maxresdefault", backupThumbnail) {
  // 19.08.2024 - backupThumbnail temporary unused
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
            resolve(`https://img.youtube.com/vi/${id}/mqdefault.jpg`);
          }
        };
        xhr.send();
      });
    } catch (error) {
      return `https://img.youtube.com/vi/${id}/mqdefault.jpg`;
    }
  }
  return `https://img.youtube.com/vi/${id}/mqdefault.jpg`;
}
function getMutationByKey(key, mutations) {
  if (!key || !mutations) return undefined;
  return mutations.find((mutation) => mutation.entityKey === key).payload;
}

function setHttp(link) {
  if (link.search(/^http[s]?\:\/\//) == -1) {
    link = "http://" + link;
  }
  return link;
}

// Replace inputted html with tweemoji
function parseEmoji(body) {
  try {

    if (twemoji)
      return twemoji.parse(body, {
        folder: "svg",
        ext: ".svg",
        base: 'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/'
      });
  }catch (e) {

  }
}

// Function to convert seconds to VTT timestamp format
function secondsToVTTTime(seconds) {
  return millisecondsToVttTime(seconds * 1000);
}
// Function to convert miliseconds to VTT timestamp format
function millisecondsToVttTime(duration) {
  const hours = Math.floor(duration / (1000 * 60 * 60));
  const minutes = Math.floor((duration % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((duration % (1000 * 60)) / 1000);
  const milliseconds = duration % 1000;

  const formattedHours = hours.toString().padStart(2, '0');
  const formattedMinutes = minutes.toString().padStart(2, '0');
  const formattedSeconds = seconds.toString().padStart(2, '0');
  const formattedMilliseconds = milliseconds.toString().padStart(3, '0');

  return `${formattedHours}:${formattedMinutes}:${formattedSeconds}.${formattedMilliseconds}`;
}
function decodeHtmlEntities(str) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(`<!doctype html><body>${str}`, 'text/html');
  return doc.body.textContent || '';
}

// Function to parse transcript and convert to VTT
function convertTranscriptToVTT(transcript) {
  let isOkay = true;
  // transcript =JSON.parse(JSON.stringify(transcript)).data;
  // console.warn(transcript);
  // Extract <text> elements from the transcript
  let textElements = transcript.match(/<text start="([\d.]+)" dur="([\d.]+)">([^<]+)<\/text>/g);
if (textElements == null) {
  isOkay = false;
  textElements = transcript.match(/<p t="([\d.]+)" d="([\d.]+)".*?>(.*)<\/p>/g);
  if (textElements == null) {
    textElements = transcript.match(/<p t="([\d.]+)" d="([\d.]+)">([^<]+)<\/p>/g);
  }
}

  // Initialize VTT output with header
  let vttOutput = 'WEBVTT\n\n';
  for (let i = 0; i < textElements.length; i++) {
    let textElement = textElements[i];
    let startMatch = textElement.match(/start="([\d.]+)"/);
    if (startMatch == null) {
      startMatch = textElement.match(/t="([\d.]+)"/)
    }
    let durMatch = textElement.match(/dur="([\d.]+)"/);

    if (durMatch == null) {
      durMatch = textElement.match(/d="([\d.]+)"/)
    }
    let contentMatch = textElement.match(/>([^<]+)<\/text>/);
    if (contentMatch == null) {
      contentMatch = textElement.match(/>([^<]+)<\/p>/)
    }
    if (contentMatch == null) {
      contentMatch =[...textElement.matchAll(/<s[^>]*>([\s\S]*?)<\/s>/g)]
    }

    if (startMatch && durMatch && contentMatch) {
      let start;
      let duration;
      if (isOkay) {
        start = parseFloat(startMatch[1]);
        duration = parseFloat(durMatch[1]);
      }
      else {
        start = parseInt(startMatch[1]);
        duration = parseInt(durMatch[1]);
      }
      let content = ""
      // console.warn(contentMatch);
      if (typeof contentMatch[0] !== "string" || contentMatch.length > 1) {
        for (let j = 0; j < contentMatch.length; j++) {
          content += decodeHtmlEntities(contentMatch[j][1].replace(/\+/g, ' '));
        }
      }
      else {
        content += decodeHtmlEntities(contentMatch[1].replace(/\+/g, ' ')); // Decode HTML entities
      }
      // for (let j = 0; j < contentMatch.length; j++) {
      // }

      let end;
      if (i+1 >= textElements.length) {
        end = start + duration;
      }
      else {
        end = textElements[i+1].match(/start="([\d.]+)"/);
        if (end == null) {
          end = textElements[i+1].match(/t="([\d.]+)"/);
        }
        end = end[1];
      }
      let startTime;
      let endTime;
      if (isOkay) {
        startTime = secondsToVTTTime(start);
        endTime = secondsToVTTTime(end);
      }
      else {
        startTime = millisecondsToVttTime(start);
        endTime = millisecondsToVttTime(end);
      }

      vttOutput += `${startTime} --> ${endTime}\n\n\n`; // margin bottom huh
      vttOutput += `${startTime} --> ${endTime}\n${content}\n\n`;
      // console.log(vttOutput);
    }
  }
  return vttOutput.trim();
}

function linkParser(url) {
  let result;
  if (url) {
    try {
      const slug = new URL(setHttp(url));
      const host = slug.hostname.toLowerCase().replace(/^(www|m)\./, "");
      if (host == "youtube.com") {
        result = slug;
      } else if (host == "youtu.be") {
        result = new URL("/watch", window.location.origin);
        result.searchParams.set("v", slug.pathname.split("/")[1]);
      }
    } finally {
      return result instanceof URL ? result : false;
    }
  }
}
const delay = (ms) => new Promise((res) => setTimeout(res, ms));

const DEV_PROXY_URL = "http://localhost:8787/proxy";

/**
 * Routes a request through the local devproxy (see /devproxy in the repo root)
 * so headers the browser refuses to set (User-Agent, etc.) actually reach the
 * upstream server. Only meant for `nuxt dev` — never used on native platforms.
 * @param {import("@capacitor/core").HttpOptions} options
 * @returns {Promise<{data: *}>}
 */
async function devProxyGetText(options) {
  const resp = await fetch(DEV_PROXY_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      url: options.url,
      headers: options.headers || {},
      params: options.params,
    }),
  });
  const json = await resp.json();
  if (json.error) throw new Error(`devproxy: ${json.error}`);
  return {
    data: json.data,
  };
}

/** *
 * @param {import("@capacitor/core").HttpOptions & { useDevProxy?: boolean }} options
 * @returns {Promise<{data: string}>}
 */
async function httpGetText(options) {
  const { Capacitor, CapacitorHttp } = await import("@capacitor/core");

  if (!Capacitor.isNativePlatform()) {
    if (options.useDevProxy) return devProxyGetText(options);

    const resp = await fetch(options.url, {
      method: "GET",
      headers: options.headers || {},
      credentials: "include",
      ...options.webFetchExtra,
    });
    let res = await resp.text();
    return {
      data: res,
    };
  }

  const resp = await CapacitorHttp.get({
    responseType: "text",
    webFetchExtra: { credentials: "include" },
    ...options,
  });
  return typeof resp.data === "string" ? resp : JSON.stringify(resp.data);
}

function humanFileSize(size) {
  var i = Math.floor( Math.log(size) / Math.log(1024) );
  return ( size / Math.pow(1024, i) ).toFixed(2) * 1 + ' ' + ['B', 'kB', 'MB', 'GB', 'TB'][i];
};

// formValues of the chosen search filter options -> the search params: protobuf
// { 1: sort, 2: { field: value } } in base64, as in the sp= of a search url
function encodeSearchParams(formValues) {
  const varint = (number) => {
    const bytes = [];
    while (number > 0x7f) {
      bytes.push((number & 0x7f) | 0x80);
      number >>>= 7;
    }
    bytes.push(number);
    return bytes;
  };
  const field = (number, value) => [...varint(number << 3), ...varint(value)];
  let sort = [];
  const filters = [];
  for (const formValue of formValues) {
    const place = constants.SEARCH_FILTER_PARAMS[formValue];
    if (place?.sort) sort = field(1, place.sort);
    else if (place) filters.push(...field(place.field, place.value));
  }
  // Field 2 is a nested message: its tag, its length, its fields
  const bytes = [...sort, ...(filters.length ? [...varint((2 << 3) | 2), ...varint(filters.length), ...filters] : [])];
  return bytes.length ? btoa(String.fromCharCode(...bytes)) : null;
}

// The player becomes the mini-player.
// Opened without an in-app page behind it go home instead of closing the app
function leaveWatch(router) {
  if (window.history.state?.back) router.back();
  else router.replace("/home");
}

export {
  getBetweenStrings,
  getThumbnailUtil,
  fixUrl,
  hexToRgb,
  rgbToHex,
  getCpn,
  getMutationByKey,
  linkParser,
  delay,
  httpGetText,
  parseEmoji,
  humanFileSize,
  convertTranscriptToVTT,
  leaveWatch,
  encodeSearchParams,
};
