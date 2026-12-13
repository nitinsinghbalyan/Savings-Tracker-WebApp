import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
      // A value used above its declaration throws at render ("Cannot access 'X'
      // before initialization") and blanks the screen while `vite build` stays green.
      // Repeat incident in project-memory/error-history.md.
      'no-use-before-define': ['error', { functions: false, classes: true, variables: true }],
    },
  },
  {
    // Vercel Functions run on Node, not in the browser.
    files: ['api/**/*.js'],
    languageOptions: { globals: globals.node },
  },
])
