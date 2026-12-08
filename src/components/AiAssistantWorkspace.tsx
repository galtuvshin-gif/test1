import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Bot,
  Loader2,
  Mic,
  MicOff,
  PhoneOff,
  Scale,
  Search,
  Send,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import { InventoryReportData, MasterAssetItem } from '../types/inventory';
import {
  computeMasterAssetSummary,
  formatExactMnt,
  getMasterAssetCategory,
  MASTER_ASSETS_2026_10_31,
} from '../data/masterAssets2026';
import { formatInteger } from '../data/defaultReportData';
import {
  AiChatMode,
  AiChatTurn,
  buildLiveVoiceWsUrl,
  streamAiChat,
} from '../services/aiService';
import { AssetDecisionBadgeModal } from './AssetDecisionBadgeModal';

export type AiWorkspaceSubTab = 'chat' | 'voice' | 'decisions';

interface AiAssistantWorkspaceProps {
  data: InventoryReportData;
  initialTab?: AiWorkspaceSubTab;
  onChange: (next: InventoryReportData) => void;
  onStartTransferFromAsset: (asset: MasterAssetItem) => void;
  onStartWriteOffFromAsset: (asset: MasterAssetItem) => void;
}

function floatToPcm16Base64(float32: Float32Array): string {
  const buf = new ArrayBuffer(float32.length * 2);
  const view = new DataView(buf);
  for (let i = 0; i < float32.length; i += 1) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    view.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  const bytes = new Uint8Array(buf);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64Pcm16ToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  const view = new DataView(bytes.buffer);
  const samples = Math.floor(bytes.byteLength / 2);
  const float32 = new Float32Array(samples);
  for (let i = 0; i < samples; i += 1) {
    float32[i] = view.getInt16(i * 2, true) / 32768;
  }
  return float32;
}

const STARTER_PROMPTS = [
  'Одоогийн бүртгэл дээр үндэслэн 100% элэгдсэн болон актлах саналтай хөрөнгийн товч дүгнэлт гарга.',
  'НХМаягт ҮХ-3 (актлах) болон ҮХ-4 (шилжүүлэг) бүрдүүлэхэд анхаарах гол шаардлагуудыг тайлбарла.',
  'Оффисын тоног төхөөрөмжийн бүртгэлийн мөр, анхны өртөг ба үлдэгдлийн хураангуйг танилцуул.',
];

const VOICE_OPTIONS = [
  { id: 'Zephyr', label: 'Zephyr (Тэнцвэртэй)' },
  { id: 'Kore', label: 'Kore (Тод эмэгтэй)' },
  { id: 'Fenrir', label: 'Fenrir (Баялаг эрэгтэй)' },
  { id: 'Puck', label: 'Puck (Хөнгөн)' },
  { id: 'Charon', label: 'Charon (Тайван)' },
];

export const AiAssistantWorkspace: React.FC<AiAssistantWorkspaceProps> = ({
  data,
  initialTab = 'chat',
  onChange,
  onStartTransferFromAsset,
  onStartWriteOffFromAsset,
}) => {
  const [activeTab, setActiveTab] = useState<AiWorkspaceSubTab>(initialTab);
  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const masterAssets = data.masterAssets || MASTER_ASSETS_2026_10_31;
  const writeOffAssets = useMemo(() => data.writeOffAssets || [], [data.writeOffAssets]);
  const summary = useMemo(
    () => computeMasterAssetSummary(masterAssets, writeOffAssets),
    [masterAssets, writeOffAssets]
  );

  const assetContextSummary = useMemo(() => {
    const deptLines = data.departments
      .slice(0, 12)
      .map(
        (d) =>
          `- ${d.name}: бүртгэл ${d.bookCount} (${d.totalValueMnt} сая ₮), тооллого ${d.countedCount}, зөрүү ${d.varianceCount}`
      )
      .join('\n');
    const writeOffSample = writeOffAssets
      .slice(0, 10)
      .map((w) => `№${w.docNumber} ${w.name} (${w.inventoryCode}, ${w.department})`)
      .join('; ');
    return [
      `Байгууллага: ${data.meta.companyName} · Гангийн үйлдвэр · Тушаал ${data.meta.orderNumber}`,
      `Бүх хөрөнгө (2026.10.31): ${summary.rowCount} мөр, анхны өртөг ${formatExactMnt(summary.totalOriginalCostMnt)} ₮, хуримтлагдсан элэгдэл ${formatExactMnt(summary.totalAccumulatedDepMnt)} ₮, одоогийн өртөг ${formatExactMnt(summary.totalNetBookValueMnt)} ₮.`,
      `100% элэгдсэн: ${summary.fullyDepreciatedCount} мөр · Үлдэгдэлтэй: ${summary.remainingValueCount} мөр · 2026 шинэ: ${summary.newAsset2026Count} мөр.`,
      `Үндсэн хөрөнгө актлах санал (ҮХ-3): нийт ${writeOffAssets.length} бүртгэл (${writeOffSample}).`,
      `Шилжүүлгийн бүртгэл (ҮХ-4): ${(data.transfers || []).length} бүртгэл.`,
      `Цех/хэлтсийн тооллого:\n${deptLines}`,
    ].join('\n');
  }, [data, summary, writeOffAssets]);

  // --- TAB 1: Multi-turn Gemini Chatbot ---
  const [chatMode, setChatMode] = useState<AiChatMode>('balanced');
  const [messages, setMessages] = useState<AiChatTurn[]>([
    {
      role: 'model',
      text: 'Сайн байна уу? Дарханы Төмөрлөгийн Үйлдвэр ХХК-ийн үндсэн хөрөнгийн тооллого, шилжүүлэг, актлалын AI туслах бэлэн байна. Асуултаа бичнэ үү.',
    },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const chatScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatScrollRef.current?.scrollTo({
      top: chatScrollRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [messages, isStreaming]);

  const handleSendChat = async (overrideText?: string) => {
    const text = (overrideText ?? chatInput).trim();
    if (!text || isStreaming) return;
    setChatError(null);
    if (!overrideText) setChatInput('');

    const nextMessages: AiChatTurn[] = [...messages, { role: 'user', text }];
    setMessages([...nextMessages, { role: 'model', text: '' }]);
    setIsStreaming(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      await streamAiChat({
        mode: chatMode,
        messages: nextMessages,
        assetContextSummary,
        signal: controller.signal,
        onDelta: (delta) => {
          setMessages((prev) => {
            const copy = [...prev];
            const last = copy[copy.length - 1];
            if (last && last.role === 'model') {
              copy[copy.length - 1] = { ...last, text: last.text + delta };
            }
            return copy;
          });
        },
      });
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        const msg =
          err instanceof Error ? err.message : 'AI хариу үүсгэхэд алдаа гарлаа.';
        setChatError(msg);
        setMessages((prev) => {
          const copy = [...prev];
          const last = copy[copy.length - 1];
          if (last && last.role === 'model' && !last.text.trim()) {
            copy.pop();
          }
          return copy;
        });
      }
    } finally {
      setIsStreaming(false);
      abortControllerRef.current = null;
    }
  };

  // --- TAB 2: Live Voice Conversations (gemini-3.8-live) ---
  const [selectedVoice, setSelectedVoice] = useState<string>('Zephyr');
  const [voiceState, setVoiceState] = useState<
    'idle' | 'connecting' | 'connected' | 'error'
  >('idle');
  const [isMicMuted, setIsMicMuted] = useState<boolean>(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [voiceLog, setVoiceLog] = useState<
    Array<{ id: string; speaker: 'user' | 'model'; text: string }>
  >([]);
  const [liveTextDraft, setLiveTextDraft] = useState<string>('');

  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const isMicMutedRef = useRef<boolean>(false);
  const nextPlayTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  useEffect(() => {
    isMicMutedRef.current = isMicMuted;
  }, [isMicMuted]);

  const stopPlaybackQueue = () => {
    for (const src of activeSourcesRef.current) {
      try {
        src.stop();
      } catch {
        // already stopped
      }
    }
    activeSourcesRef.current.clear();
    if (outputCtxRef.current) {
      nextPlayTimeRef.current = outputCtxRef.current.currentTime;
    } else {
      nextPlayTimeRef.current = 0;
    }
  };

  const playPcm24kChunk = (base64Audio: string) => {
    const ctx = outputCtxRef.current;
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const samples = base64Pcm16ToFloat32(base64Audio);
    if (samples.length === 0) return;

    const buffer = ctx.createBuffer(1, samples.length, 24000);
    buffer.getChannelData(0).set(samples);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);

    const now = ctx.currentTime;
    const startAt = Math.max(now, nextPlayTimeRef.current);
    source.start(startAt);
    nextPlayTimeRef.current = startAt + buffer.duration;

    activeSourcesRef.current.add(source);
    source.onended = () => {
      activeSourcesRef.current.delete(source);
    };
  };

  const disconnectVoiceSession = () => {
    stopPlaybackQueue();
    if (processorRef.current) {
      try {
        processorRef.current.disconnect();
      } catch {
        // ignore
      }
      processorRef.current.onaudioprocess = null;
      processorRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    if (inputCtxRef.current) {
      void inputCtxRef.current.close().catch(() => undefined);
      inputCtxRef.current = null;
    }
    if (outputCtxRef.current) {
      void outputCtxRef.current.close().catch(() => undefined);
      outputCtxRef.current = null;
    }
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // ignore
      }
      wsRef.current = null;
    }
    setVoiceState('idle');
  };

  useEffect(() => {
    return () => {
      disconnectVoiceSession();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const appendVoiceTranscript = (speaker: 'user' | 'model', chunk: string) => {
    setVoiceLog((prev) => {
      const last = prev[prev.length - 1];
      if (last && last.speaker === speaker) {
        const updated = [...prev];
        updated[updated.length - 1] = {
          ...last,
          text: `${last.text}${chunk}`,
        };
        return updated;
      }
      return [
        ...prev,
        { id: `${speaker}-${Date.now()}-${Math.random()}`, speaker, text: chunk },
      ];
    });
  };

  const startVoiceSession = async () => {
    if (voiceState === 'connecting' || voiceState === 'connected') return;
    setVoiceError(null);
    setVoiceState('connecting');
    setVoiceLog([]);

    try {
      const wsUrl = await buildLiveVoiceWsUrl(selectedVoice);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const inputCtx = new AudioContext({ sampleRate: 16000 });
      const outputCtx = new AudioContext({ sampleRate: 24000 });
      inputCtxRef.current = inputCtx;
      outputCtxRef.current = outputCtx;
      nextPlayTimeRef.current = outputCtx.currentTime;

      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      const source = inputCtx.createMediaStreamSource(stream);
      const processor = inputCtx.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;
      source.connect(processor);
      processor.connect(inputCtx.destination);

      processor.onaudioprocess = (event) => {
        if (isMicMutedRef.current) return;
        const socket = wsRef.current;
        if (!socket || socket.readyState !== WebSocket.OPEN) return;
        const pcmB64 = floatToPcm16Base64(event.inputBuffer.getChannelData(0));
        socket.send(JSON.stringify({ audio: pcmB64 }));
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data as string) as {
            ready?: boolean;
            audio?: string;
            interrupted?: boolean;
            inputTranscript?: string;
            outputTranscript?: string;
            error?: string;
          };
          if (msg.ready) {
            setVoiceState('connected');
          }
          if (msg.audio) {
            playPcm24kChunk(msg.audio);
          }
          if (msg.interrupted) {
            stopPlaybackQueue();
          }
          if (msg.inputTranscript) {
            appendVoiceTranscript('user', msg.inputTranscript);
          }
          if (msg.outputTranscript) {
            appendVoiceTranscript('model', msg.outputTranscript);
          }
          if (msg.error) {
            setVoiceError(msg.error);
            setVoiceState('error');
          }
        } catch {
          // ignore malformed frames
        }
      };

      ws.onerror = () => {
        setVoiceError('Дуут холболтын сувагт алдаа гарлаа.');
        setVoiceState('error');
      };

      ws.onclose = () => {
        disconnectVoiceSession();
      };
    } catch (err) {
      disconnectVoiceSession();
      setVoiceError(
        err instanceof Error
          ? err.message
          : 'Микрофон эсвэл дуут холболт нээхэд алдаа гарлаа.'
      );
      setVoiceState('error');
    }
  };

  const sendLiveTextTurn = (e: React.FormEvent) => {
    e.preventDefault();
    const txt = liveTextDraft.trim();
    if (!txt || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(JSON.stringify({ text: txt }));
    appendVoiceTranscript('user', `${txt}\n`);
    setLiveTextDraft('');
  };

  // --- TAB 3: Decisions Explorer (gemini-decision-1) ---
  const [decisionSearch, setDecisionSearch] = useState('');
  const [decisionOnlyDepreciated, setDecisionOnlyDepreciated] = useState(true);
  const [selectedDecisionAsset, setSelectedDecisionAsset] =
    useState<MasterAssetItem | null>(null);

  const decisionCandidates = useMemo(() => {
    const q = decisionSearch.trim().toLowerCase();
    return masterAssets
      .filter((a) => {
        if (decisionOnlyDepreciated && a.netBookValueMnt > 0.01) return false;
        if (!q) return true;
        return (
          a.name.toLowerCase().includes(q) ||
          a.assetId.toLowerCase().includes(q) ||
          a.assetCode.toLowerCase().includes(q) ||
          a.departmentName.toLowerCase().includes(q) ||
          a.custodian.toLowerCase().includes(q)
        );
      })
      .slice(0, 60);
  }, [masterAssets, decisionSearch, decisionOnlyDepreciated]);

  return (
    <div className="flex-1 max-w-[1440px] w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-4 sm:space-y-5">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-3.5 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 sm:gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono font-bold text-[#0B2240] dark:text-sky-300">AI ТУСЛАХ</span>
            <span aria-hidden="true">·</span>
            <span>{formatInteger(summary.rowCount)} бүртгэлийн мөр</span>
            <span aria-hidden="true">·</span>
            <span>{formatInteger(writeOffAssets.length)} актлах санал</span>
          </div>
          <h1 className="text-base sm:text-xl font-extrabold text-[#0B2240] dark:text-slate-100 mt-1">
            Ухаалаг AI туслах, Дуут яриа ба Шийдвэр дэмжлэг
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 hidden sm:block">
            Үндсэн хөрөнгийн тооллого, шилжүүлэг (ҮХ-4), актлалын санал (ҮХ-3)-тай холбоотой асуултад хариулах, шууд дуут яриа болон AI үнэлгээ хийх хэсэг.
          </p>
        </div>

        {/* Sub-tab Segmented Bar */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto no-scrollbar max-w-full shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('chat')}
            className={`inline-flex items-center gap-1.5 px-3 min-h-[38px] py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'chat'
                ? 'bg-white dark:bg-slate-900 text-[#0B2240] dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-[#0B2240] dark:hover:text-slate-100'
            }`}
          >
            <Bot className="w-3.5 h-3.5 text-[#0B2240] dark:text-sky-400" />
            <span>AI Чат</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('voice')}
            className={`inline-flex items-center gap-1.5 px-3 min-h-[38px] py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'voice'
                ? 'bg-white dark:bg-slate-900 text-[#0B2240] dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-[#0B2240] dark:hover:text-slate-100'
            }`}
          >
            <Volume2 className="w-3.5 h-3.5 text-[#C2410C] dark:text-orange-400" />
            <span>Дуут яриа</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('decisions')}
            className={`inline-flex items-center gap-1.5 px-3 min-h-[38px] py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'decisions'
                ? 'bg-white dark:bg-slate-900 text-[#0B2240] dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-[#0B2240] dark:hover:text-slate-100'
            }`}
          >
            <Scale className="w-3.5 h-3.5 text-[#0F766E] dark:text-teal-400" />
            <span>AI Шүүлт &amp; Үнэлгээ</span>
          </button>
        </div>
      </div>

      {/* TAB 1: CHAT */}
      {activeTab === 'chat' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden flex flex-col h-[calc(100dvh-260px)] min-h-[430px] lg:h-[640px]">
          <div className="px-3 sm:px-5 py-2.5 sm:py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 flex flex-wrap items-center justify-between gap-2 sm:gap-3">
            <div className="flex flex-nowrap sm:flex-wrap overflow-x-auto no-scrollbar items-center gap-1.5 max-w-full">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 mr-1 shrink-0">Горим:</span>
              {(
                [
                  { id: 'fast', label: 'Хурдан (Flash Lite)' },
                  { id: 'balanced', label: 'Ерөнхий (Gemini 4)' },
                  { id: 'deep', label: 'Нарийн дүн шинжилгээ' },
                ] as { id: AiChatMode; label: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setChatMode(m.id)}
                  className={`px-3 min-h-[34px] py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    chatMode === m.id
                      ? 'bg-[#0B2240] dark:bg-indigo-600 text-white'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() =>
                setMessages([
                  {
                    role: 'model',
                    text: 'Шинэ яриа эхэллээ. Үндсэн хөрөнгийн тооллого, шилжүүлэг, актлах саналтай холбоотой асуултаа бичнэ үү.',
                  },
                ])
              }
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-red-700 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-md cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Түүх цэвэрлэх</span>
            </button>
          </div>

          {/* Starter Prompts */}
          <div className="px-3 sm:px-5 py-2 border-b border-slate-100 dark:border-slate-800 flex flex-nowrap sm:flex-wrap overflow-x-auto no-scrollbar items-center gap-2 bg-white dark:bg-slate-900">
            {STARTER_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={isStreaming}
                onClick={() => void handleSendChat(prompt)}
                className="px-2.5 min-h-[34px] py-1 text-[11px] font-medium text-[#0B2240] dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-orange-50 dark:hover:bg-orange-950/40 hover:text-[#C2410C] dark:hover:text-orange-300 rounded-md transition-colors text-left cursor-pointer disabled:opacity-50 whitespace-nowrap sm:whitespace-normal shrink-0 sm:shrink"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Scrollable Message Thread */}
          <div
            ref={chatScrollRef}
            className="flex-1 overflow-y-auto p-5 space-y-3 bg-[#F8FAFC] dark:bg-slate-950"
          >
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${
                  msg.role === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                <div
                  className={`max-w-[82%] px-4 py-2.5 rounded-lg text-xs leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-[#0B2240] dark:bg-indigo-600 text-white'
                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100'
                  }`}
                >
                  {msg.text || (isStreaming && idx === messages.length - 1 ? 'Бодож байна...' : '')}
                </div>
              </div>
            ))}
          </div>

          {chatError && (
            <div className="px-5 py-2 bg-red-50 dark:bg-red-950/50 border-t border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{chatError}</span>
            </div>
          )}

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSendChat();
            }}
            className="p-2.5 sm:p-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-2"
          >
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Асуултаа бичнэ үү..."
              className="flex-1 min-w-0 px-3.5 min-h-[44px] py-2 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 placeholder:text-slate-400 dark:placeholder:text-slate-500 rounded-md focus:outline-none focus:border-[#0B2240] dark:focus:border-sky-400"
            />
            {isStreaming ? (
              <button
                type="button"
                onClick={() => abortControllerRef.current?.abort()}
                className="inline-flex items-center gap-1.5 px-4 min-h-[44px] py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Square className="w-3.5 h-3.5" />
                <span>Зогсоох</span>
              </button>
            ) : (
              <button
                type="submit"
                disabled={!chatInput.trim()}
                className="inline-flex items-center gap-1.5 px-4 min-h-[44px] py-2 text-xs font-semibold text-white bg-[#0B2240] hover:bg-[#132F54] dark:bg-indigo-600 dark:hover:bg-indigo-500 disabled:opacity-45 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5 text-orange-300" />
                <span>Илгээх</span>
              </button>
            )}
          </form>
        </div>
      )}

      {/* TAB 2: VOICE LIVE */}
      {activeTab === 'voice' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h2 className="text-base font-bold text-[#0B2240] dark:text-slate-100">
                Шууд дуут яриа (Gemini Live)
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                Микрофоноор бодит цагийн дуут харилцан яриа өрнүүлэх, дуут бичвэрийг хянах боломжтой.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedVoice}
                disabled={voiceState === 'connected' || voiceState === 'connecting'}
                onChange={(e) => setSelectedVoice(e.target.value)}
                className="px-3 py-2 text-xs font-semibold text-[#0B2240] dark:text-slate-100 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md disabled:opacity-60"
              >
                {VOICE_OPTIONS.map((v) => (
                  <option key={v.id} value={v.id}>
                    Хоолой: {v.label}
                  </option>
                ))}
              </select>

              {voiceState === 'connected' ? (
                <>
                  <button
                    type="button"
                    onClick={() => setIsMicMuted((m) => !m)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md border whitespace-nowrap shrink-0 cursor-pointer ${
                      isMicMuted
                        ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-800'
                        : 'bg-slate-100 dark:bg-slate-800 text-[#0B2240] dark:text-slate-100 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {isMicMuted ? (
                      <MicOff className="w-3.5 h-3.5" />
                    ) : (
                      <Mic className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                    )}
                    <span>{isMicMuted ? 'Мик хаалттай' : 'Мик нээлттэй'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={disconnectVoiceSession}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <PhoneOff className="w-3.5 h-3.5" />
                    <span>Яриа дуусгах</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  disabled={voiceState === 'connecting'}
                  onClick={() => void startVoiceSession()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#C2410C] hover:bg-[#9A3412] dark:bg-orange-600 dark:hover:bg-orange-500 disabled:opacity-60 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {voiceState === 'connecting' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Mic className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {voiceState === 'connecting'
                      ? 'Холбогдож байна...'
                      : 'Дуут яриа эхлүүлэх'}
                  </span>
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
            <span
              className={`w-2 h-2 rounded-full ${
                voiceState === 'connected'
                  ? 'bg-emerald-600'
                  : voiceState === 'connecting'
                  ? 'bg-amber-500'
                  : voiceState === 'error'
                  ? 'bg-red-600'
                  : 'bg-slate-300 dark:bg-slate-600'
              }`}
            />
            <span>
              Холболтын төлөв:{' '}
              <strong className="text-[#0B2240] dark:text-slate-100">
                {voiceState === 'connected'
                  ? 'Шууд холбогдсон (16kHz → 24kHz PCM)'
                  : voiceState === 'connecting'
                  ? 'WebSocket холбож байна'
                  : voiceState === 'error'
                  ? 'Холболт амжилтгүй'
                  : 'Идэвхгүй'}
              </strong>
            </span>
          </div>

          {voiceError && (
            <div className="p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-md text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{voiceError}</span>
            </div>
          )}

          <div className="border border-slate-200 dark:border-slate-800 rounded-lg bg-[#F8FAFC] dark:bg-slate-950 p-4 min-h-[260px] max-h-[380px] overflow-y-auto space-y-2.5">
            {voiceLog.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-12">
                “Дуут яриа эхлүүлэх” товчийг дарж микрофоны зөвшөөрөл өгснөөр ярианы бичвэр энд шууд харагдана.
              </p>
            ) : (
              voiceLog.map((entry) => (
                <div
                  key={entry.id}
                  className={`px-3.5 py-2 rounded-md text-xs leading-relaxed ${
                    entry.speaker === 'user'
                      ? 'bg-[#0B2240] dark:bg-indigo-600 text-white ml-12'
                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 mr-12'
                  }`}
                >
                  <span className="font-bold mr-2">
                    {entry.speaker === 'user' ? 'Та:' : 'AI:'}
                  </span>
                  <span className="whitespace-pre-wrap">{entry.text}</span>
                </div>
              ))
            )}
          </div>

          {voiceState === 'connected' && (
            <form onSubmit={sendLiveTextTurn} className="flex items-center gap-2">
              <input
                type="text"
                value={liveTextDraft}
                onChange={(e) => setLiveTextDraft(e.target.value)}
                placeholder="Дуут ярианы дундуур бичгээр нэмэлт асуулт илгээх..."
                className="flex-1 px-3 py-2 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 placeholder:text-slate-400 dark:placeholder:text-slate-500 rounded-md"
              />
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-[#0B2240] hover:bg-[#132F54] dark:bg-indigo-600 dark:hover:bg-indigo-500 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
              >
                Илгээх
              </button>
            </form>
          )}
        </div>
      )}

      {/* TAB 3: DECISIONS API */}
      {activeTab === 'decisions' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#0B2240] dark:text-slate-100">
                Хөрөнгийн актлал, ангилал &amp; ашиглалтын AI шийдвэр дэмжлэг
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                Хөрөнгө бүрийн насжилт, элэгдэл ба зурагт үндэслэн актлах шаардлага, тохирох үйлдэл болон зэрэглэлийн магадлалыг тооцоолно.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#0B2240] dark:text-slate-200 bg-slate-100 dark:bg-slate-800 px-3 py-2 rounded-md cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={decisionOnlyDepreciated}
                onChange={(e) => setDecisionOnlyDepreciated(e.target.checked)}
                className="rounded border-slate-300 dark:border-slate-600"
              />
              <span>Зөвхөн 100% элэгдсэн хөрөнгө</span>
            </label>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={decisionSearch}
              onChange={(e) => setDecisionSearch(e.target.value)}
              placeholder="Шалгах хөрөнгийн нэр, ID, код, эд хариуцагч..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 placeholder:text-slate-400 dark:placeholder:text-slate-500 rounded-md"
            />
          </div>

          <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#0B2240] dark:bg-slate-950 text-white">
                  <th className="py-2.5 px-3 font-semibold">Хөрөнгө ID / Код</th>
                  <th className="py-2.5 px-3 font-semibold">Хөрөнгийн нэр</th>
                  <th className="py-2.5 px-3 font-semibold">Байршил / Нэгж</th>
                  <th className="py-2.5 px-3 font-semibold">Аш.ор</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Анхны өртөг</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Үлдэгдэл</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Үнэлгээ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {decisionCandidates.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/60">
                    <td className="py-2.5 px-3 font-mono text-[11px]">
                      <span className="font-bold text-[#0B2240] dark:text-sky-300">{item.assetId}</span>
                      <span className="block text-slate-500 dark:text-slate-400">{item.assetCode}</span>
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="font-semibold text-[#0B2240] dark:text-slate-100">{item.name}</span>
                      <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                        {getMasterAssetCategory(item)}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300">{item.departmentName}</td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-slate-600 dark:text-slate-400">
                      {item.commissionedDate}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#0B2240] dark:text-slate-200">
                      {formatExactMnt(item.originalCostMnt)} ₮
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#C2410C] dark:text-orange-400 font-semibold">
                      {item.netBookValueMnt > 0.01
                        ? `${formatExactMnt(item.netBookValueMnt)} ₮`
                        : '0.00 ₮'}
                    </td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelectedDecisionAsset(item)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#0D625B] dark:bg-teal-600 dark:hover:bg-teal-500 rounded-md cursor-pointer"
                      >
                        <Scale className="w-3.5 h-3.5" />
                        <span>AI Үнэлэх</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selectedDecisionAsset && (
        <AssetDecisionBadgeModal
          asset={selectedDecisionAsset}
          onClose={() => setSelectedDecisionAsset(null)}
          onApplyCategory={(assetId, nextCategory) => {
            onChange({
              ...data,
              masterAssets: masterAssets.map((a) =>
                a.id === assetId ? { ...a, category: nextCategory } : a
              ),
            });
          }}
          onStartTransfer={onStartTransferFromAsset}
          onStartWriteOff={onStartWriteOffFromAsset}
        />
      )}
    </div>
  );
};
