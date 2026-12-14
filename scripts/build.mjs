import { build, context } from 'esbuild';
import fs from 'node:fs/promises';
import path from 'node:path';
const dev = process.argv.includes('--dev');
await fs.mkdir('dist', { recursive: true });
await fs.cp('public', 'dist', { recursive: true });
await fs.copyFile('index.html', 'dist/index.html');
const options = { absWorkingDir: process.cwd(), entryPoints: [path.resolve('src/main.tsx')], bundle: true, outdir: 'dist', entryNames: 'app', format: 'esm', target: ['es2022'], jsx: 'automatic', minify: !dev, sourcemap: dev, legalComments: 'linked', metafile: true, define: { 'process.env.NODE_ENV': JSON.stringify(dev ? 'development' : 'production') } };
if (dev) {
  const ctx = await context(options);
  await ctx.watch();
  const server = await ctx.serve({ servedir: 'dist', host: '127.0.0.1', port: 3000, fallback: 'index.html' });
  console.log(`Dr Creative Studio · http://${server.hosts[0]}:${server.port} · source changes rebuild automatically; refresh the browser.`);
} else {
  const result = await build(options);
  if (Object.keys(result.metafile.inputs).some(input => input.replaceAll('\\', '/').includes('src/server/'))) throw new Error('Server/synthetic payment code must never enter the browser bundle.');
  await fs.writeFile('dist/build-manifest.json', JSON.stringify({ inputs: Object.keys(result.metafile.inputs), outputs: result.metafile.outputs }, null, 2));
  console.log('Production build complete: dist/');
}
