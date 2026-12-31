// The gallery on a phone. Expo runs in a folder of its own, `.historias/expo`, which gets
// a gallery only after it compiled. So a mistake in a story leaves the last one on the phone.
import { spawn } from 'node:child_process'
import { cpSync, existsSync, readFileSync, realpathSync, watch } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, relative, sep } from 'node:path'
import { mirror, write } from './workshop.mjs'

const AFTER_SAVE_MS = 60

// shortcut: an app that needs other packages of Blood than blood-native does not build here, add its deps then.
const PACKAGE = `Package {
    name: "gallery"
    deps: [Dep { name: "native", source: .Path { path: "../.blood-native/native" } }]
}
`

const CONFIG = `const { getConfig } = require('expo/config')

const { name, slug, scheme, version, orientation, userInterfaceStyle, ios, android } = getConfig(require('node:path').join(__dirname, '../..')).exp
module.exports = { name, slug, scheme, version, orientation, userInterfaceStyle, ios: { bundleIdentifier: ios?.bundleIdentifier }, android: { package: android?.package } }
`

const metroOf = (folders) => `const { getDefaultConfig } = require('expo/metro-config')
const { withBloodNative } = require('blood-native/metro')

const config = getDefaultConfig(__dirname)
module.exports = withBloodNative({ ...config, watchFolders: [...config.watchFolders, ...${JSON.stringify(folders)}] })
`

/** The folders that Metro has to read besides its own: where the packages of the app are. */
export function packageFolders(root) {
  const { resolve } = createRequire(join(root, 'package.json'))
  const places = ['expo', 'react-native', 'blood-native'].map((name) => {
    const place = realpathSync(dirname(resolve(`${name}/package.json`)))
    const at = place.lastIndexOf(`${sep}node_modules${sep}`)
    return at < 0 ? place : place.slice(0, at + `${sep}node_modules`.length)
  })
  return [...new Set(places)]
}

/** Writes the app that Expo runs, without the gallery. */
export function prepare(root, { options }) {
  const app = join(root, '.historias/expo')
  write(join(app, 'package.json'), `${JSON.stringify({ name: 'gallery', private: true, main: './index.js', 'blood-native': { ...options, app: 'gallery' } }, null, 2)}\n`)
  // Metro gives an address to the first file, which cannot be above its folder.
  write(join(app, 'index.js'), "import 'blood-native/entry'\n")
  write(join(app, 'app.config.js'), CONFIG)
  write(join(app, 'metro.config.js'), metroOf(packageFolders(root)))
  if (existsSync(join(root, 'assets'))) cpSync(join(root, 'assets'), join(app, 'assets'), { recursive: true })
  return app
}

/**
 * Gives a compiled gallery to Expo, as one package. blood-native knows only the packages of
 * an app, and builds again when something in the folder of the app changes.
 */
export function hand(build, app, source) {
  for (const [from, to] of [[source, 'source'], ['stories', 'stories'], ['.historias/kit', 'kit']]) mirror(join(build, from), join(app, 'gallery', to), ['package.blood'])
  write(join(app, 'gallery/package.blood'), PACKAGE)
  write(join(app, 'gallery/main.blood'), readFileSync(join(build, 'gallery/main.blood'), 'utf8'))
}

export async function phone(root, tools, catalog, { args = [], say, problemsOf }) {
  const project = tools.openProject(root)
  const source = relative(root, project.app).replaceAll(sep, '/')
  const app = prepare(root, project)

  async function make() {
    const { index, wasm } = await catalog.make()
    for (const problem of problemsOf(index)) say(problem)
    if (wasm) hand(catalog.build, app, source)
    return Boolean(wasm)
  }

  if (!await make()) throw new Error('No gallery was compiled.')
  let last = Promise.resolve()
  let timer
  const watcher = watch(root, { recursive: true }, (_, changed) => {
    if (!catalog.uses(changed?.replaceAll('\\', '/') ?? '')) return
    clearTimeout(timer)
    timer = setTimeout(() => { last = last.then(make).catch((error) => say(error.message)) }, AFTER_SAVE_MS)
  })
  say('A story has a link of its own: the address that Expo shows, then /--/ and its name, such as /--/button/primary.')
  const expo = spawn(process.execPath, [createRequire(join(root, 'package.json')).resolve('expo/bin/cli'), 'start', ...args], { cwd: app, stdio: 'inherit' })
  const code = await new Promise((done, fail) => expo.on('exit', done).on('error', fail))
  clearTimeout(timer)
  watcher.close()
  return code ?? 1
}
