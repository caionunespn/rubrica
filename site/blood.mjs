// Just enough of Blood to color it.
export const escape = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const TOKEN = /(\/\/\/[^\n]*)|(\/\/[^\n]*)|("(?:\\.|[^"\\])*")|(@\w+)|\b(namespace|pub|priv|fn|let|const|struct|enum|match|if|else|for|in|is|return|defer|mut|move|true|false|test|assert|while|continue|break|catch|impl)\b|\b(0x[0-9A-Fa-f_]+|\d[\d_]*(?:\.\d+)?)\b/g
const CLASS = ['say', 'rem', 'str', 'at', 'key', 'num']

export function highlight(code) {
  let html = ''
  let last = 0
  for (const match of code.matchAll(TOKEN)) {
    const kind = match.slice(1).findIndex((part) => part !== undefined)
    html += escape(code.slice(last, match.index)) + `<span class="${CLASS[kind]}">${escape(match[0])}</span>`
    last = match.index + match[0].length
  }
  return html + escape(code.slice(last))
}
