import { usePlayerSessionStore } from "~/stores/playerSession";

// Where the sheets of the watch page and of the player open: in the area under the player
// (#watch-panels of /watch), or over the whole screen when there is no such area
// (fullscreen, mini-player, other pages). In that area a sheet fills it. For v-bind on a v-bottom-sheet.
// close: closes the sheet; called when the area goes and on closeWatchPanels()
export function useWatchPanel(close = null) {
  const route = useRoute();
  const session = usePlayerSessionStore();
  const panel = computed(() =>
    route.path === "/watch" && !session.fullscreen
      ? { attach: "#watch-panels", contained: true, class: "watch-panel", contentClass: "watch-panel__content" }
      : {}
  );
  if (close) {
    watch(() => panel.value.attach, close);
    watch(() => session.panelCloseRequest, close);
  }
  return panel;
}

// Hides the sheets under the player at once, closes them with no closing animation and resolves
// once they are gone, so that e.g. fullscreen starts without a sheet over it
export function closeWatchPanels() {
  const host = document.getElementById("watch-panels");
  if (!host?.querySelector(".v-overlay__content")) return Promise.resolve();
  host.classList.add("watch-panels--instant");
  usePlayerSessionStore().panelCloseRequest++;
  return new Promise((resolve) => {
    const started = Date.now();
    const check = () => {
      if (!host.querySelector(".v-overlay__content") || Date.now() - started > 600) {
        host.classList.remove("watch-panels--instant");
        resolve();
      } else {
        requestAnimationFrame(check);
      }
    };
    requestAnimationFrame(check);
  });
}
