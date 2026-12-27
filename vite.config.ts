import { defineConfig } from "vite";
import vinext from "vinext";
import { cloudflare } from "@cloudflare/vite-plugin";
import { staticAssetsAdapter } from "@vinext/cloudflare/cache/static-assets-adapter";

export default defineConfig(({ command, isPreview }) => ({
  plugins: [
    vinext({
      cache: { cdn: staticAssetsAdapter() },
      prerender: { routes: "*" },
    }),
    // `vite dev` runs in Node: getCourse() reads public/data from disk, which the Workers runtime can't see.
    // Production never needs that read because every course page is prerendered at build time.
    (command === "build" || isPreview) &&
      cloudflare({
        viteEnvironment: {
          name: "rsc",
          childEnvironments: ["ssr"],
        },
      }),
  ],
}));
