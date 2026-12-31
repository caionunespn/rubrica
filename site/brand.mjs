// The name and its b, as the site and the pictures draw them.
import { readFileSync } from 'node:fs'

const { letters, b, level, box } = JSON.parse(readFileSync(new URL('src/brand/mark.json', import.meta.url), 'utf8'))

export const wordmark = (red = 'class="red"', ink = '') => `<svg class="wordmark" viewBox="${box.join(' ')}" role="img" aria-label="Rubrica" xmlns="http://www.w3.org/2000/svg"><path ${ink} fill-rule="evenodd" d="${letters}"/><path ${ink} fill-rule="evenodd" d="${b}"/><path ${red} d="${level}"/></svg>`
// The b alone, at the end of a page. It fills when it comes into view.
export const signature = `<svg class="signature" viewBox="205 -46 116 152" aria-hidden="true"><path fill-rule="evenodd" d="${b}"/><path class="red" d="${level}"/></svg>`
export const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="157 -76 212 212"><rect x="157" y="-76" width="212" height="212" rx="46" fill="#C4122F"/><path fill="#fff" fill-rule="evenodd" d="${b}"/><path fill="#fff" d="${level}"/></svg>`
