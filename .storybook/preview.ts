import type { Preview } from '@storybook/nextjs-vite'
import '../app/globals.css'

const preview: Preview = {
  // An axe violation fails the story's test.
  parameters: { a11y: { test: 'error' } },
}

export default preview
