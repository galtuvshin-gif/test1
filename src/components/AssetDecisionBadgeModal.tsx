import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRightLeft,
  CheckCircle2,
  FileCheck2,
  Loader2,
  Scale,
  Tag,
  X,
} from 'lucide-react';
import { MasterAssetItem } from '../types/inventory';
import { formatExactMnt, getMasterAssetCategory } from '../data/masterAssets2026';
import { getNormalizedAssetPhotos } from '../utils/imageUtils';
import {
  CategorizeAssetDecisionResponse,
  categorizeAssetDecision,
  evaluateWriteOffDecision,
  WriteOffAuditDecisionResponse,
} from '../services/aiService';

const ACTION_LABELS: Record<string, string> = {
  direct_writeoff: 'Шууд актлах / Устгах (ҮХ-3)',
  auction_sale: 'Дуудлагаар худалдах / Борлуулах',
  internal_transfer: 'Дотоодод шилжүүлэх (ҮХ-4)',
  keep_in_service: 'Ашиглалтад хэвээр үлдээх',
};

const CATEGORY_KEY_LABELS: Record<string, string> = {
  office_it: 'Оффисын тоног төхөөрөмж',
  computers_it: 'Компьютер, дагалдах хэрэгсэл',
  industrial_eq: 'Үйлдвэрийн тоног төхөөрөмж',
  machinery: 'Машин, механизм',
  vehicles: 'Тээврийн хэрэгсэл',
  buildings: 'Барилга, байгууламж',
  public_property: 'Нийтийн эзэмшил',
  land: 'Газар',
  infrastructure: 'Дэд бүтэц, шугам сүлжээ',
  furniture: 'Тавилга, эд хогшил',
  other_assets: 'Бусад хөрөнгө',
};

interface AssetDecisionBadgeModalProps {
  asset: MasterAssetItem;
  onClose: () => void;
  onApplyCategory?: (assetId: string, nextCategory: string) => void;
  onStartTransfer?: (asset: MasterAssetItem) => void;
  onStartWriteOff?: (asset: MasterAssetItem) => void;
}

export const AssetDecisionBadgeModal: React.FC<AssetDecisionBadgeModalProps> = ({
  asset,
  onClose,
  onApplyCategory,
  onStartTransfer,
  onStartWriteOff,
}) => {
  const [mode, setMode] = useState<'writeoff_audit' | 'categorize_asset'>('writeoff_audit');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [auditResult, setAuditResult] =
    useState<WriteOffAuditDecisionResponse | null>(null);
  const [catResult, setCatResult] =
    useState<CategorizeAssetDecisionResponse | null>(null);

  const primaryPhoto = getNormalizedAssetPhotos(asset)[0];

  const runDecision = async (targetMode: 'writeoff_audit' | 'categorize_asset') => {
    setLoading(true);
    setError(null);
    try {
      if (targetMode === 'writeoff_audit') {
        const res = await evaluateWriteOffDecision({
          asset,
          imageDataUrl: primaryPhoto,
        });
        setAuditResult(res);
      } else {
        const res = await categorizeAssetDecision({
          asset,
          imageDataUrl: primaryPhoto,
        });
        setCatResult(res);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI шийдвэр гаргахад алдаа гарлаа.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void runDecision(mode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asset.id, mode]);

  const pct = (v?: number) => `${Math.round((v ?? 0) * 100)}%`;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/55 dark:bg-slate-950/80 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl max-w-2xl w-full p-6 space-y-4 max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-3">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-mono font-bold text-[#0B2240] dark:text-sky-300">{asset.assetId}</span>
              <span aria-hidden="true">·</span>
              <span>Код: {asset.assetCode || '—'}</span>
              <span aria-hidden="true">·</span>
              <span>{getMasterAssetCategory(asset)}</span>
            </div>
            <h2 className="text-base font-bold text-[#0B2240] dark:text-slate-100 mt-1">
              {asset.name}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 tabular-nums">
              {asset.departmentName} · Аш.ор: {asset.commissionedDate} · Үлдэгдэл:{' '}
              <strong className="text-[#C2410C] dark:text-orange-400">
                {formatExactMnt(asset.netBookValueMnt)} ₮
              </strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Segmented Switch */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg w-fit">
          <button
            type="button"
            onClick={() => setMode('writeoff_audit')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'writeoff_audit'
                ? 'bg-white dark:bg-slate-900 text-[#0B2240] dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-[#0B2240] dark:hover:text-slate-100'
            }`}
          >
            <Scale className="w-3.5 h-3.5 text-[#C2410C] dark:text-orange-400" />
            <span>Актлах / Ашиглалтын үнэлгээ</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('categorize_asset')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'categorize_asset'
                ? 'bg-white dark:bg-slate-900 text-[#0B2240] dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-[#0B2240] dark:hover:text-slate-100'
            }`}
          >
            <Tag className="w-3.5 h-3.5 text-[#0F766E] dark:text-teal-400" />
            <span>Категори ангилал шалгах</span>
          </button>
        </div>

        {loading && (
          <div className="py-10 flex flex-col items-center justify-center gap-2 text-xs text-slate-600 dark:text-slate-400">
            <Loader2 className="w-6 h-6 text-[#0B2240] dark:text-sky-400 animate-spin" />
            <span>Gemini шийдвэрийн загвараар үнэлж байна...</span>
          </div>
        )}

        {!loading && error && (
          <div className="p-4 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg text-xs text-red-800 dark:text-red-300 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
            <div className="space-y-1.5">
              <p className="font-semibold">{error}</p>
              <button
                type="button"
                onClick={() => void runDecision(mode)}
                className="px-3 py-1 bg-white dark:bg-slate-900 border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 font-semibold rounded-md hover:bg-red-100 dark:hover:bg-red-900/40 cursor-pointer"
              >
                Дахин оролдох
              </button>
            </div>
          </div>
        )}

        {!loading && !error && mode === 'writeoff_audit' && auditResult && (
          <div className="space-y-4">
            {/* 1. Write-off eligibility (noul) */}
            {auditResult.answers.writeoff_eligible && (
              <div className="p-4 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#0B2240] dark:text-slate-100">
                    Актлах саналд (ҮХ-3) орох магадлал
                  </span>
                  <span className="font-mono tabular-nums font-bold text-[#C2410C] dark:text-orange-400">
                    {pct(auditResult.answers.writeoff_eligible.noul)} (Итгэлцэл:{' '}
                    {pct(auditResult.answers.writeoff_eligible.confidence)})
                  </span>
                </div>
                <div className="h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      auditResult.answers.writeoff_eligible.noul >= 0.6
                        ? 'bg-[#C2410C] dark:bg-orange-500'
                        : 'bg-[#0B2240] dark:bg-sky-400'
                    }`}
                    style={{
                      width: `${Math.round(auditResult.answers.writeoff_eligible.noul * 100)}%`,
                    }}
                  />
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                  {auditResult.answers.writeoff_eligible.noul >= 0.6
                    ? 'Бүрэн элэгдэл, ашиглалтын хугацаа болон тэмдэглэлд үндэслэн актлах шалгуурт тэнцэж байна.'
                    : 'Үлдэгдэл өртөг эсвэл ашиглалтын байдлаас хамааран хэвийн ашиглагдах боломжтой байна.'}
                </p>
              </div>
            )}

            {/* 2. Recommended Action (choice) */}
            {auditResult.answers.recommended_action && (
              <div className="p-4 bg-white dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-lg space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#0B2240] dark:text-slate-100">Санал болгож буй үйлдэл</span>
                  <span className="font-semibold text-[#0F766E] dark:text-teal-400">
                    {ACTION_LABELS[auditResult.answers.recommended_action.choice] ||
                      auditResult.answers.recommended_action.choice}
                  </span>
                </div>
                <div className="space-y-1.5">
                  {Object.entries(auditResult.answers.recommended_action.probabilities)
                    .sort(([, a], [, b]) => b - a)
                    .map(([key, prob]) => (
                      <div key={key} className="space-y-0.5 text-[11px]">
                        <div className="flex justify-between">
                          <span className="text-slate-700 dark:text-slate-300">
                            {ACTION_LABELS[key] || key}
                          </span>
                          <span className="font-mono tabular-nums font-semibold text-[#0B2240] dark:text-sky-300">
                            {pct(prob)}
                          </span>
                        </div>
                        <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#0B2240] dark:bg-sky-400"
                            style={{ width: `${Math.round(prob * 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* 3. Urgency Rubric Score (score) */}
            {auditResult.answers.urgency_score && (
              <div className="p-4 bg-white dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-lg space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#0B2240] dark:text-slate-100">Шалгалтын яаралтай зэрэглэл</span>
                  <span className="font-mono tabular-nums font-bold text-[#0B2240] dark:text-sky-300">
                    {(auditResult.answers.urgency_score.score + 1).toFixed(2)} / 4.00
                  </span>
                </div>
                <div className="space-y-1">
                  {Object.entries(auditResult.answers.urgency_score.legend).map(
                    ([lvl, desc]) => {
                      const p =
                        auditResult.answers.urgency_score?.probabilities?.[lvl] ?? 0;
                      const isTop =
                        lvl ===
                        Object.entries(
                          auditResult.answers.urgency_score?.probabilities || {}
                        ).sort(([, a], [, b]) => b - a)[0]?.[0];
                      return (
                        <div
                          key={lvl}
                          className={`px-2.5 py-1.5 rounded-md text-[11px] flex items-center justify-between gap-3 ${
                            isTop
                              ? 'bg-orange-50 dark:bg-orange-950/40 text-[#9A3412] dark:text-orange-300 font-semibold border border-orange-200 dark:border-orange-900/60'
                              : 'text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          <span>{desc}</span>
                          <span className="font-mono tabular-nums shrink-0">{pct(p)}</span>
                        </div>
                      );
                    }
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {!loading && !error && mode === 'categorize_asset' && catResult && (
          <div className="space-y-4">
            {catResult.answers.category_choice && (
              <div className="p-4 bg-white dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-lg space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-[#0B2240] dark:text-slate-100">
                    Тохирох үндсэн хөрөнгийн категори
                  </span>
                  <span className="font-semibold text-[#0F766E] dark:text-teal-400">
                    {CATEGORY_KEY_LABELS[catResult.answers.category_choice.choice] ||
                      catResult.answers.category_choice.choice}
                  </span>
                </div>
                <div className="space-y-1.5">
                  {Object.entries(catResult.answers.category_choice.probabilities)
                    .sort(([, a], [, b]) => b - a)
                    .slice(0, 5)
                    .map(([key, prob]) => (
                      <div key={key} className="space-y-0.5 text-[11px]">
                        <div className="flex justify-between">
                          <span className="text-slate-700 dark:text-slate-300">
                            {CATEGORY_KEY_LABELS[key] || key}
                          </span>
                          <span className="font-mono tabular-nums font-semibold text-[#0B2240] dark:text-sky-300">
                            {pct(prob)}
                          </span>
                        </div>
                        <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#0F766E] dark:bg-teal-400"
                            style={{ width: `${Math.round(prob * 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                </div>
                {onApplyCategory &&
                  CATEGORY_KEY_LABELS[catResult.answers.category_choice.choice] &&
                  CATEGORY_KEY_LABELS[catResult.answers.category_choice.choice] !==
                    getMasterAssetCategory(asset) && (
                    <button
                      type="button"
                      onClick={() => {
                        onApplyCategory(
                          asset.id,
                          CATEGORY_KEY_LABELS[catResult.answers.category_choice!.choice]
                        );
                        onClose();
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#0D625B] dark:bg-teal-600 dark:hover:bg-teal-500 rounded-md cursor-pointer mt-2"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>
                        Категорийг “
                        {CATEGORY_KEY_LABELS[catResult.answers.category_choice.choice]}”
                        болгож шинэчлэх
                      </span>
                    </button>
                  )}
              </div>
            )}

            {catResult.answers.needs_inspection && (
              <div className="p-4 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg flex items-center justify-between text-xs">
                <span className="font-semibold text-[#0B2240] dark:text-slate-100">
                  Тооллогоор биечлэн нарийвчлан шалгах шаардлага
                </span>
                <span className="font-mono tabular-nums font-bold text-[#C2410C] dark:text-orange-400">
                  {catResult.answers.needs_inspection.noul >= 0.5 ? 'Тийм' : 'Хэвийн'} ·{' '}
                  {pct(catResult.answers.needs_inspection.noul)}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Quick Actions Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2">
            {onStartTransfer && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onStartTransfer(asset);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#C2410C] dark:text-orange-300 bg-orange-50 dark:bg-orange-950/40 hover:bg-orange-100 dark:hover:bg-orange-900/50 border border-orange-200 dark:border-orange-900/60 rounded-md cursor-pointer"
              >
                <ArrowRightLeft className="w-3.5 h-3.5" />
                <span>Шилжүүлэг (ҮХ-4) үүсгэх</span>
              </button>
            )}
            {onStartWriteOff && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onStartWriteOff(asset);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0F766E] dark:text-teal-300 bg-teal-50 dark:bg-teal-950/40 hover:bg-teal-100 dark:hover:bg-teal-900/50 border border-teal-200 dark:border-teal-900/60 rounded-md cursor-pointer"
              >
                <FileCheck2 className="w-3.5 h-3.5" />
                <span>Актлах санал (ҮХ-3) үүсгэх</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold text-white bg-[#0B2240] hover:bg-[#132F54] dark:bg-indigo-600 dark:hover:bg-indigo-500 rounded-md cursor-pointer"
          >
            Хаах
          </button>
        </div>
      </div>
    </div>
  );
};
