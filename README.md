# Mini Fit (React Native + Expo)

Mini Fit builds workouts around your height, weight, goal, injuries and equipment. You type what you want, answer a few follow-up questions, and the coach writes today's session or a full week. The app also has a 3D movement guide and stats.

Built on Expo SDK 58 with Expo Router, React Native 0.88 and TypeScript.

## What's inside

| Tab | What it does |
|---|---|
| **Build** | Prompt the coach, answer follow-up questions, get a single session or a weekly plan |
| **Workout** | Today's session with tap-to-check sets, auto rest timer, form cues, video links, weekly plan and history |
| **Movements** | 55 exercises with muscle maps, gear filter and injury warnings. Tap one to open a live **3D mannequin** doing the rep, with working muscles in red, plus sets × reps for your level |
| **Stats** | Weight, BMI, maintenance calories, protein range, weight trend chart, weekly workouts, muscles trained |
| **Account** | Profile, lb/kg toggle, goal, schedule, injuries, equipment. Everything is saved on the phone |

Workouts come from **Claude** through a small backend in `/server`. If the backend isn't set up or can't be reached, the app falls back to its built-in programming, so it always works offline.

## Run it

```bash
npm install
npx expo start
```

Then scan the QR code with the **Expo Go** app on your phone. Everything Mini Fit uses (expo-gl, async-storage, svg, haptics) ships inside Expo Go, so you don't need a custom build to try it.

- `npx expo start --web` runs it in a browser.
- `npm run typecheck` checks the TypeScript.

## Turn on the AI coach

The Anthropic API key lives on a server, never in the app. Anything bundled into an app can be pulled out by whoever installs it.

1. Get an API key at https://console.anthropic.com
2. Deploy the `server` folder to Vercel:
   ```bash
   cd server
   npx vercel deploy --prod
   ```
   In the Vercel project settings, add the environment variable `ANTHROPIC_API_KEY`. You can also add `APP_TOKEN` (any random string) so only your app can call the backend.
3. In the app folder, copy `.env.example` to `.env` and set:
   ```
   EXPO_PUBLIC_API_URL=https://<your-project>.vercel.app/api/minifit
   EXPO_PUBLIC_APP_TOKEN=<same as APP_TOKEN, if you set one>
   ```
4. Restart `npx expo start`.

The backend has one endpoint, `POST /api/minifit`, with `kind` set to `questions`, `session` or `week`. It uses `claude-sonnet-5-5` by default; set `ANTHROPIC_MODEL` to change it.

## Project layout

```
app/
  (tabs)/index.tsx       Build
  (tabs)/workout.tsx     Workout, plan, history, rest timer
  (tabs)/movements.tsx   Movement guide grid
  (tabs)/stats.tsx       Stats and charts
  (tabs)/account.tsx     Profile
  movement/[id].tsx      Exercise detail with the 3D demo
components/app/
  Demo3D.tsx             react-three-fiber canvas + mannequin
  MuscleMap.tsx          Shaded SVG muscle map
  ui.tsx                 Buttons, pills, cards, inputs
lib/
  data.ts                Exercise library, muscle maps
  demos.ts               Animation keyframes and 2D skeleton solver
  rig.ts                 Poses the 3D rig, colors muscles, builds equipment
  engine.ts              Built-in programming + AI output validation
  ai.ts                  Client for the backend
  store.tsx              AsyncStorage state
server/api/minifit.ts    Vercel function that calls Claude
assets/models/xbot.glb   Rigged mannequin
```

## Notes

- **3D model:** `xbot.glb` is the "X Bot" character from Adobe Mixamo, taken from the three.js examples with its animation clips removed. Mixamo characters are free to use in your own projects. Read Adobe's Mixamo terms before you publish to the app stores.
- **Performance:** The 3D demo renders one exercise at a time on the detail screen. Lists use the lighter SVG muscle maps so scrolling stays smooth.
- **Reduce motion:** If the phone has Reduce Motion turned on, the 3D demo holds its end position instead of looping.
- **Health:** BMI and calorie estimates use adult formulas. Workouts are general guidance, not medical advice.

## Publishing

Use EAS Build to make store builds: `npx eas-cli@latest build`. The app id and icons are in `app.json`, and the icon images are in `assets/images`. Replace the default Expo icons before you ship.
