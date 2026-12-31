import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readDiagnostic, reached, withProblems } from '../lib/diagnostics.mjs'
import { galleryOf } from '../lib/gallery.mjs'
import { aboutOf, bodyOf, casesOf, choicesOf, fieldsOf, readComponents, split, titleOf } from '../lib/index.mjs'
import { galleryPackage } from '../lib/workshop.mjs'

test('fields are read with their texts, brackets and comments', () => {
  const text = 'namespace a;\n/// Of { one }\npub struct State {\n    pub a: str = "x, } y" // , pub no: str\n    pub b: Vec<str> = ["1", "2"], pub c: Map<str, u64>\n    hidden: bool = true\n    pub d: app.Kind = .One\n}'
  assert.deepEqual(fieldsOf(bodyOf(text, 'State')), [{ name: 'a', type: 'str' }, { name: 'b', type: 'Vec<str>' }, { name: 'c', type: 'Map<str, u64>' }, { name: 'd', type: 'app.Kind' }])
  assert.deepEqual(split('a: X = { v => f(v) }, b'), ['a: X = { v => f(v) }', 'b'])
})

test('only an enum without data is a choice', () => {
  const choices = (text) => choicesOf(bodyOf(text, 'Kind') ?? '')
  assert.deepEqual(choices('/// Is { it }\npub enum Kinder { No }\npub enum Kind { One, Two }\npub enum More { A }'), ['One', 'Two'])
  assert.deepEqual(choices('pub enum Kind {\n    One // first\n    Two\n}'), ['One', 'Two'])
  assert.equal(choices('pub enum Kind { One, Two(str) }'), null)
  assert.equal(choices('pub enum Kind { One'), null)
})

test('a message is read with what it holds', () => {
  assert.deepEqual(casesOf('\n    @old\n    Check\n    Moved { from: u64, to: Vec<(u8, str)> = [] }\n    Pair(str, app.Kind), '), [
    { name: 'Check', holds: [] },
    { name: 'Moved', holds: [{ name: 'from', type: 'u64' }, { name: 'to', type: 'Vec<(u8, str)>' }] },
    { name: 'Pair', holds: [{ type: 'str' }, { type: 'app.Kind' }] },
  ])
  assert.equal(casesOf('One, Two = 3'), null)
})

test('the gallery names messages and reads values of every kind', () => {
  const kind = { type: 'Kind', kind: 'choice', choices: ['One', 'Two'] }
  const text = galleryOf([{
    namespace: 'stories.a', sends: 'Msg', stories: [{ id: 'a/one', call: 'one' }],
    controls: [{ name: 'n', type: 'u8', kind: 'whole' }, { name: 'on', type: 'bool', kind: 'switch' }, { name: 'k', ...kind }, { name: 'list', type: 'Vec<str>', kind: 'none' }],
    messages: [{ name: 'Moved', holds: [{ name: 'to', type: 'u64', kind: 'whole' }, { name: 'at', type: 'Spot', kind: 'none' }] }, { name: 'Pick', holds: [kind] }],
  }])
  assert.match(text, /at\.n = std\.num\.parse_u8\(value\.text\) \?\? at\.n/)
  assert.match(text, /at\.on = std\.num\.parse_bool/)
  assert.match(text, /if value\.text == "One" \{ at\.k = \.One \} else if/)
  assert.match(text, /priv fn choice0\(x: stories\.a\.Kind\)/)
  assert.match(text, /\.Moved \{ to: x0, at: _ \} => "Moved \{ to: \$\{"\$\{x0\}"\}, at: … \}"/)
  assert.doesNotMatch(text, /list/)
})

test('the lines above a story are about it', () => {
  const text = '/// Other.\npub fn a() -> State {}\n\n/// One\n/// two.\n@inline\npub fn b() -> State {}\n\npub fn c() -> State {}\n'
  assert.deepEqual(['a', 'b', 'c'].map((call) => aboutOf(text, call)), ['Other.', 'One two.', ''])
})

test('a name becomes a title', () => {
  assert.equal(titleOf('long_text'), 'Long text')
  assert.equal(titleOf('longText'), 'Long text')
})

const fn = (name, sig) => ({ name: `stories.a.${name}`, file: 'stories/a.blood', kind: 'fn', sig })
const state = { name: 'stories.a.State', file: 'stories/a.blood', kind: 'struct', sig: 'pub struct State' }
const story = fn('one', 'pub fn one() -> State')
const only = (sigs) => readComponents(sigs, () => 'pub struct State {}\npub fn one() -> State {}').components

test('a file says what it lacks', () => {
  const draw = fn('draw', 'pub fn draw(s: State, mut v: native.View<kit.Event>)')
  assert.equal(only([state, story, draw])[0].problem, undefined)
  assert.match(only([story, draw])[0].problem, /needs a `pub struct State`/)
  assert.match(only([state, story])[0].problem, /needs `pub fn draw/)
  assert.match(only([state, draw])[0].problem, /has no story/)
  assert.match(only([state, story, fn('draw', 'pub fn draw(s: State)')])[0].problem, /has to be/)
  assert.match(only([state, story, fn('draw', 'pub fn draw(s: State, mut v: native.View<Msg>)')])[0].problem, /needs `pub fn on/)
  assert.match(only([state, story, fn('draw', 'pub fn draw(s: State, mut v: native.View<app.Msg>)')])[0].problem, /sends app\.Msg/)
})

test('a file that only helps others is not a component', () => {
  assert.deepEqual(only([fn('song', 'pub fn song() -> str')]), [])
})

test('what is refused reaches the stories that use it', async () => {
  const read = readDiagnostic('[check] rejected type_mismatch: expected `bool` (app.ui.edge) at src/ui/a.blood:73:84 (expr 75)\n  --> x')
  assert.deepEqual([read.stage, read.symbol, read.file, read.line], ['check', 'app.ui.edge', 'src/ui/a.blood', 73])
  const uses = { 'app.ui.edge': ['app.ui.card', 'app.ui.edge'], 'app.ui.card': ['stories.a.draw', 'gallery.draw'] }
  const messages = await reached([read], async (names) => Object.fromEntries(names.map((name) => [name, uses[name] ?? []])))
  const [a, b] = withProblems([{ namespace: 'stories.a', stories: [{ call: 'one' }] }, { namespace: 'stories.b', stories: [{ call: 'one' }] }], messages)
  assert.match(a.problem, /app\.ui\.edge/)
  assert.equal(b.problem, undefined)
})

test('the names of functions are read with and without their namespace', () => {
  const text = 'namespace stories.a\npub struct State { pub on: bool }\npub fn one() -> State { State {} }\n'
  const read = (before) => readComponents([
    { name: 'stories.a.State', kind: 'struct', file: 'stories/a.blood', sig: 'pub struct State' },
    { name: 'stories.a.one', kind: 'fn', file: 'stories/a.blood', sig: `pub fn ${before}one() -> State` },
    { name: 'stories.a.draw', kind: 'fn', file: 'stories/a.blood', sig: `pub fn ${before}draw(s: State, mut v: native.View<kit.Event>)` },
  ], () => text).components
  assert.equal(read('')[0].problem, undefined)
  assert.equal(read('')[0].stories[0].id, 'a/one')
  assert.deepEqual(read('stories.a.'), read(''))
})

test('the gallery lists the packages of the stories, as it names their types', () => {
  const text = galleryPackage('Package {\n    name: "stories"\n    deps: [\n        Dep { name: "native", source: .Path { path: "../.blood-native/native" } }\n        Dep { name: "shop", source: .Path { path: "../src" } }\n    ]\n}\n')
  assert.match(text, /^Package \{\n {4}name: "gallery"/)
  assert.deepEqual([...text.matchAll(/Dep \{ name: "(\w+)"/g)].map(([, name]) => name).sort(), ['kit', 'native', 'shop', 'stories'])
})
