# Pravinya — Learn, Share, Grow

**Learn what you love. Teach what you know.**

Pravinya is a multilingual learning project built for the Sarvam AI Year-End Hackathon 2026. Its goal is to help people learn practical skills in a familiar language and eventually exchange lessons with peers without paying each other.

The first release teaches one skill in depth. Follow the hook and yarn through a crochet chain stitch, listen to each instruction, then check your understanding.

![Pravinya home page with the guest demo profile and illustrated skill cards](docs/home.png)

## Try the lesson

Choose **తెలుగు**, **हिन्दी**, **தமிழ்** or **English** in the header. Select **Continue lesson**, then **Listen to AI Tutor**. Start with a slip knot on your hook. The illustrations show a right-handed grip.

- Move between three animated steps and a practice question. Each step has its own narration.
- Pause, resume, stop or replay audio. **Explain Again** slows the same recording and adds a written hint.
- Explore as a guest or sign in to save your language, teaching and learning interests, lesson position and completion status. Guests keep their language preference locally and lose lesson progress on reload.
- Search by English skill name. Voice search depends on browser support and may send microphone input to the browser's speech provider.

![The second step shows the working yarn crossing the hook, with instructions in Telugu](docs/lesson.png)

Navigation is in English. The homepage uses a demo learner for guests. Other skill cards, Skill Swap and Project Hub are previews. Live peer matching, collaborative submissions and conversational tutoring are planned.

## Run locally

Use Node.js 24 and npm. The project uses Next.js App Router, TypeScript, Tailwind CSS, Framer Motion, Lucide and Supabase.

1. Clone the repository, open its root directory and run `npm ci`.
2. Create `.env.local` in the root. Fill in only the services you need. Leave existing local credentials in place.

   ```dotenv
   SARVAM_API_KEY=
   NEXT_PUBLIC_SUPABASE_URL=
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
   NEXT_PUBLIC_GOOGLE_ENABLED=false
   ```

3. Run `npm run dev -- --hostname localhost` and open [Pravinya](http://localhost:3000). Restart after changing environment variables.

The visual lesson and practice work without credentials. Audio requires Sarvam access. Accounts and progress sync require Supabase. All environment files are ignored by Git. Never put private keys in variables prefixed with `NEXT_PUBLIC_`.

## Sarvam Bulbul voice guidance

The [speech route](app/api/speech/route.ts) uses [Bulbul v4 Flash](https://docs.sarvam.ai/api/api-guides-tutorials/models/bulbul) with the default voice. Set `SARVAM_API_KEY` on the server. The browser posts a language code and an optional zero-based step to `/api/speech`.

```json
{ "language": "te-IN", "step": 1 }
```

The route accepts `te-IN`, `hi-IN`, `ta-IN` and `en-IN`. Steps range from 0 to 2. Omit the step for the full lesson. The server selects [fixed lesson text](app/data.ts), requests speech from Sarvam and returns WAV audio. The animation follows playback. Errors appear in the player. There is no synthetic browser fallback.

Identical requests share an in-flight request and successful audio is cached in memory per server process. Restarts and cold starts can incur additional charges. Before hosting a public instance, add rate limits and a usage budget for the guest-accessible speech endpoint.

## Accounts and progress

1. Create a Supabase project. Run [the SQL migration](supabase/migrations/202612260001_learning.sql) once through the SQL Editor or your migration workflow. It creates `profiles` and `lesson_progress` with owner-only Row Level Security policies.
2. Set the project URL and **publishable** key in the two public Supabase variables above. No service-role key is needed.
3. Enable email/password sign-in and email confirmation. Set the local site URL to `http://localhost:3000`. Allow `http://localhost:3000/auth/callback` and `http://localhost:3000/auth/callback?reset=1`. Open confirmation and reset links in the same browser that requested them. Use the same hostname throughout.
4. Visit [Account](http://localhost:3000/account) to register, confirm your email and save your profile. Advance to Step 2, refresh, and reopen the lesson to check restoration.
5. Google sign-in is disabled by default. To enable it, configure the Google provider with its OAuth callback in Supabase, keep the client secret there, then set `NEXT_PUBLIC_GOOGLE_ENABLED=true` and rebuild.

## Checks and deployment

| Command | What it checks |
| --- | --- |
| `npm run build` | Production compilation and TypeScript |
| `node policies.mjs` | Migration and row isolation in local PGlite with simulated roles |
| `npm test` | Running homepage, invalid input and Telugu WAV response. Speech is skipped without a key. |
| `node browser.mjs` | Guest layout, playback controls, all four languages and practice in headless Microsoft Edge |

Start the local server before the last two checks. Both may use paid Sarvam requests. The browser check requires a working speech key. For production, run `npm run build` then `npm start`, or use Vercel's Next.js preset. Configure environment variables on the host and allow the matching HTTPS callback URLs in Supabase.

## Roadmap and credits

Next steps include native-speaker review of narration, instructor review of the diagrams, more illustrated lessons, reciprocal skill matching and shared projects. The [lesson player](app/Lesson.tsx) separates playback and practice from the [crochet artwork](app/Chain.tsx).

Crochet technique reference — [Craft Yarn Council](https://media.craftyarncouncil.com/files/teach/D003_CYCCrochetLessonPlan_1.pdf#page=5). The flower brand mark uses [Lucide](docs/lucide-license.txt).
