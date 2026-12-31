// Opens every story in Chrome, light and dark: it has to answer, axe-core must find
// nothing, and it has to look like its picture, if there is one.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, sep } from 'node:path'
import { setTimeout as pause } from 'node:timers/promises'
import { openChrome } from './chrome.mjs'
import { serve } from './serve.mjs'

const AXE = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8')
const RULES = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']
/** They judge how the preview turns what a phone knows into ARIA, not the component. */
const OF_THE_PREVIEW = ['aria-allowed-attr', 'aria-required-attr', 'aria-prohibited-attr', 'label-content-name-mismatch']
const THEMES = ['light', 'dark']
const LOAD_MS = 20_000
const ANSWER_MS = 5000
/** How far a colour may be from the picture, of 255. */
const NEAR = 16

const STILL = `document.head.append(Object.assign(document.createElement('style'), { textContent: '* { animation: none !important; transition: none !important; caret-color: transparent !important }' }))`
const SETTLED = `new Promise((done) => {
  const end = performance.now() + 2000
  let before = null
  const look = () => {
    const now = document.getElementById('app').innerHTML
    if (now === before || performance.now() > end) return done(true)
    before = now
    setTimeout(look, 60)
  }
  look()
})`
const STOPPED = `(() => { const problem = document.getElementById('problem'); return problem.hidden ? '' : problem.innerText.trim() || 'It stopped.' })()`
const REFUSED = `axe.run('#app', { runOnly: ${JSON.stringify(RULES)}, rules: ${JSON.stringify(Object.fromEntries(OF_THE_PREVIEW.map((rule) => [rule, { enabled: false }])))}, resultTypes: ['violations'] }).then(({ violations }) => violations.map(({ id, help, nodes }) => ({ id, help, html: nodes.map(({ html }) => html) })))`
const show = (ask) => `new Promise((done) => {
  addEventListener('message', function hear({ data }) {
    if (data?.type !== 'shown' || data.id !== ${ask.id}) return
    removeEventListener('message', hear)
    done(true)
  })
  postMessage(${JSON.stringify({ type: 'show', start: true, values: '', set: '', dir: 'ltr', text: 100, ...ask })}, origin)
})`
const different = (pictures) => `(async () => {
  const [a, b] = await Promise.all(${JSON.stringify(pictures.map((bytes) => `data:image/png;base64,${bytes.toString('base64')}`))}.map(async (src) => {
    const image = Object.assign(new Image(), { src })
    await image.decode()
    const on = new OffscreenCanvas(image.width, image.height).getContext('2d')
    on.drawImage(image, 0, 0)
    return on.getImageData(0, 0, image.width, image.height)
  }))
  if (a.width !== b.width || a.height !== b.height) return true
  return a.data.some((value, at) => Math.abs(value - b.data[at]) > ${NEAR})
})()`

/**
 * `made` is what `make` of a catalog gave. Gives what is wrong, as `{ id, theme, message }`.
 * `update` takes the pictures anew instead of comparing with them.
 */
export async function check(root, made, { update = false } = {}) {
  const failures = []
  const good = []
  for (const { id, problem, stories } of made.index.components) {
    if (problem) failures.push({ id, message: problem })
    else for (const story of stories) story.problem ? failures.push({ id: story.id, message: story.problem }) : good.push(story.id)
  }
  // { "modal/open": ["aria-command-name"] }: what axe-core says of a story and does not hold on a phone.
  const list = join(root, 'stories/accepted.json')
  const accepted = existsSync(list) ? JSON.parse(readFileSync(list, 'utf8')) : {}
  if (!good.length) return { failures, count: 0, pictures: 0 }

  // They depend on the fonts of the system, so each one has its own.
  const kept = join(root, 'stories/pictures', process.platform)
  const fresh = join(root, '.historias/pictures')
  rmSync(fresh, { recursive: true, force: true })
  const compares = !update && existsSync(kept)
  let pictures = 0
  let asked = 0
  let chrome = null
  const server = await serve(root, { uses: () => false, make: async () => made }, { port: 0 })

  const answer = (expression, time) => Promise.race([chrome.read(expression), pause(time, null, { ref: false })])
  async function start() {
    chrome ??= await openChrome()
    await chrome.size(393, 852)
    await chrome.calm()
    await chrome.go(`${server.url}preview/`)
    await chrome.until('the preview', () => chrome.read('document.readyState'), 'complete', LOAD_MS)
    await chrome.read(STILL)
    await chrome.read(AXE)
  }

  /** Gives whether the next story can open in the same page. */
  async function look(id, theme, first) {
    const fail = (message) => failures.push({ id, theme, message })
    const shown = await answer(show({ id: ++asked, story: id, theme }), first ? LOAD_MS : ANSWER_MS) && await answer(SETTLED, ANSWER_MS)
    if (!shown) {
      fail('It does not answer. It may be in a loop that never ends.')
      await chrome.close()
      chrome = null
      return false
    }
    const stopped = await chrome.read(STOPPED)
    if (stopped) {
      fail(stopped)
      return false
    }
    for (const { id: rule, help, html } of await chrome.read(REFUSED)) if (!accepted[id]?.includes(rule)) fail(`${help} (${rule})\n${[...new Set(html)].slice(0, 3).join('\n')}`)
    if (!update && !compares) return true

    const name = join(theme, `${id}.png`)
    const picture = await chrome.picture()
    const old = join(kept, name)
    if (update) save(old, picture)
    else if (!existsSync(old)) fail('It has no picture yet. Take it with --update.')
    else {
      const before = readFileSync(old)
      if (!before.equals(picture) && await chrome.read(different([before, picture]))) {
        save(join(fresh, name), picture)
        fail(`It looks different.\nbefore: ${old}\nnow: ${join(fresh, name)}`)
      }
    }
    pictures += 1
    return true
  }

  try {
    await server.built
    let ready = false
    for (const theme of THEMES) for (const id of good) {
      const first = !ready
      if (first) await start()
      ready = await look(id, theme, first)
    }
  } finally {
    await Promise.all([chrome?.close(), server.close()])
  }
  return { failures, count: good.length, pictures }
}

/** Removes the pictures of stories that are gone. Only for a run with every component. */
export function forget(root, { components }) {
  const kept = join(root, 'stories/pictures', process.platform)
  if (!existsSync(kept)) return
  const known = new Set(components.flatMap(({ stories }) => stories.map(({ id }) => `${id}.png`)))
  for (const name of readdirSync(kept, { recursive: true })) {
    const id = name.replaceAll(sep, '/').split('/').slice(1).join('/')
    if (id.endsWith('.png') && !known.has(id)) rmSync(join(kept, name))
  }
}

function save(file, bytes) {
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, bytes)
}
