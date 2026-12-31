// Finds the stories of an app, writes the gallery and compiles it.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { readDiagnostic, readDiagnostics, readJson, reached, withProblems } from './diagnostics.mjs'
import { galleryOf } from './gallery.mjs'
import { readComponents, titleOf } from './index.mjs'
import { toolsOf } from './native.mjs'
import { openWorkshop, write } from './workshop.mjs'

const idOf = (file) => file.slice('stories/'.length, -'.blood'.length)

/**
 * `only` names the components to compile, or none for all. `release` takes longer and
 * gives a smaller gallery. `phone` gives one with a list, in a folder of its own.
 */
export async function openCatalog(root, tools, { only = [], release = false, phone = false } = {}) {
  tools ??= await toolsOf(root)
  const shop = openWorkshop(root, tools, phone ? 'phone' : 'build')
  const { name = 'Stories' } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
  const written = (components) => galleryOf(components, phone && name)
  const place = join(root, '.historias/index.json')

  async function ask(project, args) {
    try {
      return readJson(await tools.blood(project, ['--json', ...args]))
    } catch (error) {
      if (!(error instanceof tools.BloodError)) throw error
      if (!error.message.includes('{')) throw error
      return readJson(error.message)
    }
  }

  const refusedBy = (answer) => (answer.diagnostics ?? []).map(readDiagnostic)

  async function callersOf(project, names) {
    const answer = await ask(project, ['show', ...names, '--callers'])
    return Object.fromEntries((answer.items ?? [answer]).map(({ target, callers }) => [target, (callers ?? []).map(({ name }) => name)]))
  }

  /** The signatures of every story file that loads, and what is wrong with the others. */
  async function load() {
    const unread = new Map()
    let project = shop.reopen()
    for (;;) {
      shop.fill([...unread.keys()])
      project ??= shop.finish(written([]))
      const answer = await ask(project, ['map', '--sig', 'stories', shop.app])
      if (answer.sigs) return { sigs: answer.sigs, unread }
      const refused = refusedBy(answer)
      const files = refused.filter(({ file }) => file?.startsWith('stories/') && file !== 'stories/package.blood' && !unread.has(file))
      if (files.length) for (const { file, message } of files) unread.set(file, message)
      else if (refused.some(({ file }) => file?.startsWith('gallery/'))) project = shop.finish(written([]))
      else throw new tools.BloodError(refused.map(({ message }) => message).join('\n\n') || JSON.stringify(answer))
    }
  }

  /** Asks the compiler only when a story changed, or an enum that a control offers. */
  let known
  async function describe() {
    const now = () => JSON.stringify([shop.stories(), known?.files ?? []].flat().map((file) => [file, shop.original(file)]))
    // A file that did not load may do so now, after a change in the app.
    if (known?.key === now() && !known.unread.size) {
      shop.fill([])
      return known
    }
    known = undefined
    const { sigs, unread } = await load()
    known = { unread, ...readComponents(sigs, shop.source) }
    known.key = now()
    return known
  }

  /** Leaves out what the compiler refuses, until the rest compiles. */
  async function compile(components, messages = new Map()) {
    const marked = withProblems(components, messages)
    const project = shop.finish(written(marked))
    try {
      return { components: marked, wasm: await tools.buildWasm(project, 'app.wasm', release ? [] : ['--dev']) }
    } catch (error) {
      if (!(error instanceof tools.BloodError)) throw error
      const more = new Map([...messages, ...await reached(readDiagnostics(error.message), (names) => callersOf(project, names))])
      if (written(withProblems(components, more)) === written(marked)) throw error
      return compile(components, more)
    }
  }

  function chosen({ components, unread }) {
    if (!only.length) return { components, unread }
    const lost = new Map([...unread].map(([file, problem]) => [idOf(file), [file, problem]]))
    const all = [...components.map(({ id }) => id), ...lost.keys()]
    const missing = only.find((id) => !all.includes(id))
    if (missing) throw new Error(`There is no component ${missing}. There are: ${all.sort().join(', ')}.`)
    return { components: components.filter(({ id }) => only.includes(id)), unread: new Map(only.filter((id) => lost.has(id)).map((id) => lost.get(id))) }
  }

  async function gallery() {
    const before = known
    const { components, unread } = chosen(await describe())
    try {
      return { unread, ...(await compile(components)) }
    } catch (error) {
      // What was known does not fit an app where something has another name now.
      if (!(error instanceof tools.BloodError) || known !== before) throw error
      known = undefined
      return gallery()
    }
  }

  const last = () => (existsSync(place) ? JSON.parse(readFileSync(place, 'utf8')).components : [])

  function publish(components, problem) {
    const index = { version: 1, ...(problem && { problem }), components }
    write(place, `${JSON.stringify(index, null, 2)}\n`)
    return index
  }

  return {
    /** The app with the gallery. */
    build: shop.build,
    /** Whether a file of the app, by its path in it, goes into the gallery. */
    uses: (file) => file.endsWith('.blood') && [shop.app, 'stories'].some((folder) => file.startsWith(`${folder}/`)),
    /** Runs the `*_tests.blood` beside the stories. Gives what Blood says when one fails, or null. */
    async test() {
      try {
        await shop.withTests(() => tools.blood(shop.reopen(), ['test', 'stories']))
        return null
      } catch (error) {
        if (!(error instanceof tools.BloodError)) throw error
        return error.message
      }
    },
    /** Gives the index and the compiled gallery. Without `wasm`, nothing can be shown, and `problem` says why. */
    async make() {
      try {
        const { unread, components, wasm } = await gallery()
        shop.helpEditor()
        const lost = [...unread].map(([file, problem]) => {
          const id = idOf(file)
          return { id, title: titleOf(id.split('/').at(-1)), file, controls: [], stories: [], problem }
        })
        const read = components.map(({ namespace, sends, messages, stories, ...rest }) => ({ ...rest, stories: stories.map(({ call, ...story }) => story) }))
        return { index: publish([...read, ...lost].sort((a, b) => a.id.localeCompare(b.id, 'en'))), wasm }
      } catch (error) {
        if (!(error instanceof tools.BloodError)) throw error
        return { index: publish(last(), error.message) }
      }
    },
  }
}
