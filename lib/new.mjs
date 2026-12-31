// Begins the stories of a component, and `stories/` with the first one.
import { existsSync, readFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { titleOf } from './index.mjs'
import { write } from './workshop.mjs'

const NAME = /^[a-z][a-z0-9_]*(\/[a-z][a-z0-9_]*)*$/

const packageOf = (app, folder) => `Package {
    name: "stories"
    deps: [
        Dep { name: "native", source: .Path { path: "../.blood-native/native" } }
        Dep { name: "kit", source: .Path { path: "../.historias/kit" } }
        Dep { name: "${app}", source: .Path { path: "../${folder}" } }
    ]
}
`

const storyOf = (id) => `namespace stories.${id.replaceAll('/', '.')}

/// What the component is given. Each \`pub\` field is a control in the catalog.
pub struct State { pub label: str = "${titleOf(id.split('/').at(-1))}" }

/// The text above a story is shown with it.
pub fn usual() -> State { State {} }

pub fn long_text() -> State { State { label: "A text that needs more than the one line that there is on a phone" } }

pub fn draw(s: State, mut v: native.View<kit.Event>) {
    kit.page(mut v) { v =>
        // Draw your own component here.
        v.button("button", s.label, .Did("press"), native.Style { min_height: 48.0, padding_x: 16.0, padding_y: 12.0, radius: 12.0, background: native.rgb(0x1F1A1C), color: native.WHITE })
    }
}
`

/** Gives the file it wrote, from the folder of the app. */
export function begin(root, { openProject }, id) {
  if (!NAME.test(id ?? '')) throw new Error('Give the component a name of small letters, digits and _, such as: historias new . text_field')
  const project = openProject(root)
  const app = /name:\s*"([^"]+)"/.exec(readFileSync(join(project.app, 'package.blood'), 'utf8'))?.[1] ?? 'app'
  const file = `stories/${id}.blood`
  if (existsSync(join(root, file))) throw new Error(`${file} is there already.`)
  const about = join(root, 'stories/package.blood')
  if (!existsSync(about)) write(about, packageOf(app, relative(root, project.app).replaceAll(sep, '/')))
  write(join(root, file), storyOf(id))
  return file
}
