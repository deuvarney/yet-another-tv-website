import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import storybook from 'eslint-plugin-storybook'

export default tseslint.config(
    { ignores: ['dist', 'storybook-static', '**/*.d.ts', 'src/modules/**'] },
    {
        extends: [js.configs.recommended, ...tseslint.configs.recommended],
        files: ['**/*.{ts,tsx}'],
        languageOptions: {
            ecmaVersion: 2020,
            globals: globals.browser,
        },
        plugins: {
            'react-hooks': reactHooks,
            'react-refresh': reactRefresh,
        },
        rules: {
            ...reactHooks.configs.recommended.rules,
            'react-refresh/only-export-components': [
                'warn',
                { allowConstantExport: true },
            ],
            // "no-unused-vars": "warn",
            "@typescript-eslint/no-unused-vars": "warn",
        },
    },
    {
        // The service worker has no window: it has its own globals
        files: ['src/sw.ts', 'src/sw/**/*.ts'],
        languageOptions: { globals: globals.serviceworker },
    },
    ...storybook.configs['flat/recommended'],
    {
        // Storybook files export stories and decorators, not components for the app to hot-reload
        files: ['.storybook/**/*.{ts,tsx}', '**/*.stories.tsx'],
        rules: { 'react-refresh/only-export-components': 'off' },
    },
    {
        // shadcn/ui components are generated upstream code (e.g. carousel syncs embla state in an effect)
        files: ['src/components/ui/**/*.{ts,tsx}'],
        rules: {
            'react-hooks/set-state-in-effect': 'off',
        },
    },
)
