// Takes the pictures of the site and of the README, which are kept in Git. Build the site
// and run serve.mjs first. RUBRO_CATALOG is another address of the catalog of Rubro.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { setTimeout as pause } from 'node:timers/promises'
import { openChrome } from '../lib/chrome.mjs'
import { icon, wordmark } from './brand.mjs'
import { site } from './config.mjs'
import { ui } from './content/ui.mjs'

const at = (path) => fileURLToPath(new URL(path, import.meta.url))
const local = process.env.SITE ?? 'http://localhost:4810/'
const rubro = process.env.RUBRO_CATALOG ?? site.rubroCatalog
const chrome = await openChrome()
const save = async (file) => writeFileSync(at(`src/public/${file}`), await chrome.picture())

process.on('uncaughtException', async (error) => {
  console.error(error)
  await chrome.close()
  process.exit(1)
})

mkdirSync(at('src/public/shots'), { recursive: true })
await chrome.size(1440, 900)
const shots = { catalog: `${local}demo/?story=record/last_one`, rubro: `${rubro}?story=calendar/picked` }
for (const [name, url] of Object.entries(shots)) for (const mode of ['light', 'dark']) {
  await chrome.scheme(mode)
  await chrome.go(`${url}&theme=${mode}`)
  await chrome.until(name, () => chrome.read('document.querySelector("iframe") && document.readyState'), 'complete', 15_000)
  await pause(2500)
  await save(`shots/${name}-${mode}.png`)
}

await chrome.scheme('light')
const font = readFileSync(at('src/fonts/atkinson.woff2')).toString('base64')
const page = (body, style) => `<!DOCTYPE html><style>@font-face { font-family: A; src: url(data:font/woff2;base64,${font}); font-weight: 200 800 } body { margin: 0; font-family: A } ${style}</style>${body}`
async function draw(html, width, height, file) {
  await chrome.size(width, height)
  await chrome.go(`${local}robots.txt`)
  await pause(200)
  await chrome.read(`document.open(), document.write(${JSON.stringify(html)}), document.close(), document.fonts.ready.then(() => true)`)
  await pause(200)
  await save(file)
}
const shot = readFileSync(at('src/public/shots/catalog-light.png')).toString('base64')
for (const lang of ['en', 'pt']) {
  await draw(page(`<div>${wordmark('fill="#fff"', 'fill="#fff"')}<h1>${ui[lang].tagline}</h1></div><img src="data:image/png;base64,${shot}">`, 'body { width: 1200px; height: 630px; overflow: hidden; background: #C4122F; color: #fff } div { position: absolute; left: 64px; top: 72px; width: 470px } svg { height: 84px } h1 { margin: 64px 0 0; font-size: 60px; line-height: 1.08; letter-spacing: -.02em } img { position: absolute; left: 580px; top: 72px; width: 960px; border-radius: 12px }'), 1200, 630, `social-${lang}.png`)
}
for (const [file, size] of [['favicon.png', 48], ['touch-icon.png', 180]]) await draw(page(size === 180 ? icon.replace('rx="46"', '') : icon, 'svg { display: block; width: 100vw }'), size, size, file)
if (chrome.errors.length) console.warn(chrome.errors)
await chrome.close()
