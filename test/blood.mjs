// Runs the tests in Blood on both galleries of the example: the one of the catalog and
// the one of a phone. `page` or `phone` as an argument runs only that one.
import { cpSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { openCatalog } from '../lib/catalog.mjs'
import { toolsOf } from '../lib/native.mjs'

process.env.BLOOD_NATIVE ??= fileURLToPath(new URL('../../blood-native/packages/blood-native', import.meta.url))
const root = fileURLToPath(new URL('../example', import.meta.url))
const tools = await toolsOf(root)

async function run(file, options) {
  const catalog = await openCatalog(root, tools, options)
  const { index } = await catalog.make()
  if (index.problem) throw new Error(index.problem)
  const tests = join(catalog.build, 'gallery/main_tests.blood')
  cpSync(fileURLToPath(new URL(file, import.meta.url)), tests)
  try {
    // Through blood-native, which knows the version of Blood that it needs.
    console.log(await tools.blood(tools.openProject(catalog.build), ['test', 'gallery']))
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  } finally {
    rmSync(tests)
  }
}

const [only] = process.argv.slice(2)
if (only !== 'phone') await run('gallery_tests.blood', {})
if (only !== 'page') await run('phone_tests.blood', { phone: true })
