import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { fit } from '../lib/kit.mjs'

const library = process.env.BLOOD_NATIVE ?? fileURLToPath(new URL('../../blood-native/packages/blood-native', import.meta.url))
const kit = readFileSync(new URL('../kit/embed.blood', import.meta.url), 'utf8')

test('the kit is written for the blood-native that it is developed with', () => assert.equal(fit(kit, library), kit))

function other(t, view, more = '') {
  const root = mkdtempSync(join(tmpdir(), 'historias-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  mkdirSync(join(root, 'blood/native'), { recursive: true })
  writeFileSync(join(root, 'blood/native/view.blood'), `${view}\n${more}`)
  writeFileSync(join(root, 'blood/native/cmds.blood'), CMDS)
  return root
}
const CMDS = 'pub enum Cmd<Msg> {\n    Send { msg: Msg }\n    Blur\n    Say { words: str, loud: bool }\n}\n\npub struct Cmds<Msg> {\n    list: Vec<Cmd<Msg>> = []\n    now: i64 = 0\n}\n'
const VIEW = 'pub struct View<Msg> {\n    pub env: Env = Env {}\n    msgs: Vec<Msg> = []\n    reply: Option<Msg> = .None\n    fresh: u32 = 0\n}\n'

test('it follows the fields of another version', (t) => {
  const text = fit(kit, other(t, VIEW, '    v.tree.nodes[i].press = v.keep(move msg)'))
  assert.deepEqual([...text.matchAll(/swap\(mut a\.(\w+)/g)].map(([, name]) => name), ['env', 'fresh'])
  assert.match(text, /press = later/)
  assert.match(text, /Cmds<C> \{ now: out\.now \} \}/)
  assert.match(text, /=> \.None\n {8}\.Blur => \.Some\(\.Blur\)\n {8}\.Say \{ words, loud \} => \.Some\(\.Say \{ words: words\.clone\(\), loud \}\)\n {4}\}/)
  assert.doesNotMatch(text, /failed = later/)
})

test('it refuses a version that keeps messages where it cannot follow', (t) => {
  assert.throws(() => fit(kit, other(t, VIEW, '    v.secret = v.keep(move msg)')), /keeps messages in secret/)
  assert.throws(() => fit(kit, other(t, 'pub struct Other {}')), /does not know/)
})
