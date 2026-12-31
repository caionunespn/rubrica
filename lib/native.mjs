// The tools of blood-native that this one builds on.
import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

export function libraryOf(root) {
  if (!existsSync(join(root, 'package.json'))) throw new Error(`There is no app in ${root}: it has no package.json.`)
  if (process.env.BLOOD_NATIVE) return resolve(process.env.BLOOD_NATIVE)
  try {
    return dirname(createRequire(join(root, 'package.json')).resolve('blood-native/package.json'))
  } catch {
    throw new Error(`blood-native is not installed in ${root}. Run npm install there, or set BLOOD_NATIVE to its folder.`)
  }
}

export async function toolsOf(root) {
  const library = libraryOf(root)
  if (!existsSync(join(library, 'tools/project.mjs'))) throw new Error(`${library} is not blood-native.`)
  const load = (name) => import(pathToFileURL(join(library, 'tools', name)))
  const [{ openProject, syncProject }, { BloodError, blood, buildWasm }] = await Promise.all([load('project.mjs'), load('compile.mjs')])
  return { openProject, syncProject, BloodError, blood, buildWasm }
}
