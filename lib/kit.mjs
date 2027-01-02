// Fits `kit/embed.blood` to the blood-native of the app: it moves the fields of a `View`
// and the commands, which are not the same in every version.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { bodyOf, casesOf } from './index.mjs'

export function bloodOf(library) {
  const folder = ['blood', 'blood/native', '../../blood/native'].map((path) => join(library, path)).find((path) => existsSync(join(path, 'view.blood')))
  if (!folder) throw new Error(`${library} has no view.blood, so it is not a blood-native that this version knows.`)
  return folder
}

const fieldsOf = (text, struct) => {
  const body = new RegExp(`pub struct ${struct}<Msg> \\{\\r?\\n([\\s\\S]*?)\\r?\\n\\}`).exec(text)?.[1] ?? ''
  return [...body.matchAll(/^ {4}(?:pub |priv )?(\w+):/gm)].map(([, name]) => name)
}

/** The names of the fields that hold the place of a message. */
const placesIn = (folder) => new Set(readdirSync(folder)
  .filter((name) => name.endsWith('.blood') && !name.endsWith('_tests.blood'))
  .flatMap((name) => [...readFileSync(join(folder, name), 'utf8').matchAll(/([\w.]+) = v\.keep\(/g)].map(([, place]) => place.split('.').at(-1))))

/** The commands that carry a message. `forward` in the kit knows how to turn these. */
const CARRY = ['Send', 'After', 'Ask']
const COPIED = ['Id', 'bool', 'f32', 'f64', 'i64', 'u32', 'u64']

/** The other commands go through as they are, and Blood wants each of them written. */
function commandsIn(cmds) {
  const cases = casesOf(bodyOf(cmds, 'Cmd') ?? '') ?? []
  const strange = cases.filter(({ name, holds }) => !CARRY.includes(name) && holds.some(({ type }) => /\bMsg\b/.test(type))).map(({ name }) => name)
  const arms = cases.filter(({ name }) => !CARRY.includes(name)).map(({ name, holds }) => {
    if (!holds.length) return `        .${name} => .Some(.${name})\n`
    const taken = holds.map((field) => field.name).join(', ')
    const given = holds.map((field) => (COPIED.includes(field.type) ? field.name : `${field.name}: ${field.name}.clone()`)).join(', ')
    return `        .${name} { ${taken} } => .Some(.${name} { ${given} })\n`
  })
  const ask = cases.find(({ name }) => name === 'Ask')?.holds.map(({ name }) => name).filter((name) => !['title', 'message', 'choices'].includes(name)) ?? []
  return { strange, arms: arms.join(''), ask }
}

export function fit(embed, library) {
  const folder = bloodOf(library)
  const fields = fieldsOf(readFileSync(join(folder, 'view.blood'), 'utf8'), 'View').filter((name) => name !== 'msgs' && name !== 'reply')
  const cmds = readFileSync(join(folder, 'cmds.blood'), 'utf8')
  const given = fieldsOf(cmds, 'Cmds').filter((name) => name !== 'list')
  const { strange: carriers, arms, ask } = commandsIn(cmds)
  const places = placesIn(folder)
  const known = [...embed.matchAll(/\.(\w+) = later\(/g)].map(([, name]) => name)
  const strange = [...[...places].filter((name) => !known.includes(name)), ...carriers]
  if (!fields.length || !arms || strange.length) throw new Error(`This version of rubrica does not know this blood-native${strange.length ? `, which keeps messages in ${strange.join(', ')}` : ''}. Look for a newer rubrica.`)
  const swaps = fields.map((name) => `    std.mem.swap(mut a.${name}, mut b.${name})\n`).join('')
  return embed
    .replace(/(?: {4}std\.mem\.swap\(mut a\.\w+, mut b\.\w+\)\r?\n)+/, swaps)
    .replace(/(\{ native\.Cmds<C> \{) .* (\} \})/, `$1 ${given.map((name) => `${name}: out.${name}`).join(', ')} $2`)
    .replace(/(\.Ask \{ title, message).*(, choices \})/, (_, start, end) => start + ask.map((name) => `, ${name}`).join('') + end)
    .replace(/(message: message\.clone\(\)).*(, choices: move all)/, (_, start, end) => start + ask.map((name) => `, ${name}: ${name}.clone()`).join('') + end)
    .replace(/(=> \.None\r?\n)(?: {8}\..*\r?\n)+/, (_, first) => first + arms)
    .split('\n').filter((line) => { const [, name] = /\.(\w+) = later\(/.exec(line) ?? []; return !name || line.includes('v.tasks') || places.has(name) }).join('\n')
}
