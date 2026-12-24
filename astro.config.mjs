import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// SITE_URL / BASE_PATH let a review deploy live somewhere other than production.
export default defineConfig({
  site: process.env.SITE_URL ?? 'https://deeppocketdaves.com',
  base: process.env.BASE_PATH ?? '/',
  trailingSlash: 'ignore',
  integrations: [sitemap()],
  // Every page on the old site keeps working.
  redirects: {
    '/pool-hall': '/#hall',
    '/leagues': '/#leagues',
    '/tournaments': '/#tournaments',
    '/events': '/#tournaments',
    '/bar': '/#bar',
    '/about': '/#family',
    '/gallery': '/#family',
    '/visit-us': '/#visit',
    '/faq': '/#rules',
  },
});
