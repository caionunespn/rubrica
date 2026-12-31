// Writes the app that shows every story, one at a time. For a phone it has a list of them,
// and nothing around it to report to.
import { EVENT, fullName } from './index.mjs'

// How long the page of a story is there before a sheet that it starts with, in ms.
const OPENS = '450.0'

/** After a save the phone opens the same story again, from the beginning and with the new code. */
const KEPT = `
@derive(std.Json)
struct Kept { link: str = "", words: str = "" }

priv fn again(kept: Kept) -> State {
    let (path, asked) = kit.asked(kept.link)
    State { open: changed(story(path), asked), id: path, link: kept.link.clone(), words: kept.words.clone() }
}

impl std.Json for State {
    fn to_json(x: State, mut out: [u8], mut at: u64) { Kept { link: x.link.clone(), words: x.words.clone() }.to_json(mut out, mut at) }
    fn from_json(bytes: [u8], mut at: u64) -> State fails { std.json.Bad } { again(Kept.from_json(bytes, mut at)?) }
    fn from_json_at(bytes: [u8], mut at: u64, depth: u64) -> State fails { std.json.Bad } { again(Kept.from_json_at(bytes, mut at, depth)?) }
    fn absent() -> State fails { std.json.Bad } { again(Kept.absent()?) }
}
`

export function galleryOf(components, phone) {
  const shown = components
    .map((component) => ({ ...component, stories: component.stories.filter((story) => !story.problem) }))
    .filter((component) => !component.problem && component.stories.length)
    .map((component, at) => ({
      ...component,
      name: `Story${at}`,
      at,
      msg: component.sends === EVENT ? EVENT : `${component.namespace}.Msg`,
      controls: component.controls.filter(({ kind }) => kind !== 'none').map((control) => full(control, component.namespace)),
      messages: component.messages?.map(({ name, holds }) => ({ name, holds: holds.map((each) => full(each, component.namespace)) })),
    }))
  const each = (write) => shown.map(write).join('')
  const choices = new Map(shown.flatMap(({ controls, messages, msg }) => [...controls, ...(msg === EVENT ? [] : messages ?? []).flatMap(({ holds }) => holds)])
    .filter(({ kind }) => kind === 'choice').map((control) => [control.type, control.choices]))
  const word = wordsOf([...choices.keys()])
  return `namespace gallery

// Written by historias from stories/. Changes are lost.

/// Only the open story has a state, so that opening one starts it from the beginning.
pub enum Open {
    Nothing
${each(({ name, namespace }) => `    ${name}(${namespace}.State)\n`)}}

/// \`turn\` counts the opened stories. A message of an earlier one is dropped. Nothing is
/// drawn before \`shown\`: views with the same names in the story before would stay, with
/// their scroll.
pub struct State { pub open: Open = .Nothing, pub turn: u64 = 0, pub id: str = "", pub shown: bool = false${phone ? ', pub settled: bool = false, pub link: str = "", pub words: str = ""' : ''} }
${phone ? KEPT : ''}
pub enum Msg {
    Link(str)
    Show
${phone ? '    Settle\n    List(kit.Pick)\n    Back\n' : '    Drawn(u64)\n'}${each(({ name, msg }) => `    ${name}(u64, ${msg})\n`)}}

pub fn story(id: str) -> Open {
${each(({ name, namespace, stories }) => stories.map(({ id, call }) => `    if id == "${id}" { return .${name}(${namespace}.${call}()) }\n`).join(''))}    let _ = id
    .Nothing
}
${phone ? `
priv fn entries() -> Vec<kit.Entry> {
    [${shown.flatMap(({ title, stories }) => stories.map((story) => `
        kit.Entry { component: ${JSON.stringify(title)}, title: ${JSON.stringify(story.title)}, id: "${story.id}" }`)).join('')}
    ]
}
` : ''}
/// The fields of the open story, for the controls of the catalog.
pub fn values(open: Open) -> Vec<kit.Value> {
    match open {
        .Nothing => []
${each(({ name, controls }) => `        .${name}(${controls.length ? 'at' : '_'}) => [${controls.map((control) => `kit.Value { name: "${control.name}", text: ${word(control, `at.${control.name}`)} }`).join(', ')}]\n`)}    }
}

/// What a control changed. A text that does not fit its field changes nothing.
pub fn changed(move open: Open, values: Vec<kit.Value>) -> Open {
    let _ = values
    match move open {
        .Nothing => .Nothing
${each(({ name, controls }) => `        .${name}(at) => {
${controls.length ? `            for value in values {\n${controls.map((control) => `                if value.name == "${control.name}" { ${put(control)} }\n`).join('')}            }\n` : ''}            .${name}(move at)
        }
`)}    }
}

pub fn on(mut s: State, move msg: Msg, mut cmds: native.Cmds<Msg>) {
    match move msg {
        .Link(url) => {
            let (path, asked) = kit.asked(url)
            if path == "set" {
                s.open = changed(std.mem.replace(mut s.open, .Nothing), asked)
            } else {
                s.turn += 1
                s.open = changed(story(path), asked)
                s.id = path
                s.shown = false
${phone ? '                s.settled = false\n                s.link = if s.open is .Nothing { "" } else { url }\n' : ''}                cmds.after(0.0, .Show)
            }
${phone ? '' : '            kit.report(mut cmds, s.id, "", values(s.open))\n'}        }
        .Show => {
            s.shown = true
${phone ? '            let _ = cmds\n' : '            cmds.after(0.0, .Drawn(s.turn))\n'}        }
${phone
    ? `        .Settle => { s.settled = true }
        .List(.Find(words)) => { s.words = move words }
        .List(.Open(id)) => { cmds.send(.Link("web://$id")) }
        .Back => {
            s.turn += 1
            s.open = .Nothing
            s.link = ""
            s.shown = false
        }
`
    : '        .Drawn(turn) => { if turn == s.turn { kit.drawn(mut cmds) } }\n'}${each((component) => arm(component, phone))}    }
}

pub fn draw(s: State, mut v: native.View<Msg>) {
${phone
    ? `    v.stack("historias") { v =>
        let all = entries()
        kit.embed<Msg, kit.Pick>(mut v, { c => kit.list(mut c, ${JSON.stringify(phone)}, all, s.words) }, { m => .List(m.clone()) })
        if s.open is .Nothing { return }
        let title = ""
        for e in all { if e.id == s.id { title = "\${e.component} · \${e.title}" } }
        if !s.shown { v.after("show", 0.0, .Show) }
        if !s.settled { v.after("settle-\${s.turn}", ${OPENS}, .Settle) }
        kit.over<Msg>(mut v, title, .Back) { v =>
            if s.shown { inside(s, mut v) }
            if !s.settled { kit.without_sheet(mut v) }
        }
    }
`
    : '    if s.shown { inside(s, mut v) }\n'}    v.on_link { move url => .Link(move url) }
}

priv fn inside(s: State, mut v: native.View<Msg>) {
    match s.open {
        .Nothing => {}
${each(({ name, namespace, msg }) => `        .${name}(at) => kit.embed<Msg, ${msg}>(mut v, { c => ${namespace}.draw(at, mut c) }, { m => .${name}(s.turn, m.clone()) })\n`)}    }
}
${each((component) => (component.msg === EVENT ? '' : `\n${saying(component, word)}`))}${[...choices].map(([type, names], at) => `
priv fn choice${at}(x: ${type}) -> str {
    match x {
${names.map((name) => `        .${name} => "${name}"\n`).join('')}    }
}
`).join('')}`
}

const full = (control, namespace) => (control.kind === 'choice' ? { ...control, type: fullName(control.type, namespace) } : control)

/** How a value is written as a text, for each kind of control. */
const wordsOf = (types) => ({ kind, type }, value) => ({ text: `${value}.clone()`, choice: `choice${types.indexOf(type)}(${value})` })[kind] ?? `"\${${value}}"`

function put({ name, type, kind, choices }) {
  if (kind === 'text') return `at.${name} = value.text.clone()`
  if (kind === 'choice') return choices.map((choice) => `if value.text == "${choice}" { at.${name} = .${choice} }`).join(' else ')
  return `at.${name} = std.num.parse_${type}(value.text) ?? at.${name}`
}

/** A message as it is written in Blood. What has no short text is left out. */
function saying({ at, msg, messages }, word) {
  const one = ({ name, holds }) => {
    if (!holds.length) return `        .${name} => "${name}"\n`
    const named = holds[0].name
    const inside = holds.map((each, i) => {
      if (each.kind === 'none') return `${named ? `${each.name}: ` : ''}…`
      const value = each.kind === 'text' ? `std.json.encode(x${i})` : word(each, `x${i}`)
      return `${named ? `${each.name}: ` : ''}\${${value}}`
    }).join(', ')
    const holder = (each, i) => `${named ? `${each.name}: ` : ''}${each.kind === 'none' ? '_' : `x${i}`}`
    return named
      ? `        .${name} { ${holds.map(holder).join(', ')} } => "${name} { ${inside} }"\n`
      : `        .${name}(${holds.map(holder).join(', ')}) => "${name}(${inside})"\n`
  }
  if (!messages) return `priv fn said${at}(m: ${msg}) -> str {\n    let _ = m\n    "Msg"\n}\n`
  return `priv fn said${at}(m: ${msg}) -> str {\n    match m {\n${messages.map(one).join('')}    }\n}\n`
}

const arm = ({ name, namespace, msg, at }, phone) => msg === EVENT
  ? phone ? `        .${name}(_, _) => {}\n` : `        .${name}(turn, .Did(what)) => { if turn == s.turn { kit.report(mut cmds, s.id, what, values(s.open)) } }\n`
  : `        .${name}(turn, m) => {
            if turn != s.turn { return }
            let .${name}(at) = std.mem.replace(mut s.open, .Nothing) else { return }
${phone ? '' : `            let said = said${at}(m)\n`}            let inner = kit.commands<Msg, ${msg}>(cmds)
            ${namespace}.on(mut at, move m, mut inner)
            kit.forward<Msg, ${msg}>(mut cmds, inner, { m => .${name}(turn, m.clone()) })
            s.open = .${name}(move at)
${phone ? '' : '            kit.report(mut cmds, s.id, said, values(s.open))\n'}        }
`
