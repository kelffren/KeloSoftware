<div align="center">

# Loop: a TikTok clone built with Next.js and Claude Code

**Designed with Claude, coded and tested with Claude Code, and planned for millions of users with Claude Opus 5.5: how I built Loop, a working TikTok-style app.**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
![Next.js 16](https://img.shields.io/badge/Next.js-16-black?logo=next.js)
![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-38BDF8?logo=tailwindcss&logoColor=white)
[![Built with Claude Code](https://img.shields.io/badge/Built_with-Claude_Code-D97757)](https://claude.com/product/claude-code)

[**Read the full build & scale guide**](https://suhasbhairav.com/saas-clones/tiktok-clone) · [Screenshots](#screenshots) · [Getting started](#getting-started) · [Scaling](#scaling-to-millions-of-users)

</div>

<p align="center"><img src="docs/screenshots/01-for-you-feed.jpg" alt="Loop For You feed playing a Suhas Bhairav YouTube Short full-screen with the right action rail, caption and bottom navigation" width="320"></p>

Loop is a TikTok-style short-video app built with Next.js 16, React 19 and Tailwind v4. It plays Suhas Bhairav's YouTube Shorts in a snap-scrolling For You feed with likes, comments, sharing, live, camera uploads and DMs. This guide also covers the recommender, HLS upload pipeline, realtime layer and Hetzner deployment needed for millions of users.

This repository is the source code for the guide **[How I Built a TikTok Clone Using Claude Code: Loop](https://suhasbhairav.com/saas-clones/tiktok-clone)** on suhasbhairav.com. The guide covers the production data model, API design, capacity math, Hetzner server plans for every growth stage, real-time notifications, security and monthly costs.

Videos shown in the app come from my YouTube channel, [@suhasbhairav](https://www.youtube.com/@suhasbhairav).

## Contents

- [Screenshots](#screenshots)
- [Features](#features)
- [Built with Claude](#built-with-claude)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Pages](#pages)
- [Project structure](#project-structure)
- [API](#api)
- [What is real and what is simulated](#what-is-real-and-what-is-simulated)
- [Scaling to millions of users](#scaling-to-millions-of-users)
- [Deploying](#deploying)
- [Contributing](#contributing)
- [License](#license)
- [Disclaimer](#disclaimer)

## Screenshots

<p align="center"><img src="docs/screenshots/01-for-you-feed.jpg" alt="Loop For You feed playing a Suhas Bhairav YouTube Short full-screen with the right action rail, caption and bottom navigation" width="300"></p>

<p align="center"><em>The For You feed: scroll-snap paging, one youtube-nocookie iframe for the active item, thumbnail-first rendering, mute toggle and Watch on YouTube link.</em></p>

<p align="center"><img src="docs/screenshots/02-double-tap-like.jpg" alt="Double-tap like on a short video showing the red heart burst animation and filled like counter" width="300"></p>

<p align="center"><em>Double-tap anywhere to like: a tap layer over the iframe detects the double tap, draws the heart and updates the counter optimistically via the stats API.</em></p>

<p align="center"><img src="docs/screenshots/03-comments-sheet.jpg" alt="Comments bottom sheet over a short video with Top and Newest sorting, comment likes and an add comment input" width="300"></p>

<p align="center"><em>Comments sheet opened via ?comments=1, loading from GET /api/comments with posting (POST) and comment likes (PATCH).</em></p>

<p align="center"><img src="docs/screenshots/04-search-hashtag.jpg" alt="Search results for the #hiring hashtag with tabs and a two-column grid of short video thumbnails" width="300"></p>

<p align="center"><em>Search for shorts, accounts and hashtags with Top/Videos/Users/Hashtags tabs; a leading # does an exact hashtag match.</em></p>

<p align="center"><img src="docs/screenshots/05-live-stream.jpg" alt="Simulated LIVE room replaying a long-form episode with streaming chat, gift banners and a viewer count" width="300"></p>

<p align="center"><em>LIVE: a long-form episode replayed as a broadcast while chat, gifts and viewer counts stream in over Server-Sent Events.</em></p>

<p align="center"><img src="docs/screenshots/06-create-post.jpg" alt="Create flow post screen with caption, hashtag suggestions, recorded clip preview and a session-only storage note" width="300"></p>

<p align="center"><em>Create: record with getUserMedia + MediaRecorder or upload, then caption and post. The clip stays a session-only object URL.</em></p>

<p align="center"><img src="docs/screenshots/07-inbox-activity.jpg" alt="Inbox activity list with likes, follows, replies and mentions, filter chips and follow-back buttons" width="300"></p>

<p align="center"><em>Inbox activity with filters and follow-back, plus a Messages tab with DM threads and simulated replies.</em></p>

![Loop on a desktop browser with the phone-sized app column centered on a dark backdrop and keyboard shortcuts listed beside it](docs/screenshots/08-desktop-centered-phone.jpg)

*On desktop the app renders in a centered phone column; arrow keys, M, L and C control the feed.*

## Features

- **For You feed**: full-screen vertical feed with CSS scroll-snap (`snap-y snap-mandatory`). An `IntersectionObserver` (threshold 0.6) decides which item is active. Only the active item mounts the YouTube iframe (autoplay, muted, loop). The other items show the `hqdefault` thumbnail, center-cropped over a blurred copy of itself. The thumbnails right before and after the active item load eagerly, so scrolling feels instant.
- **Controls**: arrow keys / `j` `k` / PageUp / PageDown move between videos, and the mouse wheel or trackpad works through native scroll-snap. `M` mutes, `L` likes, `C` opens comments. One tap pauses or plays the video (YouTube IFrame API via `postMessage`). A double tap likes it with a heart animation. A mute pill switches between muted and sound on.
- **Caption block**: `@suhasbhairav`, a short title with hashtag links into search, an "original sound · suhasbhairav" marquee and a "Watch on YouTube" link.
- **Action rail**: avatar with a Follow (+ / check) toggle, Like, Comments, Save (favourites), Share and a spinning sound disc.
- **Comments sheet** (`?comments=1`): Top/Newest sort, posting through `POST /api/comments`, liking comments through `PATCH /api/comments`, and Reply, which pre-fills an @mention.
- **Share sheet** (`?share=1`): copy link, the native Web Share API where the browser has it, send to a friend (adds the video to that DM thread), open on YouTube, and "Not interested" (hides the video and feeds back into ranking).
- **Following tab** (`/?tab=following`): newest-first posts from accounts you follow only. If you follow nobody, it shows an empty state with suggested accounts.
- **LIVE** (`/live`): replays a long-form episode as a simulated broadcast. Chat, gifts and the viewer count stream from a Server-Sent Events endpoint. You can chat, send gifts from a demo coin balance and tap to send floating hearts.
- **Search** (`/search?q=`): matches shorts, accounts and hashtags, with Top/Videos/Users/Hashtags tabs, trending hashtags and recent searches.
- **Friends** (`/friends`): suggested accounts with Follow buttons, and a row of the accounts you follow.
- **Create** (`/create`): records with the camera (`getUserMedia` + `MediaRecorder`, flip camera, 3-second timer, 60-second cap) or uploads a video file. Then preview, add a caption with hashtag chips, and post. **The video is kept as an object URL for this browser session only.** The post's metadata and a poster frame (taken with a canvas) are saved, so the profile grid survives a reload, but the clip itself stops playing after one.
- **Inbox** (`/inbox`, `/inbox?tab=messages`, `/inbox/[id]`): activity notifications (likes, follows, comments, mentions, plus your own "video ready" events) with filters. The message list includes DM threads with a typing indicator and simulated replies.
- **Profile** (`/profile?tab=posts|liked|saved`): stats, Edit profile, share profile link, and grids of your posts, liked videos and favourites. Tapping a post opens a player (`?post=<id>`). Settings let you restore hidden videos or reset the demo data.
- **Creator pages** (`/u/[handle]`): the channel grid for `@suhasbhairav` and profiles for the demo accounts.
- **URL-addressable states**: `/video/[id]`, `?comments=1`, `?share=1`, `?tab=following`, `/search?q=%23hiring`, `/inbox/priya`, `/profile?tab=liked`. While you scroll on `/video/[id]`, the URL follows the visible video (`history.replaceState`).
- **Desktop**: the app renders inside a centered phone-sized column on a neutral backdrop, with a keyboard cheat sheet beside it.

## Built with Claude

Loop was designed with Claude on a design canvas, coded and tested with [Claude Code](https://claude.com/product/claude-code), and its path to millions of users was analysed with [Claude Opus 5.5](https://www.anthropic.com/claude/opus). A Claude Code [sub-agent](https://code.claude.com/docs/en/sub-agents) built this app in about 26 minutes, in parallel with five other clones.

| Stage | Claude tool | What it did |
|---|---|---|
| Design | [Claude design canvas](https://claude.com/product/overview) | The app screens were designed with Claude on a design canvas, one board per product. |
| Coding | [Claude Code](https://claude.com/product/claude-code) | A Claude Code sub-agent wrote Loop: 40 files, 10 pages, 10 API routes, in about 26 minutes. |
| Parallel agents | [Claude Code sub-agents](https://code.claude.com/docs/en/sub-agents) | Six clones were built at the same time, one sub-agent per app. |
| Testing & screenshots | [Claude Code](https://claude.com/product/claude-code) | Build, lint, a running server and 8 screenshots that Claude reviewed and fixed. |
| Scalability & infrastructure analysis | [Claude Opus 5.5](https://www.anthropic.com/claude/opus) | Capacity math, Hetzner server plans, real-time design, security and cost models. |

Want to try the same workflow? Start with the [Claude Code overview](https://code.claude.com/docs/en/overview).

## Tech stack

- Next.js 16 (App Router, Cache Components)
- React 19 (useSyncExternalStore)
- Tailwind CSS v4
- Inter via next/font
- YouTube IFrame embed (youtube-nocookie)
- IntersectionObserver + CSS scroll-snap
- MediaRecorder + getUserMedia
- Server-Sent Events
- Next.js Route Handlers (in-memory demo backend)
- localStorage persistence

## Getting started

**Prerequisites:** Node.js 20.9.0 or newer (required by Next.js 16) and npm.

```bash
git clone https://github.com/suhasbhairav/tiktok-clone.git
cd tiktok-clone
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

For a production build:

```bash
npm run build
npm start
```

No environment variables or API keys are needed. Data is seeded in `data/` and served by the app's own API routes.

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm start` | Serve the production build |
| `npm run lint` | Run ESLint |

## Pages

- `/`
- `/create`
- `/friends`
- `/inbox`
- `/inbox/[id]`
- `/live`
- `/profile`
- `/search`
- `/u/[handle]`
- `/video/[id]`

## Project structure

```
app/
  layout.js                 Inter font, metadata, AppShell (phone column + bottom nav)
  page.js                   For You / Following feed
  video/[id]/page.js        Feed starting at a given short (static params for all 15)
  live/ search/ friends/ create/ inbox/ inbox/[id]/ profile/ u/[handle]/
  api/
    feed/route.js           GET ranked For You or chronological Following feed
    videos/[id]/route.js    GET one short + counters
    videos/[id]/stats/route.js  POST view/like/save/share counter events
    comments/route.js       GET list, POST new comment, PATCH like/unlike
    search/route.js         GET shorts, users, hashtags + trending
    users/route.js          GET suggested accounts
    inbox/route.js          GET activity + DM threads (seeded)
    messages/route.js       POST a DM (idempotent by clientId) -> simulated reply
    posts/route.js          GET/POST metadata for posts you create
    live/route.js           GET Server-Sent Events stream for the LIVE room
components/
  AppShell.js  icons.js  ui.js (Avatar, Sheet, Toast, api helper)
  feed/Feed.js  feed/FeedItem.js  feed/CommentsSheet.js  feed/ShareSheet.js
  Live.js  Search.js  Friends.js  Suggested.js  Create.js  Inbox.js  Profile.js
lib/
  catalog.js       channel-videos.json -> feed items, hashtags, demo users, search
  server-store.js  in-memory server state (comments, counters, posts)
  store.js         client state persisted to localStorage via useSyncExternalStore
data/channel-videos.json
```

## API

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/feed?tab=foryou\|following&following=a,b&likedTags=x,y&session=s&cursor=0&limit=15` | Feed page with counters and `nextCursor` |
| GET | `/api/videos/:id` | One short |
| POST | `/api/videos/:id/stats` `{action, delta}` | Counter events |
| GET | `/api/comments?videoId=&sort=top\|new` | Comments |
| POST | `/api/comments` `{videoId, text, name}` | Add comment |
| PATCH | `/api/comments` `{videoId, id, liked}` | Like/unlike comment |
| GET | `/api/search?q=` | Search + trending hashtags |
| GET | `/api/users` | Suggested accounts |
| GET | `/api/inbox` | Activity + threads |
| POST | `/api/messages` `{threadId, text, clientId}` | Send DM, get simulated reply |
| GET/POST | `/api/posts` | Post metadata |
| GET | `/api/live` | SSE: `meta`, `chat`, `gift`, `viewers` events, honours `Last-Event-ID` |

## What is real and what is simulated

- The videos, titles, publish dates and view counts come from the real YouTube channel. Like, save and share counts start at seeded demo numbers.
- **Server state is in-memory module state** (`lib/server-store.js`). Comments, counters and post metadata reset when the server restarts and are not shared between server instances.
- Per-user state lives in `localStorage`: likes, saves, follows, hidden videos, posts (metadata and poster), DMs you sent, profile and coins.
- Recorded and uploaded videos never leave the browser (object URL, session-only).
- LIVE replays a YouTube episode. Chat and gifts are generated by the SSE endpoint, and coins are fake.
- The "For You" ranking is a toy scorer (freshness + hashtag affinity from your likes + popularity + seeded exploration noise). It shows where a real ranker plugs in.

## Scaling to millions of users

This repo is a working demo. Taking it to production means replacing in-memory state and browser storage with real services. Short version:

1. Auth: OIDC + passkeys, with server sessions in Valkey.
2. Data: PostgreSQL (users, videos, follows, likes, comments) behind PgBouncer, plus Valkey for counters, feed caches and rate limits.
3. Uploads: resumable tus uploads to S3-compatible object storage, a queue (NATS JetStream), FFmpeg workers that transcode to a short HLS ladder (360p/540p/720p/1080p, 2-second segments), thumbnails and sprites, then automated moderation before publish.
4. Delivery: HLS through a CDN, with clients prefetching the first segments of the next two videos.
5. Recommendations: an event pipeline for watch time, completion, likes and skips, plus a feature store, two-tower candidate generation and a ranking model with exploration.
6. Realtime: a WebSocket/SSE gateway for notifications and live chat, Web Push/APNs/FCM for offline delivery, and RTMP/WHIP ingest with LL-HLS for live.
7. Observability: OpenTelemetry, Prometheus/Grafana/Loki/Tempo, SLOs, and k6 load tests.

The full plan is in the guide. It covers the PostgreSQL schema, cursor-paginated APIs, Valkey caching, a message queue, object storage plus CDN, a real-time gateway, security and observability, with server choices for each stage:

| Stage | Users | Estimated Hetzner cost / month |
|---|---|---|
| Launch | 0–50K MAU | €274 |
| Growth | ~500K MAU | €1,778 |
| Scale | ~5M MAU | €11,980 |
| Hyperscale | 10M+ MAU | €33,265 |

Prices are estimates in EUR excl. VAT from hetzner.com (November 2026); verify before ordering. **[Read the full guide →](https://suhasbhairav.com/saas-clones/tiktok-clone)**

## Deploying

- **Vercel or any Node host:** `npm run build && npm start`. Note that API routes keep demo state in memory, so it resets on restart and isn't shared between instances.
- **Your own server (for example Hetzner):** run `npm ci && npm run build`, start it with `npm start` behind a reverse proxy such as Caddy or Nginx, and keep it alive with systemd, PM2 or Docker.

## Contributing

Issues and pull requests are welcome. Please run `npm run lint` and `npm run build` before opening a PR.

## License

Released under the [MIT License](LICENSE). Copyright (c) 2026 Suhas Bhairav.

**Third-party content:**
- Videos are embedded from YouTube (privacy-enhanced mode) and belong to their owner, [Suhas Bhairav](https://www.youtube.com/@suhasbhairav). Video files are not included in this repository.
- Demo photos are loaded at runtime from [Lorem Picsum](https://picsum.photos) (images from Unsplash) and are not part of this repository.
- Fonts are loaded through `next/font` from Google Fonts under their own licenses.

## Disclaimer

Loop is an independent educational project with its own name and branding. It is not affiliated with, endorsed by or sponsored by TikTok or ByteDance Ltd.. "TikTok" is a trademark of its owner and is used here only to describe the kind of product this demo recreates.

---

Built by [Suhas Bhairav](https://suhasbhairav.com) · [Guide](https://suhasbhairav.com/saas-clones/tiktok-clone) · [All SaaS clones](https://suhasbhairav.com/saas-clones) · [YouTube](https://www.youtube.com/@suhasbhairav)
