// Compiles the page of the catalog to page/dist. It needs the Blood that
// page/workspace.blood names, which is not the one of the apps.
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const page = fileURLToPath(new URL('../page', import.meta.url))
const dist = join(page, 'dist')
const RUNNER = ['blood-boot.min.js', 'blood-net.min.js']

/** Does nothing when page/dist is of the same source. */
export async function buildPage() {
  const sources = readdirSync(page).filter((name) => /\.(blood|lock)$/.test(name) && !name.endsWith('_tests.blood')).sort()
  const key = createHash('sha256').update(sources.map((name) => `${name}\n${readFileSync(join(page, name), 'utf8')}`).join('\n')).digest('hex')
  const mark = join(dist, 'source.txt')
  if (existsSync(mark) && readFileSync(mark, 'utf8') === key) return false
  mkdirSync(dist, { recursive: true })
  await Promise.all([compile(), fetchRunner()])
  writeFileSync(mark, key)
  return true
}

async function compile() {
  const args = ['build', 'page.bw_call', '-o', join(dist, 'page.wasm'), '--emit', 'cdylib', '--target', 'wasm32-unknown-unknown', '--opt', 'z', '--lto', 'full']
  const code = await new Promise((done, fail) => spawn('blood', args, { cwd: page, stdio: 'inherit' }).on('error', fail).on('exit', done))
  if (code !== 0) throw new Error('Blood could not compile the page.')
}

/** The scripts that run an app of blood-web are not in its Blood package, so they come from the same commit. */
async function fetchRunner() {
  const [, repo, rev] = /url: "https:\/\/github\.com\/(.+)\.git", rev: "(\w+)"/.exec(readFileSync(join(page, 'package.blood'), 'utf8'))
  await Promise.all(RUNNER.map(async (name) => {
    const response = await fetch(`https://raw.githubusercontent.com/${repo}/${rev}/js/${name}`)
    if (!response.ok) throw new Error(`${name} did not load: ${response.status}`)
    writeFileSync(join(dist, name), await response.text())
  }))
}

if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(await buildPage() ? 'page/dist is new' : 'page/dist was up to date')
