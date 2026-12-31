// The copy of an app that the gallery is built in: `.historias/build`, or `.historias/phone`
// for the one of a phone. It has the same folders as the app, so the paths in every
// package.blood fit, and a file that does not load can be left out of it.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { fit } from './kit.mjs'
import { libraryOf } from './native.mjs'

const kit = fileURLToPath(new URL('../kit', import.meta.url))

const NEEDS = { native: '../.blood-native/native', kit: '../.historias/kit', stories: '../stories' }

/**
 * The gallery names types of what the stories use, so it lists the same packages. It is a
 * folder beside `stories`, so their paths fit.
 */
export function galleryPackage(stories) {
  const missing = Object.entries(NEEDS).filter(([name]) => !new RegExp(`Dep\\s*\\{\\s*name:\\s*"${name}"`).test(stories))
  const deps = missing.map(([name, path]) => `\n        Dep { name: "${name}", source: .Path { path: "${path}" } }`).join('')
  return stories.replace(/name:\s*"[^"]*"/, 'name: "gallery"').replace(/deps:\s*\[/, (start) => `${start}${deps}\n`)
}

const slashes = (path) => path.replaceAll(sep, '/')

export function write(path, text) {
  if (existsSync(path) && readFileSync(path, 'utf8') === text) return
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, text)
}

const bloodIn = (folder) => existsSync(folder)
  ? readdirSync(folder, { recursive: true }).map(slashes).filter((name) => name.endsWith('.blood') && !name.endsWith('_tests.blood'))
  : []

/** Makes the Blood in `to` the same as in `from`, but for `leftOut`. */
export function mirror(from, to, leftOut = []) {
  const wanted = bloodIn(from).filter((name) => !leftOut.includes(name))
  for (const name of bloodIn(to)) if (!wanted.includes(name)) rmSync(join(to, name))
  for (const name of wanted) write(join(to, name), readFileSync(join(from, name), 'utf8'))
}

export function openWorkshop(root, { openProject, syncProject }, folder) {
  const app = openProject(root)
  const stories = join(root, 'stories')
  if (!existsSync(join(stories, 'package.blood'))) throw new Error(`There are no stories in ${root}. Begin with: historias new ${relative(process.cwd(), root) || '.'} button`)
  const build = join(root, '.historias', folder)
  const appFolder = slashes(relative(root, app.app))
  write(join(root, '.historias/.gitignore'), '*\n')
  for (const to of [join(root, '.historias/kit'), join(build, '.historias/kit')]) {
    mirror(kit, to, ['embed.blood'])
    write(join(to, 'embed.blood'), fit(readFileSync(join(kit, 'embed.blood'), 'utf8'), libraryOf(root)))
  }
  write(join(build, 'package.json'), `${JSON.stringify({ name: 'gallery', private: true, main: 'blood-native/entry', 'blood-native': { ...app.options, app: 'gallery' } }, null, 2)}\n`)
  return {
    root,
    build,
    app: appFolder,
    stories: () => bloodIn(stories).filter((name) => name !== 'package.blood').map((name) => `stories/${name}`),
    fill(leftOut) {
      mirror(app.app, join(build, appFolder))
      mirror(stories, join(build, 'stories'), leftOut.map((file) => file.slice('stories/'.length)))
    },
    /** The text of a file in the app, and in its copy. */
    original: (file) => (existsSync(join(root, file)) ? readFileSync(join(root, file), 'utf8') : null),
    source: (file) => readFileSync(join(build, file), 'utf8').replaceAll('\r\n', '\n'),
    /** The gallery of the last time, if there is one. */
    reopen: () => (existsSync(join(build, 'gallery/main.blood')) && existsSync(join(build, 'workspace.blood')) ? openProject(build) : null),
    /** Writes the gallery and what blood-native needs around it. */
    finish(main) {
      write(join(build, 'gallery/main.blood'), main)
      write(join(build, 'gallery/package.blood'), galleryPackage(readFileSync(join(stories, 'package.blood'), 'utf8')))
      const project = openProject(build)
      syncProject(project)
      addMembers(join(build, 'workspace.blood'), [appFolder, 'stories', '.historias/kit'])
      return project
    },
    /** Puts the tests of the stories in the copy while `run` runs, if there are any. */
    async withTests(run) {
      const tests = existsSync(stories) ? readdirSync(stories, { recursive: true }).map(slashes).filter((name) => name.endsWith('_tests.blood')) : []
      if (!tests.length) return null
      try {
        for (const name of tests) write(join(build, 'stories', name), readFileSync(join(stories, name), 'utf8'))
        return await run()
      } finally {
        for (const name of tests) rmSync(join(build, 'stories', name), { force: true })
      }
    },
    /** Lets an editor find the stories. blood-native takes them out again when it builds the app. */
    helpEditor() {
      const file = join(root, 'workspace.blood')
      if (existsSync(file)) addMembers(file, ['stories', '.historias/kit'])
    },
  }
}

export function addMembers(file, names) {
  const text = readFileSync(file, 'utf8')
  const missing = names.filter((name) => !text.includes(`"${name}"`))
  if (missing.length) write(file, text.replace(/members:\s*\[/, (start) => `${start}${missing.map((name) => `"${name}", `).join('')}`))
}
