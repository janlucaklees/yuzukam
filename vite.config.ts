import pkg from './package.json';

import { paraglideVitePlugin } from '@inlang/paraglide-js';
import solid from '@solidjs/vite-plugin';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [
		paraglideVitePlugin({
			project: './project.inlang',
			outdir: './src/paraglide',
			emitTsDeclarations: true,
			// src/stores/locale.ts decides on the language, and src/entry-server.tsx for the legal pages.
			strategy: ['baseLocale'],
		}),
		tailwindcss(),
		// The entries are src/entry-client.tsx and src/entry-server.tsx.
		solid({ start: true, ssr: true }),
	],
	publicDir: 'static',
	resolve: { tsconfigPaths: true },
	define: {
		__APP_VERSION__: JSON.stringify(pkg.version),
	},
	environments: {
		// Used by src-frontend/pages.ts. It has to run without node_modules.
		ssr: { resolve: { noExternal: true } },
	},
});
