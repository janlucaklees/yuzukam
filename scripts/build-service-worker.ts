/**
 * Builds the service worker once the app is built, because it has to name every file of it: they are stored on the
 * device, so that the app starts without internet.
 */
import { rm } from 'node:fs/promises';
import { join } from 'node:path';

const root = join(import.meta.dir, '..');
const FRONTEND = join(root, 'dist/client');

// Only the build itself needs it.
await rm(join(FRONTEND, '.vite'), { recursive: true, force: true });

const files = (await Array.fromAsync(new Bun.Glob('**').scan(FRONTEND)))
	.filter((file) => !file.endsWith('.license') && file !== 'service-worker.js')
	.sort();

// Follows from the contents, so that the same app is not stored anew.
const hasher = new Bun.CryptoHasher('sha256');
for (const file of files) {
	hasher.update(`${file}\0`);
	hasher.update(await Bun.file(join(FRONTEND, file)).arrayBuffer());
}

const { logs, success } = await Bun.build({
	entrypoints: [join(root, 'src/service-worker.ts')],
	outdir: FRONTEND,
	minify: true,
	define: {
		__BUILD_ID__: JSON.stringify(hasher.digest('hex').slice(0, 16)),
		__ASSETS__: JSON.stringify(files.map((file) => `/${file}`)),
	},
});
if (!success) {
	console.error(logs.join('\n'));
	process.exit(1);
}
