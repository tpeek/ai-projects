import { readdirSync } from 'node:fs'
export const pages = readdirSync('public', { recursive: true })
  .filter((file) => file.endsWith('.html'))
  .map(
    (file) =>
      '/' +
      file
        .split(/[\\/]/)
        .map(encodeURIComponent)
        .join('/')
        .replace(/(^|\/)index\.html$/, '$1'),
  )
