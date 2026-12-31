// Everything about where Rubrica lives. Change it here and nowhere else.
export const site = {
  // The address of the site. Its path is where every link starts.
  url: process.env.SITE_URL ?? 'https://rubrica-ui.pages.dev/',
  repo: 'https://github.com/caionunespn/rubrica',
  // True once the package is on npm. Until then the site says so.
  published: false,
  // The file that proves to Google Search Console who owns the address, and the key that
  // Bing and others ask for with IndexNow. Both are public by design.
  google: 'googlef522d59db993be6f',
  indexNow: '7c1f0b9e52d84a36b0e7d1c94f6a2358',
  rubro: 'https://rubro-ui.pages.dev/',
  // Where Rubro publishes the catalog that this tool makes of it.
  rubroCatalog: 'https://rubro-ui.pages.dev/stories/',
  rubroStories: 'https://github.com/caionunespn/rubro/tree/main/gallery/stories',
  bloodNative: 'https://github.com/erkamyaman/blood-native',
  bloodWeb: 'https://github.com/anomalyco/blood-web',
}
