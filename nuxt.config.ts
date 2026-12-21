export default defineNuxtConfig({
  compatibilityDate: "2025-09-01",
  experimental: { payloadExtraction: false },
  devtools: { enabled: false },
  vite: { worker: { format: "es" } },
  components: [
    { path: "~/components", pathPrefix: false },
    { path: "~/games", pathPrefix: false, extensions: ["vue"] },
  ],
  css: ["@fontsource-variable/outfit", "@fontsource-variable/dm-sans", "~/assets/main.css"],
  app: {
    head: {
      title: "Botcade · Games against bots",
      htmlAttrs: { lang: "en" },
      meta: [
        {
          name: "description",
          content: "Play classic board, card and dice games against six bots or solve a solo puzzle in your browser.",
        },
      ],
      link: [{ rel: "icon", href: "/favicon.svg" }],
    },
  },
});
