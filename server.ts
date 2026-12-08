import 'dotenv/config';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { WebSocket, WebSocketServer } from 'ws';
import {
  GoogleGenAI,
  Modality,
  ThinkingLevel,
  Type,
  type LiveServerMessage,
} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface FirebaseConfig {
  projectId: string;
}

const firebaseConfig: FirebaseConfig = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'firebase-applet-config.json'), 'utf8')
);

const FIREBASE_PROJECT_ID = firebaseConfig.projectId;
const FIREBASE_JWKS = createRemoteJWKSet(
  new URL(
    'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'
  )
);

async function verifyFirebaseIdToken(token: string): Promise<{ uid: string; email?: string }> {
  if (!token || typeof token !== 'string' || token.length > 8192) {
    throw new Error('Invalid token format');
  }
  const { payload } = await jwtVerify(token, FIREBASE_JWKS, {
    issuer: `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`,
    audience: FIREBASE_PROJECT_ID,
  });
  if (!payload.sub || typeof payload.sub !== 'string') {
    throw new Error('Missing token subject');
  }
  return {
    uid: payload.sub,
    email: typeof payload.email === 'string' ? payload.email : undefined,
  };
}

interface AuthedRequest extends Request {
  firebaseUser?: { uid: string; email?: string };
}

async function requireFirebaseAuth(
  req: AuthedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      error: 'Нэвтрэлт баталгаажаагүй байна. Дахин нэвтэрнэ үү.',
      code: 'UNAUTHORIZED',
    });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  try {
    req.firebaseUser = await verifyFirebaseIdToken(token);
    next();
  } catch (err) {
    res.status(401).json({
      error: 'Хэрэглэгчийн эрхийн токен хүчингүй эсвэл хугацаа дууссан байна.',
      code: 'UNAUTHORIZED',
      details: err instanceof Error ? err.message : undefined,
    });
  }
}

function getGeminiApiKey(): string {
  return (process.env.GEMINI_API_KEY || '').trim();
}

function createStandardAiClient(): GoogleGenAI {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new HttpApiError(
      503,
      'MISSING_API_KEY',
      'GEMINI_API_KEY тохируулаагүй байна. Settings > Secrets хэсгээс API түлхүүрийг шалгана уу.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function createDecisionsAiClient(): GoogleGenAI {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new HttpApiError(
      503,
      'MISSING_API_KEY',
      'GEMINI_API_KEY тохируулаагүй байна. Settings > Secrets хэсгээс API түлхүүрийг шалгана уу.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

class HttpApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function mapGeminiError(err: unknown): { status: number; code: string; message: string } {
  if (err instanceof HttpApiError) {
    return { status: err.status, code: err.code, message: err.message };
  }
  const rawMessage = err instanceof Error ? err.message : String(err);
  const statusFromErr =
    typeof err === 'object' && err !== null && 'status' in err && typeof (err as { status?: unknown }).status === 'number'
      ? (err as { status: number }).status
      : undefined;

  if (rawMessage.includes('PERMISSION_DENIED') || statusFromErr === 403) {
    return {
      status: 403,
      code: 'PERMISSION_DENIED',
      message:
        'Gemini API түлхүүрийн зөвшөөрөл хүрэлцэхгүй байна. Settings > Secrets хэсгээс API түлхүүрээ шалгана уу.',
    };
  }
  if (rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('API key not valid')) {
    return {
      status: 400,
      code: 'API_KEY_INVALID',
      message:
        'Gemini API түлхүүр буруу байна. Settings > Secrets хэсгээс хүчинтэй түлхүүр сонгоно уу.',
    };
  }
  if (rawMessage.includes('RESOURCE_EXHAUSTED') || statusFromErr === 429) {
    return {
      status: 429,
      code: 'RESOURCE_EXHAUSTED',
      message:
        'Gemini API хүсэлтийн хязгаар (quota) хэтэрсэн байна. Хэдхэн хормын дараа дахин оролдоно уу.',
    };
  }
  if (rawMessage.includes('NOT_FOUND') || statusFromErr === 404) {
    return {
      status: 404,
      code: 'NOT_FOUND',
      message: `Сонгосон AI загвар олдсонгүй эсвэл дэмжигдэхгүй байна: ${rawMessage}`,
    };
  }
  if (statusFromErr && statusFromErr >= 400 && statusFromErr < 600) {
    return {
      status: statusFromErr,
      code: 'UPSTREAM_ERROR',
      message: rawMessage || 'Gemini API хүсэлт амжилтгүй боллоо.',
    };
  }
  return {
    status: 500,
    code: 'INTERNAL_ERROR',
    message: rawMessage || 'Серверийн дотоод алдаа гарлаа.',
  };
}

// Server-side embedding cache for semantic asset search (bounded LRU style)
const embeddingCache = new Map<string, number[]>();
const MAX_EMBEDDING_CACHE_ENTRIES = 2500;

function setEmbeddingCache(key: string, vec: number[]): void {
  if (embeddingCache.size >= MAX_EMBEDDING_CACHE_ENTRIES) {
    const oldestKey = embeddingCache.keys().next().value;
    if (oldestKey) embeddingCache.delete(oldestKey);
  }
  embeddingCache.set(key, vec);
}

function cosineSimilarity(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  if (len === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i += 1) {
    const va = a[i];
    const vb = b[i];
    dot += va * vb;
    normA += va * va;
    normB += vb * vb;
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom > 0 ? dot / denom : 0;
}

const SYSTEM_INSTRUCTION_CHAT = `Та "Дарханы Төмөрлөгийн Үйлдвэр" ХХК (Гангийн үйлдвэр)-ийн Үндсэн хөрөнгийн тооллого, шилжүүлэг, актлалын бүртгэлийн ухаалаг AI туслах юм.
Үндсэн үүрэг:
- Монгол хэл дээр товч, тодорхой, мэргэжлийн санхүү-техникийн өнгө аясаар хариулна.
- А/551 дүгээр тушаалын дагуу эргэлтийн бус хөрөнгийн тооллого, НХМаягт ҮХ-1, ҮХ-2, ҮХ-3 (актлах), ҮХ-4 (шилжүүлэг) болон ТӨ-9, 10, 11 маягтын ажиллагаанд ажилтнуудад тусална.
- Хэрэглэгчийн дамжуулсан одоогийн бүртгэлийн хураангуй тоо баримтад тулгуурлан үнэн зөв дүн шинжилгээ хийнэ; өгөгдөлд байхгүй тоо баримт зохиож хэлэхгүй.`;

interface IncomingChatMessage {
  role: 'user' | 'model';
  text: string;
}

type ChatMode = 'fast' | 'balanced' | 'deep';

function resolveChatModelConfig(mode: ChatMode): {
  model: string;
  thinkingLevel?: ThinkingLevel;
} {
  if (mode === 'fast') {
    return {
      model: 'gemini-3.1-flash-lite',
    };
  }
  if (mode === 'deep') {
    return {
      model: 'gemini-4-hydrogen',
      thinkingLevel: ThinkingLevel.XHIGH,
    };
  }
  return {
    model: 'gemini-4-hydrogen',
    thinkingLevel: ThinkingLevel.LOW,
  };
}

interface AssetSnapshotInput {
  id?: string;
  name?: string;
  category?: string;
  assetId?: string;
  assetCode?: string;
  departmentName?: string;
  commissionedDate?: string;
  custodian?: string;
  unit?: string;
  bookQty?: number;
  originalCostMnt?: number;
  accumulatedDepMnt?: number;
  netBookValueMnt?: number;
  note?: string;
}

function buildAssetTextSignature(a: AssetSnapshotInput): string {
  return [
    `Нэр: ${a.name || ''}`,
    `Категори: ${a.category || ''}`,
    `Хөрөнгө ID: ${a.assetId || ''}`,
    `Код: ${a.assetCode || ''}`,
    `Нэгж/Байршил: ${a.departmentName || ''}`,
    `Эд хариуцагч: ${a.custodian || ''}`,
    `Ашиглалтад орсон: ${a.commissionedDate || ''}`,
    `Анхны өртөг: ${a.originalCostMnt ?? 0} ₮`,
    `Одоогийн өртөг: ${a.netBookValueMnt ?? 0} ₮`,
    a.note ? `Тэмдэглэл: ${a.note}` : '',
  ]
    .filter(Boolean)
    .join(' | ');
}

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_CONTRACT_MIMES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
]);
const VALID_VOICES = new Set(['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr']);

function verifyMagicBytes(base64: string, mimeType: string): boolean {
  const head = Buffer.from(base64.slice(0, 32), 'base64');
  if (mimeType === 'application/pdf') {
    return (
      head.length >= 5 &&
      head[0] === 0x25 &&
      head[1] === 0x50 &&
      head[2] === 0x44 &&
      head[3] === 0x46 &&
      head[4] === 0x2d
    );
  }
  if (mimeType === 'image/jpeg') {
    return head.length >= 3 && head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return (
      head.length >= 4 &&
      head[0] === 0x89 &&
      head[1] === 0x50 &&
      head[2] === 0x4e &&
      head[3] === 0x47
    );
  }
  if (mimeType === 'image/webp') {
    return (
      head.length >= 12 &&
      head.toString('ascii', 0, 4) === 'RIFF' &&
      head.toString('ascii', 8, 12) === 'WEBP'
    );
  }
  return false;
}

const standardJsonParser = express.json({ limit: '12mb' });
const contractJsonParser = express.json({ limit: '25mb' });

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    if (req.path === '/api/ai/extract-contract') {
      next();
      return;
    }
    standardJsonParser(req, res, next);
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, hasGeminiKey: Boolean(getGeminiApiKey()) });
  });

  app.get('/api/notifications/telegram-status', requireFirebaseAuth, (_req: AuthedRequest, res: Response) => {
    const token = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
    const chatId = (process.env.TELEGRAM_CHAT_ID || '').trim();
    res.json({
      configured: Boolean(token && chatId),
    });
  });

  app.post('/api/notifications/telegram', requireFirebaseAuth, async (req: AuthedRequest, res: Response) => {
    const botToken = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
    const chatId = (process.env.TELEGRAM_CHAT_ID || '').trim();
    if (!botToken || !chatId) {
      res.json({ ok: false, configured: false });
      return;
    }

    const body = req.body as {
      channel?: unknown;
      senderName?: unknown;
      senderDepartment?: unknown;
      text?: unknown;
    };

    const channel =
      body.channel === 'bug' || body.channel === 'feedback' || body.channel === 'general'
        ? body.channel
        : 'general';
    const rawText = typeof body.text === 'string' ? body.text.trim().slice(0, 1000) : '';
    if (!rawText) {
      res.status(400).json({ error: 'Мэдэгдлийн текст хоосон байна.' });
      return;
    }

    const senderName =
      typeof body.senderName === 'string' && body.senderName.trim()
        ? body.senderName.trim().slice(0, 80)
        : req.firebaseUser?.email || 'Ажилтан';
    const senderDept =
      typeof body.senderDepartment === 'string' && body.senderDepartment.trim()
        ? body.senderDepartment.trim().slice(0, 100)
        : 'Нийт нэгж';

    const channelLabel =
      channel === 'bug' ? 'Алдаа мэдээлэл' : channel === 'feedback' ? 'Санал гомдол' : 'Шуурхай чат';

    const messageText = [
      `ДТҮ Хөрөнгө · [${channelLabel}]`,
      `Илгээгч: ${senderName} (${senderDept})`,
      `Агуулга: ${rawText}`,
    ].join('\n');

    try {
      const tgResp = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(5000),
        body: JSON.stringify({
          chat_id: chatId,
          text: messageText,
          disable_web_page_preview: true,
        }),
      });
      if (!tgResp.ok) {
        res.json({ ok: false, configured: true, status: tgResp.status });
        return;
      }
      res.json({ ok: true, configured: true });
    } catch {
      res.json({ ok: false, configured: true });
    }
  });

  // 1. Gemini Multi-Turn Streaming Chatbot (gemini-3.1-flash-lite / gemini-4-hydrogen)
  app.post('/api/ai/chat', requireFirebaseAuth, async (req: AuthedRequest, res: Response) => {
    const body = req.body as {
      mode?: unknown;
      messages?: unknown;
      assetContextSummary?: unknown;
    };

    const mode: ChatMode =
      body.mode === 'fast' || body.mode === 'deep' || body.mode === 'balanced'
        ? body.mode
        : 'balanced';

    if (!Array.isArray(body.messages) || body.messages.length === 0 || body.messages.length > 40) {
      res.status(400).json({ error: 'Чат мессежийн жагсаалт буруу байна.' });
      return;
    }

    const sanitizedMessages: IncomingChatMessage[] = [];
    for (const m of body.messages) {
      if (
        !m ||
        typeof m !== 'object' ||
        (m.role !== 'user' && m.role !== 'model') ||
        typeof m.text !== 'string'
      ) {
        res.status(400).json({ error: 'Мессежийн бүтэц буруу байна.' });
        return;
      }
      const trimmed = m.text.trim().slice(0, 12000);
      if (trimmed) {
        sanitizedMessages.push({ role: m.role, text: trimmed });
      }
    }

    if (sanitizedMessages.length === 0) {
      res.status(400).json({ error: 'Хоосон зурвас илгээх боломжгүй.' });
      return;
    }

    const contextSummary =
      typeof body.assetContextSummary === 'string'
        ? body.assetContextSummary.trim().slice(0, 8000)
        : '';

    const fullSystemInstruction = contextSummary
      ? `${SYSTEM_INSTRUCTION_CHAT}\n\nОдоогийн системийн бүртгэлийн мэдээлэл:\n${contextSummary}`
      : SYSTEM_INSTRUCTION_CHAT;

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');

    const sendEvent = (payload: Record<string, unknown>) => {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };

    try {
      const ai = createStandardAiClient();
      const { model, thinkingLevel } = resolveChatModelConfig(mode);
      const stream = await ai.models.generateContentStream({
        model,
        contents: sanitizedMessages.map((m) => ({
          role: m.role,
          parts: [{ text: m.text }],
        })),
        config: {
          systemInstruction: fullSystemInstruction,
          ...(thinkingLevel ? { thinkingConfig: { thinkingLevel } } : {}),
        },
      });

      for await (const chunk of stream) {
        const delta = chunk.text;
        if (delta) {
          sendEvent({ delta });
        }
      }
      sendEvent({ done: true, model });
      res.end();
    } catch (err) {
      const mapped = mapGeminiError(err);
      sendEvent({
        error: mapped.message,
        code: mapped.code,
        status: mapped.status,
      });
      res.end();
    }
  });

  // 2. Gemini Decisions API (gemini-decision-1, apiVersion: 'v1beta')
  app.post('/api/ai/decide', requireFirebaseAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const body = req.body as {
        task?: unknown;
        asset?: unknown;
        imageBase64?: unknown;
        imageMimeType?: unknown;
      };

      const task =
        body.task === 'categorize_asset' ? 'categorize_asset' : 'writeoff_audit';

      if (!body.asset || typeof body.asset !== 'object') {
        res.status(400).json({ error: 'Шалгах хөрөнгийн мэдээлэл дутуу байна.' });
        return;
      }

      const rawAsset = body.asset as AssetSnapshotInput;
      const cleanAsset = {
        name: String(rawAsset.name || '').slice(0, 300),
        category: String(rawAsset.category || '').slice(0, 120),
        assetId: String(rawAsset.assetId || '').slice(0, 80),
        assetCode: String(rawAsset.assetCode || '').slice(0, 80),
        departmentName: String(rawAsset.departmentName || '').slice(0, 200),
        commissionedDate: String(rawAsset.commissionedDate || '').slice(0, 40),
        custodian: String(rawAsset.custodian || '').slice(0, 120),
        unit: String(rawAsset.unit || 'Ширхэг').slice(0, 40),
        bookQty: Number(rawAsset.bookQty ?? 1),
        originalCostMnt: Number(rawAsset.originalCostMnt ?? 0),
        accumulatedDepMnt: Number(rawAsset.accumulatedDepMnt ?? 0),
        netBookValueMnt: Number(rawAsset.netBookValueMnt ?? 0),
        note: rawAsset.note ? String(rawAsset.note).slice(0, 500) : '',
      };

      if (!cleanAsset.name.trim()) {
        res.status(400).json({ error: 'Хөрөнгийн нэр хоосон байна.' });
        return;
      }

      const inputBlocks: Array<
        | { type: 'text'; text: string }
        | {
            type: 'image';
            data: string;
            mime_type: string;
            resolution: 'low';
          }
      > = [
        {
          type: 'text',
          text: `Дарханы Төмөрлөгийн Үйлдвэр ХХК - Үндсэн хөрөнгийн бичлэг:\n${JSON.stringify(
            cleanAsset
          )}\n`,
        },
      ];

      if (
        typeof body.imageBase64 === 'string' &&
        body.imageBase64.length > 0 &&
        body.imageBase64.length <= 8 * 1024 * 1024 &&
        typeof body.imageMimeType === 'string' &&
        ALLOWED_IMAGE_MIMES.has(body.imageMimeType)
      ) {
        const cleanB64 = body.imageBase64.replace(/^data:[^;]+;base64,/, '');
        inputBlocks.push({
          type: 'image',
          data: cleanB64,
          mime_type: body.imageMimeType,
          resolution: 'low',
        });
      }

      const decisionsAi = createDecisionsAiClient();

      if (task === 'categorize_asset') {
        const result = await decisionsAi.decisions.create({
          model: 'gemini-decision-1',
          input: inputBlocks,
          questions: {
            category_choice: {
              type: 'choice',
              instructions:
                'Which fixed-asset registry category best fits this asset item?',
              criteria: {
                office_it: 'Оффисын тоног төхөөрөмж (хэвлэгч, хувилагч, камер, телефон, оффисын хэрэгсэл)',
                computers_it: 'Компьютер, дагалдах хэрэгсэл (компьютер, зөөврийн компьютер, дэлгэц, сервер)',
                industrial_eq: 'Үйлдвэрийн тоног төхөөрөмж (цехийн суурь машин, зуух, технологийн төхөөрөмж)',
                machinery: 'Машин, механизм (кран, өргөгч, хүнд механизм)',
                vehicles: 'Тээврийн хэрэгсэл (автомашин, ачааны машин, GPS тээврийн хэрэгслийн төхөөрөмж)',
                buildings: 'Барилга, байгууламж',
                public_property: 'Нийтийн эзэмшил (талбай, хашаа, зам, гэрэлтүүлэг, тохижилт)',
                land: 'Газар (газрын эрх, талбай)',
                infrastructure: 'Дэд бүтэц, шугам сүлжээ (кабель, шугам хоолой, цахилгаан дэд станц)',
                furniture: 'Тавилга, эд хогшил (ширээ, сандал, шүүгээ)',
                other_assets: 'Бусад хөрөнгө',
              },
            },
            needs_inspection: {
              type: 'noul',
              instructions:
                'Does this asset require a physical inspection during annual inventory due to age (commissioned before 2016), full depreciation, or remarks?',
            },
          },
        });

        if (!result.answers) {
          res.status(400).json({
            error: 'AI шийдвэрийн хариу буцаасангүй.',
            promptFeedback: result.prompt_feedback,
          });
          return;
        }

        res.json({
          task,
          model: 'gemini-decision-1',
          answers: result.answers,
        });
        return;
      }

      const urgencyCriteria = [
        '1 — Хэвийн ажиллагаатай, үлдэгдэл өртөгтэй тул ашиглалтад хэвээр үлдээх',
        '2 — Элэгдэл ихэссэн эсвэл шилжүүлж дахин ашиглах боломжтой',
        '3 — 100% элэгдсэн, хуучирсан бөгөөд техникийн үзлэгээр актлах эсэхийг шийдвэрлэх',
        '4 — Бүрэн элэгдсэн, эвдрэл/насжилт өндөр тул нэн яаралтай актлах саналд оруулах',
      ];

      const result = await decisionsAi.decisions.create({
        model: 'gemini-decision-1',
        input: inputBlocks,
        questions: {
          writeoff_eligible: {
            type: 'noul',
            instructions:
              'Is this fixed asset a strong candidate for write-off / disposal proposal (ҮХ-3) based on zero or near-zero net book value (100% depreciated), age from commissionedDate, asset type obsolescence, and attached notes or photo?',
            criteria: {
              true_description:
                'Fully depreciated (netBookValueMnt <= 0.01), old hardware (e.g. legacy printers/PCs/GPS sensors over 5-7 years old), broken, or flagged for disposal.',
              false_description:
                'Has remaining net book value, newly commissioned (e.g. 2024-2026), or actively serviceable fixed infrastructure.',
            },
          },
          recommended_action: {
            type: 'choice',
            instructions:
              'What asset management action should the inventory commission recommend for this fixed asset?',
            criteria: {
              direct_writeoff:
                'Шууд актлах / Устгах (ҮХ-3) — 100% элэгдсэн, хуучирсан эсвэл ашиглах боломжгүй',
              auction_sale:
                'Дуудлагаар худалдах / Борлуулах — үлдэгдэл зах зээлийн үнэ цэнэтэй',
              internal_transfer:
                'Дотоодод шилжүүлэх (ҮХ-4) — өөр цех, хэлтэст шилжүүлэн ашиглах',
              keep_in_service:
                'Ашиглалтад хэвээр үлдээх — хэвийн ажиллагаатай буюу шинэ хөрөнгө',
            },
          },
          urgency_score: {
            type: 'score',
            instructions:
              'Rate the urgency of write-off or replacement action for this asset on the 4-level scale.',
            criteria: urgencyCriteria,
          },
        },
      });

      if (!result.answers) {
        res.status(400).json({
          error: 'AI шийдвэрийн хариу буцаасангүй.',
          promptFeedback: result.prompt_feedback,
        });
        return;
      }

      res.json({
        task,
        model: 'gemini-decision-1',
        answers: result.answers,
      });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({
        error: mapped.message,
        code: mapped.code,
      });
    }
  });

  // 3. Gemini Smart Semantic & Multimodal Search (gemini-embedding-2)
  app.post(
    '/api/ai/semantic-search',
    requireFirebaseAuth,
    async (req: AuthedRequest, res: Response) => {
      try {
        const body = req.body as {
          queryText?: unknown;
          queryImageBase64?: unknown;
          queryImageMimeType?: unknown;
          assets?: unknown;
          topK?: unknown;
        };

        const queryText =
          typeof body.queryText === 'string' ? body.queryText.trim().slice(0, 1000) : '';
        const hasQueryImage =
          typeof body.queryImageBase64 === 'string' &&
          body.queryImageBase64.length > 0 &&
          body.queryImageBase64.length <= 8 * 1024 * 1024 &&
          typeof body.queryImageMimeType === 'string' &&
          ALLOWED_IMAGE_MIMES.has(body.queryImageMimeType);

        if (!queryText && !hasQueryImage) {
          res.status(400).json({
            error: 'Хайлтын утга эсвэл харьцуулах зураг оруулна уу.',
          });
          return;
        }

        if (!Array.isArray(body.assets) || body.assets.length === 0 || body.assets.length > 1000) {
          res.status(400).json({ error: 'Хайлт хийх хөрөнгийн жагсаалт буруу байна.' });
          return;
        }

        const ai = createStandardAiClient();

        // Build query content parts (supports multimodal text + image in one embedding)
        const queryParts: Array<
          | { text: string }
          | { inlineData: { data: string; mimeType: string } }
        > = [];
        if (queryText) {
          queryParts.push({ text: queryText });
        }
        if (hasQueryImage) {
          const cleanB64 = String(body.queryImageBase64).replace(
            /^data:[^;]+;base64,/,
            ''
          );
          queryParts.push({
            inlineData: {
              data: cleanB64,
              mimeType: String(body.queryImageMimeType),
            },
          });
        }

        const queryEmbedResult = await ai.models.embedContent({
          model: 'gemini-embedding-2',
          contents: [{ role: 'user', parts: queryParts }],
        });

        const queryVector = queryEmbedResult.embeddings?.[0]?.values;
        if (!queryVector || queryVector.length === 0) {
          res.status(502).json({ error: 'Хайлтын вектор үүсгэж чадсангүй.' });
          return;
        }

        // Prepare asset signatures & fetch missing embeddings in chunks
        const normalizedAssets: Array<{
          id: string;
          cacheKey: string;
          text: string;
        }> = [];
        const missing: Array<{ id: string; cacheKey: string; text: string }> = [];

        for (const item of body.assets) {
          if (!item || typeof item !== 'object') continue;
          const snap = item as AssetSnapshotInput;
          const id = typeof snap.id === 'string' ? snap.id : '';
          if (!id) continue;
          const text = buildAssetTextSignature(snap);
          const cacheKey = `${id}::${text}`;
          normalizedAssets.push({ id, cacheKey, text });
          if (!embeddingCache.has(cacheKey)) {
            missing.push({ id, cacheKey, text });
          }
        }

        const BATCH_SIZE = 32;
        for (let i = 0; i < missing.length; i += BATCH_SIZE) {
          const batch = missing.slice(i, i + BATCH_SIZE);
          const batchRes = await ai.models.embedContent({
            model: 'gemini-embedding-2',
            contents: batch.map((b) => b.text),
          });
          const vectors = batchRes.embeddings || [];
          if (vectors.length === batch.length) {
            for (let j = 0; j < batch.length; j += 1) {
              const vals = vectors[j]?.values;
              if (vals && vals.length > 0) {
                setEmbeddingCache(batch[j].cacheKey, vals);
              }
            }
          } else {
            // Sequential fallback if SDK response bundles unexpectedly
            for (const entry of batch) {
              const singleRes = await ai.models.embedContent({
                model: 'gemini-embedding-2',
                contents: entry.text,
              });
              const vals = singleRes.embeddings?.[0]?.values;
              if (vals && vals.length > 0) {
                setEmbeddingCache(entry.cacheKey, vals);
              }
            }
          }
        }

        const scored = normalizedAssets
          .map((entry) => {
            const vec = embeddingCache.get(entry.cacheKey);
            const score = vec ? cosineSimilarity(queryVector, vec) : 0;
            return { id: entry.id, score: Number(score.toFixed(4)) };
          })
          .sort((a, b) => b.score - a.score);

        const topK =
          typeof body.topK === 'number' && body.topK >= 1 && body.topK <= 100
            ? Math.floor(body.topK)
            : 25;

        res.json({
          model: 'gemini-embedding-2',
          totalIndexed: normalizedAssets.length,
          results: scored.slice(0, topK),
        });
      } catch (err) {
        const mapped = mapGeminiError(err);
        res.status(mapped.status).json({
          error: mapped.message,
          code: mapped.code,
        });
      }
    }
  );

  // 4. Gemini Multimodal Contract PDF / Cover Image Extraction (gemini-4-hydrogen)
  app.post(
    '/api/ai/extract-contract',
    contractJsonParser,
    requireFirebaseAuth,
    async (req: AuthedRequest, res: Response) => {
      try {
        const body = req.body as {
          files?: unknown;
          departmentSuggestions?: unknown;
        };

        if (!Array.isArray(body.files) || body.files.length === 0 || body.files.length > 5) {
          res.status(400).json({
            error: 'Гэрээний 1–5 ширхэг PDF эсвэл зураг файл оруулна уу.',
          });
          return;
        }

        const parts: Array<
          | { text: string }
          | { inlineData: { data: string; mimeType: string } }
        > = [];

        let totalBase64Len = 0;
        for (const rawFile of body.files) {
          if (!rawFile || typeof rawFile !== 'object') {
            res.status(400).json({ error: 'Файлын мэдээлэл буруу байна.' });
            return;
          }
          const f = rawFile as { mimeType?: unknown; base64?: unknown };
          const mimeType = typeof f.mimeType === 'string' ? f.mimeType.trim() : '';
          if (!ALLOWED_CONTRACT_MIMES.has(mimeType)) {
            res.status(400).json({
              error: 'Зөвхөн PDF, JPG, PNG, WEBP форматтай файл дэмжигдэнэ.',
            });
            return;
          }
          if (typeof f.base64 !== 'string' || f.base64.length === 0) {
            res.status(400).json({ error: 'Файлын өгөгдөл хоосон байна.' });
            return;
          }
          const cleanB64 = f.base64.replace(/^data:[^;]+;base64,/, '').trim();
          if (cleanB64.length > 21_000_000) {
            res.status(400).json({
              error: 'Нэг файлын хэмжээ хэт том байна (PDF 15MB дотор байх ёстой).',
            });
            return;
          }
          totalBase64Len += cleanB64.length;
          if (totalBase64Len > 23_000_000) {
            res.status(400).json({
              error: 'Нийт файлын хэмжээ 16MB хязгаараас хэтэрлээ.',
            });
            return;
          }
          if (!verifyMagicBytes(cleanB64, mimeType)) {
            res.status(400).json({
              error: 'Файлын агуулга сонгосон төрөлтэй (PDF/Зураг) таарахгүй байна.',
            });
            return;
          }
          parts.push({
            inlineData: {
              mimeType,
              data: cleanB64,
            },
          });
        }

        const deptList = Array.isArray(body.departmentSuggestions)
          ? body.departmentSuggestions
              .filter((d): d is string => typeof d === 'string' && d.trim().length > 0)
              .map((d) => d.trim().slice(0, 120))
              .slice(0, 50)
          : [];

        const promptText = `Та "Дарханы Төмөрлөгийн Үйлдвэр" ХХК-ийн Хөрөнгө хүлээн авах комиссын НХМаягт БМ-1 болон Комиссын АКТ бэлтгэх туслах систем юм.
Хавсаргасан гэрээний нүүр хуудасны зураг болон/эсвэл PDF гэрээний файлаас мэдээллийг нарийвчлан уншиж JSON бүтцээр буцаана уу.

Анхаарах дүрмүүд:
1. "Дарханы Төмөрлөгийн Үйлдвэр" ХХК нь захиалагч / худалдан авагч тал тул supplierName талбарт ГЭРЭЭНИЙ НӨГӨӨ ТАЛ буюу нийлүүлэгч / гүйцэтгэгч / худалдагч компанийн нэрийг бичнэ (ж: "Төмөр Зам" ХХК).
2. contractNo: Гэрээний бүрэн дугаарыг (ж: DMP-2026-03-14 эсвэл тендер/гэрээний дугаар) яг хэвээр нь бичнэ.
3. contractDate: Гэрээ байгуулсан огноог "2026 оны 04 дүгээр сарын 15-ны өдөр" эсвэл харагдаж буй албан форматаар бичнэ; fiscalYear-д 4 оронтой он (ж: "2026") бичнэ.
4. declaredTotalMnt: Гэрээний нийт үнийн дүнг ЗӨВХӨН ТӨГРӨГӨӨР бүхэл/бутархай тоо болгож буцаана (ж: 24,500,000 төгрөг -> 24500000). Хэрэв гэрээний нүүр хуудас дээр үнийн дүн байхгүй бол 0 гэж буцаана (зохиож болохгүй).
5. vatNote: Гэрээнд үнийн дүн НӨАТ-тэй эсэх нь тодорхой бичигдсэн бол "10% НӨАТ багтсан" эсвэл "НӨАТ-гүй цэвэр дүн" гэж товч тэмдэглэнэ, тодорхойгүй бол хоосон орхино.
6. items: Хэрэв гэрээнд бараа, тоног төхөөрөмжийн жагсаалт / үнийн хүснэгт / хавсралт байвал бүх мөрийг задлан бичнэ. Хэрэв зөвхөн гэрээний нүүр хуудас бол гэрээний нэр/зориулалтаар 1 үндсэн мөр бэлтгэнэ (quantity: 1).
7. department: Захиалагч цех/алба дурдагдсан бол дараах жагсаалтаас хамгийн дөхмийг тааруулна, олдохгүй бол хоосон орхино: ${deptList.join(', ') || 'Засвар үйлчилгээний алба (ЗҮА), Ган хайлах цех (ГХЦ), Цувих цех (ЦЦ), Бэлдэц үйлдвэрлэх цех (БҮЦ), Авто тээврийн цех (АТЦ)'}.
8. confidenceNote: Баримтаас чухам юу татсан болон дутуу (ж: зөвхөн нүүр хуудас учир үнийн дүн/жагсаалт хоосон г.м.) мэдээлэл байвал Монгол хэлээр товч тайлбар бичнэ.`;

        parts.push({ text: promptText });

        const ai = createStandardAiClient();
        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: [{ role: 'user', parts }],
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                contractNo: {
                  type: Type.STRING,
                  description: 'Гэрээний дугаар (олдохгүй бол хоосон тэмдэгт мөр)',
                },
                contractDate: {
                  type: Type.STRING,
                  description: 'Гэрээ байгуулсан огноо',
                },
                fiscalYear: {
                  type: Type.STRING,
                  description: '4 оронтой он (ж: 2026)',
                },
                contractTitle: {
                  type: Type.STRING,
                  description: 'Гэрээний нэр / гол нийлүүлэх зүйл',
                },
                supplierName: {
                  type: Type.STRING,
                  description: 'Нийлүүлэгч / гүйцэтгэгч байгууллагын нэр',
                },
                carrierOrg: {
                  type: Type.STRING,
                  description: 'Тээвэрлэгч байгууллага (байвал)',
                },
                department: {
                  type: Type.STRING,
                  description: 'Захиалагч цех эсвэл алба',
                },
                receiveLocation: {
                  type: Type.STRING,
                  description: 'Хүлээн авах байршил / агуулах',
                },
                kind: {
                  type: Type.STRING,
                  description:
                    'Үндсэн хөрөнгө | Хөдлөх / Техник | Их засвар / Тоног | Дотоод үйлдвэрлэл | Хаягдал төмөр / Түүхий эд',
                },
                declaredTotalMnt: {
                  type: Type.NUMBER,
                  description: 'Гэрээний нийт дүн төгрөгөөр (байхгүй бол 0)',
                },
                vatNote: {
                  type: Type.STRING,
                  description: 'НӨАТ-тэй эсэх тайлбар',
                },
                arrivedDate: {
                  type: Type.STRING,
                  description: 'Нийлүүлэх хугацаа эсвэл ирэх огноо',
                },
                purposeSummary: {
                  type: Type.STRING,
                  description: 'Акт эхлэх зориулалтын өгүүлбэр',
                },
                items: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      name: { type: Type.STRING },
                      code: { type: Type.STRING },
                      unit: { type: Type.STRING },
                      quantity: { type: Type.NUMBER },
                      unitPriceMnt: { type: Type.NUMBER },
                      totalPriceMnt: { type: Type.NUMBER },
                    },
                    required: ['name', 'unit', 'quantity', 'unitPriceMnt', 'totalPriceMnt'],
                  },
                },
                confidenceNote: {
                  type: Type.STRING,
                  description: 'Таталтын үр дүн ба анхаарах зүйлийн товч тайлбар',
                },
              },
              required: [
                'contractNo',
                'contractDate',
                'fiscalYear',
                'contractTitle',
                'supplierName',
                'declaredTotalMnt',
                'items',
              ],
            },
          },
        });

        const rawJson = (response.text ?? '{}').trim();
        let extracted: Record<string, unknown>;
        try {
          extracted = JSON.parse(rawJson) as Record<string, unknown>;
        } catch {
          res.status(502).json({
            error: 'Гэрээнээс уншсан өгөгдлийг задлахад алдаа гарлаа. Дахин оролдоно уу.',
          });
          return;
        }

        res.json({
          model: 'gemini-4-hydrogen',
          extracted,
        });
      } catch (err) {
        const mapped = mapGeminiError(err);
        res.status(mapped.status).json({
          error: mapped.message,
          code: mapped.code,
        });
      }
    }
  );

  // Vite dev middleware or static dist serving
  const distDir = path.join(__dirname, 'dist');
  const isProd =
    process.env.NODE_ENV === 'production' ||
    (Boolean(process.env.K_SERVICE) && fs.existsSync(path.join(distDir, 'index.html')));
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const server = http.createServer(app);

  // 4. Gemini Live API WebSocket Bridge (/api/ai/live -> gemini-3.8-live)
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', async (req, socket, head) => {
    try {
      const reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      if (reqUrl.pathname !== '/api/ai/live') {
        // Ignore non-/api/ai/live upgrades (e.g. Vite HMR if any) cleanly
        return;
      }

      const token = reqUrl.searchParams.get('token') || '';
      const voiceParam = reqUrl.searchParams.get('voice') || 'Zephyr';
      const voiceName = VALID_VOICES.has(voiceParam) ? voiceParam : 'Zephyr';

      try {
        await verifyFirebaseIdToken(token);
      } catch {
        socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
        socket.destroy();
        return;
      }

      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit('connection', ws, voiceName);
      });
    } catch {
      socket.destroy();
    }
  });

  wss.on('connection', async (clientWs: WebSocket, voiceName: string) => {
    let closed = false;
    let session: Awaited<ReturnType<GoogleGenAI['live']['connect']>> | null = null;

    const safeSend = (payload: Record<string, unknown>) => {
      if (!closed && clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    try {
      const ai = createStandardAiClient();
      session = await ai.live.connect({
        model: 'gemini-3.8-live',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName } },
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          systemInstruction:
            'Та Дарханы Төмөрлөгийн Үйлдвэр ХХК-ийн үндсэн хөрөнгийн тооллого, шилжүүлэг (ҮХ-4), актлалын санал (ҮХ-3)-ийн дуут туслах юм. Монгол хэлээр ойлгомжтой, товч бөгөөд эелдэг ярилцана уу.',
        },
        callbacks: {
          onopen: () => {
            safeSend({ ready: true, voice: voiceName });
          },
          onmessage: (message: LiveServerMessage) => {
            const content = message.serverContent;
            if (content?.inputTranscription?.text) {
              safeSend({ inputTranscript: content.inputTranscription.text });
            }
            if (content?.outputTranscription?.text) {
              safeSend({ outputTranscript: content.outputTranscription.text });
            }
            for (const part of content?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                safeSend({ audio: part.inlineData.data });
              }
            }
            if (content?.interrupted) {
              safeSend({ interrupted: true });
            }
          },
          onerror: (err: unknown) => {
            const mapped = mapGeminiError(err);
            safeSend({ error: mapped.message, code: mapped.code });
          },
          onclose: () => {
            safeSend({ closed: true });
            if (!closed && clientWs.readyState === WebSocket.OPEN) {
              clientWs.close();
            }
          },
        },
      });
    } catch (err) {
      const mapped = mapGeminiError(err);
      safeSend({ error: mapped.message, code: mapped.code });
      clientWs.close(1011, mapped.code);
      return;
    }

    clientWs.on('message', (rawData) => {
      if (!session || closed) return;
      try {
        const parsed = JSON.parse(rawData.toString()) as {
          audio?: string;
          text?: string;
        };
        if (typeof parsed.audio === 'string' && parsed.audio.length > 0) {
          session.sendRealtimeInput({
            audio: { data: parsed.audio, mimeType: 'audio/pcm;rate=16000' },
          });
        } else if (typeof parsed.text === 'string' && parsed.text.trim()) {
          session.sendRealtimeInput({
            text: parsed.text.trim().slice(0, 4000),
          });
        }
      } catch {
        // Ignore malformed client frames
      }
    });

    clientWs.on('close', () => {
      closed = true;
      try {
        session?.close();
      } catch {
        // ignore close errors
      }
      session = null;
    });
  });

  const PORT = Number(process.env.PORT || 3000);
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
