// Writes the whole site to site/dist. This script collects the texts and the catalog of
// site/demo, and site/app, a program with blood-web, draws the pages from them. The
// compiled demos stay from one run to the next with `--no-demo`.
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { openCatalog } from '../lib/catalog.mjs'
import { writeSite } from '../lib/site.mjs'
import { escape, highlight } from './blood.mjs'
import { icon, signature, wordmark } from './brand.mjs'
import { site } from './config.mjs'
import { pages as en } from './content/en.mjs'
import { changes, pages as pt } from './content/pt.mjs'
import { ui } from './content/ui.mjs'

const at = (path) => fileURLToPath(new URL(path, import.meta.url))
const read = (path) => readFileSync(at(path), 'utf8').replaceAll('\r\n', '\n').trimEnd()
const dist = at('dist')
const base = new URL(site.url).pathname
const { version } = JSON.parse(read('../package.json'))
// The case shows files of Rubro, whose repository is beside this one.
const rubro = (file) => read(`${process.env.RUBRO ?? '../../rubro'}/gallery/stories/${file}`)

async function buildDemo(folder, options) {
  const made = await (await openCatalog(at('demo'), undefined, { ...options, release: true })).make()
  const problem = made.index.problem ?? made.index.components.find((component) => component.problem)?.problem
  if (problem) throw new Error(`site/demo does not compile: ${problem}`)
  rmSync(join(dist, folder), { recursive: true, force: true })
  await writeSite(at('demo'), made, join(dist, folder))
}
// The demo is shared as a link of its own, so it needs a card too.
function describeDemo() {
  const file = join(dist, 'demo/index.html')
  const [title, description, image] = ['A record shop in Rubrica', ui.en.demo, `${site.url}social/demo.png`]
  const properties = { title, description, image, url: `${site.url}demo/`, type: 'website', site_name: 'Rubrica', 'image:width': 1200, 'image:height': 630, 'image:alt': `${title}. ${description}` }
  writeFileSync(file, readFileSync(file, 'utf8').replace(/<title>.*?<\/title>/, () => `<title>${title}</title>
<meta name="description" content="${description}">
<meta name="twitter:card" content="summary_large_image">
${Object.entries(properties).map(([name, value]) => `<meta property="og:${name}" content="${value}">`).join('\n')}`))
}
if (!process.argv.includes('--no-demo') || !existsSync(join(dist, 'phone/preview/app.wasm'))) {
  await buildDemo('demo', {})
  describeDemo()
  await buildDemo('phone', { phone: true })
  const page = join(dist, 'phone/preview/index.html')
  writeFileSync(page, readFileSync(page, 'utf8').replace('</head>', '<style>.bn-scroll { scrollbar-width: none }</style>\n</head>'))
}
for (const entry of readdirSync(dist)) if (!['demo', 'phone'].includes(entry)) rmSync(join(dist, entry), { recursive: true, force: true })

const sun = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path class="half" d="M12 4a8 8 0 0 1 0 16z"/></svg>'

const slug = (text) => text.replace(/<[^>]+>/g, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&\w+;/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
// Short code such as --out must not break at its hyphens.
const whole = (html) => html.replace(/<code>([^<]{1,26})<\/code>/g, '<code class="whole">$1</code>')
const withIds = (html) => whole(html).replace(/<h([23])>(.*?)<\/h\1>/g, (_, level, text) => `<h${level} id="${slug(text)}">${text}</h${level}>`)

// The texts of a page are HTML with other things between them, which site/app draws.
// Until `blocksOf` takes them apart, each of those is JSON between two marks.
const MARK = '\u0001'
const put = (kind, value) => `${MARK}${JSON.stringify({ [kind]: { 0: value } })}${MARK}`
const blocksOf = (html) => html.split(MARK).flatMap((piece, i) => (i % 2 ? [JSON.parse(piece)] : piece.trim() ? [{ Html: { 0: withIds(piece.trim()) } }] : []))

const colored = (file, text) => (file.endsWith('.blood') ? highlight(text) : escape(text))
const output = (command, out) => `<span class="do">npx ${escape(command)}</span>\n${escape(out).replace(/^✗.*$/gm, '<del>$&</del>')}`
const a = (url, label) => `<a href="${url}">${label}</a>`

function helpers(lang) {
  const t = ui[lang]
  const code = (text, file) => put('Code', { file, text, html: colored(file, text) })
  return {
    site, a, code,
    c: (text) => `<code>${escape(text)}</code>`,
    k: (key) => `<kbd>${key}</kbd>`,
    link: (path, label) => a(`${base}${t.path}${path}`, label),
    root: (path, label) => a(`${base}${path}`, label),
    native: a(site.bloodNative, 'Blood Native'),
    web: a(site.bloodWeb, 'blood-web'),
    cmd: (text) => put('Command', text),
    plain: (text) => put('Output', escape(text)),
    run: (command, out) => put('Output', output(command, out)),
    note: (title, html) => put('Note', { title, html }),
    soon: site.published ? '' : put('Note', { title: t.soonTitle, html: `<p>${t.soon(a(`${base}${t.path}contributing/`, t.soonSteps))}</p>` }),
    table: (heads, rows) => put('Table', { heads, rows: rows.map((row) => row.map(whole)) }),
    file: (name) => code(read(`demo/stories/${name}.blood`), `stories/${name}.blood`),
    shot: (name, alt, caption) => put('Shot', { name, alt, caption, width: 1440, height: 900 }),
    tree: ([first, inside, second]) => `<ul class="tree"><li>${first}<ul>${inside.map((file) => `<li>${file}</li>`).join('')}</ul></li><li>${second}</li></ul>`,
    accepted: rubro('accepted.json'),
    badge: rubro('badge.blood'),
    look: rubro('look.blood').match(/\/\/\/ The page[\s\S]*?\n\}/)[0],
  }
}

// What a search engine reads about a page: the project on the home page, the way to it on the others.
function facts(lang, path, title, description) {
  const t = ui[lang]
  const person = { '@type': 'Person', name: 'Caio Nunes' }
  const home = `${site.url}${t.path}`
  const address = `${home}${path && `${path}/`}`
  const graph = path ? [
    { '@type': 'TechArticle', headline: title, description, url: address, inLanguage: t.lang, author: person, image: `${site.url}${card(lang, path)}` },
    { '@type': 'BreadcrumbList', itemListElement: [['Rubrica', home], [title, address]].map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) },
  ] : [
    { '@type': 'WebSite', name: 'Rubrica', url: home, description, inLanguage: t.lang, author: person },
    { '@type': 'SoftwareSourceCode', name: 'Rubrica', url: home, description, programmingLanguage: 'Blood', runtimePlatform: 'Blood Native', license: 'https://spdx.org/licenses/MIT.html', author: person, codeRepository: site.repo },
  ]
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replaceAll('<', '\\u003c')
}
const card = (lang, path) => (path ? `social/${lang}-${path}.png` : `social-${lang}.png`)

const TOP = ['installation', 'stories', 'rubro']
const PARTS = [['start', ['introduction', 'installation', 'stories']], ['use', ['catalog', 'phone', 'testing', 'publishing', 'commands']], ['project', ['rubro', 'contributing', 'changelog']]]
const paths = PARTS.flatMap(([, names]) => names)

function pageOf(lang, path, { title, description, lead, html }) {
  const blocks = blocksOf(html)
  const places = blocks.flatMap(({ Html }) => [...(Html?.[0] ?? '').matchAll(/<h2 id="([^"]+)">(.*?)<\/h2>/g)].map(([, id, text]) => ({ id, html: text })))
  return { path, title: `${title} · ${ui[lang].suffix}`, name: title, description, lead: whole(lead), card: card(lang, path), facts: facts(lang, path, title, description), places, blocks }
}

function changelog(lang) {
  const say = (text) => {
    if (lang === 'pt' && !changes[text]) throw new Error(`content/pt.mjs has no translation of "${text}"`)
    return escape(lang === 'pt' ? changes[text] : text).replace(/`([^`]+)`/g, '<code>$1</code>')
  }
  return read('../CHANGELOG.md').split(/^## /m).slice(1).map((part) => {
    const [head, ...lines] = part.trim().split('\n')
    const [, number, state] = /^(\S+)(?: \((.+)\))?/.exec(head)
    return `<h2>${number}${state ? ` (${say(state)})` : ''}</h2><ul>${lines.filter((line) => line.startsWith('- ')).map((line) => `<li>${say(line.slice(2))}</li>`).join('')}</ul>`
  }).join('\n')
}

// The file of the first story page, in parts: each story has its name in the margin, and
// the values of `State` are marked, so that the script can put a control there.
function plateOf(texts) {
  const file = 'stories/record.blood'
  const parts = read(`demo/${file}`).split('\n\n')
  const rows = parts.map((text) => {
    const [, story] = /^pub fn (\w+)\(\) -> State/m.exec(text) ?? []
    let html = highlight(text)
    if (text.startsWith('pub struct State')) html = html.split('\n').map((line) => line.replace(/^( +<span class="key">pub<\/span> )(\w+)(: .+ = )(.+)$/, '$1$2$3<span data-field="$2">$4</span>')).join('\n')
    return {
      story: story ? `record/${story}` : '',
      note: story ? shown(story) : text.startsWith('pub struct State') ? texts.controls : text.startsWith('pub fn draw') ? texts.draw : '',
      html,
    }
  })
  if (rows.filter(({ story }) => story).length !== 3 || !rows.some(({ html }) => html.includes('data-field'))) throw new Error(`${file} changed: the home page no longer finds its parts.`)
  return { file, label: texts.label, rows, preview: 'demo/preview/', live: texts.live, sent: texts.sent, nothing: texts.nothing, open: texts.open, open_url: 'demo/' }
}
const shown = (name) => (name[0].toUpperCase() + name.slice(1)).replaceAll('_', ' ')

const homeOf = (lang, page) => ({
  title: page.title, description: page.description, facts: facts(lang, '', page.title, page.description), card: card(lang, ''),
  h1: page.h1, lead: whole(page.lead), command: 'npm install --save-dev rubrica', soon: site.published ? '' : ui[lang].soonShort, first: page.first, read: page.read,
  plate: plateOf(page.plate),
  parts: page.parts.map((part) => ({ title: part.title, html: whole(part.html), more: part.more, more_path: part.path, output: part.output ? output(part.command, part.output) : '', caption: part.caption ?? '', phone: part.phone ? 'phone/preview/' : '', phone_title: part.phoneTitle ?? '' })),
  case_title: page.case.title, case_html: page.case.html, case_open: page.case.open, case_read: page.case.read, case_url: site.rubroCatalog,
  case_shot: { name: 'rubro', alt: page.case.alt, caption: '', width: 1440, height: 900 },
  tried_title: page.tried.title, tried_html: page.tried.html,
  tried: page.tried.rows.map(([place, about, state, ok]) => ({ place, about, state, ok })),
})

const languages = [['en', en], ['pt', pt]].map(([lang, pages]) => {
  const t = ui[lang]
  const other = ui[t.other]
  const h = helpers(lang)
  return {
    words: {
      lang: t.lang, locale: t.locale, other_lang: other.lang, other_locale: other.locale, other_name: other.itself, other_short: t.other.toUpperCase(), path: t.path, other_path: other.path,
      tagline: t.tagline, skip: t.skip, nav: t.nav, docs: t.docs, menu: t.menu, theme: t.theme,
      copy: t.copy, copied: t.copied, failed: t.failed, previous: t.prev, next: t.next, on_page: t.onPage, no_script: t.noScript, footer: t.footer, apart: t.apart,
      groups: PARTS.map(([title, names]) => ({ title: t[title], items: names.map((path) => ({ path, label: t[path], top: TOP.includes(path) })) })),
      places: [[site.repo, t.repo], [`${site.rubro}${t.path}`, 'Rubro'], [site.bloodNative, 'Blood Native']].map(([path, label]) => ({ path, label, top: false })),
    },
    pages: paths.map((path) => pageOf(lang, path, path === 'changelog' ? { ...pages.changelog(), html: changelog(lang) } : pages[path](h))),
    home: homeOf(lang, pages.home(h)),
  }
})

const app = at('app')
const styles = ['theme', 'tone', 'icon', 'button', 'badge', 'banner'].map((name) => join(app, `ui/${name}.css`)).filter(existsSync)
// Before the page is drawn, so that the mode does not change in front of the reader.
const early = `{
  const root = document.documentElement
  let theme
  try { theme = localStorage.getItem('rubrica-theme') } catch {}
  if (['light', 'dark'].includes(theme)) root.dataset.theme = theme
  root.classList.add('js')
}`
const data = {
  origin: new URL(site.url).origin, base, version, wordmark: wordmark(), signature, sun,
  styles: [...styles, at('src/style.css')], script: at('src/site.js'), early, languages,
  missing: { title: en.missing.title, parts: [['en', en], ['pt', pt]].map(([lang, { missing }]) => ({ lang: ui[lang].lang, path: ui[lang].path, ...missing })) },
}
writeFileSync(join(app, 'data.json'), JSON.stringify(data))
execFileSync('blood', ['run', 'docs.main', '--', 'data.json', dist], { cwd: app, stdio: 'inherit' })

cpSync(at('src/fonts'), join(dist, 'fonts'), { recursive: true })
cpSync(at('src/public'), dist, { recursive: true })
writeFileSync(join(dist, 'favicon.svg'), icon)
mkdirSync(join(dist, 'brand'), { recursive: true })
for (const [mode, red, ink] of [['light', '#C4122F', '#17171A'], ['dark', '#FF7387', '#F4F4F6']]) writeFileSync(join(dist, `brand/wordmark-${mode}.svg`), wordmark(`fill="${red}"`, `fill="${ink}"`))

const all = ['', ...paths.map((path) => `${path}/`)]
const alternates = (path) => [['en', path], ['pt-BR', `pt/${path}`], ['x-default', path]].map(([lang, to]) => `<xhtml:link rel="alternate" hreflang="${lang}" href="${site.url}${to}"/>`).join('')
writeFileSync(join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${all.flatMap((path) => [path, `pt/${path}`].map((to) => `<url><loc>${site.url}${to}</loc>${alternates(path)}</url>`)).join('\n')}\n</urlset>\n`)
writeFileSync(join(dist, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${site.url}sitemap.xml\n`)
// Cloudflare Pages reads this file. The demos are part of other pages, so they are not results of their own.
writeFileSync(join(dist, '_headers'), `/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: SAMEORIGIN
  Referrer-Policy: strict-origin-when-cross-origin
/demo/*
  X-Robots-Tag: noindex
/phone/*
  X-Robots-Tag: noindex
/assets/*
  Cache-Control: public, max-age=31536000, immutable
/fonts/*
  Cache-Control: public, max-age=2592000
`)
// Cloudflare Pages drops .html from addresses with a redirect. Google asks for its file by the full name.
writeFileSync(join(dist, `${site.google}.html`), `google-site-verification: ${site.google}.html`)
writeFileSync(join(dist, '_redirects'), `/${site.google}.html /${site.google} 200\n`)
writeFileSync(join(dist, `${site.indexNow}.txt`), site.indexNow)
console.log(`Wrote ${dist}: ${all.length * 2 + 1} pages.`)
