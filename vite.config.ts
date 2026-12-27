import pkg from './package.json';

import { paraglideVitePlugin } from '@inlang/paraglide-js';
import tailwindcss from '@tailwindcss/vite';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [
		paraglideVitePlugin({
			project: './project.inlang',
			outdir: './src/paraglide',
			emitTsDeclarations: true,
			// src/stores/locale.ts decides on the language.
			strategy: ['baseLocale'],
		}),
		tailwindcss(),
		sveltekit(),
	],
	define: {
		__APP_VERSION__: JSON.stringify(pkg.version),
	},
});
