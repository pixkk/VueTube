//---   Modules/Imports   ---//
import { CapacitorHttp as Http, registerPlugin } from "@capacitor/core";
import { StatusBar, Style } from "@capacitor/status-bar";
import constants from "~/lib/constants";
import { hexToRgb, rgbToHex, parseEmoji } from "~/lib/utils";
import { Haptics, ImpactStyle } from "@capacitor/haptics";
import backHandler from "~/lib/classes/backHander";
import {defineNuxtPlugin} from "nuxt/app";
import {NavigationBar} from "@capgo/capacitor-navigation-bar";

const NavigationBarVisibility = registerPlugin("NavigationBarVisibility");
export const PoToken = registerPlugin("PoToken");

let backActions;

const module = {
  //---   Open External / Open In Browser   ---//
  openExternal(url) {
    window.open(url, "_blank");
  },

  async getGithubWorkflowRun(url) {
    let run = new Promise((resolve, reject) => {
      Http.request({
        method: "GET",
        url: `${url}`,
        params: {},
        headers: {
          'Cache-Control': 'no-cache'
        }
      })
        .then((res) => {
          resolve(res.data);
        })
        .catch((err) => {
          reject(err);
        });
    })
    return run;
  },
  //---   Get GitHub Commits   ---//
  // releases: await checkForUpdates(),
  async checkForUpdates(isUnstable=false) {
    if (isUnstable) {
      //
      let resp = new Promise((resolve, reject) => {
        Http.request({
          method: "GET",
          url: `${constants.URLS.VT_BETA_UPDATES}`,
          params: {},
          headers: {
            'Cache-Control': 'no-cache'
          }
        })
          .then((res) => {
            resolve(res.data);
          })
          .catch((err) => {
            reject(err);
          });
      })
      let runs = await resp;
      let details;
      console.log(runs.workflow_runs.length);
      for (let i = 0; i < runs.workflow_runs.length; i++) {
      // for (let wr in runs.workflow_runs) {
        let wr = runs.workflow_runs[i];
        details = wr;
        if (wr.path === ".github/workflows/ci.yml") {
          return {artifacts: await this.getGithubWorkflowRun(wr.artifacts_url),
            details: wr}
        }
      }
      return {artifacts: await this.getGithubWorkflowRun(runs.workflow_runs[0].artifacts_url),
        details: details};
    }
    return new Promise((resolve, reject) => {
      Http.request({
        method: "GET",
        url: `${constants.URLS.VT_GITHUB}/releases`,
        params: {},
        headers: {
          'Cache-Control': 'no-cache'
        }
      })
        .then((res) => {
          resolve(res.data);
        })
        .catch((err) => {
          reject(err);
        });
    })
  },


  haptics: {
    async hapticsImpactHeavy(x) {
      await Haptics.impact({ style: ImpactStyle.Heavy, duration: x });
    },
    async hapticsImpactMedium(x) {
      await Haptics.impact({ style: ImpactStyle.Medium, duration: x });
    },
    async hapticsImpactLight(x) {
      await Haptics.impact({ style: ImpactStyle.Light, duration: x });
    },
    async hapticsVibrate(x) {
      await Haptics.vibrate(x);
    },
  },

  statusBar: {
    async hide() {
      return await StatusBar.hide();
    },
    async show() {
      return await StatusBar.show();
    },
    async setLight() {
      return await StatusBar.setStyle({ style: Style.Light });
    },
    async setDark() {
      return await StatusBar.setStyle({ style: Style.Dark });
    },
    async setTransparent() {
      return StatusBar.setOverlaysWebView({ overlay: true });
    },
    async setBackground(color) {
      return await StatusBar.setBackgroundColor({ color });
    },
    async setTheme(color, dark) {
      dark
        ? StatusBar.setStyle({ style: Style.Dark })
        : StatusBar.setStyle({ style: Style.Light });
      StatusBar.setBackgroundColor({ color });
      StatusBar.setOverlaysWebView({ overlay: true });
    },
  },

  navigationBar: {
    async hide() {
      return await NavigationBarVisibility.hide();
    },
    async show() {
      return await NavigationBarVisibility.show();
    },
    async setTheme(color, darkButtons) {
      return await NavigationBar.setNavigationBarColor({ color, darkButtons });
    },
    async setTransparent() {
      return await NavigationBar.setNavigationBarColor({ color: "transparent" });
    },
  },
  async launchBackHandling() {
    // backHandler's constructor registers a native CapacitorApp
    // "backButton" listener that is never removed. Re-creating it on every
    // call stacked up multiple native listeners, so a single hardware
    // back press fired the JS handler multiple times and silently skipped history entries.
    if (!backActions) backActions = new backHandler();
    return true;
  },

  async resetBackActions() {
    try {
      backActions.reset();

    } catch (e) {
      await this.launchBackHandling();
      backActions.reset();
    }
  },

  async addBackAction(action) {
    try {
      backActions.addAction(action);

    } catch (e) {
      await this.launchBackHandling();
      backActions.addAction(action);
    }
  },

  back(listenerFunc) {
    backActions.back(listenerFunc);
  },

  //---   Convert Time To Human Readable String   ---//
  humanTime(seconds = 0) {
    seconds = Math.floor(seconds); // Not doing this seems to break the calculation
    let levels = [
      Math.floor(seconds / 31536000) || null, //Years
      Math.floor((seconds % 31536000) / 86400) || null, //Days
      Math.floor(((seconds % 31536000) % 86400) / 3600) || null, //Hours
      Math.floor((((seconds % 31536000) % 86400) % 3600) / 60), //Minutes
      Math.floor((((seconds % 31536000) % 86400) % 3600) % 60), //Seconds
    ];
    levels = levels.filter(
      (level, levelIndex) =>
        level !== null || (levelIndex > 0 && levels[levelIndex - 1])
    );

    for (let i = 1; i < levels.length; i++) {
      if (!levels[i]) levels[i] = 0;
      levels[i] = levels[i].toString().padStart(2, "0");
    }
    // join the array into a string with : as a sepatrator
    let returntext = levels.join(":");
    // console.log(returntext);
    return returntext;
  },
  //---   End Convert Time To Human Readable String   ---//
};

//---   Start   ---//
export default defineNuxtPlugin((nuxtApp) => {
  const renderEmoji = (el, { value, modifiers }) => {
    if (modifiers.html) el.innerHTML = value ?? "";
    else el.textContent = value ?? "";
    const twemojiParse = parseEmoji(el.innerHTML);
    if (twemojiParse) el.innerHTML = twemojiParse;
  };
  nuxtApp.vueApp.directive("emoji", {
    mounted: renderEmoji,
    updated(el, binding) {
      if (binding.value !== binding.oldValue) renderEmoji(el, binding);
    },
  });

  return {
    provide: {
      vuetube: module,
    },
  };
});
