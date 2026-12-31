// When the server compiles, with a catalog that only counts.
import assert from 'node:assert/strict'
import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { setTimeout as pause } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { serve } from '../lib/serve.mjs'

process.env.BLOOD_NATIVE ??= fileURLToPath(new URL('../../blood-native/packages/blood-native', import.meta.url))

test('saves during a build get one more build, and only a new gallery reloads the preview', async () => {
  const root = mkdtempSync(join(tmpdir(), 'historias-'))
  for (const name of ['src', 'package.json']) cpSync(fileURLToPath(new URL(`../example/${name}`, import.meta.url)), join(root, name), { recursive: true })
  const wasm = join(root, 'out.wasm')
  let builds = 0
  const answers = ['one', 'one', new Error('Broken'), 'two']
  const catalog = {
    uses: (file) => file.endsWith('.blood'),
    async make() {
      const answer = answers[builds++]
      await pause(1000)
      if (answer instanceof Error) throw answer
      writeFileSync(wasm, answer)
      return { index: { components: [] }, wasm }
    },
  }
  const server = await serve(root, catalog, { port: 0 })
  const reader = (await fetch(`${server.url}preview/events`)).body.getReader()
  let heard = ''
  const listening = (async () => { for (let part; !(part = await reader.read()).done;) heard += Buffer.from(part.value) })().catch(() => {})
  const reloads = () => heard.split('"changed"').length - 1
  const save = (text) => writeFileSync(join(root, 'src/new.blood'), text)
  try {
    for (const text of ['a', 'b', 'c']) {
      await pause(90)
      save(text)
    }
    await pause(2300)
    assert.deepEqual([builds, reloads()], [2, 1])
    save('d')
    await pause(1400)
    assert.deepEqual([builds, reloads()], [3, 1])
    save('e')
    await pause(1400)
    assert.deepEqual([builds, reloads()], [4, 2])
    writeFileSync(join(root, 'notes.txt'), '')
    await pause(300)
    assert.equal(builds, 4)
  } finally {
    await server.close()
    await listening
    rmSync(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 })
  }
})
