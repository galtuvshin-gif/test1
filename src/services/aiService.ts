import { auth } from '../firebase';
import { getMasterAssetCategory } from '../data/masterAssets2026';
import { MasterAssetItem } from '../types/inventory';
import { parseImageDataUrl } from '../utils/common';

export type AiChatMode = 'fast' | 'balanced' | 'deep';

export interface AiChatTurn {
  role: 'user' | 'model';
  text: string;
}

export interface DecisionNoulAnswer {
  type: 'noul';
  noul: number;
  confidence: number;
}

export interface DecisionChoiceAnswer {
  type: 'choice';
  choice: string;
  probabilities: Record<string, number>;
  confidence: number;
}

export interface DecisionScoreAnswer {
  type: 'score';
  score: number;
  legend: Record<string, string>;
  probabilities: Record<string, number>;
  confidence: number;
}

export interface WriteOffAuditDecisionResponse {
  task: 'writeoff_audit';
  model: string;
  answers: {
    writeoff_eligible?: DecisionNoulAnswer;
    recommended_action?: DecisionChoiceAnswer;
    urgency_score?: DecisionScoreAnswer;
  };
}

export interface CategorizeAssetDecisionResponse {
  task: 'categorize_asset';
  model: string;
  answers: {
    category_choice?: DecisionChoiceAnswer;
    needs_inspection?: DecisionNoulAnswer;
  };
}

export interface SemanticSearchMatch {
  id: string;
  score: number;
}

export interface SemanticSearchResponse {
  model: string;
  totalIndexed: number;
  results: SemanticSearchMatch[];
}

export interface ExtractedContractItem {
  name: string;
  code?: string;
  unit: string;
  quantity: number;
  unitPriceMnt: number;
  totalPriceMnt: number;
}

export interface ExtractedContractData {
  contractNo: string;
  contractDate: string;
  fiscalYear: string;
  contractTitle: string;
  supplierName: string;
  carrierOrg?: string;
  department?: string;
  receiveLocation?: string;
  kind?: string;
  declaredTotalMnt: number;
  vatNote?: string;
  arrivedDate?: string;
  purposeSummary?: string;
  items: ExtractedContractItem[];
  confidenceNote?: string;
}

export interface ExtractContractResponse {
  model: string;
  extracted: ExtractedContractData;
}

async function getAuthHeaders(): Promise<Record<string, string>> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Системд нэвтэрсний дараа AI үйлчилгээг ашиглана уу.');
  }
  const token = await user.getIdToken();
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

export function serializeMasterAssetForAi(asset: MasterAssetItem) {
  return {
    id: asset.id,
    name: asset.name,
    category: getMasterAssetCategory(asset),
    assetId: asset.assetId,
    assetCode: asset.assetCode,
    departmentName: asset.departmentName,
    commissionedDate: asset.commissionedDate,
    custodian: asset.custodian,
    unit: asset.unit,
    bookQty: asset.bookQty,
    originalCostMnt: asset.originalCostMnt,
    accumulatedDepMnt: asset.accumulatedDepMnt,
    netBookValueMnt: asset.netBookValueMnt,
    note: asset.note || '',
  };
}

export async function streamAiChat(params: {
  mode: AiChatMode;
  messages: AiChatTurn[];
  assetContextSummary?: string;
  onDelta: (chunk: string) => void;
  signal?: AbortSignal;
}): Promise<string> {
  const headers = await getAuthHeaders();
  const response = await fetch('/api/ai/chat', {
    method: 'POST',
    headers,
    signal: params.signal,
    body: JSON.stringify({
      mode: params.mode,
      messages: params.messages,
      assetContextSummary: params.assetContextSummary,
    }),
  });

  if (!response.ok) {
    const errBody = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(errBody.error || `AI чат хүсэлт алдаа заалаа (${response.status})`);
  }

  const reader = response.body?.getReader();
  if (!reader) {
    throw new Error('Хариу унших боломжгүй байна.');
  }

  const decoder = new TextDecoder();
  let buffer = '';
  let accumulated = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data:')) continue;
      const jsonStr = trimmed.slice(5).trim();
      if (!jsonStr) continue;
      const parsed = JSON.parse(jsonStr) as {
        delta?: string;
        done?: boolean;
        error?: string;
      };
      if (parsed.error) {
        throw new Error(parsed.error);
      }
      if (parsed.delta) {
        accumulated += parsed.delta;
        params.onDelta(parsed.delta);
      }
    }
  }

  return accumulated;
}

async function requestAiDecision<TResponse>(params: {
  task: 'writeoff_audit' | 'categorize_asset';
  asset: MasterAssetItem;
  imageDataUrl?: string;
  fallbackErrorLabel: string;
}): Promise<TResponse> {
  const headers = await getAuthHeaders();
  const parsedImg = parseImageDataUrl(params.imageDataUrl);

  const response = await fetch('/api/ai/decide', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      task: params.task,
      asset: serializeMasterAssetForAi(params.asset),
      imageBase64: parsedImg?.base64,
      imageMimeType: parsedImg?.mimeType,
    }),
  });

  const payload = (await response.json().catch(() => ({}))) as
    | TResponse
    | { error?: string };

  if (!response.ok || (typeof payload === 'object' && payload !== null && 'error' in payload)) {
    throw new Error(
      (typeof payload === 'object' && payload !== null && 'error' in payload && payload.error) ||
        `${params.fallbackErrorLabel} (${response.status})`
    );
  }
  return payload as TResponse;
}

export function evaluateWriteOffDecision(params: {
  asset: MasterAssetItem;
  imageDataUrl?: string;
}): Promise<WriteOffAuditDecisionResponse> {
  return requestAiDecision<WriteOffAuditDecisionResponse>({
    task: 'writeoff_audit',
    asset: params.asset,
    imageDataUrl: params.imageDataUrl,
    fallbackErrorLabel: 'AI шийдвэр гаргалтад алдаа гарлаа',
  });
}

export function categorizeAssetDecision(params: {
  asset: MasterAssetItem;
  imageDataUrl?: string;
}): Promise<CategorizeAssetDecisionResponse> {
  return requestAiDecision<CategorizeAssetDecisionResponse>({
    task: 'categorize_asset',
    asset: params.asset,
    imageDataUrl: params.imageDataUrl,
    fallbackErrorLabel: 'AI ангилал тодорхойлоход алдаа гарлаа',
  });
}

export async function semanticSearchAssets(params: {
  queryText?: string;
  queryImageDataUrl?: string;
  assets: MasterAssetItem[];
  topK?: number;
}): Promise<SemanticSearchResponse> {
  const headers = await getAuthHeaders();
  const parsedImg = parseImageDataUrl(params.queryImageDataUrl);

  const response = await fetch('/api/ai/semantic-search', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      queryText: params.queryText || '',
      queryImageBase64: parsedImg?.base64,
      queryImageMimeType: parsedImg?.mimeType,
      assets: params.assets.map(serializeMasterAssetForAi),
      topK: params.topK ?? 30,
    }),
  });

  const payload = (await response.json().catch(() => ({}))) as
    | SemanticSearchResponse
    | { error?: string };

  if (!response.ok || 'error' in payload) {
    throw new Error(
      ('error' in payload && payload.error) ||
        `Ухаалаг хайлтад алдаа гарлаа (${response.status})`
    );
  }
  return payload as SemanticSearchResponse;
}

export async function buildLiveVoiceWsUrl(voice: string): Promise<string> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Системд нэвтэрсний дараа дуут яриа эхлүүлнэ үү.');
  }
  const token = await user.getIdToken();
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const params = new URLSearchParams({
    token,
    voice,
  });
  return `${proto}//${window.location.host}/api/ai/live?${params.toString()}`;
}

async function compressContractImageForOcr(file: File): Promise<{
  name: string;
  mimeType: string;
  base64: string;
}> {
  const MAX_OCR_DIM = 1800;
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error(`"${file.name}" зургийг уншиж чадсангүй.`));
      image.src = objectUrl;
    });

    let { width, height } = img;
    if (width > MAX_OCR_DIM || height > MAX_OCR_DIM) {
      if (width >= height) {
        height = Math.round((height * MAX_OCR_DIM) / width);
        width = MAX_OCR_DIM;
      } else {
        width = Math.round((width * MAX_OCR_DIM) / height);
        height = MAX_OCR_DIM;
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, width);
    canvas.height = Math.max(1, height);
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Зураг боловсруулах боломжгүй байна.');
    }
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
    const base64 = dataUrl.replace(/^data:[^;]+;base64,/, '');
    return {
      name: file.name,
      mimeType: 'image/jpeg',
      base64,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function readPdfFileAsBase64(file: File): Promise<{
  name: string;
  mimeType: string;
  base64: string;
}> {
  if (file.size > 15 * 1024 * 1024) {
    throw new Error(`"${file.name}" PDF файл 15MB-аас их байна. Жижиг PDF оруулна уу.`);
  }
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error(`"${file.name}" PDF файлыг уншиж чадсангүй.`));
    reader.readAsDataURL(file);
  });
  const base64 = dataUrl.replace(/^data:[^;]+;base64,/, '');
  return {
    name: file.name,
    mimeType: 'application/pdf',
    base64,
  };
}

export async function extractContractFromFiles(params: {
  files: File[];
  departmentSuggestions?: string[];
}): Promise<ExtractContractResponse> {
  if (!params.files.length) {
    throw new Error('Гэрээний PDF эсвэл зураг файл сонгоно уу.');
  }

  const headers = await getAuthHeaders();
  const selectedFiles = params.files.slice(0, 5);
  const prepared = await Promise.all(
    selectedFiles.map((file) => {
      const lower = file.name.toLowerCase();
      if (file.type === 'application/pdf' || lower.endsWith('.pdf')) {
        return readPdfFileAsBase64(file);
      }
      if (file.type.startsWith('image/')) {
        return compressContractImageForOcr(file);
      }
      throw new Error(
        `"${file.name}" дэмжигдэхгүй формат байна. Зөвхөн PDF эсвэл зураг (JPG, PNG, WEBP) оруулна уу.`
      );
    })
  );

  const response = await fetch('/api/ai/extract-contract', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      files: prepared,
      departmentSuggestions: params.departmentSuggestions || [],
    }),
  });

  const payload = (await response.json().catch(() => ({}))) as
    | ExtractContractResponse
    | { error?: string };

  if (!response.ok || 'error' in payload) {
    throw new Error(
      ('error' in payload && payload.error) ||
        `Гэрээний мэдээлэл татахад алдаа гарлаа (${response.status})`
    );
  }
  return payload as ExtractContractResponse;
}
