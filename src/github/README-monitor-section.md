## Traffic monitor

**https://aadirajran03.github.io/monitor.html** tracks how many people visit — no cookies, no backend, no third-party dashboard login.

| Number | Source | Refresh |
| --- | --- | --- |
| Site visits, per day and all-time | cookie-free hit counter, one integer per browser per day, stored via [Abacus](https://abacus.jasoncameron.dev) | automatic on every visit |
| Repository views, uniques and clones | GitHub's own traffic API, 14-day window | `node src/traffic.mjs` |
| Top repositories and referrers | same API | `node src/traffic.mjs` |

GitHub only keeps 14 days of traffic, so `src/traffic.mjs` **merges** each run into
`data/traffic.json`: the archive grows every day instead of sliding away.

To refresh that archive automatically, install the daily workflow — this needs a token with the
`workflow` scope, because GitHub refuses workflow files pushed with a `repo`-scoped token:

1. Copy [src/github/traffic-snapshot.yml](src/github/traffic-snapshot.yml) to `.github/workflows/traffic.yml`
   (or paste it at https://github.com/aadirajran03/aadirajran03.github.io/new/main/.github/workflows/traffic.yml)
2. Settings → Secrets and variables → Actions → new secret `GH_TRAFFIC_TOKEN` (classic PAT, `repo` scope)
3. Actions → *Traffic snapshot* → Run workflow

Profile-page visits (`github.com/aadirajran03`) cannot be measured: GitHub shows that number to
nobody, including the owner, and exposes no API for it.

