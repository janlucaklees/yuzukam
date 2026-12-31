import prettier from 'eslint-config-prettier';
import js from '@eslint/js';
import { includeIgnoreFile } from '@eslint/compat';
import solid from 'eslint-plugin-solid/configs/v2';
import globals from 'globals';
import { fileURLToPath } from 'node:url';
import ts from 'typescript-eslint';

const gitignorePath = fileURLToPath(new URL('./.gitignore', import.meta.url));

export default ts.config(
	includeIgnoreFile(gitignorePath),
	js.configs.recommended,
	...ts.configs.recommended,
	prettier,
	{
		languageOptions: {
			globals: { ...globals.browser, ...globals.node },
		},
		rules: {
			'no-undef': 'off',
			'@typescript-eslint/no-unused-vars': [
				'error',
				{
					argsIgnorePattern: '^_',
				},
			],
			'@typescript-eslint/explicit-function-return-type': [
				'error',
				{
					allowExpressions: true,
				},
			],
		},
	},
	{
		files: ['src/**/*.ts', 'src/**/*.tsx'],
		rules: {
			'@typescript-eslint/no-floating-promises': 'error',
		},
		languageOptions: {
			parserOptions: {
				projectService: {
					allowDefaultProject: ['src/service-worker.ts'],
				},
			},
		},
	},
	{ ...solid, files: ['src/**/*.ts', 'src/**/*.tsx'] },
	{
		// What the server renders is shared by all visitors, and these belong to a single device.
		files: [
			'src/entry-server.tsx',
			'src/legal/**',
			'src/pages/{Imprint,Privacy}.tsx',
		],
		rules: {
			'no-restricted-imports': [
				'error',
				{ patterns: ['$stores/*', '**/stores/*'] },
			],
		},
	},
);
