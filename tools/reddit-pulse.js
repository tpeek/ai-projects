import { pathToFileURL } from 'node:url'

export const communities =
  'artificial+ArtificialInteligence+singularity+LocalLLaMA+MachineLearning+OpenAI+ChatGPT+ClaudeAI+GeminiAI+StableDiffusion'.split(
    '+',
  )

// Compare Reddit scores, never the relative position in a personalized feed.
export function winner(listings, now = Date.now() / 1000) {
  const candidates = communities.map((name) => {
    const posts = listings[name]?.data?.children
      ?.map(({ data }) => data)
      .filter(
        (p) =>
          p?.subreddit?.toLowerCase() === name.toLowerCase() &&
          /^[a-z0-9]+$/.test(p.id ?? '') &&
          typeof p.title === 'string' &&
          p.title.trim() &&
          Number.isInteger(p.score) &&
          !p.hide_score &&
          !p.stickied &&
          !p.removed_by_category &&
          !p.over_18 &&
          p.created_utc > now - 7 * 86400 &&
          p.created_utc <= now,
      )
    if (!posts?.length) throw new Error('Missing weekly results for r/' + name)
    return posts
  })
  const post = candidates
    .flat()
    .sort((a, b) => b.score - a.score || b.created_utc - a.created_utc)[0]
  return {
    community: post.subreddit,
    title: post.title,
    score: post.score,
    posted: new Date(post.created_utc * 1000).toISOString(),
    url: 'https://www.reddit.com/r/' + post.subreddit + '/comments/' + post.id + '/',
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const listings = {}
  for (const name of communities) {
    const response = await fetch(
      'https://www.reddit.com/r/' + name + '/top.json?t=week&limit=10&raw_json=1',
      {
        headers: { 'User-Agent': 'AI-Pulse/1.0 (+https://ai.tylerpeek.com/ai-pulse.html)' },
        signal: AbortSignal.timeout(15000),
      },
    )
    if (!response.ok) throw new Error('Reddit r/' + name + ' returned ' + response.status)
    listings[name] = await response.json()
  }
  console.log(JSON.stringify(winner(listings)))
}
