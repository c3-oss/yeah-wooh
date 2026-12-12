import js from '@eslint/js'
import globals from 'globals'

export default [
  js.configs.recommended,
  { files: ['**/*.mjs'], languageOptions: { globals: globals.node } },
  {
    files: ['sampler/*.js', 'scripts/browser.mjs'],
    languageOptions: {
      globals: {
        ...globals.browser,
        context: 'readonly', frames: 'readonly', peaks: 'readonly', send: 'readonly',
        displayPhase: 'readonly', audioError: 'readonly',
        AudioWorkletProcessor: 'readonly', registerProcessor: 'readonly',
        currentFrame: 'readonly', sampleRate: 'readonly'
      }
    },
    rules: { 'no-unused-vars': ['error', {varsIgnorePattern: '^(send|audioError)$'}] }
  }
]
