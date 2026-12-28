export default defineNuxtConfig({
  devtools: { enabled: false },
  modules: [
    "@nuxt/image",
    "@nuxt/fonts",
    "@nuxtjs/seo",
    "@nuxt/content",
    "nuxt-viewport",
    "@unlazy/nuxt",
  ],
  image: {
    provider: "ipx",
    // The screen sizes predefined by `@nuxt/image`:
    screens: {
      xs: 320,
      sm: 640,
      md: 768,
      lg: 1080,
      xl: 1280,
      xxl: 1536,
      "2xl": 1536,
    },
  },
  viewport: {
    breakpoints: {
      desktop: 1024,
      desktopMedium: 1280,
      desktopWide: 1600,

      mobile: 320,
      mobileMedium: 375,
      mobileWide: 425,

      tablet: 768,
      xs: 320,
      sm: 640,
      md: 768,
      lg: 1024,
      xl: 1280,
      xxl: 1536,
      "2xl": 1536,
    },

    cookie: {
      expires: 365, // 365 days
      name: "viewport",
      path: "/",
      sameSite: "Strict",
      secure: true,
    },

    defaultBreakpoints: {
      desktop: "desktop",
      mobile: "mobile",
      tablet: "tablet",
    },

    fallbackBreakpoint: "desktop",

    feature: "minWidth",
  },
  sourcemap: true,
  ssr: true,
  nitro: {
    compressPublicAssets: true,
    prerender: {
      crawlLinks: true,
      failOnError: false,
    },
  },
  devServer: {
    host: "localhost",
    // Each wtx worktree gets its own port in FRONTEND_PORT. The main checkout keeps 3000.
    port: Number(process.env.FRONTEND_PORT) || 3000,
  },
  vite: {
    server: {
      fs: {
        // Nuxt 3.17 asks Vite for files by short path (/pages/index.vue). Since 6.4.6 Vite only
        // accepts full paths, so without this list every page answers 403 in dev.
        // Remove it when Nuxt is updated to 3.18 or later.
        allow: ["/node_modules", "/.nuxt", "/app.vue", "/pages", "/components", "/composables", "/plugins"],
      },
    },
  },
  site: {
    url: "https://moitiemoitiemoitie.ch/",
    name: "Collectif Moitié Moitié Moitié",
    description:
      "Le site du Collectif de théâtre Moitié Moitié Moitié. Leurs spectacles, leurs projets, leurs actualités.",
  },
  app: {
    head: {
      title: "Moitié Moitié Moitié",
      charset: "utf-8",
      viewport: "width=device-width",
    },
  },

  compatibilityDate: "2024-08-26",
});
