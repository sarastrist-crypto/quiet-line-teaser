#!/usr/bin/env node
// Generates audio narration (Eleven v3) and images (Nano Banana Pro)
// for the Quiet Line short-form video. Reads the WaveSpeed API key from
// $WAVESPEED_API_KEY or ~/.agents/secrets/wavespeed-key, never prints it.

import { readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fileExistsAndNonEmpty(path) {
  try {
    const s = await stat(path);
    return s.size > 0;
  } catch {
    return false;
  }
}

async function withRetry(label, fn, { retries = 3, delayMs = 2000 } = {}) {
  let lastErr;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (attempt < retries) {
        log(`${label}: attempt ${attempt} failed (${err.message}). Retrying in ${delayMs / 1000}s…`);
        await sleep(delayMs);
        delayMs *= 2; // exponential backoff
      }
    }
  }
  throw lastErr;
}
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = join(__dirname, '..');
const PUBLIC_DIR = join(PROJECT_ROOT, 'public');

const VOICE_ID = process.env.ELEVENLABS_VOICE_ID || 'JBFqnCBsd6RMkjVDRZzb'; // George — WaveSpeed-hosted ElevenLabs preset
const STABILITY = Number(process.env.ELEVEN_STABILITY ?? 0.5);
const SIMILARITY = Number(process.env.ELEVEN_SIMILARITY ?? 0.75);
const ASPECT_RATIO = process.env.IMAGE_ASPECT_RATIO || '9:16';

const WAVESPEED_BASE = 'https://api.wavespeed.ai/api/v3';
const ELEVEN_ENDPOINT = `${WAVESPEED_BASE}/elevenlabs/eleven-v3`;
const IMAGE_ENDPOINT = `${WAVESPEED_BASE}/google/nano-banana-pro/text-to-image`;

const log = (msg) => console.log(`[generate] ${msg}`);
const fail = (msg) => {
  console.error(`[generate] ERROR: ${msg}`);
  process.exit(1);
};

async function loadApiKey() {
  const envKey = process.env.WAVESPEED_API_KEY;
  if (envKey && envKey.trim()) return envKey.trim();

  const secretsPath = join(homedir(), '.agents', 'secrets', 'wavespeed-key');
  try {
    const raw = await readFile(secretsPath, 'utf8');
    const key = raw.trim();
    if (!key) fail(`Secrets file at ${secretsPath} is empty.`);
    return key;
  } catch (err) {
    fail(
      `No WAVESPEED_API_KEY env var, and could not read ${secretsPath}: ${err.message}`,
    );
  }
}

async function loadSegments() {
  // Read segments.ts as text and extract via a tiny parse — keeps this
  // script free of TypeScript tooling.
  const segPath = join(PROJECT_ROOT, 'src', 'segments.ts');
  const src = await readFile(segPath, 'utf8');
  const match = src.match(/export const segments: Segment\[\] = (\[[\s\S]*?\n\]);/m);
  if (!match) fail('Could not parse segments.ts');
  // Evaluate the array literal in a sandboxed-ish way. The file is ours, this is fine.
  // Replace the trailing comma issue and bare identifier `cinematicSuffix` with a string lookup.
  const suffixMatch = src.match(/const cinematicSuffix\s*=\s*'([^']*)'/);
  const suffix = suffixMatch ? suffixMatch[1] : '';
  const literalSrc = match[1].replace(/cinematicSuffix/g, JSON.stringify(suffix));
  // Use Function constructor instead of eval to keep linters quiet.
  // eslint-disable-next-line no-new-func
  const arr = new Function(`return ${literalSrc}`)();
  return arr;
}

async function postJson(url, key, body) {
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`HTTP ${res.status} from ${url}: ${text}`);
  }
  return res.json();
}

async function pollPrediction(predictionId, key, { timeoutMs = 120000 } = {}) {
  const start = Date.now();
  const url = `${WAVESPEED_BASE}/predictions/${predictionId}/result`;
  while (Date.now() - start < timeoutMs) {
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${key}` },
    });
    if (!res.ok) {
      throw new Error(`Poll HTTP ${res.status}: ${await res.text()}`);
    }
    const json = await res.json();
    const status = json?.data?.status || json?.status;
    if (status === 'completed' || status === 'success') {
      return json?.data || json;
    }
    if (status === 'failed' || status === 'error') {
      throw new Error(`Prediction failed: ${JSON.stringify(json)}`);
    }
    await new Promise((r) => setTimeout(r, 1500));
  }
  throw new Error('Prediction polling timed out');
}

function extractOutputUrl(payload) {
  const data = payload?.data || payload;
  const outputs = data?.outputs || data?.output;
  if (Array.isArray(outputs) && outputs.length > 0) return outputs[0];
  if (typeof outputs === 'string') return outputs;
  if (data?.url) return data.url;
  throw new Error(`Could not find output URL in payload: ${JSON.stringify(payload).slice(0, 500)}`);
}

async function downloadTo(url, destPath) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Download HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  await writeFile(destPath, buf);
}

async function generateAudio(key, narration) {
  const dest = join(PUBLIC_DIR, 'audio.mp3');
  if (await fileExistsAndNonEmpty(dest)) {
    log(`Audio already exists at ${dest} — skipping (delete the file to regenerate).`);
    return;
  }
  log(`Synthesizing narration (${narration.length} chars) with voice ${VOICE_ID}…`);
  const body = {
    text: narration,
    voice_id: VOICE_ID,
    stability: STABILITY,
    similarity: SIMILARITY,
    use_speaker_boost: true,
    enable_sync_mode: true,
  };
  await withRetry('audio', async () => {
    const payload = await postJson(ELEVEN_ENDPOINT, key, body);
    let url;
    try {
      url = extractOutputUrl(payload);
    } catch {
      const id = payload?.data?.id || payload?.id;
      if (!id) throw new Error('Audio response had no output URL or prediction ID');
      log(`Polling audio prediction ${id}…`);
      const result = await pollPrediction(id, key);
      url = extractOutputUrl(result);
    }
    log(`Downloading audio → ${dest}`);
    await downloadTo(url, dest);
  });
}

async function generateImage(key, segment) {
  const dest = join(PUBLIC_DIR, segment.imageFile);
  if (await fileExistsAndNonEmpty(dest)) {
    log(`${segment.imageFile} already exists — skipping ${segment.id}.`);
    return;
  }
  log(`Generating ${segment.imageFile} for ${segment.id}…`);
  const body = {
    prompt: segment.imagePrompt,
    aspect_ratio: ASPECT_RATIO,
    num_images: 1,
    output_format: 'png',
    enable_sync_mode: true,
    enable_base64_output: false,
  };
  await withRetry(`image ${segment.id}`, async () => {
    const payload = await postJson(IMAGE_ENDPOINT, key, body);
    let url;
    try {
      url = extractOutputUrl(payload);
    } catch {
      const id = payload?.data?.id || payload?.id;
      if (!id) throw new Error(`Image response had no output URL or prediction ID for ${segment.id}`);
      const result = await pollPrediction(id, key);
      url = extractOutputUrl(result);
    }
    await downloadTo(url, dest);
  });
}

async function main() {
  await mkdir(PUBLIC_DIR, { recursive: true });
  const key = await loadApiKey();
  const segs = await loadSegments();
  const narration = segs.map((s) => s.text).join(' ');
  log(`Loaded ${segs.length} segments, ${narration.length} characters of narration.`);

  // Audio first so the Remotion duration calc can work even before all images are done.
  await generateAudio(key, narration);

  // Images sequentially to avoid rate-limit surprises. Could parallelize with a
  // small concurrency limit if you want this faster.
  for (const seg of segs) {
    await generateImage(key, seg);
  }

  log('All assets generated. Run: npm run render');
}

main().catch((err) => {
  fail(err.stack || err.message);
});
