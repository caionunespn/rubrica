// What the compiler refused, and which stories that reaches.

/** `blood --json` prints one object. Notes can stand around it. */
export function readJson(text) {
  const from = text.indexOf('{')
  try {
    return JSON.parse(text.slice(from, text.lastIndexOf('}') + 1))
  } catch {
    throw new Error(`Blood gave no answer that can be read:\n${text}`)
  }
}

export function readDiagnostic(text) {
  const [first] = text.split('\n')
  const [, stage] = /^\[(\w+)\]/.exec(first) ?? []
  const [, symbol, file, line] = /\(([\w.:]+)\) at (\S+?):(\d+):\d+/.exec(first) ?? /() at (\S+?):(\d+):\d+/.exec(first) ?? []
  const place = file ?? /\(([^()\s]+\.blood)\)/.exec(first)?.[1]
  return { stage, symbol, file: place, line: line && Number(line), message: text.trim() }
}

/** The same from what a build prints. */
export const readDiagnostics = (text) => text.split(/^(?=\[\w+\] rejected )/m).filter((part) => part.startsWith('[')).map(readDiagnostic)

/**
 * Follows the callers of what was refused up to the stories. `callersOf` gets names and
 * gives `{ name: [callers] }`.
 */
export async function reached(diagnostics, callersOf) {
  const messages = new Map()
  for (const { symbol, message } of diagnostics) if (symbol && !messages.has(symbol)) messages.set(symbol, message)
  let next = [...messages.keys()]
  while (next.length) {
    const callers = await callersOf(next)
    const found = []
    for (const name of next) {
      for (const caller of callers[name] ?? []) {
        if (messages.has(caller) || caller.startsWith('gallery.')) continue
        messages.set(caller, messages.get(name))
        found.push(caller)
      }
    }
    next = found
  }
  return messages
}

/** A story that is refused itself is alone. Anything else its file needs takes all of them. */
export function withProblems(components, messages) {
  return components.map((component) => {
    const { namespace, stories } = component
    const calls = new Set(stories.map(({ call }) => `${namespace}.${call}`))
    const shared = [...messages].find(([name]) => name.startsWith(`${namespace}.`) && !name.slice(namespace.length + 1).includes('.') && !calls.has(name))
    if (shared) return { ...component, problem: component.problem ?? shared[1] }
    return { ...component, stories: stories.map((story) => messages.has(`${namespace}.${story.call}`) ? { ...story, problem: messages.get(`${namespace}.${story.call}`) } : story) }
  })
}
