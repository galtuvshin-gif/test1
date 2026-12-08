import React, { useCallback, useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import {
  ArrowRightLeft,
  Camera,
  Check,
  FileCheck2,
  QrCode,
  RefreshCw,
  ScanLine,
  Search,
  X,
} from 'lucide-react';
import { MasterAssetItem } from '../types/inventory';
import { formatExactMnt } from '../data/masterAssets2026';

interface QrAssetScannerModalProps {
  assets: MasterAssetItem[];
  onClose: () => void;
  onUpdateAsset: (updated: MasterAssetItem) => void;
  onStartTransfer: (asset: MasterAssetItem) => void;
  onStartWriteOff: (asset: MasterAssetItem) => void;
}

interface BarcodeDetectorResult {
  rawValue?: string;
}

interface BarcodeDetectorInstance {
  detect: (source: ImageBitmapSource) => Promise<BarcodeDetectorResult[]>;
}

type BarcodeDetectorConstructor = new (options?: {
  formats?: string[];
}) => BarcodeDetectorInstance;

function extractLookupToken(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';

  // Format: DMP-ASSET:<assetId> or DMP-ASSET:<assetId>|<assetCode>
  if (trimmed.toUpperCase().startsWith('DMP-ASSET:')) {
    const body = trimmed.slice('DMP-ASSET:'.length).trim();
    return body.split('|')[0]?.trim() || body;
  }

  // Format: JSON { assetId / assetCode / id }
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    try {
      const parsed = JSON.parse(trimmed) as {
        assetId?: string;
        assetCode?: string;
        id?: string;
      };
      return String(parsed.assetId || parsed.assetCode || parsed.id || '').trim();
    } catch {
      // fall through
    }
  }

  // Format: URL containing ?asset=... or #...
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const u = new URL(trimmed);
      const q =
        u.searchParams.get('asset') ||
        u.searchParams.get('assetId') ||
        u.searchParams.get('code');
      if (q) return q.trim();
    } catch {
      // fall through
    }
  }

  return trimmed;
}

export const QrAssetScannerModal: React.FC<QrAssetScannerModalProps> = ({
  assets,
  onClose,
  onUpdateAsset,
  onStartTransfer,
  onStartWriteOff,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const scanningBusyRef = useRef<boolean>(false);

  const [cameraActive, setCameraActive] = useState<boolean>(true);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualQuery, setManualQuery] = useState<string>('');
  const [lastScannedCode, setLastScannedCode] = useState<string | null>(null);
  const [matchedAssetId, setMatchedAssetId] = useState<string | null>(null);
  const [notFoundMsg, setNotFoundMsg] = useState<string | null>(null);

  const [countedDraft, setCountedDraft] = useState<string>('');
  const [noteDraft, setNoteDraft] = useState<string>('');
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);

  const matchedAsset =
    matchedAssetId ? assets.find((a) => a.id === matchedAssetId) || null : null;

  useEffect(() => {
    if (matchedAsset) {
      setCountedDraft(String(matchedAsset.countedQty));
      setNoteDraft(matchedAsset.note || '');
      setSavedFeedback(null);
    }
  }, [matchedAsset?.id]);

  const stopCamera = useCallback(() => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const findAndSelectAsset = useCallback(
    (rawValue: string) => {
      const token = extractLookupToken(rawValue);
      if (!token) return;
      const lower = token.toLowerCase();

      setLastScannedCode(token);
      setNotFoundMsg(null);
      setSavedFeedback(null);

      // Exact match priority: assetId -> assetCode -> stateFinCode -> id
      const exact =
        assets.find((a) => a.assetId.toLowerCase() === lower) ||
        assets.find((a) => a.assetCode.toLowerCase() === lower) ||
        assets.find((a) => a.stateFinCode.toLowerCase() === lower) ||
        assets.find((a) => a.id.toLowerCase() === lower);

      if (exact) {
        setMatchedAssetId(exact.id);
        setCameraActive(false);
        stopCamera();
        return;
      }

      // Partial fallback when typing manually (unique or top match by ID/code)
      const partial = assets.find(
        (a) =>
          a.assetId.toLowerCase().includes(lower) ||
          a.assetCode.toLowerCase().includes(lower) ||
          a.name.toLowerCase().includes(lower)
      );

      if (partial) {
        setMatchedAssetId(partial.id);
        setCameraActive(false);
        stopCamera();
      } else {
        setMatchedAssetId(null);
        setNotFoundMsg(`“${token}” кодтой хөрөнгө баазад олдсонгүй.`);
      }
    },
    [assets, stopCamera]
  );

  // Live rear-camera stream + QR / Barcode detector loop
  useEffect(() => {
    if (!cameraActive) {
      stopCamera();
      return;
    }

    let cancelled = false;

    const startCamera = async () => {
      setCameraError(null);
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError(
          'Энэ хөтөч дээр камер ажиллуулах боломжгүй байна. Доорх хайлтын хэсэгт кодыг гараар эсвэл USB сканнераар оруулна уу.'
        );
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });

        if (cancelled) {
          for (const t of stream.getTracks()) t.stop();
          return;
        }

        streamRef.current = stream;
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play().catch(() => undefined);
        }

        const DetectorCtor = (
          window as unknown as { BarcodeDetector?: BarcodeDetectorConstructor }
        ).BarcodeDetector;
        const nativeDetector = DetectorCtor
          ? new DetectorCtor({
              formats: ['qr_code', 'code_128', 'code_39', 'ean_13', 'ean_8'],
            })
          : null;

        timerRef.current = window.setInterval(async () => {
          if (scanningBusyRef.current) return;
          const v = videoRef.current;
          const canvas = canvasRef.current;
          if (!v || !canvas || v.readyState < 2 || v.videoWidth === 0) return;

          scanningBusyRef.current = true;
          try {
            if (nativeDetector) {
              try {
                const hits = await nativeDetector.detect(v);
                const firstRaw = hits.find((h) => h.rawValue)?.rawValue;
                if (firstRaw) {
                  findAndSelectAsset(firstRaw);
                  return;
                }
              } catch {
                // fallback to jsQR below
              }
            }

            const targetW = Math.min(640, v.videoWidth);
            const scale = targetW / v.videoWidth;
            const targetH = Math.max(1, Math.round(v.videoHeight * scale));
            canvas.width = targetW;
            canvas.height = targetH;
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            if (!ctx) return;

            ctx.drawImage(v, 0, 0, targetW, targetH);
            const imgData = ctx.getImageData(0, 0, targetW, targetH);
            const qr = jsQR(imgData.data, imgData.width, imgData.height, {
              inversionAttempts: 'dontInvert',
            });
            if (qr?.data) {
              findAndSelectAsset(qr.data);
            }
          } finally {
            scanningBusyRef.current = false;
          }
        }, 160);
      } catch (err) {
        if (cancelled) return;
        const msg =
          err instanceof Error && err.name === 'NotAllowedError'
            ? 'Камер ашиглах зөвшөөрөл олгогдоогүй байна. Хөтчийн тохиргооноос зөвшөөрөх эсвэл кодыг гараар оруулна уу.'
            : 'Камер холбогдох боломжгүй байна. Доорх хайлтын мөрөөр QR/баркод эсвэл хөрөнгийн ID оруулж бүртгэнэ үү.';
        setCameraError(msg);
      }
    };

    void startCamera();

    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [cameraActive, findAndSelectAsset, stopCamera]);

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualQuery.trim()) return;
    findAndSelectAsset(manualQuery);
  };

  const handleMarkAsCounted = () => {
    if (!matchedAsset) return;
    const today = new Date().toISOString().slice(0, 10);
    const updatedNote = matchedAsset.note?.trim()
      ? matchedAsset.note
      : `QR тооллого баталгаажуулсан (${today})`;
    const updated: MasterAssetItem = {
      ...matchedAsset,
      countedQty: matchedAsset.bookQty,
      note: updatedNote,
    };
    onUpdateAsset(updated);
    setCountedDraft(String(updated.countedQty));
    setNoteDraft(updated.note || '');
    setSavedFeedback(`Тоологдсон болголоо (${updated.bookQty} ${updated.unit}) — үүлэнд хадгалагдлаа.`);
  };

  const handleSaveCustomCount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!matchedAsset) return;
    const parsedQty = Math.max(0, parseFloat(countedDraft) || 0);
    const updated: MasterAssetItem = {
      ...matchedAsset,
      countedQty: parsedQty,
      note: noteDraft.trim() || undefined,
    };
    onUpdateAsset(updated);
    setSavedFeedback('Өөрчлөлт хадгалагдаж бүх төхөөрөмжид шинэчлэгдлээ.');
  };

  const handleScanAgain = () => {
    setMatchedAssetId(null);
    setLastScannedCode(null);
    setNotFoundMsg(null);
    setSavedFeedback(null);
    setManualQuery('');
    setCameraActive(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/65 dark:bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4"
      onClick={() => {
        stopCamera();
        onClose();
      }}
    >
      <div
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl max-w-xl w-full p-4 sm:p-5 space-y-4 max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#0B2240] dark:bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <ScanLine className="w-4 h-4 text-orange-300" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-[#0B2240] dark:text-slate-100">
                QR / Баркод тооллогын сканнер
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Камераар уншуулах эсвэл USB сканнер / гараар код оруулж 1 дарж бүртгэнэ
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-md cursor-pointer"
            aria-label="Хаах"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Manual / USB Wedge Code Input (Always available) */}
        <form onSubmit={handleManualSubmit} className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={manualQuery}
              onChange={(e) => setManualQuery(e.target.value)}
              placeholder="Хөрөнгийн ID, код эсвэл DMP-ASSET:... оруулах"
              className="w-full pl-8 pr-3 min-h-[40px] py-1.5 text-xs bg-slate-50 dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md font-mono"
            />
          </div>
          <button
            type="submit"
            className="px-3.5 min-h-[40px] py-1.5 text-xs font-semibold text-white bg-[#0B2240] hover:bg-[#132F54] dark:bg-indigo-600 dark:hover:bg-indigo-500 rounded-md whitespace-nowrap cursor-pointer"
          >
            Шалгах
          </button>
        </form>

        {notFoundMsg && (
          <div className="px-3 py-2 rounded-md bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-900 text-xs text-amber-900 dark:text-amber-200">
            {notFoundMsg}
          </div>
        )}

        {/* Camera Preview */}
        {!matchedAsset && cameraActive && (
          <div className="space-y-2">
            {cameraError ? (
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 p-4 text-center space-y-2">
                <Camera className="w-6 h-6 text-slate-400 mx-auto" />
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {cameraError}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setCameraActive(false);
                    window.setTimeout(() => setCameraActive(true), 60);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B2240] dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Камер дахин асаах</span>
                </button>
              </div>
            ) : (
              <div className="relative rounded-lg overflow-hidden bg-slate-950 border border-slate-800 aspect-[4/3]">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  autoPlay
                  className="w-full h-full object-cover"
                />
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="w-48 h-48 sm:w-56 sm:h-56 border-2 border-orange-400/90 rounded-xl shadow-[0_0_0_9999px_rgba(2,6,23,0.42)]" />
                </div>
                <span className="pointer-events-none absolute bottom-2.5 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded bg-slate-950/80 text-[11px] font-medium text-white">
                  QR эсвэл баркодыг хүрээнд тааруулна уу
                </span>
              </div>
            )}
            <canvas ref={canvasRef} className="hidden" />
          </div>
        )}

        {/* Matched Asset Quick Check-in Card */}
        {matchedAsset && (
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-800/60 p-3.5 sm:p-4 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="px-2 py-0.5 text-[11px] font-mono font-bold bg-[#0B2240] dark:bg-indigo-600 text-white rounded">
                  ID: {matchedAsset.assetId}
                </span>
                {matchedAsset.assetCode && (
                  <span className="px-2 py-0.5 text-[11px] font-mono bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded">
                    Код: {matchedAsset.assetCode}
                  </span>
                )}
                {lastScannedCode && (
                  <span className="text-[10.5px] font-mono text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                    <QrCode className="w-3 h-3" />
                    Олдсон
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={handleScanAgain}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#C2410C] dark:text-orange-400 hover:underline cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Өөр хөрөнгө уншуулах</span>
              </button>
            </div>

            <div>
              <h3 className="text-sm font-bold text-[#0B2240] dark:text-slate-100 leading-snug">
                {matchedAsset.name}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                {matchedAsset.departmentName} · Эд хариуцагч:{' '}
                <strong className="text-[#0B2240] dark:text-white">
                  {matchedAsset.custodian || '—'}
                </strong>
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md p-2.5">
              <div>
                <span className="text-[10.5px] text-slate-500 dark:text-slate-400 block">
                  Баазад тоо
                </span>
                <span className="font-mono font-bold text-[#0B2240] dark:text-slate-100">
                  {matchedAsset.bookQty} {matchedAsset.unit}
                </span>
              </div>
              <div>
                <span className="text-[10.5px] text-slate-500 dark:text-slate-400 block">
                  Тооллогоор
                </span>
                <span
                  className={`font-mono font-bold ${
                    matchedAsset.countedQty === matchedAsset.bookQty
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-[#C2410C] dark:text-orange-400'
                  }`}
                >
                  {matchedAsset.countedQty} {matchedAsset.unit}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[10.5px] text-slate-500 dark:text-slate-400 block">
                  Үлдэгдэл өртөг
                </span>
                <span className="font-mono font-bold text-[#0B2240] dark:text-slate-100">
                  {formatExactMnt(matchedAsset.netBookValueMnt)} ₮
                </span>
              </div>
            </div>

            {savedFeedback && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                <Check className="w-4 h-4 shrink-0" />
                <span>{savedFeedback}</span>
              </div>
            )}

            {/* 1-Tap Confirm */}
            <button
              type="button"
              onClick={handleMarkAsCounted}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-md cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>
                Тоологдсон болгох ({matchedAsset.bookQty} {matchedAsset.unit})
              </span>
            </button>

            {/* Custom Count + Note Editor */}
            <form
              onSubmit={handleSaveCustomCount}
              className="pt-2 border-t border-slate-200 dark:border-slate-700 space-y-2.5"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Тоолсон тоо
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={countedDraft}
                    onChange={(e) => setCountedDraft(e.target.value)}
                    className="w-full px-2.5 min-h-[38px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 rounded-md font-mono"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Тэмдэглэл
                  </label>
                  <input
                    type="text"
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    placeholder="Ж: Бүрэн бүтэн, байршил шинэчлэв..."
                    className="w-full px-2.5 min-h-[38px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 rounded-md"
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      stopCamera();
                      onClose();
                      onStartTransfer(matchedAsset);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 min-h-[38px] text-xs font-semibold text-[#C2410C] dark:text-orange-300 bg-orange-50 dark:bg-orange-950/50 border border-orange-200 dark:border-orange-900 rounded-md cursor-pointer"
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5" />
                    <span>Шилжүүлэх (ҮХ-4)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      stopCamera();
                      onClose();
                      onStartWriteOff(matchedAsset);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 min-h-[38px] text-xs font-semibold text-[#0F766E] dark:text-teal-300 bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-900 rounded-md cursor-pointer"
                  >
                    <FileCheck2 className="w-3.5 h-3.5" />
                    <span>Актлах (ҮХ-3)</span>
                  </button>
                </div>

                <button
                  type="submit"
                  className="px-4 min-h-[38px] text-xs font-semibold text-white bg-[#0B2240] hover:bg-[#132F54] dark:bg-indigo-600 dark:hover:bg-indigo-500 rounded-md cursor-pointer"
                >
                  Тоо, тэмдэглэл хадгалах
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
