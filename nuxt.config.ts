const siteUrl = "https://botcade.jacob-alspaw.com/";
const title = "Botcade · Games against bots";
const description = "Play classic board, card and dice games against six bots or solve a solo puzzle in your browser.";
const preview = new URL("social-preview.png", siteUrl).href;
const previewAlt = "Botcade’s robot with a game controller beside six opponents. 21 games. 6 bots. Your move.";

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
      title,
      htmlAttrs: { lang: "en" },
      meta: [
        { name: "description", content: description },
        { name: "application-name", content: "Botcade" },
        { name: "theme-color", content: "#6a4ce6" },
        { name: "apple-mobile-web-app-title", content: "Botcade" },
        { name: "mobile-web-app-capable", content: "yes" },
        { name: "apple-mobile-web-app-capable", content: "yes" },
        { property: "og:type", content: "website" },
        { property: "og:site_name", content: "Botcade" },
        { property: "og:url", content: siteUrl },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:image", content: preview },
        { property: "og:image:type", content: "image/png" },
        { property: "og:image:width", content: "1280" },
        { property: "og:image:height", content: "640" },
        { property: "og:image:alt", content: previewAlt },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
        { name: "twitter:image", content: preview },
        { name: "twitter:image:alt", content: previewAlt },
      ],
      link: [
        { rel: "canonical", href: siteUrl },
        { rel: "icon", href: "/favicon.ico", sizes: "16x16 32x32 48x48" },
        { rel: "icon", href: "/favicon-16x16.png", type: "image/png", sizes: "16x16" },
        { rel: "icon", href: "/favicon-32x32.png", type: "image/png", sizes: "32x32" },
        { rel: "icon", href: "/favicon-48x48.png", type: "image/png", sizes: "48x48" },
        { rel: "icon", href: "/favicon.svg", type: "image/svg+xml", sizes: "any" },
        { rel: "apple-touch-icon", href: "/apple-touch-icon.png", sizes: "180x180" },
        { rel: "mask-icon", href: "/icons/pinned-tab.svg", color: "#6a4ce6" },
        { rel: "manifest", href: "/site.webmanifest" },
      ],
    },
  },
});
