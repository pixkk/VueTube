import { watch } from 'vue'

export default defineNuxtPlugin({
  name: 'theme-init',
  // The Vuetify plugin is async and parallel: without this the theme may not exist yet
  dependsOn: ['vuetify:nuxt:client:plugin'],
  setup(nuxtApp) {
    const theme = nuxtApp.$vuetify.theme
    const { dark, light } = theme.themes.value

    dark.colors.primary = localStorage.getItem('primaryDark') || dark.colors.primary
    light.colors.primary = localStorage.getItem('primaryLight') || light.colors.primary
    dark.colors.background = localStorage.getItem('backgroundDark') || dark.colors.background
    light.colors.background = localStorage.getItem('backgroundLight') || light.colors.background
    // Dark unless the user switched it off; a missing value keeps the configured default
    theme.change(localStorage.getItem('darkTheme') === 'false' ? 'light' : 'dark')

    watch(
      () => [
        theme.name.value,
        dark.colors.primary,
        dark.colors.background,
        light.colors.primary,
        light.colors.background,
      ],
      ([name]) => {
        const isDark = name === 'dark'
        localStorage.setItem('darkTheme', isDark)
        localStorage.setItem('primaryDark', dark.colors.primary)
        localStorage.setItem('primaryLight', light.colors.primary)
        localStorage.setItem('backgroundDark', dark.colors.background)
        localStorage.setItem('backgroundLight', light.colors.background)

        // Lists, cards and sheets are drawn in "surface": keep it the chosen background.
        // Dialogs and menus use "popup" (see defaults in nuxt.config.js): a shade lighter, to stand out
        for (const name of ['dark', 'light']) {
          const colors = theme.themes.value[name].colors
          colors.surface = colors.background
          colors.popup = theme.computedThemes.value[name].colors['background-lighten-1']
        }

        const background = isDark ? dark.colors.background : light.colors.background
        document.documentElement.style.backgroundColor = background

        const primary = isDark ? dark.colors.primary : light.colors.primary
        const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
        const bg = channels(background)
        const barDivider = '#' + channels(primary)
          .map((c, i) => Math.round(bg[i] + (c - bg[i]) * 0.35).toString(16).padStart(2, '0'))
          .join('')
        document.documentElement.style.setProperty('--bar-divider-color', barDivider)
        nuxtApp.$vuetube?.statusBar?.setTheme(background, isDark)
        nuxtApp.$vuetube?.navigationBar?.setTheme(background, !isDark)
      },
      { immediate: true },
    )
  },
})
