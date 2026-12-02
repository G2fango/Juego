import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type StorySpeaker = 'G2fango' | 'Ada' | 'El Vacío' | 'Narrador';
type StoryMood = 'calm' | 'tense' | 'hope' | 'omen' | 'climax' | 'dawn';

interface CharacterVoiceProfile {
  voiceName: 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';
  baseStyle: string;
}

const CHARACTER_VOICES: Record<StorySpeaker, CharacterVoiceProfile> = {
  G2fango: {
    voiceName: 'Puck',
    baseStyle:
      'Authentic Mexican Spanish, young heroic swordsman in his early twenties, warm natural chest voice, expressive human cadence with genuine vulnerability, steady breath control, and heartfelt determination.',
  },
  Ada: {
    voiceName: 'Kore',
    baseStyle:
      'Authentic Mexican Spanish, luminous female spirit guide, clear, intimate, affectionate, and expressive human diction with gentle warmth and agile emotional nuance.',
  },
  'El Vacío': {
    voiceName: 'Fenrir',
    baseStyle:
      'Authentic Mexican Spanish, towering obsidian antagonist, deep resonant bass-baritone with unhurried chilling authority, cold restraint, and subtle gravelly menace.',
  },
  Narrador: {
    voiceName: 'Charon',
    baseStyle:
      'Authentic Mexican Spanish, seasoned cinematic dark-fantasy narrator, rich warm baritone with natural dramatic pauses, storytelling gravitas, and human warmth.',
  },
};

const MAX_CACHE_ENTRIES = 160;
const ttsCache = new Map<string, string>();

function setCachedAudio(key: string, base64Wav: string): void {
  if (ttsCache.has(key)) {
    ttsCache.delete(key);
  } else if (ttsCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = ttsCache.keys().next().value;
    if (oldestKey !== undefined) {
      ttsCache.delete(oldestKey);
    }
  }
  ttsCache.set(key, base64Wav);
}

let cachedAiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  if (!cachedAiClient) {
    cachedAiClient = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedAiClient;
}

function formatExpressiveSpeechText(
  speaker: StorySpeaker,
  rawText: string,
  mood: StoryMood
): string {
  const trimmed = rawText.trim();
  if (!trimmed || trimmed.length < 18) return trimmed;

  // Inject subtle natural vocal breath cues for flagship gemini-3.8-flash-tts
  // without altering the visible UI subtitle text.
  if (mood === 'tense' && speaker === 'G2fango') {
    return `<breath> ${trimmed}`;
  }
  if (mood === 'climax' && speaker === 'El Vacío') {
    return `<breath> ${trimmed.replace(/\.\s+/, '... <breath> ')}`;
  }
  if (mood === 'omen' && (speaker === 'Narrador' || speaker === 'El Vacío')) {
    return trimmed.replace(/,\s+([^,]{14,})$/, ', <breath> $1');
  }
  if (mood === 'dawn' && (speaker === 'Ada' || speaker === 'G2fango')) {
    return `<breath> ${trimmed}`;
  }
  return trimmed;
}

async function generateRealisticSpeechWav(
  speaker: StorySpeaker,
  text: string,
  mood: StoryMood
): Promise<{ audioBase64: string; cached: boolean }> {
  const cacheKey = `v2|${speaker}|${mood}|${text}`;
  const existing = ttsCache.get(cacheKey);
  if (existing) {
    return { audioBase64: existing, cached: true };
  }

  const ai = getGeminiClient();
  if (!ai) {
    throw new Error('GEMINI_API_KEY_MISSING');
  }

  const profile = CHARACTER_VOICES[speaker] ?? CHARACTER_VOICES.Narrador;
  const stylePromptMap: Record<StorySpeaker, Record<StoryMood, string>> = {
    G2fango: {
      calm: 'Natural Mexican Spanish, young brave hero speaking sincerely, warmly, and naturally with subtle human breaths',
      tense: 'Natural Mexican Spanish, young brave hero speaking urgently with tight adrenaline and realistic breathy tension',
      hope: 'Natural Mexican Spanish, young brave hero speaking courageously with rising conviction and heartfelt warmth',
      omen: 'Natural Mexican Spanish, young brave hero speaking guardedly in a low focused tone',
      climax: 'Natural Mexican Spanish, young brave hero speaking fiercely, resolutely, and emotionally',
      dawn: 'Natural Mexican Spanish, young brave hero speaking softly with deep relief, gratitude, and quiet joy',
    },
    Ada: {
      calm: 'Natural Mexican Spanish, warm expressive female spirit guide speaking gently, affectionately, and conversationally',
      tense: 'Natural Mexican Spanish, expressive female spirit guide speaking urgently with caring concern',
      hope: 'Natural Mexican Spanish, luminous female spirit guide speaking brightly, warmly, and encouragingly',
      omen: 'Natural Mexican Spanish, female spirit guide speaking softly in an intimate hushed warning',
      climax: 'Natural Mexican Spanish, female spirit guide speaking passionately, clearly, and fearlessly',
      dawn: 'Natural Mexican Spanish, female spirit guide speaking tenderly and joyfully with serene warmth',
    },
    'El Vacío': {
      calm: 'Natural Mexican Spanish, towering dark titan with a deep resonant bass voice speaking slowly, coldly, and effortlessly',
      tense: 'Natural Mexican Spanish, deep menacing dark titan speaking with controlled icy menace and gravelly weight',
      hope: 'Natural Mexican Spanish, deep dark titan speaking with cold mockery and biting disdain',
      omen: 'Natural Mexican Spanish, deep dark titan speaking ominously from the shadows with haunting gravitas',
      climax: 'Natural Mexican Spanish, deep dark titan speaking imperiously and thunderously with terrifying calm',
      dawn: 'Natural Mexican Spanish, deep dark titan speaking faintly, cracked and fading into silence',
    },
    Narrador: {
      calm: 'Natural Mexican Spanish, seasoned cinematic storyteller baritone speaking warmly with vivid atmospheric phrasing',
      tense: 'Natural Mexican Spanish, cinematic storyteller baritone speaking with taut suspense and measured pacing',
      hope: 'Natural Mexican Spanish, cinematic storyteller baritone speaking inspiringly with quiet majesty',
      omen: 'Natural Mexican Spanish, cinematic storyteller baritone speaking darkly with hushed dramatic tension',
      climax: 'Natural Mexican Spanish, cinematic storyteller baritone speaking grandly and powerfully',
      dawn: 'Natural Mexican Spanish, cinematic storyteller baritone speaking peacefully with emotional closure',
    },
  };
  const styleDirection = stylePromptMap[speaker]?.[mood] ?? profile.baseStyle;
  const flagshipText = formatExpressiveSpeechText(speaker, text, mood);

  const callTtsModel = async (model: string, spokenText: string) => {
    const response = await ai.models.generateContent({
      model,
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: spokenText,
              speechMetadata: {
                style: styleDirection,
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: profile.voiceName,
            },
          },
        },
      },
    });
    return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  };

  let audioBase64: string | undefined;
  try {
    audioBase64 = await callTtsModel('gemini-3.8-flash-tts', flagshipText);
  } catch (flagshipErr: unknown) {
    const msg = flagshipErr instanceof Error ? flagshipErr.message : String(flagshipErr);
    if (/403|PERMISSION_DENIED|API_KEY_INVALID|429|RESOURCE_EXHAUSTED/i.test(msg)) {
      throw flagshipErr;
    }
    // Clean fallback to lite TTS without vocal tags so raw text is spoken naturally
    audioBase64 = await callTtsModel('gemini-3.8-flash-lite-tts', text);
  }

  if (!audioBase64) {
    throw new Error('EMPTY_TTS_AUDIO');
  }

  setCachedAudio(cacheKey, audioBase64);
  return { audioBase64, cached: false };
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.post('/api/tts', async (req, res) => {
    try {
      const body = req.body as {
        speaker?: string;
        text?: string;
        mood?: string;
      };

      const rawText = typeof body.text === 'string' ? body.text.trim() : '';
      if (!rawText || rawText.length > 600) {
        res.status(400).json({ error: 'Texto de diálogo inválido.' });
        return;
      }

      const speaker: StorySpeaker =
        body.speaker === 'G2fango' ||
        body.speaker === 'Ada' ||
        body.speaker === 'El Vacío' ||
        body.speaker === 'Narrador'
          ? body.speaker
          : 'Narrador';

      const mood: StoryMood =
        body.mood === 'calm' ||
        body.mood === 'tense' ||
        body.mood === 'hope' ||
        body.mood === 'omen' ||
        body.mood === 'climax' ||
        body.mood === 'dawn'
          ? body.mood
          : 'calm';

      const { audioBase64, cached } = await generateRealisticSpeechWav(
        speaker,
        rawText,
        mood
      );

      res.json({
        audioBase64,
        mimeType: 'audio/wav',
        cached,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      const status =
        typeof err === 'object' &&
        err !== null &&
        'status' in err &&
        typeof (err as { status?: unknown }).status === 'number'
          ? (err as { status: number }).status
          : 500;

      if (msg === 'GEMINI_API_KEY_MISSING') {
        res.status(503).json({
          error: 'Configura GEMINI_API_KEY en Settings > Secrets para voces realistas.',
        });
        return;
      }
      if (status === 403 || /403|PERMISSION_DENIED|API_KEY_INVALID/i.test(msg)) {
        res.status(403).json({
          error: 'Clave API inválida o sin permisos. Verifica Settings > Secrets.',
        });
        return;
      }
      if (status === 429 || /429|RESOURCE_EXHAUSTED/i.test(msg)) {
        res.status(429).json({
          error: 'Límite de cuota de voz alcanzado temporalmente.',
        });
        return;
      }
      console.error('[TTS Error]', status, msg);
      res.status(status >= 400 && status < 600 ? status : 500).json({
        error: `No se pudo sintetizar la voz realista (${status}): ${msg.slice(0, 180)}`,
      });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
