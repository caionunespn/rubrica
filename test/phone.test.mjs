import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { galleryOf } from '../lib/gallery.mjs'
import { hand, packageFolders, prepare } from '../lib/phone.mjs'

function folder(t) {
  const root = mkdtempSync(join(tmpdir(), 'historias-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  return root
}

function put(root, files) {
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(join(root, name, '..'), { recursive: true })
    writeFileSync(join(root, name), text)
  }
}

const bloodFiles = (at) => readdirSync(at, { recursive: true }).map((name) => name.replaceAll('\\', '/')).filter((name) => name.endsWith('.blood')).sort()

const installed = (at) => Object.fromEntries(['expo', 'react-native', 'blood-native'].map((name) => [`${at}node_modules/${name}/package.json`, `{"name":"${name}"}`]))

test('Metro reads the packages of the app, also when they are above it', (t) => {
  const root = folder(t)
  put(root, { 'app/package.json': '{}', ...installed('') })
  assert.deepEqual(packageFolders(join(root, 'app')).map((path) => path.replaceAll('\\', '/').split('/').slice(-2).join('/')), [`${root.replaceAll('\\', '/').split('/').at(-1)}/node_modules`])
})

test('Expo gets an app with the options and the pictures of the real one', (t) => {
  const root = folder(t)
  put(root, { 'package.json': '{}', 'assets/ana.png': 'x', ...installed('') })
  const app = prepare(root, { options: { app: 'src', engine: 'native', blood: '0.0.25' } })
  assert.deepEqual(JSON.parse(readFileSync(join(app, 'package.json'), 'utf8'))['blood-native'], { app: 'gallery', engine: 'native', blood: '0.0.25' })
  assert.ok(existsSync(join(app, 'assets/ana.png')))
})

test('the gallery is one package, which follows the app and is written only when it changed', (t) => {
  const root = folder(t)
  const [build, app] = [join(root, 'phone'), join(root, 'expo')]
  put(build, { 'src/a.blood': '1', 'src/package.blood': 'app', 'stories/b.blood': '1', 'stories/gone.blood': '1', '.historias/kit/c.blood': '1', 'gallery/main.blood': '1', 'gallery/package.blood': 'three packages' })
  hand(build, app, 'src')
  const files = () => bloodFiles(join(app, 'gallery'))
  assert.deepEqual(files(), ['kit/c.blood', 'main.blood', 'package.blood', 'source/a.blood', 'stories/b.blood', 'stories/gone.blood'])
  const times = () => files().map((name) => statSync(join(app, 'gallery', name)).mtimeMs)
  const before = times()
  hand(build, app, 'src')
  assert.deepEqual(times(), before)
  put(build, { 'src/a.blood': '2' })
  rmSync(join(build, 'stories/gone.blood'))
  hand(build, app, 'src')
  assert.equal(readFileSync(join(app, 'gallery/source/a.blood'), 'utf8'), '2')
  assert.ok(!files().includes('stories/gone.blood'))
})

test('only the gallery of a phone has the list, and it reports nothing', () => {
  const components = [{ id: 'button', title: 'Button', namespace: 'stories.button', msg: undefined, controls: [], stories: [] }]
  assert.ok(!galleryOf(components).includes('kit.list'))
  assert.ok(galleryOf(components, 'Shop').includes('kit.list(mut c, "Shop"'))
  assert.ok(!/kit\.(report|drawn)/.test(galleryOf(components, 'Shop')))
})
