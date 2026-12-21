import { relative } from 'node:path'
import syncAssets from './assets.mjs'
import extractLegal from './legal.mjs'
import extractLists from './lists.mjs'
import extractPages from './pages.mjs'
import extractPosts from './posts.mjs'
import extractShop from './shop.mjs'
import { ROOT } from './lib.mjs'

const extractors = { legal: extractLegal, pages: extractPages, posts: extractPosts, lists: extractLists, shop: extractShop, assets: syncAssets }
const selected = process.argv.slice(2)

for (const [name, run] of Object.entries(extractors)) {
  if (selected.length && !selected.includes(name)) continue
  const files = await run()
  console.log(`${name}: ${files.length} file(s)`)
  for (const file of files) console.log(`  ${relative(ROOT, file)}`)
}
