// Everything about where Rubrica lives. Change it here and nowhere else.
export const site = {
  // The address of the site. Its path is where every link starts.
  url: process.env.SITE_URL ?? 'https://rubrica-ui.pages.dev/',
  repo: 'https://github.com/caionunespn/rubrica',
  // True once the package is on npm and the repository is open to everyone. Until then the
  // site says so, and does not link to what others cannot see.
  released: false,
  rubro: 'https://rubro-ui.pages.dev/',
  // Where Rubro publishes the catalog that this tool makes of it.
  rubroCatalog: 'https://rubro-ui.pages.dev/stories/',
  rubroStories: 'https://github.com/caionunespn/rubro/tree/main/gallery/stories',
  bloodNative: 'https://github.com/erkamyaman/blood-native',
  bloodWeb: 'https://github.com/anomalyco/blood-web',
}
