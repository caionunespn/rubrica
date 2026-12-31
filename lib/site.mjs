// The catalog as files for any web server, also in a folder of a site.
import { copyFileSync, cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { dirname, join } from 'node:path'
import { FILES, FRAME, own, previewPage, previewTools } from './serve.mjs'

/** `made` is what `make` of a catalog gave, without problems. */
export async function writeSite(root, { index, wasm }, out) {
  const { library, runtime, picturesOf, name } = await previewTools(root)
  const at = (path) => {
    const file = join(out, path)
    mkdirSync(dirname(file), { recursive: true })
    return file
  }
  for (const [path, file] of Object.entries(FILES)) if (path !== '/') copyFileSync(own(file), at(path))
  const catalog = JSON.stringify({ name, building: false, ready: true, components: index.components }).replace(/</g, '\\u003c')
  writeFileSync(at('index.html'), readFileSync(own('index.html'), 'utf8').replace('</head>', () => `<title>${name}</title>\n<script type="application/json" id="catalog">${catalog}</script>\n</head>`))

  const pictures = picturesOf()
  const hash = createHash('sha256').update(readFileSync(wasm)).digest('hex').slice(0, 16)
  writeFileSync(at('preview/index.html'), previewPage(library, { name, pictures, mode: `data-version="${hash}"` }))
  writeFileSync(at('preview/frame.css'), FRAME)
  writeFileSync(at('preview/runtime.js'), runtime)
  copyFileSync(wasm, at('preview/app.wasm'))
  for (const picture of pictures) cpSync(join(root, 'assets', picture), at(`preview/assets/${picture}`))
}
