import { defineConfig, loadEnv } from 'vite';
import { readFile, readdir } from 'node:fs/promises';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

// https://vitejs.dev/config/
async function previewData() {
  const { PGlite } = await import('@electric-sql/pglite');
  const db = new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated;
      create schema auth; create table auth.users(id uuid primary key);
      create function auth.uid() returns uuid language sql as 'select null::uuid';`);
    const dir = 'supabase/migrations';
    for (const file of (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort()) {
      await db.exec(await readFile(`${dir}/${file}`, 'utf8'));
    }
    await db.exec('set role anon');
    const rows = async (table: string) => (await db.query(`select * from ${table} order by sort_order`)).rows;
    const safeRows = async (table: string) => {
      try {
        return await rows(table);
      } catch {
        return [];
      }
    };
    return {
      catalog: {
        categories: await rows('offer_categories'),
        groups: await rows('offer_service_groups'),
        offers: await rows('offers'),
      },
      shop: {
        categories: await safeRows('shop_categories'),
        recordings: await safeRows('shop_recordings'),
      },
    };
  } finally {
    await db.close();
  }
}

export default defineConfig(async ({ mode }) => {
  const env = loadEnv(mode, process.cwd());
  const preview = !env.VITE_SUPABASE_URL && !env.VITE_SUPABASE_ANON_KEY;
  const data = preview ? await previewData() : { catalog: null, shop: null };
  return {
    define: {
      __CATALOG_PREVIEW__: JSON.stringify(data.catalog),
      __SHOP_PREVIEW__: JSON.stringify(data.shop),
    },
    plugins: [react()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    optimizeDeps: {
      exclude: ['lucide-react'],
    },
  };
});
