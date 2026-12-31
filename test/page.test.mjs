// The page in a real Chrome, on a real server, with files that are really saved.
import assert from 'node:assert/strict'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { request } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { setTimeout as pause } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { openCatalog } from '../lib/catalog.mjs'
import { buildPage } from '../lib/page.mjs'
import { serve } from '../lib/serve.mjs'
import { openChrome } from '../lib/chrome.mjs'

// Control, or Command on a Mac, which is what the page listens to there.
const SHORTCUT = process.platform === 'darwin' ? 4 : 2
const example = fileURLToPath(new URL('../example', import.meta.url))
process.env.BLOOD_NATIVE ??= fileURLToPath(new URL('../../blood-native/packages/blood-native', import.meta.url))
const root = mkdtempSync(join(tmpdir(), 'rubrica-'))
const at = (path) => join(root, path)
const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64')
let server
let chrome

before(async () => {
  await buildPage()
  for (const name of ['src', 'stories', 'package.json']) cpSync(join(example, name), at(name), { recursive: true })
  mkdirSync(at('assets'))
  writeFileSync(at('assets/photo.png'), PIXEL)
  writeFileSync(at('stories/trouble.blood'), `namespace stories.trouble

pub struct State { pub kind: u64 = 0 }

pub fn endless() -> State { State { kind: 1 } }

pub fn stops() -> State { State { kind: 2 } }

pub fn picture() -> State { State { kind: 3 } }

pub fn draw(s: State, mut v: native.View<kit.Event>) {
    let n: u64 = 0
    while s.kind == 1 { n = (n + 1) % 7 }
    if s.kind == 2 { let empty: Vec<u64> = []; let _ = empty[n] }
    v.image("photo", "asset:photo.png", .Contain, native.Style { width: 120.0, height: 120.0 })
}
`)
  ;[server, chrome] = await Promise.all([openCatalog(root).then((catalog) => serve(root, catalog, { port: 0 })), openChrome()])
  await chrome.size(1200)
  await chrome.scheme('light')
})
after(async () => {
  await Promise.all([chrome?.close(), server?.close()])
  rmSync(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 })
})

const open = (address) => chrome.go(server.url + address)
const text = (selector) => () => chrome.read(`document.querySelector(${JSON.stringify(selector)})?.innerText.trim()`)
const shows = (words) => chrome.until('the preview', () => chrome.inside(`document.getElementById('app').innerText.includes(${JSON.stringify(words)})`), true)
const title = (words) => chrome.until('the title', text('#title'), words)
const state = (words) => chrome.until('the state', text('#state'), words, 60_000)
const trouble = (words) => chrome.until('the message', async () => (await text('#broken')())?.includes(words), true)
const calm = () => chrome.until('no message', () => chrome.read('document.getElementById("broken")?.hidden'), true)
const focus = () => chrome.read('document.activeElement.dataset.id ?? document.activeElement.id')

/** The input of a control, for an expression in the page. */
const control = (name) => `[...document.querySelectorAll('.control')].find((each) => each.querySelector('.name').textContent === '${name}')?.querySelector('input, textarea, select')`
const shown = (name, wanted) => chrome.until(`the control ${name}`, () => chrome.read(`(() => { const at = ${control(name)}; return at?.type === 'checkbox' ? at.checked : at?.value })()`), wanted)
const pick = (name, value) => chrome.read(`(() => { const at = ${control(name)}; at.value = '${value}'; at.dispatchEvent(new Event('change', { bubbles: true })) })()`)
const write = async (name, words) => {
  await chrome.read(`(() => { const at = ${control(name)}; at.focus(); at.select() })()`)
  await chrome.type(words)
}
const address = (wanted) => chrome.until('the address', () => chrome.read('location.search'), wanted)
const actions = (...wanted) => chrome.until('the actions', () => chrome.read('[...document.querySelectorAll("#actions li")].map((line) => line.innerText.replace(/\\s+/g, " ").trim()).join("|")'), wanted.join('|'))
/**
 * A click on something inside the preview, by an expression that finds it. On a Mac, Chrome
 * gives a click to the page around a preview that it has not drawn yet. A picture makes it draw.
 */
async function tap(found) {
  for (let tries = 0; tries < 10; tries++) {
    await chrome.picture()
    const [x, y] = await chrome.inside(`(() => {
      const at = ${found}
      window.heard = false
      at.addEventListener('pointerdown', () => { heard = true }, { capture: true, once: true })
      const box = at.getBoundingClientRect()
      return [box.x + box.width / 2, box.y + box.height / 2]
    })()`)
    const [left, top] = await chrome.read('(() => { const box = document.querySelector("iframe").getBoundingClientRect(); return [box.x, box.y] })()')
    await chrome.click(left + x, top + y)
    for (let waits = 0; waits < 10; waits++) {
      if (await chrome.inside('heard')) return
      await pause(50)
    }
  }
  throw new Error(`No click reached ${found}`)
}
const labelled = (words) => `[...document.querySelectorAll('#app *')].findLast((each) => each.textContent === '${words}')`
/** What the preview holds is gone after a reload. */
const mark = () => chrome.inside('window.marked = true')
const marked = async () => assert.equal(await chrome.inside('window.marked'), true)

function change(path, from, to) {
  const before = readFileSync(at(path), 'utf8')
  assert.ok(before.includes(from))
  writeFileSync(at(path), before.replace(from, to))
  return () => writeFileSync(at(path), before)
}

test('it opens the first story and writes its address', async () => {
  await open('')
  await state('Up to date')
  await title('Button / Primary')
  await shows('Save')
  assert.equal(await chrome.read('location.search'), '?story=button/primary&theme=light')
  assert.equal(await chrome.read('document.querySelector("nav [aria-current]").dataset.id'), 'button/primary')
})

test('a story is found and opened with the keyboard alone', async () => {
  await chrome.key('k', SHORTCUT)
  assert.equal(await focus(), 'find')
  await chrome.type('field ERR')
  assert.equal(await chrome.read('[...document.querySelectorAll("nav li a")].filter((link) => link.checkVisibility()).map((link) => link.dataset.id).join()'), 'field/error')
  await chrome.key('ArrowDown')
  assert.equal(await focus(), 'field/error')
  await chrome.key('Enter')
  await title('Field / Error')
  await shows('Enter a valid email address')
  assert.equal(await focus(), 'field/error')
  await chrome.key('ArrowUp')
  await chrome.type('zzz')
  assert.match(await text('#none')(), /No story matches/)
  await chrome.key('Escape')
  assert.equal(await chrome.read('document.getElementById("none").hidden'), true)
})

test('the settings reach the preview, and their address opens the same', async () => {
  const same = async () => {
    await chrome.until('the preview', () => chrome.inside(`[document.documentElement.dataset.theme, getComputedStyle(document.getElementById('app')).direction, document.documentElement.dataset.text, innerWidth].join()`), 'dark,rtl,1.5,320')
    await shows('Enter a valid email address')
  }
  await chrome.press('[name=theme][value=dark]')
  await chrome.press('[name=dir][value=rtl]')
  await chrome.press('[name=width][value="320"]')
  await chrome.press('[name=text][value="100"]')
  await chrome.key('ArrowRight')
  await same()
  const address = await chrome.read('location.search')
  assert.equal(address, '?story=field/error&theme=dark&dir=rtl&text=150&width=320')
  assert.match(await chrome.read('document.querySelector("nav li a").href'), /\/\?story=button\/primary&theme=dark&dir=rtl/)
  await open(address)
  await title('Field / Error')
  await same()
})

test('back goes to the story before', async () => {
  await open('?story=button/primary&theme=light')
  await shows('Save')
  await chrome.press('[data-id="button/danger"]')
  await shows('Delete')
  await chrome.read('history.back()')
  await title('Button / Primary')
  await shows('Save')
  assert.equal(await chrome.read('document.title'), 'Primary · Button · rubrica-example')
})

test('the bar follows the address, also after it was used', async () => {
  const theme = (value) => chrome.until('the bar', () => chrome.read('document.querySelector("[name=theme]:checked").value'), value)
  await open('?story=button/primary&theme=light')
  await shows('Save')
  await chrome.press('[name=theme][value=dark]')
  await theme('dark')
  await chrome.press('[data-id="button/danger"]')
  await shows('Delete')
  await chrome.press('[name=theme][value=light]')
  await theme('light')
  await chrome.read('history.back()')
  await theme('dark')
  await chrome.until('the preview', () => chrome.inside('document.documentElement.dataset.theme'), 'dark')
})

test('the arrow keys, Home and End go through the list only', async () => {
  await chrome.key('k', SHORTCUT)
  await chrome.key('ArrowDown')
  assert.equal(await focus(), 'button/primary')
  await chrome.key('End')
  assert.equal(await focus(), 'trouble/picture')
  await chrome.key('ArrowUp')
  assert.equal(await focus(), 'trouble/stops')
  await chrome.key('Home')
  assert.equal(await focus(), 'button/primary')
  await chrome.key('ArrowUp')
  assert.equal(await focus(), 'find')
})

test('a plain native box is drawn without its name over it', async () => {
  await open('?story=sortable/four&theme=light')
  await shows('Jurema')
  assert.equal(await chrome.inside(`[...document.querySelectorAll('[data-name=RCTView]')].map((box) => getComputedStyle(box, '::before').content).join()`), Array(8).fill('none').join())
})

test('a story does not start where another one was scrolled to', async () => {
  const top = (value, before = '') => chrome.until('the scroll', () => chrome.inside(`${before}[...document.querySelectorAll('.bn-scroll')].map((box) => box.scrollTop).join()`), value)
  await open('?story=sortable/many&theme=light')
  await shows('Song 20')
  // A story that has just begun may not keep its scroll yet.
  const scroll = () => top('200', `document.querySelector('.bn-scroll').scrollTop = 200; `)
  await scroll()
  await chrome.press('#restart')
  await top('0')
  await scroll()
  await chrome.press('[data-id="sortable/four"]')
  await shows('Jurema')
  await top('0')
})

test('restart begins the story again', async () => {
  await open('?story=sheet/open&theme=light')
  await shows('Soul')
  await chrome.inside(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`)
  await chrome.until('the sheet', () => chrome.inside(`document.getElementById('app').innerText.includes('Soul')`), false)
  await chrome.press('#restart')
  await shows('Soul')
})

test('a story that never ends or stops leaves the page and the next story working', async () => {
  await open('?story=button/primary&theme=light')
  await shows('Save')
  await chrome.press('[data-id="trouble/endless"]')
  await trouble('The story does not answer')
  await chrome.press('[data-id="button/danger"]')
  await shows('Delete')
  await calm()
  await open('?story=field/empty&theme=light')
  await shows('Email')
  await chrome.press('[data-id="trouble/stops"]')
  await chrome.until('the preview', () => chrome.inside('document.getElementById("problem").hidden'), false)
  await chrome.press('[data-id="button/primary"]')
  await shows('Save')
})

test('a control changes the open story, without a build or a reload', async () => {
  await open('?story=button/primary&theme=light')
  await shows('Save')
  await shown('label', 'Save')
  await shown('kind', 'Primary')
  await mark()
  await chrome.read('window.states = []; new MutationObserver(() => states.push(document.getElementById("state").textContent)).observe(document.getElementById("state"), { childList: true, characterData: true, subtree: true })')
  const color = () => chrome.inside(`(() => { let at = ${labelled('Send & go')}; while (at && getComputedStyle(at).backgroundColor === 'rgba(0, 0, 0, 0)') at = at.parentElement; return at && getComputedStyle(at).backgroundColor })()`)
  await write('label', 'Send & go')
  await shows('Send & go')
  const primary = await color()
  await pick('kind', 'Danger')
  await chrome.until('another colour', async () => { const now = await color(); return !!now && now !== primary }, true)
  await address('?story=button/primary&theme=light&c.label=Send+%26+go&c.kind=Danger')
  await marked()
  assert.deepEqual(await chrome.read('states'), [])
})

test('the address of a changed story opens the same, and Reset ends that', async () => {
  await open(await chrome.read('location.search'))
  await shows('Send & go')
  await shown('label', 'Send & go')
  await shown('kind', 'Danger')
  await chrome.press('#controls header button')
  await shows('Save')
  await shown('label', 'Save')
  await shown('kind', 'Primary')
  await address('?story=button/primary&theme=light')
})

test('what the story sends is listed, the same as a count', async () => {
  await actions()
  await tap(labelled('Save'))
  await actions('press')
  await tap(labelled('Save'))
  await actions('press 2 times')
  await pick('state', 'Disabled')
  await shown('state', 'Disabled')
  await tap(labelled('Save'))
  await actions('press 2 times')
  await chrome.press('#actions header button')
  await actions()
})

test('the controls follow what is done in the story', async () => {
  await open('?story=field/empty&theme=light')
  await shows('We send the receipt here.')
  await shown('wrong', false)
  // Chrome may take the keyboard back from a preview that has just opened.
  await chrome.until('the keyboard in the field', async () => {
    await tap('document.querySelector("#app input")')
    await pause(100)
    return chrome.inside('document.hasFocus() && document.activeElement.matches("input")')
  }, true)
  await chrome.type('ana')
  await shown('email', 'ana')
  await actions('Email("ana")')
  await tap(labelled('Check'))
  await shows('Enter a valid email address')
  await shown('wrong', true)
  await actions('Check', 'Email("ana")')
  await chrome.read(`${control('wrong')}.click()`)
  await shows('We send the receipt here.')
  await shown('email', 'ana')
  await address('?story=field/empty&theme=light&c.wrong=false')
  await write('email', 'bia@example.com')
  await chrome.until('the field', () => chrome.inside('document.querySelector("#app input").value'), 'bia@example.com')
})

test('fast writing in the middle of a text keeps every letter and the caret', async () => {
  await open('?story=button/primary&theme=light')
  await shown('label', 'Save')
  await shows('Save')
  await chrome.read(`(() => { const at = ${control('label')}; at.focus(); at.setSelectionRange(2, 2) })()`)
  const letters = 'the quick brown fox'
  await Promise.all([...letters].map((letter) => chrome.type(letter)))
  await shows(`Sa${letters}ve`)
  await address('?story=button/primary&theme=light&c.label=Sathe+quick+brown+foxve')
  await shown('label', `Sa${letters}ve`)
  assert.equal(await chrome.read(`${control('label')}.selectionStart`), 2 + letters.length)
})

test('a number that is not one is said and changes nothing', async () => {
  await open('?story=trouble/picture&theme=light')
  await shown('kind', '3')
  await write('kind', '4x')
  await chrome.until('the reason', text('#refused'), 'Write a whole number from 0 that fits in u64.')
  assert.equal(await chrome.read(`${control('kind')}.getAttribute('aria-invalid')`), 'true')
  await write('kind', '4')
  await chrome.until('no reason', () => chrome.read('document.querySelector("#refused")'), null)
  await address('?story=trouble/picture&theme=light&c.kind=4')
  await write('kind', '')
  await chrome.until('the reason', async () => !!(await text('#refused')()), true)
  await chrome.read(`${control('kind')}.blur()`)
  await shown('kind', '4')
  await address('?story=trouble/picture&theme=light&c.kind=4')
})

test('a story that opens again after a save keeps the chosen values', async () => {
  await open('?story=field/empty&theme=light&c.email=ana')
  await shown('email', 'ana')
  await write('email', 'bia')
  await address('?story=field/empty&theme=light&c.email=bia')
  const mend = change('stories/field.blood', 'We send the receipt here.', 'Only for the receipt.')
  await shows('Only for the receipt.')
  await shown('email', 'bia')
  await chrome.until('the field', () => chrome.inside('document.querySelector("#app input").value'), 'bia')
  mend()
  await shows('We send the receipt here.')
  await open('?story=button/primary&theme=light')
  await shows('Save')
})

test('a save shows up, also one with an error', async () => {
  const mend = change('stories/button.blood', '"Save"', '"Keep"')
  await shows('Keep')
  const fix = change('stories/button.blood', 'label: "Delete"', 'label: 3')
  await chrome.until('the mark', () => chrome.read('!!document.querySelector("nav [data-id=\'button/danger\'] svg")'), true)
  await shows('Keep')
  await chrome.press('[data-id="button/danger"]')
  await trouble('stories/button.blood:13')
  fix()
  await shows('Delete')
  await calm()
  mend()
})

test('an app that cannot be read keeps the last version on the screen', async () => {
  await state('Up to date')
  const mend = change('src/ui/note.blood', 'pub fn note<Msg>(', 'pub fn note<Msg>(((')
  await state('Does not compile')
  await trouble('src/ui/note.blood')
  await shows('Delete')
  mend()
  await state('Up to date')
  await calm()
})

test('a component opens with all of its stories, each in the chosen theme', async () => {
  await open('?story=button&theme=dark')
  await title('Button')
  await chrome.until('the frames', () => chrome.read('document.querySelectorAll("#whole iframe").length'), 3)
  await chrome.until('a story in one', () => chrome.inside('document.getElementById("app").innerText.trim() !== "" && document.documentElement.dataset.theme'), 'dark')
  assert.equal(await chrome.read('document.getElementById("work").hidden && document.getElementById("restart").hidden'), true)
  await chrome.read('document.querySelector("#whole h2 a").click()')
  await title('Button / Primary')
  assert.equal(await chrome.read('document.getElementById("whole")'), null)
})

test('what the controls changed is given as a story, which compiles', async () => {
  await open('?story=button/primary&c.label=Say+%22hi%22+for+%241&c.kind=Danger')
  await chrome.until('the code', () => chrome.read('document.querySelector("#keep pre")?.innerText.startsWith("pub fn my_story")'), true)
  const code = await chrome.read('document.querySelector("#keep pre").innerText')
  writeFileSync(at('stories/button.blood'), `${readFileSync(at('stories/button.blood'), 'utf8')}\n${code}\n`)
  await chrome.until('the new story', () => chrome.read('Boolean(document.querySelector("[data-id=\\"button/my_story\\"]"))'), true, 60_000)
  await state('Up to date')
  await open('?story=button/my_story')
  await shows('Say "hi" for $1')
  cpSync(join(example, 'stories/button.blood'), at('stories/button.blood'))
  await chrome.until('the old stories', () => chrome.read('Boolean(document.querySelector("[data-id=\\"button/my_story\\"]"))'), false, 60_000)
  await state('Up to date')
})

test('an address without a story says so', async () => {
  await open('?story=button/gone')
  await trouble('There is no story at button/gone')
})

test('it fits a narrow window, with the list behind a button', async () => {
  await chrome.size(320, 640)
  await open('?story=trouble/picture&theme=light')
  await chrome.until('the picture', () => chrome.inside('[...document.images].some((image) => image.naturalWidth === 1)'), true)
  assert.equal(await chrome.read('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), true)
  assert.equal(await chrome.read('document.querySelector("nav").checkVisibility()'), false)
  assert.equal(await chrome.read('document.getElementById("panel").checkVisibility()'), true)
  await chrome.size(320, 900)
  await chrome.until('the space under the preview', () => chrome.read('Math.round(document.querySelector("#stage").getBoundingClientRect().bottom - document.querySelector("iframe").getBoundingClientRect().bottom)'), 16)
  await chrome.press('#toggle')
  await chrome.press('[data-id="button/primary"]')
  await title('Button / Primary')
  assert.equal(await chrome.read('document.querySelector("nav").checkVisibility()'), false)
  await chrome.size(1200)
})

test('the server gives only what belongs to the catalog, to this computer', async () => {
  const get = (path, host) => new Promise((done) => request(server.url, { path, headers: host && { host } }, (response) => done(response.resume().statusCode)).end())
  assert.equal(await get('/preview/assets/photo.png'), 200)
  assert.equal(await get('/preview/assets/..%2Fpackage.json'), 404)
  assert.equal(await get('/preview/assets/%'), 404)
  assert.equal(await get('/', 'elsewhere.example'), 404)
})

test('nothing failed in the page', () => assert.deepEqual(chrome.errors, []))
