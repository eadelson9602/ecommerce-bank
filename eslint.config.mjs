// @ts-check
import eslint from '@eslint/js';
import eslintPluginPrettierRecommended from 'eslint-plugin-prettier/recommended';
import pluginVue from 'eslint-plugin-vue';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const featureInternals = {
  group: ['@/features/*/*'],
  message: 'Importa otra feature solo por su index (`@/features/<feature>`).',
};
const appLayer = {
  regex: '^@/app(/|$)',
  message: '`src/app` compone la aplicación. Features y shared no dependen de él.',
};
const featuresLayer = {
  regex: '^@/features(/|$)',
  message: '`src/shared` no depende de ninguna feature.',
};
const outerLayers = {
  regex: '(^|/)(application|infrastructure|presentation)(/|$)',
  message: 'El dominio no depende de application, infrastructure ni presentation.',
};
const adapterLayers = {
  regex: '(^|/)(infrastructure|presentation)(/|$)',
  message: 'Application depende solo del dominio y de sus puertos.',
};
const frameworks = {
  regex: '^(vue|vuex|vue-router|vue-i18n)(/|$)',
  message: 'Dominio y application no dependen del framework.',
};
const store = {
  regex: '^vuex(/|$)',
  message: 'Los datos de la tarjeta y sus tokens no pasan por Vuex. Usa los puertos inyectados.',
};
const webStorage = ['localStorage', 'sessionStorage'].map((name) => ({
  name,
  message: 'El estado vive en la sesión del API. No guardes datos del comprador en el navegador.',
}));

/** @param {object[]} patterns */
function restrictImports(...patterns) {
  return { 'no-restricted-imports': ['error', { patterns }] };
}

export default tseslint.config(
  {
    ignores: [
      'dist/**',
      'coverage/**',
      'node_modules/**',
      'playwright-report/**',
      'test-results/**',
    ],
  },
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  ...pluginVue.configs['flat/recommended'],
  eslintPluginPrettierRecommended,
  {
    files: ['**/*.vue'],
    languageOptions: {
      parserOptions: {
        parser: tseslint.parser,
        extraFileExtensions: ['.vue'],
        sourceType: 'module',
      },
    },
  },
  {
    files: ['src/**/*.ts'],
    extends: [tseslint.configs.recommendedTypeCheckedOnly],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-unsafe-argument': 'error',
    },
  },
  {
    languageOptions: {
      globals: {
        ...globals.browser,
      },
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^_',
        },
      ],
      'max-lines': ['error', { max: 500, skipBlankLines: true, skipComments: true }],
      'max-lines-per-function': [
        'error',
        { max: 100, skipBlankLines: true, skipComments: true, IIFEs: true },
      ],
      'vue/multi-word-component-names': 'off',
      ...restrictImports(featureInternals),
    },
  },
  {
    files: ['src/**/*.{ts,vue}'],
    rules: {
      'no-console': 'error',
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',
      'no-restricted-globals': ['error', ...webStorage],
      'no-restricted-properties': [
        'error',
        ...webStorage.map(({ name, message }) => ({ object: 'window', property: name, message })),
      ],
      'vue/no-v-html': 'error',
    },
  },
  {
    files: ['src/features/**/*.{ts,vue}'],
    rules: restrictImports(featureInternals, appLayer),
  },
  {
    files: ['src/features/payments/**/*.{ts,vue}'],
    rules: restrictImports(featureInternals, appLayer, store),
  },
  {
    files: ['src/features/*/application/**/*.ts'],
    rules: restrictImports(featureInternals, appLayer, adapterLayers, frameworks),
  },
  {
    files: ['src/features/*/domain/**/*.ts'],
    rules: restrictImports(featureInternals, appLayer, outerLayers, frameworks),
  },
  {
    files: ['src/shared/**/*.{ts,vue}'],
    rules: restrictImports(appLayer, featuresLayer),
  },
  {
    files: ['src/shared/domain/**/*.ts'],
    rules: restrictImports(appLayer, featuresLayer, outerLayers, frameworks),
  },
  {
    files: ['**/*.spec.ts'],
    rules: {
      '@typescript-eslint/unbound-method': 'off',
    },
  },
  {
    files: ['*.config.{js,mjs,ts}', 'test/**/*.ts', 'e2e/**/*.ts'],
    languageOptions: {
      globals: {
        ...globals.node,
      },
    },
  },
);
