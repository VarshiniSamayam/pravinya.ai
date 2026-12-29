# Pravinya — Learn, Share, Grow

**Learn what you love. Teach what you know.**

Use the palette on the homepage to preview six illustrated scenes with a neutral kitten, female character or male character. Opening a lesson updates the scene on this device. Signed-in learners can also change their character in their profile. The choice is saved in Supabase Auth user metadata and defaults to neutral. Guests save preferences locally. All illustrations are bundled WebP files. Run `node artwork-test.mjs` with Edge installed and the app running on port 3000 to check the illustrations.

Pravinya is an illustrated multilingual learning studio for the Sarvam Year-End Hackathon. A beginner can learn a skill, ask Tara about the exact step on screen, practice it and look for someone who wants to trade lessons without money.

![Pravinya guest home page](docs/home.png)

## What to try

1. **Learn** opens beginner crochet, acoustic guitar and phone photography. Choose English, తెలుగు, हिन्दी or தமிழ். The lesson text, guided speech and key navigation labels change language. Some menus, diagrams and community screens remain English.
2. **Ask Tara** from a lesson. Ask why a loop is tight or which strings to fret. Type a follow-up or record up to 20 seconds, review the transcript and send. Listen, stop, replay, request a simpler explanation or translate a non-English reply. Home starts Tara in crochet.
3. **Practice** checks loop count, chord identification and finger placement, or photographic composition. Each round starts at 100 and subtracts 10 per mistake. Finish to record the latest score. My Journey shows progress, achievement badges and consecutive study days in Indian Standard Time. Activity starts when a learner saves a step or result.
4. **Skill Swap** uses opt-in profiles. List comma-separated skills, then join matching. A reciprocal match requires an intersection in both directions after lowercasing and trimming. Only the shared skills, display name, language and profile identifier are returned for matches. A recipient can accept or decline. A sender can cancel. Accepted pairs can message, set a shared session time or end the exchange. Refresh to see changes.
5. **Collaborate** opens Project Hub. Signed-in learners discover projects by title and goal. Creating a project joins the creator. Members can leave, add and check tasks, and post updates. Contributions remain after leaving. Projects are open to all signed-in learners, so keep sensitive information out.

Guests can use lessons and Tara without an account. Guest progress lives in memory. Sign in to resume across visits and access the community. Screenshots use a guest session.

<img src="docs/tara.png" alt="Tara answering a spoken crochet question" width="290"> <img src="docs/lesson.png" alt="Telugu crochet lesson" width="490">

## Architecture

Next.js App Router and TypeScript render the interface with Tailwind CSS, Framer Motion and Lucide. [Lesson](app/Lesson.tsx) drives step transitions, narration, progress and scoring. [Crochet](app/Chain.tsx), [guitar](app/Guitar.tsx) and [photography](app/Photo.tsx) supply original SVG illustrations and activities. Web Audio generates individual guitar strings and an isolated Em chord.

Supabase Auth uses cookie-backed sessions and PKCE. [Proxy](proxy.ts) and the [member page](app/members/%5Barea%5D/page.tsx) verify users. PostgreSQL Row Level Security governs data access. Restricted functions handle reciprocal matches, exchange transitions and team display names. Personal progress is keyed by user and lesson ID. Chat exchanges and project updates use explicit refresh, without a persistent socket.

## Sarvam integration

The browser calls server-side routes. Only the server reads `SARVAM_API_KEY`.

| Product | How Pravinya uses it |
| --- | --- |
| [Sarvam 105B](https://docs.sarvam.ai/api/token-factory/chat-completions) | `sarvam-105b` on `/v2/chat/completions` receives the course, active step, language, question and up to four previous turns. |
| [Saaras](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe) | `saaras:v4` on `/speech-to-text` transcribes microphone clips converted to mono 16 kHz WAV in the browser. |
| [Bulbul](https://docs.sarvam.ai/api/api-guides-tutorials/models/bulbul) | `bulbul:v4-flash` on `/text-to-speech` supplies WAV narration for fixed lesson steps and server-signed Tara responses. |
| [Mayura](https://docs.sarvam.ai/api-reference/text/translate-text) | `mayura:v1` on `/translate` provides optional English translation and a fallback for incomplete Indic answers. |

[Lesson speech](app/api/speech/route.ts) accepts a language code, course and zero-based step. For example, `{"language":"te-IN","course":"guitar","step":4}` selects E minor. Omit course and step for full crochet narration. Identical clips share a per-process cache. [Tara](app/api/tara/route.ts) handles chat, transcription, translation and voice playback. Conversation history lives in the open dialog. Audio and questions are processed by Sarvam. Browser voice search is separate and depends on browser recognition support.

Generated explanations and translations can be inaccurate. Use the illustrations to check exact finger placement. The per-worker request limits are not a shared production quota. Set deployment-wide limits and monitor Sarvam spending before promoting the site.

## Setup

Use Node.js 24 and npm. Install with `npm ci`. Create an untracked `.env.local` in the project root with the following variable names. Set real values privately. Restart after changes.

```dotenv
SARVAM_API_KEY=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
NEXT_PUBLIC_GOOGLE_ENABLED=false
```

The Supabase publishable key is designed for browser access. Never substitute a service-role key. No database password or Google client secret belongs in the app.

In the Supabase SQL Editor, run each **missing** migration once, in order, from beginning to commit. An existing installation with profiles and lesson progress starts at 002. The files create objects and must not be reapplied blindly.

| Migration | Purpose |
| --- | --- |
| [001 Learning](supabase/migrations/202612260001_learning.sql) | Profiles and lesson progress |
| [002 Swap](supabase/migrations/202612260002_swap.sql) | Opt-in, reciprocal matches, private requests, schedules and messages |
| [003 Activity](supabase/migrations/202612260003_activity.sql) | Latest practice score and daily activity trigger |
| [004 Projects](supabase/migrations/202612260004_projects.sql) | Project creation, membership, tasks and updates |

Enable email/password and confirmation in Supabase Auth. For development set the Site URL to `http://localhost:3000` and allow both `http://localhost:3000/auth/callback` and `http://localhost:3000/auth/callback?reset=1`. Open confirmation and recovery links in the requesting browser. Keep Google disabled unless its provider is configured in Supabase.

Run `npm run dev -- --hostname localhost` and visit [Pravinya](http://localhost:3000). Microphone permission requires localhost or HTTPS.

## Verification

- `npm run build` compiles production code. Run `npm start` after the build.
- `node policies.mjs` and `node community-test.mjs` exercise PostgreSQL permissions, owner isolation, reciprocal exchanges, scores and project membership in disposable PGlite databases. They create no hosted accounts or records.
- With the server running on port 3000, `npm test` checks routes and `node tara-test.mjs` exercises the four Sarvam services. These calls may incur charges.
- Edge tests include `node browser.mjs`, `node guitar-test.mjs`, `node photo-test.mjs`, `node tara-browser.mjs` and `node final-check.mjs`. The final test uses a virtual microphone with a known speech clip and refreshes guest screenshots. These tests also use live API credits.
- Before demonstrating collaboration, use two consenting learners in different browser profiles. Verify a third user cannot access a private exchange. Do not use private messages in a recording.

## Vercel deployment

Push the reviewed source to the intended Git branch and import the repository into Vercel with the Next.js preset. Use the repository root, Node 24 and the default build command. Configure the four variables under Project Settings → Environment Variables, keeping the Sarvam key server-only. Redeploy when public variables change. Set the Supabase Site URL to the production HTTPS origin and add that exact origin with the two callback paths above. Verify sign-in, reset, reload, microphone permission and a short Telugu response on the deployed domain.

## Demo route

Open Learn → Guitar → E minor. Switch to Telugu and play the narration. Ask Tara which strings to press, request a simpler explanation and play it. Identify Em, tap strings five and four at fret two and finish. Open My Journey. With configured member accounts, show a real exchange and a project task. Skip interactions without a consenting partner.

## Credits

[Craft Yarn Council crochet reference](https://media.craftyarncouncil.com/files/teach/D003_CYCCrochetLessonPlan_1.pdf#page=5) · [Fender E minor guide](https://www.fender.com/articles/chords/learn-how-to-play-e-minor-chord) · [Lucide license](docs/lucide-license.txt)
