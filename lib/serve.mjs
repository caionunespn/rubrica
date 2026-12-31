// The catalog in a browser: the page, the preview it shows in a frame, and a new gallery
// after every save.
import { existsSync, readFileSync, watch } from 'node:fs'
import { createHash } from 'node:crypto'
import { createServer } from 'node:http'
import { extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { libraryOf } from './native.mjs'

export const own = (name) => fileURLToPath(new URL(`../page/${name}`, import.meta.url))
export const TYPES = { html: 'text/html', css: 'text/css', js: 'text/javascript', json: 'application/json', wasm: 'application/wasm', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp' }
export const FILES = { '/': 'index.html', '/style.css': 'style.css', '/bridge.js': 'bridge.js', '/page.wasm': 'dist/page.wasm', '/blood-boot.min.js': 'dist/blood-boot.min.js', '/blood-net.min.js': 'dist/blood-net.min.js', '/preview/agent.js': 'agent.js' }
const HOST = /^(127\.0\.0\.1|([\w-]+\.)?localhost)(:\d+)?$/
const AFTER_SAVE_MS = 60

/** The page of blood-native's own preview, without the drawing of a phone around it. */
export function previewPage(library, { name, pictures, mode }) {
  const asText = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;')
  return readFileSync(join(library, 'web/page.html'), 'utf8')
    .replace('%MODE%', ` ${mode}`)
    .replace('%ICON%', '')
    .replace('%MODULES%', '<script src="agent.js"></script>\n')
    .replace('%PICTURES%', () => JSON.stringify(pictures).replace(/</g, '\\u003c'))
    .replace('%TITLE%', () => asText(name))
    .replace('</head>', '<link rel="stylesheet" href="frame.css">\n</head>')
}

export const FRAME = `:root { --inset-top: 0; --inset-bottom: 0; }
#phone { width: 100%; height: 100%; border-radius: 0; box-shadow: none; }
#phone::before, #phone::after { content: none; }
#problem { padding: 20px; }
/* A plain box that a component makes by its native name. The preview writes that name over what it cannot draw. */
.bn-view[data-name=RCTView]::before { content: none; }
`

/**
 * `catalog` is what `openCatalog` gives. Resolves once the page can be opened, which is
 * before the first gallery is compiled.
 */
export async function serve(root, catalog, { port = 4871, say = () => {} } = {}) {
  const { library, runtime, picturesOf, name } = await previewTools(root)
  const pages = new Set()
  const previews = new Set()
  let state = { name, building: true, ready: false, components: [] }
  let wasm = null
  let pictures = { files: picturesOf(), version: Date.now() }

  const event = (data, type) => `${type ? `event: ${type}\n` : ''}data: ${JSON.stringify(data)}\n\n`
  const tell = (listeners, text) => { for (const listener of listeners) listener.write(text) }
  const change = (next) => {
    state = { ...state, ...next }
    tell(pages, event(state))
  }

  async function build() {
    const from = Date.now()
    change({ building: true })
    try {
      const { index, wasm: file } = await catalog.make()
      const next = file ? readFileSync(file) : wasm
      const isNew = next && !(wasm && next.equals(wasm))
      wasm = next
      if (isNew) state.version = createHash('sha256').update(wasm).digest('hex').slice(0, 16)
      change({ building: false, ready: Boolean(wasm), problem: index.problem, components: index.components })
      if (isNew) tell(previews, event('changed'))
      const broken = index.components.flatMap(({ problem, stories }) => (problem ? [problem] : stories.map((story) => story.problem))).filter(Boolean)
      for (const problem of new Set([index.problem, ...broken].filter(Boolean))) say(`\n${problem}`)
      say(index.problem ? 'nothing new was compiled' : `built in ${((Date.now() - from) / 1000).toFixed(1)} s`)
    } catch (error) {
      say(String(error.stack ?? error))
      change({ building: false, problem: error.message })
    }
  }

  // One build at a time. What is saved meanwhile gets one more after it.
  let running = null
  let again = false
  function rebuild() {
    if (running) again = true
    else running = build().finally(() => {
      running = null
      if (again) {
        again = false
        rebuild()
      }
    })
  }

  const server = createServer((request, response) => {
    const send = (type, body, status = 200) => response.writeHead(status, { 'content-type': type.startsWith('text/') ? `${type}; charset=utf-8` : type, 'cache-control': 'no-store' }).end(body)
    const listen = (listeners, first) => {
      response.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' }).write(first)
      listeners.add(response)
      request.on('close', () => listeners.delete(response))
    }
    // Another site must not read the app by pointing its own name at this computer.
    if (!HOST.test(request.headers.host ?? '')) return send('text/plain', 'Not found', 404)
    const { pathname: path, searchParams } = new URL(request.url, 'http://localhost')
    if (FILES[path]) return send(TYPES[extname(FILES[path]).slice(1)], readFileSync(own(FILES[path])))
    if (path === '/events') return listen(pages, event(state))
    // A browser keeps only six connections to a site, so a frame among many does not listen for changes.
    if (path === '/preview/' && searchParams.has('still')) return send('text/html', previewPage(library, { name, pictures: pictures.files, mode: `data-version="${state.version}"` }))
    if (path === '/preview/') return send('text/html', previewPage(library, { name, pictures: pictures.files, mode: `data-live data-picture-version="${pictures.version}"` }))
    if (path === '/preview/frame.css') return send('text/css', FRAME)
    if (path === '/preview/runtime.js') return send('text/javascript', runtime)
    if (path === '/preview/events') return listen(previews, event(pictures, 'pictures'))
    if (path === '/preview/app.wasm') return wasm ? send('application/wasm', wasm) : send('text/plain', state.problem ?? 'Not compiled yet', 503)
    if (path.startsWith('/preview/assets/')) {
      const picture = pictures.files.find((file) => file === decode(path.slice('/preview/assets/'.length)))
      const file = picture && join(root, 'assets', picture)
      if (file && existsSync(file)) return send(TYPES[extname(file).slice(1).toLowerCase()] ?? 'application/octet-stream', readFileSync(file))
    }
    send('text/plain', 'Not found', 404)
  })
  await new Promise((done, fail) => {
    server.once('error', (error) => fail(error.code === 'EADDRINUSE' ? new Error(`Port ${port} is in use. Try --port ${port + 1}.`) : error))
    server.listen(port, '127.0.0.1', done)
  })

  let timer
  const watcher = watch(root, { recursive: true }, (_, changed) => {
    const file = changed?.replaceAll('\\', '/') ?? ''
    if (file === 'assets' || file.startsWith('assets/')) {
      pictures = { files: picturesOf(), version: Math.max(Date.now(), pictures.version + 1) }
      return tell(previews, event(pictures, 'pictures'))
    }
    if (!catalog.uses(file)) return
    clearTimeout(timer)
    timer = setTimeout(rebuild, AFTER_SAVE_MS)
  })
  rebuild()

  return {
    /** The first gallery. */
    built: running,
    url: `http://localhost:${server.address().port}/`,
    async close() {
      watcher.close()
      clearTimeout(timer)
      again = false
      await running
      server.close()
      server.closeAllConnections()
    },
  }
}

function decode(text) {
  try {
    return decodeURIComponent(text)
  } catch {
    return null
  }
}

export async function previewTools(root) {
  if (!existsSync(own('dist/page.wasm'))) throw new Error('The page of the catalog is not compiled. Run npm run page in the folder of historias.')
  const library = libraryOf(root)
  const load = (name) => import(new URL(`file:///${join(library, 'tools', name).replaceAll('\\', '/').replace(/^\//, '')}`))
  const [{ openProject, webAssetFiles, inRepository }, { bundleRuntime }] = await Promise.all([load('project.mjs'), load('web.mjs')])
  const project = openProject(root)
  const { name = 'app' } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
  return {
    library,
    name,
    runtime: inRepository ? bundleRuntime() : readFileSync(join(library, 'web/runtime.js'), 'utf8'),
    picturesOf: () => webAssetFiles(project),
  }
}
