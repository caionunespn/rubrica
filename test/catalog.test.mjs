// One app that is changed step by step, as somebody at work would. Needs Blood.
import assert from 'node:assert/strict'
import { cpSync, existsSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { openCatalog } from '../lib/catalog.mjs'

const example = fileURLToPath(new URL('../example', import.meta.url))
process.env.BLOOD_NATIVE ??= fileURLToPath(new URL('../../blood-native/packages/blood-native', import.meta.url))
const root = mkdtempSync(join(tmpdir(), 'historias-'))
const at = (path) => join(root, path)
const read = (path) => readFileSync(at(path), 'utf8')
let catalog

before(async () => {
  for (const name of ['src', 'stories', 'package.json']) cpSync(join(example, name), at(name), { recursive: true })
  catalog = await openCatalog(root)
})
after(() => rmSync(root, { recursive: true, force: true }))

const ids = (index) => index.components.flatMap(({ stories }) => stories.map(({ id }) => id))
const broken = ({ components }) => components.flatMap(({ id, problem, stories }) => problem ? [id] : stories.filter((story) => story.problem).map((story) => story.id))
const shown = () => [...read('.historias/build/gallery/main.blood').matchAll(/if id == "(.+?)"/g)].map(([, id]) => id)

function change(path, from, to) {
  const text = read(path)
  assert.ok(text.includes(from), `${path} has no ${from}`)
  writeFileSync(at(path), text.replace(from, to))
  return () => writeFileSync(at(path), text)
}

async function working() {
  const { index, wasm } = await catalog.make()
  assert.equal(index.problem, undefined)
  assert.ok(existsSync(wasm))
  assert.deepEqual(JSON.parse(read('.historias/index.json')), index)
  return index
}

test('every story is found, in the order of its file', async () => {
  const index = await working()
  assert.deepEqual(broken(index), [])
  assert.deepEqual(ids(index).slice(0, 6), ['button/primary', 'button/danger', 'button/busy', 'field/empty', 'field/error', 'field/disabled'])
  const [button] = index.components
  assert.equal(button.stories[0].about, 'The main action of a screen.')
  assert.deepEqual(button.controls.map(({ kind }) => kind), ['text', 'choice', 'choice'])
  assert.deepEqual(button.controls[2].choices, ['Ready', 'Busy', 'Disabled'])
})

test('a new file, a renamed story, a renamed file and a deleted one', async () => {
  writeFileSync(at('stories/note.blood'), 'namespace stories.note\n\npub struct State {}\n\npub fn hint() -> State { State {} }\n\npub fn draw(s: State, mut v: native.View<kit.Event>) {\n    let _ = s\n    app.rubro.note(mut v, "note", "Help")\n}\n')
  change('stories/button.blood', 'pub fn danger()', 'pub fn delete()')
  renameSync(at('stories/sheet.blood'), at('stories/panel.blood'))
  change('stories/panel.blood', 'namespace stories.sheet', 'namespace stories.panel')
  rmSync(at('stories/sortable.blood'))
  const index = await working()
  assert.deepEqual(broken(index), [])
  assert.deepEqual(index.components.map(({ id }) => id), ['button', 'field', 'note', 'panel'])
  assert.ok(ids(index).includes('button/delete') && !ids(index).includes('button/danger'))
  assert.deepEqual(shown(), ids(index))
})

test('stories that are wrong are alone, and come back', async () => {
  const others = change('stories/field.blood', 'wrong: true', 'wrong: 3')
  const mend = change('stories/button.blood', 'kind: .Danger', 'kind: .Nothing')
  const index = await working()
  assert.deepEqual(broken(index), ['button/delete', 'field/error'])
  assert.match(index.components[0].stories[1].problem, /stories\/button\.blood:13/)
  assert.ok(shown().includes('button/primary') && !shown().includes('button/delete'))
  mend()
  others()
  assert.deepEqual(broken(await working()), [])
})

test('a file that cannot be read and one with a wrong `draw` leave the others', async () => {
  const mend = [change('stories/panel.blood', 'pub fn open() -> State {', 'pub fn open( -> {'), change('stories/field.blood', 'editable: s.editable', 'editable: 3')]
  const index = await working()
  assert.deepEqual(broken(index), ['field', 'panel'])
  assert.deepEqual(shown(), ['button/primary', 'button/delete', 'button/busy', 'note/hint'])
  for (const undo of mend) undo()
  assert.deepEqual(broken(await working()), [])
})

test('a component of the app that is wrong stops only its stories', async () => {
  const mend = change('src/ui/sheet.blood', 'let dark = v.env.dark', 'let dark: str = v.env.dark')
  const index = await working()
  assert.deepEqual(broken(index), ['panel'])
  assert.match(index.components.find(({ id }) => id === 'panel').problem, /src\/ui\/sheet\.blood/)
  mend()
  assert.deepEqual(broken(await working()), [])
})

test('a function of the app that got another name stops the story that calls it', async () => {
  const mend = change('src/ui/sheet.blood', 'pub fn sheet<Msg', 'pub fn drawer<Msg')
  assert.deepEqual(broken(await working()), ['panel'])
  mend()
  assert.deepEqual(broken(await working()), [])
})

test('an app that cannot be read says so and keeps the list', async () => {
  const mend = change('src/ui/note.blood', 'pub fn note<Msg>(', 'pub fn note<Msg>(((')
  const { index, wasm } = await catalog.make()
  assert.equal(wasm, undefined)
  assert.match(index.problem, /src\/ui\/note\.blood/)
  assert.equal(index.components.length, 4)
  mend()
  assert.deepEqual(broken(await working()), [])
})
