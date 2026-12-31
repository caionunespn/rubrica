// What the catalog knows about the stories, from what the compiler says about them.

export const EVENT = 'kit.Event'

// Since 0.0.28 Blood writes the name of a function with its namespace.
const STORY = /^pub fn (?:[\w.]+\.)?\w+\(\) -> State$/
const DRAW = /^pub fn (?:[\w.]+\.)?draw\(\w+: State, mut \w+: native\.View<([\w.]+)>\)$/

/** `busyNow` and `busy_now` read as "Busy now". */
export function titleOf(name) {
  const words = name.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replaceAll('_', ' ').toLowerCase().trim()
  return words[0].toUpperCase() + words.slice(1)
}

const TOKENS = /"(?:\\.|[^"\\])*"|\/\/.*|[-=]>|[^"]/g

/** Splits at commas and line ends that are not in a text, a comment or brackets. */
export function split(text) {
  const parts = []
  let part = ''
  let depth = 0
  for (const [token] of text.matchAll(TOKENS)) {
    if (token.startsWith('//')) continue
    if ('([{<'.includes(token)) depth++
    if (')]}>'.includes(token)) depth--
    if (depth === 0 && (token === ',' || token === '\n')) {
      parts.push(part.trim())
      part = ''
    } else part += token
  }
  return [...parts, part.trim()].filter(Boolean)
}

export function fieldsOf(body) {
  return split(body).flatMap((field) => {
    const [, name, type] = /^pub (\w+):\s*(.+?)(?:\s=\s[\s\S]*)?$/.exec(field) ?? []
    return name ? [{ name, type }] : []
  })
}

/** The cases of an enum, with what they hold: a place in order has no name. Null if one is not understood. */
export function casesOf(body) {
  const cases = split(body).filter((part) => !part.startsWith('@')).map((part) => {
    const [, name, inOrder, named] = /^(\w+)(?:\(([\s\S]*)\)|\s*\{([\s\S]*)\})?$/.exec(part) ?? []
    if (!name) return null
    if (named === undefined) return { name, holds: split(inOrder ?? '').map((type) => ({ type })) }
    const holds = split(named).map((field) => /^(?:pub )?(?<name>\w+):\s*(?<type>.+?)(?:\s=\s[\s\S]*)?$/.exec(field)?.groups)
    return holds.every(Boolean) ? { name, holds: holds.map(({ name, type }) => ({ name, type })) } : null
  })
  return cases.length && cases.every(Boolean) ? cases : null
}

/** The names of an enum whose cases hold nothing, or null. */
export function choicesOf(body) {
  const cases = casesOf(body)
  return cases?.every(({ holds }) => !holds.length) ? cases.map(({ name }) => name) : null
}

/** What stands between the braces of a `pub struct` or `pub enum`, or null. */
export function bodyOf(source, name) {
  const start = new RegExp(`^pub (?:struct|enum) ${name}\\b[^{]*\\{`, 'm').exec(source)
  if (!start) return null
  const rest = source.slice(start.index + start[0].length)
  let depth = 1
  for (const { 0: token, index } of rest.matchAll(TOKENS)) {
    if (token === '{') depth++
    if (token === '}' && --depth === 0) return rest.slice(0, index)
  }
  return null
}

/** The `///` lines right above a function, as one text. */
export function aboutOf(source, call) {
  const [, lines] = new RegExp(`((?:^///.*\\n)+)(?:^@.*\\n)*^pub fn ${call}\\(`, 'm').exec(source) ?? []
  return lines ? lines.trim().split('\n').map((line) => line.slice(3).trim()).join(' ').trim() : ''
}

const PLAIN = { str: 'text', bool: 'switch', f32: 'number', f64: 'number' }

function controlOf({ name, type }, choicesFor) {
  if (Object.hasOwn(PLAIN, type)) return { name, type, kind: PLAIN[type] }
  if (/^[iu](8|16|32|64)$/.test(type)) return { name, type, kind: 'whole' }
  const choices = choicesFor(type)
  return choices ? { name, type, kind: 'choice', choices } : { name, type, kind: 'none' }
}

export const fullName = (type, namespace) => (type.includes('.') ? type : `${namespace}.${type}`)

/**
 * `source` gives the text of a file. Besides the components, it gives the files outside
 * of stories/ whose enums became choices.
 */
export function readComponents(sigs, source) {
  const types = new Map(sigs.filter(({ kind }) => kind === 'enum').map((sig) => [sig.name, sig]))
  const files = new Set()
  const groups = Map.groupBy(sigs.filter(({ name }) => name.startsWith('stories.')), ({ name }) => name.slice(0, name.lastIndexOf('.')))
  const components = [...groups].flatMap(([namespace, items]) => {
    const own = (name) => items.find((item) => item.name === `${namespace}.${name}`)
    const stories = items.filter(({ kind, sig }) => kind === 'fn' && STORY.test(sig))
    if (!stories.length && !own('draw')) return []
    const { file } = stories[0] ?? own('draw')
    const id = namespace.replace(/^stories\./, '').replaceAll('.', '/')
    const text = source(file)
    const choicesFor = (type) => {
      const found = types.get(fullName(type, namespace))
      if (!found) return null
      if (!found.file.startsWith('stories/')) files.add(found.file)
      return choicesOf(bodyOf(source(found.file), found.name.split('.').at(-1)) ?? '')
    }
    const component = {
      id,
      title: titleOf(id.split('/').at(-1)),
      file,
      namespace,
      sends: DRAW.exec(own('draw')?.sig ?? '')?.[1],
      messages: casesOf(bodyOf(source(own('Msg')?.file ?? file), 'Msg') ?? '')?.map(({ name, holds }) => ({ name, holds: holds.map((each) => controlOf(each, choicesFor)) })),
      controls: fieldsOf(bodyOf(source(own('State')?.file ?? file), 'State') ?? '').map((field) => controlOf(field, choicesFor)),
      stories: stories.map(({ name }) => {
        const call = name.slice(namespace.length + 1)
        return { id: `${id}/${call}`, title: titleOf(call), call, about: aboutOf(text, call), line: lineOf(text, call) }
      }).sort((a, b) => a.line - b.line),
    }
    const problem = shapeProblem(component, own)
    return [problem ? { ...component, problem } : component]
  }).sort((a, b) => a.id.localeCompare(b.id, 'en'))
  return { components, files: [...files] }
}

const lineOf = (text, call) => text.split('\n').findIndex((line) => new RegExp(`\\bfn ${call}\\(`).test(line)) + 1

function shapeProblem({ namespace, file, sends, stories }, own) {
  if (own('State')?.kind !== 'struct') return `${file} needs a \`pub struct State\`.`
  if (!own('draw')) return `${file} needs \`pub fn draw(s: State, mut v: native.View<${EVENT}>)\`.`
  if (!sends) return `\`draw\` in ${file} has to be \`pub fn draw(s: State, mut v: native.View<${own('Msg') ? 'Msg' : EVENT}>)\`.`
  if (!stories.length) return `${file} has no story: a \`pub fn\` without parameters that gives back a \`State\`.`
  if (sends === EVENT) return null
  if (fullName(sends, namespace) !== `${namespace}.Msg`) return `\`draw\` in ${file} sends ${sends}. It can send its own \`Msg\` or \`${EVENT}\`.`
  if (!own('on')) return `${file} needs \`pub fn on(mut s: State, move msg: Msg, mut cmds: native.Cmds<Msg>)\`.`
  return null
}
