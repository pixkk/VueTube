<template>
  <v-app>
    <div class="safe-area-page">
      <slot />
    </div>
  </v-app>
</template>

<style>
* {
  font-family: Arial, Helvetica, sans-serif !important;
}

/* Keeps the page out from under the status bar, the system navigation bar
   and display cutouts. Margins (not padding) so that absolutely positioned
   children with bottom: 0 / top: 0 also stay inside the visible area.
   When the system bars are hidden (fullscreen player) the insets are 0. */
.safe-area-page {
  position: relative;
  display: flex;
  flex-direction: column;
  margin: env(safe-area-inset-top) env(safe-area-inset-right)
    env(safe-area-inset-bottom) env(safe-area-inset-left);
  min-height: calc(
    100dvh - env(safe-area-inset-top) - env(safe-area-inset-bottom)
  );
}
</style>
