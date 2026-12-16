<template>
  <div class="px-4 py-2 caption">
    {{ text(video.includingResultsFor) }}
    <router-link
      class="font-italic text-primary"
      :to="{ path: '/search', query: { q: video.correctedQueryEndpoint?.searchEndpoint?.query } }"
    >
      {{ text(video.correctedQuery) }}
    </router-link>
  </div>
</template>

<script>
export default {
  props: ["video"],

  methods: {
    text(formatted) {
      return formatted?.runs?.map((run) => run.text).join("") || formatted?.simpleText;
    },
  },
};
</script>
