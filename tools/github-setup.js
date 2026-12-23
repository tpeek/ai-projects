import { execFileSync } from 'node:child_process'
const gh = (...args) => execFileSync('gh', args, { encoding: 'utf8' }).trim()
const repo = gh('repo', 'view', '--json', 'nameWithOwner', '--jq', '.nameWithOwner')
if (process.argv[2] !== repo)
  throw Error('Confirm the destination by running npm run github:setup -- ' + repo)
const endpoint = 'repos/' + repo
const calls = [
  [
    'PATCH',
    endpoint,
    '-F',
    'security_and_analysis[secret_scanning][status]=enabled',
    '-F',
    'security_and_analysis[secret_scanning_push_protection][status]=enabled',
  ],
  ...['private-vulnerability-reporting', 'vulnerability-alerts', 'automated-security-fixes'].map(
    (key) => ['PUT', endpoint + '/' + key],
  ),
]
for (const [method, path, ...args] of calls) {
  try {
    gh('api', '--silent', '-X', method, path, ...args)
    console.log('Configured', path)
  } catch {
    console.error('Check plan or permissions for', path)
    process.exitCode = 1
  }
}
