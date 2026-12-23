import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync, unlinkSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { format } from 'prettier'

export function settings(name, title, description) {
  if (!/^[a-z][a-z0-9-]{0,99}$/.test(name) || name === 'web-starter')
    throw Error('Choose a new lowercase slug using letters, digits and hyphens.')
  title =
    title ||
    name
      .split('-')
      .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
      .join(' ')
  description = description || 'Welcome to ' + title + '.'
  if (!title.trim() || !description.trim() || /[\r\n]/.test(title + description))
    throw Error('Use a single line of text.')
  return { name, title, description }
}
const escapeHtml = (s) =>
  s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const read = (file) => readFileSync(file, 'utf8')
async function init() {
  const { name, title, description } = settings(...process.argv.slice(2))
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
  if (
    git('status', '--porcelain') ||
    /tpeek[/:]web-starter(?:\.git)?(?:\s|$)/i.test(git('remote', '-v'))
  )
    throw Error('Run in a clean new project checkout, outside the original template.')
  const pkg = JSON.parse(read('package.json'))
  const lock = JSON.parse(read('package-lock.json'))
  if (pkg.name !== 'web-starter') throw Error('Already initialized.')
  const example = 'tests/example/site.spec.js'
  read(example)
  const source = read('public/index.html')
  if (!source.includes('<details>')) throw Error('Expected the original example.')
  const html = source
    .replace(/<details>[\s\S]*?<\/details>/, '')
    .replaceAll('Web Starter', () => escapeHtml(title))
    .replaceAll('A starting point for your next website.', () => escapeHtml(description))
  const css = read('public/styles.css')
    .replace(/(?:details|summary)\s*\{[^}]*\}/g, '')
    .replace(/@media \(prefers-reduced-motion:[\s\S]*$/, '')
  const md = read('README.md').split('## Development')[1]
  if (!md) throw Error('Missing starter documentation.')
  const files = {
    'public/index.html': html,
    'public/styles.css': css,
    'README.md':
      '# ' + escapeHtml(title) + '\n\n' + escapeHtml(description) + '\n\n## Development' + md,
    'SECURITY.md': read('SECURITY.md').replaceAll(
      'https://github.com/tpeek/web-starter/security/advisories/new',
      '../../security/advisories/new',
    ),
  }
  pkg.name = lock.name = lock.packages[''].name = name
  pkg.description = description
  delete pkg.scripts.init
  files['package.json'] = JSON.stringify(pkg)
  for (const [filepath, value] of Object.entries(files))
    files[filepath] = await format(value, { filepath, printWidth: 100 })
  files['package-lock.json'] = JSON.stringify(lock, null, 2) + '\n'
  for (const [path, value] of Object.entries(files)) writeFileSync(path, value)
  for (const path of [example, 'tests/unit/init.test.js', 'tools/init.js']) unlinkSync(path)
  console.log('Initialized ' + name + '. Review git diff and run npm run check.')
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await init()
