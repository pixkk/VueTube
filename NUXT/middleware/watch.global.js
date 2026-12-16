// One video after another on /watch replaces the history entry - "back" from
// the watch page then minimizes the player instead of opening the previous video.
export default defineNuxtRouteMiddleware((to, from) => {
  if (
    to.path === "/watch" &&
    from.path === "/watch" &&
    to.query.v !== from.query.v &&
    !to.redirectedFrom
  ) {
    return { path: to.path, query: to.query, hash: to.hash, replace: true };
  }
});
