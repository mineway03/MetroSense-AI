import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL_ID = 'gemini-4-hydrogen';

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function handleGeminiError(res: Response, err: unknown, context: string) {
  const message = err instanceof Error ? err.message : 'Unexpected Gemini API error';
  console.error(`[${context}]`, err);
  if (message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')) {
    return res.status(401).json({
      error: 'Gemini API key is invalid or unauthorized. Please verify GEMINI_API_KEY in Settings > Secrets.',
    });
  }
  if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
    return res.status(429).json({
      error: 'Gemini API quota reached. Please retry shortly or check billing settings in Settings > Secrets.',
    });
  }
  return res.status(502).json({
    error: `Gemini service error during ${context}: ${message}`,
  });
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    });
  });

  // Module 2: Infrastructure & Safety Vision Inspection
  app.post('/api/vision/inspect', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is not configured in Settings > Secrets. Add a Gemini API key to run live image inspection.',
      });
    }

    const { imageBase64, mimeType, stationName, cameraLabel } = req.body as {
      imageBase64?: string;
      mimeType?: string;
      stationName?: string;
      cameraLabel?: string;
    };

    if (!imageBase64 || !mimeType) {
      return res.status(400).json({ error: 'imageBase64 and mimeType are required.' });
    }

    try {
      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: imageBase64,
              },
            },
            {
              text: `Analyze this metro station inspection photo from ${stationName || 'Pune Metro'} (${cameraLabel || 'Station Camera'}).
Identify any infrastructure, safety, or passenger hazard such as water leakage/wet floor, escalator fault, blocked emergency/tactile pathway, damaged signage, broken tile, or crowd bottleneck. If everything appears safe and normal, mark hazardDetected as false and category as "Nominal".
Provide an estimated bounding box in percentages (0-100) for the primary region of interest.`,
            },
          ],
        },
        config: {
          systemInstruction:
            'You are MetroSense AI Vision Inspector for Pune Metro. Output accurate, concise safety engineering classifications in strict JSON.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              hazardDetected: { type: Type.BOOLEAN },
              category: {
                type: Type.STRING,
                description:
                  'One of: Water Leakage, Escalator Fault, Blocked Pathway, Damaged Signage, Structural Wear, Crowd Bottleneck, Nominal',
              },
              severity: {
                type: Type.STRING,
                description: 'One of: High, Medium, Low',
              },
              title: { type: Type.STRING },
              locationHint: { type: Type.STRING },
              summary: { type: Type.STRING },
              recommendedAction: { type: Type.STRING },
              confidence: { type: Type.INTEGER, description: 'Confidence percentage 0 to 100' },
              boundingBox: {
                type: Type.OBJECT,
                properties: {
                  xPct: { type: Type.NUMBER },
                  yPct: { type: Type.NUMBER },
                  wPct: { type: Type.NUMBER },
                  hPct: { type: Type.NUMBER },
                },
                required: ['xPct', 'yPct', 'wPct', 'hPct'],
              },
            },
            required: [
              'hazardDetected',
              'category',
              'severity',
              'title',
              'locationHint',
              'summary',
              'recommendedAction',
              'confidence',
              'boundingBox',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json(parsed);
    } catch (err) {
      return handleGeminiError(res, err, 'vision inspection');
    }
  });

  // Module 3: Intelligent Voice & Text Incident Reporting
  app.post('/api/incidents/parse', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is not configured in Settings > Secrets. Add a Gemini API key to enable live incident parsing.',
      });
    }

    const { message, history, stationName, activeTickets } = req.body as {
      message?: string;
      history?: Array<{ role: 'user' | 'assistant'; text: string }>;
      stationName?: string;
      activeTickets?: Array<{ id: string; issueType: string; location: string; summary: string; reportedAt: string }>;
    };

    if (!message?.trim()) {
      return res.status(400).json({ error: 'message is required.' });
    }

    try {
      const conversationContext = (history || [])
        .map((m) => `${m.role === 'user' ? 'Reporter' : 'MetroSense'}: ${m.text}`)
        .join('\n');

      const existingSummary = (activeTickets || [])
        .map((t) => `[${t.id}] ${t.issueType} at ${t.location} (${t.reportedAt}): ${t.summary}`)
        .join('\n');

      const prompt = `Station: ${stationName || 'Civil Court Interchange'}
Conversation so far:
${conversationContext || '(New report)'}
Latest reporter message: "${message}"

Active tickets at this station for duplicate checking:
${existingSummary || 'None'}

Instructions:
1. Extract issueType (e.g. Water Leakage, Escalator Fault, Blocked Pathway, Damaged Signage, Ticketing / AFC Gate, Crowd Surge, Cleanliness, Accessibility Lift), specific station location (platform, gate, concourse, exit, escalator ID), severity (High, Medium, Low), responsible department (Housekeeping, Electrical & Escalators, Civil Maintenance, Station Security, AFC & Ticketing), and a concise 1-sentence summary.
2. Check if the location is specific enough for staff dispatch (e.g., mentions a platform, gate, concourse, exit, lift, or escalator). If location is missing or too vague (like just "water leaking"), set readyToDispatch = false and ask ONE polite, concise clarifying question in assistantReply. If sufficient details are provided, set readyToDispatch = true and confirm the structured report.
3. Check if this closely matches an active ticket above. If yes, set duplicateOfId to that ticket's ID and explain briefly in duplicateNote.`;

      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: prompt,
        config: {
          systemInstruction:
            'You are MetroSense AI Incident Assistant for Pune Metro. Keep replies concise, helpful, and structured in JSON.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              readyToDispatch: { type: Type.BOOLEAN },
              assistantReply: { type: Type.STRING },
              issueType: { type: Type.STRING },
              location: { type: Type.STRING },
              severity: { type: Type.STRING, description: 'High, Medium, or Low' },
              department: { type: Type.STRING },
              summary: { type: Type.STRING },
              duplicateOfId: { type: Type.STRING, description: 'Empty string if no match, otherwise ticket ID' },
              duplicateNote: { type: Type.STRING },
            },
            required: [
              'readyToDispatch',
              'assistantReply',
              'issueType',
              'location',
              'severity',
              'department',
              'summary',
              'duplicateOfId',
              'duplicateNote',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json(parsed);
    } catch (err) {
      return handleGeminiError(res, err, 'incident parsing');
    }
  });

  // Module 4: AI-Powered Metro Exit Navigation
  app.post('/api/navigation/route', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is not configured in Settings > Secrets. Add a Gemini API key to enable live AI exit routing.',
      });
    }

    const { query, stationName, accessibleOnly, exits } = req.body as {
      query?: string;
      stationName?: string;
      accessibleOnly?: boolean;
      exits?: Array<{
        id: string;
        code: string;
        name: string;
        landmarks: string[];
        hasLift: boolean;
        status: string;
        crowdLevel: string;
        roadSide: string;
      }>;
    };

    if (!query?.trim()) {
      return res.status(400).json({ error: 'query is required.' });
    }

    try {
      const exitList = (exits || [])
        .map(
          (e) =>
            `ID=${e.id} | ${e.code} (${e.name}) | Landmarks: ${e.landmarks.join(', ')} | Lift: ${
              e.hasLift ? 'Yes' : 'No'
            } | Status: ${e.status} | Crowd: ${e.crowdLevel} | Road: ${e.roadSide}`
        )
        .join('\n');

      const prompt = `Current Station: ${stationName}
Passenger Query: "${query}"
Wheelchair / Lift Accessibility Required: ${accessibleOnly ? 'YES (must choose an open exit with Lift=Yes)' : 'Prefer accessible if close'}

Available Exits:
${exitList}

Select the best open exit ID from the list above (avoid Closed exits, and avoid High/Critical congestion if a clean alternative exists, and strictly require hasLift=Yes if accessibleOnly is YES). Provide realistic Pune walking time, distance in meters, accessibility confirmation, crowd note, and 3-4 concise step-by-step pedestrian directions including road crossing advisories.`;

      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: prompt,
        config: {
          systemInstruction:
            'You are MetroSense AI Wayfinding Assistant for Pune Metro. Recommend only exits from the provided exit list. Return strict JSON.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              recommendedExitId: { type: Type.STRING },
              recommendedExitName: { type: Type.STRING },
              destinationMatched: { type: Type.STRING },
              walkingMinutes: { type: Type.INTEGER },
              distanceMeters: { type: Type.INTEGER },
              accessibilitySummary: { type: Type.STRING },
              crowdNote: { type: Type.STRING },
              answerSummary: { type: Type.STRING },
              steps: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: [
              'recommendedExitId',
              'recommendedExitName',
              'destinationMatched',
              'walkingMinutes',
              'distanceMeters',
              'accessibilitySummary',
              'crowdNote',
              'answerSummary',
              'steps',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json(parsed);
    } catch (err) {
      return handleGeminiError(res, err, 'exit navigation');
    }
  });

  // Module 5: AI Safety Awareness & Educational Content Studio
  app.post('/api/awareness/generate', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is not configured in Settings > Secrets. Add a Gemini API key to generate new campaigns.',
      });
    }

    const { stationName, recurringSummary, focusTopic } = req.body as {
      stationName?: string;
      recurringSummary?: string;
      focusTopic?: string;
    };

    try {
      const prompt = `Station: ${stationName || 'Pune Metro Network'}
Focus Topic: ${focusTopic || 'Platform & Escalator Passenger Safety'}
Verified Recurring Operational Data:
${recurringSummary || 'Multiple escalator congestion events and platform door rushing incidents logged this week.'}

Generate a positive, non-fear-based public awareness campaign for digital train & station concourse screens:
1. Campaign title & target passenger behavior.
2. Crisp signage copy in English, Marathi (Devanagari script, natural Pune Marathi), and Hindi (Devanagari script).
3. A 15-second animated video script with voiceover & pacing cues.
4. A 4-panel visual storyboard (0-4s, 4-8s, 8-12s, 12-15s) with scene description, short on-screen caption, and a detailed visual illustration prompt.`;

      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: prompt,
        config: {
          systemInstruction:
            'You are MetroSense AI Public Safety Content Director for Pune Metro. Use warm, practical, encouraging communication rather than fear-based warnings.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              campaignTitle: { type: Type.STRING },
              targetBehavior: { type: Type.STRING },
              englishHeadline: { type: Type.STRING },
              englishBody: { type: Type.STRING },
              marathiHeadline: { type: Type.STRING },
              marathiBody: { type: Type.STRING },
              hindiHeadline: { type: Type.STRING },
              hindiBody: { type: Type.STRING },
              videoScript15s: { type: Type.STRING },
              storyboard: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    panelNumber: { type: Type.INTEGER },
                    timeWindow: { type: Type.STRING },
                    sceneDescription: { type: Type.STRING },
                    onScreenCaption: { type: Type.STRING },
                    illustrationPrompt: { type: Type.STRING },
                  },
                  required: [
                    'panelNumber',
                    'timeWindow',
                    'sceneDescription',
                    'onScreenCaption',
                    'illustrationPrompt',
                  ],
                },
              },
            },
            required: [
              'campaignTitle',
              'targetBehavior',
              'englishHeadline',
              'englishBody',
              'marathiHeadline',
              'marathiBody',
              'hindiHeadline',
              'hindiBody',
              'videoScript15s',
              'storyboard',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json(parsed);
    } catch (err) {
      return handleGeminiError(res, err, 'awareness campaign generation');
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MetroSense AI server running on http://0.0.0.0:${PORT}`);
  });
}

createServer();
