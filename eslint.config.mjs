// Lint rules come from Nuxt's ESLint module (generated into .nuxt when Nuxt runs).
// Add project-specific rules as arguments to withNuxt() only when we need them.
import withNuxt from './.nuxt/eslint.config.mjs'

/**
 * vue/block-order: Every .vue file goes template, then script, then style.
 */
export default withNuxt({
  rules: {
    'vue/block-order': ['error', { order: ['template', 'script', 'style'] }],
  },
})
