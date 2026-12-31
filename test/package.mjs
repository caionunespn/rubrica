// Packs the tool, installs it in an app that never had it, and uses it as someone would.
// BLOOD_NATIVE_PACKAGE is what npm installs as blood-native: a version, or a file.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = fileURLToPath(new URL('..', import.meta.url))
const app = mkdtempSync(join(tmpdir(), 'rubrica-package-'))
const env = { ...process.env }
delete env.BLOOD_NATIVE
const npm = (args, cwd) => execFileSync(`npm ${args}`, { cwd, env, shell: true, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] })
const run = (...args) => {
  console.log(`rubrica ${args.join(' ')}`)
  const said = execFileSync(process.execPath, [join(app, 'node_modules/rubrica/bin/rubrica.mjs'), ...args], { cwd: app, env, encoding: 'utf8' })
  console.log(said.trim())
  return said
}

try {
  const [{ filename, files }] = JSON.parse(npm(`pack --json --ignore-scripts --pack-destination "${app}"`, here))
  assert.ok(!files.some(({ path }) => /test|\.rubrica|_tests|page\/.*\.blood$/.test(path)), files.map(({ path }) => path).join('\n'))
  writeFileSync(join(app, 'package.json'), JSON.stringify({ name: 'shop', private: true, main: 'blood-native/entry' }))
  cpSync(join(here, 'example/src'), join(app, 'src'), { recursive: true })
  npm(`install --no-audit --no-fund --legacy-peer-deps "${process.env.BLOOD_NATIVE_PACKAGE ?? 'blood-native@latest'}" "./${filename}"`, app)
  assert.match(run('new', '.', 'button'), /stories\/button\.blood is new/)
  assert.match(run('index'), /button\/usual/)
  assert.match(run('test', '.', '--update'), /2 stories opened, light and dark\. No problems\.\n4 pictures taken/)
  assert.match(run('test'), /4 pictures compared/)
  run('build', '.', '--out', join(app, 'site'))
  assert.ok(existsSync(join(app, 'site/preview/app.wasm')))
  assert.ok(readFileSync(join(app, 'site/index.html'), 'utf8').includes('button/usual'))
  assert.match(readFileSync(join(app, 'site/index.html'), 'utf8'), /<title>.+<\/title>/)
  console.log(`${files.length} files, all good with blood-native ${JSON.parse(readFileSync(join(app, 'node_modules/blood-native/package.json'), 'utf8')).version}: ${readdirSync(join(app, 'site')).join(', ')}`)
} finally {
  rmSync(app, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 })
}
