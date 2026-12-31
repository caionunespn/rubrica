#!/usr/bin/env node
import { join, relative, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { begin } from '../lib/new.mjs'
import { openCatalog } from '../lib/catalog.mjs'
import { check, forget } from '../lib/check.mjs'
import { toolsOf } from '../lib/native.mjs'
import { phone } from '../lib/phone.mjs'
import { serve } from '../lib/serve.mjs'
import { writeSite } from '../lib/site.mjs'

const HELP = `historias new [folder] component            begin the stories of a component
historias dev [folder] [component...]     show the stories of an app, again after every save
  --port 4871
historias phone [folder] [component...]   show them in Expo Go, with a list, again after every save
  -- --localhost                          what comes after -- goes to expo start
historias test [folder] [component...]    open every story in Chrome and look for problems,
                                          and run the tests in stories/*_tests.blood
  --update                                take new pictures to compare with
historias build [folder] [component...]   write the catalog as a site
  --out .historias/site
historias index [folder] [component...]   find the stories and compile them once

The folder is where the package.json of the app is. With components, only those are
compiled, which is faster: historias dev . button`

async function dev(root, only, port) {
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('--port has to be a number up to 65535.')
  const { url } = await serve(root, await openCatalog(root, undefined, { only }), { port, say: console.log })
  console.log(`The catalog is at ${url}`)
}

function problemsOf({ problem, components }) {
  const all = components.flatMap((component) => [component.problem, ...component.stories.map((story) => story.problem)])
  return [...new Set([problem, ...all].filter(Boolean))]
}

async function index(root, only) {
  const { index, wasm } = await (await openCatalog(root, undefined, { only })).make()
  for (const { id, stories, problem } of index.components) {
    console.log(`${problem ? '✗' : ' '} ${id}`)
    for (const story of stories) console.log(`  ${story.problem ? '✗' : ' '} ${story.id}`)
  }
  const problems = problemsOf(index)
  for (const problem of problems) console.error(`\n${problem}`)
  if (!wasm) console.error('\nNo gallery was compiled.')
  process.exitCode = problems.length ? 1 : 0
}

async function test(root, only, update) {
  const catalog = await openCatalog(root, undefined, { only })
  const made = await catalog.make()
  if (made.index.problem) throw new Error(made.index.problem)
  const failed = await catalog.test()
  if (failed) console.error(`✗ stories/*_tests.blood\n  ${failed.replaceAll('\n', '\n  ')}\n`)
  const { failures, count, pictures } = await check(root, made, { update })
  if (update && !only.length) forget(root, made.index)
  for (const { id, theme, message } of failures) console.error(`✗ ${id}${theme ? ` (${theme})` : ''}\n  ${message.replaceAll('\n', '\n  ')}\n`)
  const broken = new Set(failures.map(({ id }) => id)).size
  console.log(`${count} stories opened, light and dark. ${broken ? `${broken} with problems.` : 'No problems.'}`)
  console.log(update ? `${pictures} pictures taken.` : pictures ? `${pictures} pictures compared.` : 'No pictures to compare with. Take them with --update.')
  process.exitCode = broken || failed ? 1 : 0
}

async function build(root, only, out) {
  const made = await (await openCatalog(root, undefined, { only, release: true })).make()
  const problems = problemsOf(made.index)
  if (problems.length || !made.wasm) throw new Error([...problems, 'Nothing was written.'].join('\n\n'))
  await writeSite(root, made, out)
  console.log(`The catalog is in ${out}. Any web server can show it.`)
}

async function start(root, [id]) {
  const file = begin(root, await toolsOf(root), id)
  console.log(`${file} is new. See it with: historias dev ${relative(process.cwd(), root) || '.'}`)
}

async function onPhone(root, only, args) {
  const tools = await toolsOf(root)
  process.exitCode = await phone(root, tools, await openCatalog(root, tools, { only, phone: true }), { args, say: console.log, problemsOf })
}

try {
  const words = process.argv.slice(2)
  const end = words.includes('--') ? words.indexOf('--') : words.length
  const { values, positionals: [command, folder = '.', ...only] } = parseArgs({
    args: words.slice(0, end),
    allowPositionals: true,
    options: { port: { type: 'string', default: '4871' }, update: { type: 'boolean', default: false }, out: { type: 'string' } },
  })
  const root = resolve(folder)
  if (command === 'new') await start(root, only)
  else if (command === 'dev') await dev(root, only, Number(values.port))
  else if (command === 'phone') await onPhone(root, only, words.slice(end + 1))
  else if (command === 'test') await test(root, only, values.update)
  else if (command === 'build') await build(root, only, values.out ? resolve(values.out) : join(root, '.historias/site'))
  else if (command === 'index') await index(root, only)
  else {
    console.log(HELP)
    process.exitCode = command ? 1 : 0
  }
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
