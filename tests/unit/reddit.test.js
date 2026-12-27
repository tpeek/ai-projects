import test from 'node:test'
import assert from 'node:assert/strict'
import { communities, winner } from '../../tools/reddit-pulse.js'

const now = 1000000
function sample() {
  return Object.fromEntries(
    communities.map((subreddit, i) => [
      subreddit,
      {
        data: {
          children: [
            {
              data: {
                subreddit,
                id: 'post' + i,
                score: i + 1,
                title: 'Example',
                created_utc: now - 60,
              },
            },
          ],
        },
      },
    ]),
  )
}
test('one weekly winner across the communities, excluding expired and pinned posts', () => {
  const results = sample()
  const { children } = results.artificial.data
  const post = { ...children[0].data, score: 100 }
  children.push(
    { data: { ...post, score: 500, created_utc: now - 604800 } },
    { data: { ...post, score: 400, stickied: true } },
    { data: post },
  )
  assert.equal(winner(results, now).url, 'https://www.reddit.com/r/artificial/comments/post0/')
})
test('incomplete or hidden scores cannot determine a winner', () => {
  const results = sample()
  delete results.singularity
  assert.throws(() => winner(results, now), /singularity/)
  const hidden = sample()
  hidden.artificial.data.children[0].data.hide_score = true
  assert.throws(() => winner(hidden, now), /artificial/)
})
