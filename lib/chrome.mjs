// Drives a Chrome that is already on the computer, through its own protocol.
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as pause } from 'node:timers/promises'

const PLACES = [process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe']
const KEYS = { Enter: 13, Escape: 27, Tab: 9, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, Home: 36, End: 35, k: 75 }

export async function openChrome() {
  const path = PLACES.find((place) => place && existsSync(place))
  if (!path) throw new Error('Chrome was not found. Set CHROME_PATH to where it is.')
  const profile = mkdtempSync(join(tmpdir(), 'historias-chrome-'))
  const chrome = spawn(path, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', 'about:blank'])
  const address = await new Promise((done, fail) => {
    let text = ''
    chrome.on('error', fail).on('exit', () => fail(new Error(`Chrome ended: ${text}`)))
    chrome.stderr.on('data', (data) => {
      text += data
      const found = /ws:\/\/\S+/.exec(text)
      if (found) done(found[0])
    })
  })
  const targets = await (await fetch(`http://${new URL(address).host}/json`)).json()
  const socket = new WebSocket(targets.find(({ type }) => type === 'page').webSocketDebuggerUrl)
  await new Promise((done) => socket.addEventListener('open', done))

  let count = 0
  const waiting = new Map()
  const errors = []
  // The preview is another site, so Chrome gives it a session of its own.
  let frame = null
  const send = (method, params = {}, sessionId) => new Promise((done) => {
    waiting.set(++count, done)
    socket.send(JSON.stringify({ id: count, method, params, sessionId }))
  })
  socket.addEventListener('message', ({ data }) => {
    const { id, result, error, method, params, sessionId } = JSON.parse(data)
    if (id) waiting.get(id)(error ? Promise.reject(new Error(error.message)) : result)
    else if (method === 'Target.attachedToTarget' && params.targetInfo.type === 'iframe') frame = params.sessionId
    else if (method === 'Target.detachedFromTarget' && params.sessionId === frame) frame = null
    else if (method === 'Runtime.exceptionThrown' && !sessionId) errors.push(params.exceptionDetails.exception?.description ?? params.exceptionDetails.text)
  })
  await send('Runtime.enable')
  await send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: true })

  const readIn = async (session, expression) => {
    const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, session)
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text)
    return result.value
  }
  const read = (expression) => readIn(undefined, expression)
  /** Inside the preview. Null while it has no answer to give. */
  const inside = (expression) => (frame ? Promise.race([readIn(frame, expression).catch(() => null), pause(500, null)]) : null)
  const until = async (what, ask, wanted, time = 15_000) => {
    let got
    for (const end = Date.now() + time; Date.now() < end; await pause(50)) if ((got = await ask()) === wanted) return
    throw new Error(`${what}: expected ${JSON.stringify(wanted)}, got ${JSON.stringify(got)}`)
  }
  const click = async (x, y) => {
    for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 })
  }
  return {
    errors,
    read,
    inside,
    until,
    size: (width, height = 800) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false }),
    scheme: (value) => send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value }] }),
    calm: () => send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }),
    async go(url) {
      await send('Page.navigate', { url: 'about:blank' })
      await send('Page.navigate', { url })
    },
    type: (text) => send('Input.insertText', { text }),
    async key(key, modifiers = 0) {
      const about = { key, code: key.length === 1 ? `Key${key.toUpperCase()}` : key, windowsVirtualKeyCode: KEYS[key], modifiers }
      await send('Input.dispatchKeyEvent', { ...about, type: key === 'Enter' ? 'keyDown' : 'rawKeyDown', text: key === 'Enter' ? '\r' : undefined })
      await send('Input.dispatchKeyEvent', { ...about, type: 'keyUp' })
    },
    async press(selector) {
      const [x, y] = await read(`(() => { const box = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return [box.x + box.width / 2, box.y + box.height / 2] })()`)
      await click(x, y)
    },
    click,
    async picture() {
      return Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64')
    },
    async close() {
      const ended = new Promise((done) => chrome.on('exit', done))
      send('Browser.close')
      // A page that never ends may not let it close.
      const stuck = setTimeout(() => chrome.kill(), 5000)
      await ended
      clearTimeout(stuck)
      rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 })
    },
  }
}
