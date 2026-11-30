import { configApp } from '@adonisjs/eslint-config'
import reactHooks, { rules } from 'eslint-plugin-react-hooks'
import pluginQuery from '@tanstack/eslint-plugin-query'

export default configApp([
  // Base Adonis config
  {
    rules: {
      '@typescript-eslint/consistent-type-imports': 'off',
      'no-console': ['error', { allow: ['warn', 'error'] }],
    },
  },

  // React Hooks rules (frontend only)
  {
    files: ['**/*.tsx', '**/*.jsx'],

    plugins: {
      'react-hooks': reactHooks,
      '@tanstack/query': pluginQuery,
    },

    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      'no-console': ['error', { allow: ['warn', 'error'] }],
      '@tanstack/query/exhaustive-deps': 'error',
      '@adonisjs/no-backend-import-in-frontend': [
        'error',
        {
          allowed: ['#types/*', '#types/**'],
        },
      ],
    },
  },
])
