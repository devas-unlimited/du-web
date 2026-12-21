import { relative } from 'node:path'
import extractLegal from './legal.mjs'
import { ROOT } from './lib.mjs'

const extractors = { legal: extractLegal }
const selected = process.argv.slice(2)

for (const [name, run] of Object.entries(extractors)) {
  if (selected.length && !selected.includes(name)) continue
  const files = run()
  console.log(`${name}: ${files.length} file(s)`)
  for (const file of files) console.log(`  ${relative(ROOT, file)}`)
}
