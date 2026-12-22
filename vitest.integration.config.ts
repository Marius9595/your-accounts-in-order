import { mergeConfig } from 'vite'
import { defineConfig } from 'vitest/config'
import viteConfig from './vite.config.ts'

export default mergeConfig(viteConfig, defineConfig({
  test: {
    env: { REPOSITORY_INTEGRATION_TESTS: 'true' },
  },
}))
