# The Quiet Line — Teaser Pipeline

Self-contained Remotion project that produces the vertical 9:16 short-form video for *The Quiet Line*. Uses ElevenLabs Eleven v3 (via WaveSpeed) for narration and Google Nano Banana Pro for stills, all from a single WaveSpeed API key.

This repo will eventually back the teaser landing page — the MP4 it produces gets embedded above the first chapter, the audio drives the page, and the segment data structure is reused for any future video built on the same skeleton.

## What's in here

- `src/` — Remotion composition (TypeScript / React, 1080x1920 vertical, 30fps)
- `src/segments.ts` — the 12 narration segments + image prompts, the source of truth for what gets generated
- `scripts/generate-assets.mjs` — calls WaveSpeed for audio + images, writes to `public/`. Resumable: skips files that already exist, retries with backoff on transient errors
- `public/` — generated assets (audio.mp3, img-01..12.png), committed so the repo is self-contained on a fresh clone
- `out/` — rendered MP4 lands here (gitignored, regenerate with `npm run render`)

## Prerequisites

- Node.js 18+
- WaveSpeed API key in `~/.agents/secrets/wavespeed-key` (managed by the `wavespeed-media` skill)

## Common commands

First-time setup:

```bash
npm install
```

Re-render the MP4 (free, ~1-2 min, no API calls — use this whenever you tweak the composition):

```bash
npm run render
```

Regenerate assets (uses WaveSpeed credits, ~$1, only when text or image prompts change):

```bash
npm run generate
```

Both at once (full rebuild from scratch):

```bash
npm run build
```

Open Remotion Studio for live interactive preview (browser-based):

```bash
npm run preview
```

Play the latest render:

```bash
open out/quiet-line-shortform.mp4
```

## Output

`out/quiet-line-shortform.mp4` — 1080x1920 H.264, ~8MB, ~2:15 long. Twelve cinematic photoreal stills with subtle Ken Burns zoom and crossfades, narrated by ElevenLabs voice George (preset `JBFqnCBsd6RMkjVDRZzb`).

## Customization

- **Narration text** — edit `src/segments.ts` (each segment has a `text` field; `wordCount` controls how long that segment lingers visually)
- **Image prompts** — edit `src/segments.ts` (`imagePrompt`); the shared `cinematicSuffix` controls the film/lighting language across all 12
- **Voice** — change `VOICE_ID` default at the top of `scripts/generate-assets.mjs` or set the `ELEVENLABS_VOICE_ID` env var. Only WaveSpeed-hosted preset voices work; custom voices on a personal ElevenLabs account aren't available through this endpoint.
- **Pacing and motion** — tune `CROSSFADE_FRAMES` and `KEN_BURNS_ZOOM` at the top of `src/Composition.tsx`
- **Aspect ratio** — change `WIDTH` / `HEIGHT` in `src/Root.tsx` and `aspect_ratio` in `scripts/generate-assets.mjs` (use `9:16` vertical or `16:9` landscape)

## Reproducing on a fresh clone

```bash
git clone <repo-url> quiet-line-teaser
cd quiet-line-teaser
npm install
npm run render
open out/quiet-line-shortform.mp4
```

The committed `public/` assets mean step 3 doesn't need API credits — only `npm run generate` does.
