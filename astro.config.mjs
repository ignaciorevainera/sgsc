// @ts-check
import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import sitemap from "@astrojs/sitemap";
import icon from "astro-icon";
import vercel from "@astrojs/vercel";
import { canonicalizeSitemapUrl, shouldIncludeInSitemap } from "./src/lib/sitemap.ts";

// https://astro.build/config
export default defineConfig({
  site: "https://sgsc.vercel.app",
  trailingSlash: "never",
  vite: {
    plugins: [tailwindcss()],
    server: {
      watch: {
        ignored: ["**/.vercel/**", "**/dist/**"],
      },
    },
  },
  integrations: [
    sitemap({
      filter: shouldIncludeInSitemap,
      serialize(item) {
        return {
          ...item,
          url: canonicalizeSitemapUrl(item.url),
        };
      },
    }),
    icon(),
  ],
  output: "server",
  adapter: vercel({
    imageService: true,
    webAnalytics: {
      enabled: true,
    },
  }),
  prefetch: {
    prefetchAll: false,
    defaultStrategy: "tap",
  },
  compressHTML: true,
});
