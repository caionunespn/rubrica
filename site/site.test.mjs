// Every link of the built site goes somewhere, and the home page works in Chrome.
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { openChrome } from '../lib/chrome.mjs'
import { site } from './config.mjs'

const dist = fileURLToPath(new URL('dist', import.meta.url))
const pages = existsSync(dist) ? readdirSync(dist, { recursive: true }).filter((path) => path.endsWith('.html') && !/^(demo|phone.preview|google)/.test(path)) : []
const skip = !pages.length && 'build the site first'
const html = (page) => readFileSync(join(dist, page), 'utf8')
const idsOf = (page) => [...html(page).matchAll(/ id="([^"]+)"/g)].map(([, id]) => id)

test('every link goes somewhere', { skip }, () => {
  const { pathname } = new URL(site.url)
  const missing = []
  for (const page of pages) for (const [, link] of html(page).matchAll(/ (?:href|src)="([^"]+)"/g)) {
    if (/^(https?:|data:)/.test(link) && !link.startsWith(site.url)) continue
    const [path, hash] = link.replace(site.url, pathname).split('#')
    let file = path.startsWith(pathname) ? join(dist, path.slice(pathname.length)) : path ? join(dist, dirname(page), path) : join(dist, page)
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html')
    if (!existsSync(file)) missing.push(`${page}: ${link}`)
    else if (hash && !idsOf(relative(dist, file)).includes(hash)) missing.push(`${page}: ${link} has no such place`)
  }
  assert.deepEqual(missing, [])
})

test('search engines and social cards get what they need', { skip }, () => {
  const seen = new Map()
  const cards = new Set()
  const sitemap = readFileSync(join(dist, 'sitemap.xml'), 'utf8')
  for (const page of pages.filter((path) => path !== '404.html')) {
    const text = html(page)
    const url = text.match(/rel="canonical" href="([^"]+)"/)[1]
    assert.equal(url, site.url + page.replaceAll('\\', '/').replace('index.html', ''))
    assert.ok(sitemap.includes(`<loc>${url}</loc>`), `${page} is not in the sitemap`)
    for (const find of [/<title>([^<]+)/, /name="description" content="([^"]+)"/]) {
      const [, words] = text.match(find)
      assert.ok(!seen.has(words), `${page} says the same as ${seen.get(words)}`)
      seen.set(words, page)
    }
    const image = text.match(/property="og:image" content="([^"]+)"/)[1].slice(site.url.length)
    assert.ok(existsSync(join(dist, image)), `${page}: ${image} is missing`)
    assert.ok(!cards.has(image), `${page} has the card of another page`)
    cards.add(image)
    assert.ok(JSON.parse(text.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1])['@graph'].length >= 2)
  }
})

test('the demo has a title and a card', { skip }, () => {
  const text = html('demo/index.html')
  assert.match(text, /<title>[^<]+<\/title>/)
  const [, image] = text.match(/property="og:image" content="([^"]+)"/)
  assert.ok(existsSync(join(dist, image.slice(site.url.length))))
})

test('no page has an id twice', { skip }, () => {
  for (const page of pages) assert.equal(new Set(idsOf(page)).size, idsOf(page).length, page)
})

test('in Chrome', { skip }, async (t) => {
  process.argv[2] = '4811'
  let chrome
  before(async () => {
    await import('./serve.mjs')
    chrome = await openChrome()
    await chrome.scheme('light')
    await chrome.size(1440, 900)
    await chrome.go('http://localhost:4811/')
    await chrome.until('the controls', () => chrome.read('document.querySelector(".value")?.value'), 'Fruto Proibido')
  })
  after(() => chrome.close())
  const preview = (what) => chrome.read(`document.querySelector('.stand iframe').contentDocument.body.innerText.includes(${JSON.stringify(what)})`)
  const isPressed = (story) => chrome.read(`document.querySelector('[data-story="record/${story}"]').ariaPressed`)

  await t.test('a title in the margin opens its story', async () => {
    await chrome.read('document.querySelector(\'[data-story="record/sold_out"]\').click()')
    await chrome.until('the story', () => preview('Clara Nunes'), true)
    assert.deepEqual([await isPressed('sold_out'), await isPressed('last_one')], ['true', 'false'])
    await chrome.until('the control', () => chrome.read('document.querySelector("select.value").value'), 'Gone')
  })
  await t.test('a control in the code changes the story, and the link takes it along', async () => {
    await chrome.read('(() => { const input = document.querySelector(".value"); input.value = "Transa"; input.dispatchEvent(new Event("input")) })()')
    await chrome.until('the title', () => preview('Transa'), true)
    assert.match(await chrome.read('document.querySelector("[data-open]").href'), /story=record%2Fsold_out.*c\.title=Transa/)
  })
  await t.test('what the component sends is shown', async () => {
    await chrome.read('document.querySelector(\'[data-story="record/in_stock"]\').click()')
    await chrome.until('the story', () => preview('Add to bag'), true)
    const [x, y] = await chrome.read(`(() => {
      const frame = document.querySelector('.stand iframe')
      const button = frame.contentDocument.querySelector('[role=button]')
      button.scrollIntoView({ block: 'center' })
      const [out, box] = [frame, button].map((element) => element.getBoundingClientRect())
      return [out.x + box.x + box.width / 2, out.y + box.y + box.height / 2]
    })()`)
    await chrome.click(x, y)
    await chrome.until('the action', () => chrome.read('document.querySelector("[data-sent]").textContent'), 'add', 8000)
  })
  await t.test('the mode reaches the story, and stays after a reload', async () => {
    await chrome.read('document.querySelector("[data-theme-button]").click()')
    await chrome.until('the mode', () => chrome.read('document.querySelector(".stand iframe").contentDocument.documentElement.dataset.theme'), 'dark')
    await chrome.go('http://localhost:4811/pt/')
    await chrome.until('the mode', () => chrome.read('document.documentElement.dataset.theme'), 'dark')
  })
  await t.test('axe finds no problem, light and dark, wide and narrow', async () => {
    const axe = readFileSync(new URL('../node_modules/axe-core/axe.min.js', import.meta.url), 'utf8')
    for (const [path, width, mode] of [['', 1440, 'light'], ['pt/', 360, 'dark'], ['stories/', 1440, 'dark'], ['commands/', 360, 'light'], ['rubro/', 768, 'light'], ['404.html', 768, 'dark']]) {
      await chrome.size(width, 900)
      await chrome.go(`http://localhost:4811/${path}`)
      await chrome.until(path, () => chrome.read('document.readyState'), 'complete')
      await chrome.read(`document.documentElement.dataset.theme = "${mode}"`)
      await chrome.read('document.querySelectorAll(".signature").forEach((sign) => sign.classList.add("signed-now"))')
      await chrome.read(`${axe}; 1`)
      const found = await chrome.read('axe.run({ exclude: [["iframe"]] }, { iframes: false }).then(({ violations }) => violations.map(({ id, nodes }) => id + " " + nodes[0].html.slice(0, 160)))')
      assert.deepEqual(found, [], `${path} ${width} ${mode}`)
      assert.ok(await chrome.read('document.documentElement.scrollWidth <= innerWidth'), `${path} is wider than ${width}`)
    }
  })
  await t.test('no script failed', () => assert.deepEqual(chrome.errors, []))
})
