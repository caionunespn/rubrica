// `historias test` and `historias build`, with one mistake of each kind in an app.
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { extname, join } from 'node:path'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { openChrome } from '../lib/chrome.mjs'
import { buildPage } from '../lib/page.mjs'
import { TYPES } from '../lib/serve.mjs'

const example = fileURLToPath(new URL('../example', import.meta.url))
const bin = fileURLToPath(new URL('../bin/historias.mjs', import.meta.url))
process.env.BLOOD_NATIVE ??= fileURLToPath(new URL('../../blood-native/packages/blood-native', import.meta.url))
const root = mkdtempSync(join(tmpdir(), 'historias-'))
const at = (path) => join(root, path)
const PLAIN = `namespace stories.plain

pub struct State { pub width: f32 = 80.0 }

pub fn box() -> State { State {} }

pub fn draw(s: State, mut v: native.View<kit.Event>) {
    v.col("box", native.Style { width: s.width, height: 80.0, background: native.rgb(0x204080) }) { v => let _ = v }
}
`
const TROUBLE = `namespace stories.trouble

pub struct State { pub kind: u64 = 0 }

pub fn endless() -> State { State { kind: 1 } }

pub fn stops() -> State { State { kind: 2 } }

pub fn pale() -> State { State { kind: 3 } }

pub fn nameless() -> State { State { kind: 4 } }

pub fn good() -> State { State {} }

pub fn draw(s: State, mut v: native.View<kit.Event>) {
    let n: u64 = 0
    while s.kind == 1 { n = (n + 1) % 7 }
    if s.kind == 2 { let empty: Vec<u64> = []; let _ = empty[n] }
    if s.kind == 4 {
        v.col("press", native.Style { width: 48.0, height: 48.0 }) { v =>
            v.on_press(.Did("press"))
            v.role(.Button)
        }
    }
    v.col("page", native.Style { background: native.rgb(0xFFFFFF) }) { v =>
        v.text("words", "Words", native.Style { font_size: 16.0, color: native.rgb(if s.kind == 3 { 0xEEEEEE } else { 0x111111 }) })
    }
}
`

const run = (...args) => new Promise((done) => execFile(process.execPath, [bin, ...args], { env: process.env }, (error, stdout, stderr) => done({ code: error ? error.code : 0, text: stdout + stderr })))

before(async () => {
  await buildPage()
  for (const name of ['src', 'stories', 'package.json']) cpSync(join(example, name), at(name), { recursive: true })
  writeFileSync(at('stories/plain.blood'), PLAIN)
})
after(() => rmSync(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }))

test('pictures are taken, are the same the next time, and tell a change', async () => {
  const first = await run('test', root, 'plain')
  assert.equal(first.code, 0, first.text)
  assert.match(first.text, /1 stories opened.+No problems/)
  assert.match(first.text, /No pictures to compare with/)
  const taken = await run('test', root, 'plain', 'sheet', '--update')
  assert.match(taken.text, /6 pictures taken/)
  const same = await run('test', root, 'plain', 'sheet')
  assert.equal(same.code, 0, same.text)
  assert.match(same.text, /6 pictures compared/)

  writeFileSync(at('stories/plain.blood'), PLAIN.replace('80.0 }\n\npub fn box', '84.0 }\n\npub fn box'))
  const other = await run('test', root, 'plain')
  assert.equal(other.code, 1)
  assert.match(other.text, /✗ plain\/box \(light\)\n {2}It looks different/)
  assert.ok(existsSync(at('.historias/pictures/light/plain/box.png')))
  assert.equal((await run('test', root, 'plain', '--update')).code, 0)
  assert.equal((await run('test', root, 'plain')).code, 0)
})

test('each kind of mistake is found, and hides no other story', async () => {
  writeFileSync(at('stories/trouble.blood'), TROUBLE)
  writeFileSync(at('stories/typo.blood'), PLAIN.replace('stories.plain', 'stories.typo').replace('s.width', 's.wide'))
  rmSync(at('stories/pictures'), { recursive: true })
  const { code, text } = await run('test', root, 'plain', 'trouble', 'typo')
  assert.equal(code, 1)
  const failed = [...text.matchAll(/^✗ (.+)\n {2}(.+)/gm)].map(([, story, message]) => [story, message])
  const of = (story) => failed.filter(([name]) => name === story).map(([, message]) => message).join('\n')
  assert.match(of('typo'), /wide/)
  for (const theme of ['light', 'dark']) {
    assert.match(of(`trouble/endless (${theme})`), /does not answer/)
    assert.notEqual(of(`trouble/stops (${theme})`), '')
    assert.match(of(`trouble/pale (${theme})`), /color-contrast/)
    assert.match(of(`trouble/nameless (${theme})`), /aria-command-name/)
  }
  assert.equal(failed.length, 9, text)

  writeFileSync(at('stories/accepted.json'), '{ "trouble/pale": ["color-contrast"] }')
  assert.doesNotMatch((await run('test', root, 'trouble')).text, /trouble\/pale/)
})

test('a test in Blood beside the stories is run, and one that fails is said', async () => {
  const fine = await run('test', root, 'plain')
  assert.equal(fine.code, 0, fine.text)
  const file = at('stories/field_tests.blood')
  writeFileSync(file, readFileSync(file, 'utf8').replace('assert t.app.state.wrong', 'assert !t.app.state.wrong'))
  const broken = await run('test', root, 'plain')
  cpSync(join(example, 'stories/field_tests.blood'), file)
  assert.equal(broken.code, 1)
  assert.match(broken.text, /an email that is not one is refused/)
  assert.ok(!existsSync(at('.historias/build/stories/field_tests.blood')))
})

test('new begins stories that work, also in an app without any, and takes no file away', async () => {
  const app = at('fresh')
  for (const name of ['src', 'package.json']) cpSync(join(example, name), join(app, name), { recursive: true })
  const lost = await run('index', app)
  assert.match(lost.text, /Begin with: historias new/)
  assert.equal((await run('new', app, 'form/text_field')).code, 0)
  const made = await run('test', app)
  assert.equal(made.code, 0, made.text)
  assert.match(made.text, /2 stories opened/)
  assert.match((await run('new', app, 'form/text_field')).text, /is there already/)
  assert.match((await run('new', app, '../x')).text, /Give the component a name/)
})

test('a name that is not a component is said', async () => {
  const { code, text } = await run('index', root, 'buton')
  assert.equal(code, 1)
  assert.match(text, /There is no component buton\. There are: button, field/)
})

test('an app with a mistake gives no site', async () => {
  const { code, text } = await run('build', root, 'plain', 'typo')
  assert.equal(code, 1)
  assert.match(text, /Nothing was written/)
  assert.ok(!existsSync(at('.historias/site')))
})

test('the site works from a folder of any server, with its links and controls', async () => {
  mkdirSync(at('assets'), { recursive: true })
  const { code, text } = await run('build', root, 'button', 'field', '--out', at('out'))
  assert.equal(code, 0, text)
  const server = createServer((request, response) => {
    const { pathname } = new URL(request.url, 'http://localhost')
    const file = pathname.startsWith('/shop/stories/') && at(`out/${pathname.slice('/shop/stories/'.length)}${pathname.endsWith('/') ? 'index.html' : ''}`)
    if (!file || !existsSync(file)) {
      missing.push(pathname)
      return response.writeHead(404).end()
    }
    response.writeHead(200, { 'content-type': TYPES[extname(file).slice(1)] }).end(readFileSync(file))
  })
  const missing = []
  await new Promise((done) => server.listen(0, '127.0.0.1', done))
  const base = `http://localhost:${server.address().port}/shop/stories/`
  const chrome = await openChrome()
  // One site has one process, so the preview is a frame of the same page here.
  const shows = (words) => chrome.until('the preview', () => chrome.read(`document.querySelector('iframe')?.contentDocument?.getElementById('app')?.innerText.includes(${JSON.stringify(words)}) ?? false`), true)
  try {
    await chrome.size(1200)
    await chrome.go(base)
    await shows('Save')
    assert.match(await chrome.read('location.href'), /\/shop\/stories\/\?story=button\/primary/)
    await chrome.read('window.same = true')
    await chrome.press('[data-id="button/danger"]')
    await shows('Delete')
    assert.equal(await chrome.read('window.same'), true, 'the page was loaded again')
    assert.match(await chrome.read('location.href'), /\/shop\/stories\/\?story=button\/danger/)
    await chrome.go(`${base}?story=button/primary&theme=dark&c.label=Hello`)
    await shows('Hello')
    await chrome.read('history.pushState(null, "", "?story=field/empty&theme=dark"), dispatchEvent(new PopStateEvent("popstate"))')
    await shows('Email')
    assert.equal(await chrome.read('document.getElementById("state")'), null)
    await chrome.go(`${base}preview/#/button/danger`)
    await chrome.until('the preview alone', () => chrome.read('document.getElementById("app")?.innerText.includes("Delete")'), true)
    assert.deepEqual(missing.filter((path) => !path.endsWith('favicon.ico')), [])
    assert.deepEqual(chrome.errors, [])
  } finally {
    await chrome.close()
    server.closeAllConnections()
    server.close()
  }
})
