import React, { lazy, Suspense, useState } from 'react';
import { FileText } from 'lucide-react';
import { SLIDES_META } from '../data/defaultReportData';
import { InventoryReportData } from '../types/inventory';
import { SlideDeckShell } from './SlideDeckShell';

const SlideCanvas = lazy(() =>
  import('./SlideCanvas').then((m) => ({ default: m.SlideCanvas }))
);

interface InventorySlideDeckViewProps {
  data: InventoryReportData;
  onChange: (next: InventoryReportData) => void;
  slideIndex: number;
  direction: number;
  animationKey: number;
  isFullscreen: boolean;
  isAutoPlaying: boolean;
  onSelectSlide: (index: number) => void;
  onPrev: () => void;
  onNext: () => void;
  onReplay: () => void;
  onToggleAutoPlay: () => void;
  onOpenFullscreen: () => void;
  onCloseFullscreen: () => void;
}

export const InventorySlideDeckView: React.FC<InventorySlideDeckViewProps> = ({
  data,
  onChange,
  slideIndex,
  direction,
  animationKey,
  isFullscreen,
  isAutoPlaying,
  onSelectSlide,
  onPrev,
  onNext,
  onReplay,
  onToggleAutoPlay,
  onOpenFullscreen,
  onCloseFullscreen,
}) => {
  const [showPresenterNotes, setShowPresenterNotes] = useState<boolean>(false);
  const currentSlideMeta = SLIDES_META[slideIndex] || SLIDES_META[0];

  return (
    <SlideDeckShell
      slidesMeta={SLIDES_META}
      railTitle={`Нийт ${SLIDES_META.length} слайд`}
      railMaxHeightClass="max-h-[620px]"
      slideIndex={slideIndex}
      totalSlides={SLIDES_META.length}
      isFullscreen={isFullscreen}
      isAutoPlaying={isAutoPlaying}
      onSelectSlide={onSelectSlide}
      onPrev={onPrev}
      onNext={onNext}
      onReplay={onReplay}
      onToggleAutoPlay={onToggleAutoPlay}
      onOpenFullscreen={onOpenFullscreen}
      onCloseFullscreen={onCloseFullscreen}
      fullscreenFooterLeft={
        <>
          <span className="font-semibold text-white">{data.meta.companyName}</span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{currentSlideMeta.title}</span>
        </>
      }
      fullscreenFooterExtraControls={
        <button
          type="button"
          onClick={() => setShowPresenterNotes((v) => !v)}
          className="min-h-[40px] sm:min-h-0 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {showPresenterNotes ? 'Тэмдэглэл нуух' : 'Илтгэгчийн үг'}
        </button>
      }
      fullscreenTopNotice={
        showPresenterNotes ? (
          <div className="max-w-[960px] w-full mx-auto mb-3 px-4 sm:px-5 py-2.5 sm:py-3 rounded-lg bg-slate-900/90 border border-slate-700 text-slate-200 text-xs sm:text-sm max-h-32 overflow-y-auto">
            <span className="font-mono text-orange-300 text-xs mr-2">
              ТЭМДЭГЛЭЛ:
            </span>
            {data.speakerNotes[slideIndex] || 'Тэмдэглэл оруулаагүй байна.'}
          </div>
        ) : null
      }
      belowCanvas={
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-3.5 sm:p-4 min-w-0 print:hidden">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-2 mb-2">
            <div className="flex items-center gap-2 text-xs font-bold text-[#0B2240] dark:text-slate-100">
              <FileText className="w-4 h-4 text-[#C2410C] dark:text-orange-400 shrink-0" />
              <span>Илтгэгчийн үг / Тэмдэглэл (Слайд {currentSlideMeta.code})</span>
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              PPTX файлын Speaker Notes хэсэгт хамт хадгалагдана
            </span>
          </div>
          <textarea
            rows={2}
            value={data.speakerNotes[slideIndex] || ''}
            onChange={(e) =>
              onChange({
                ...data,
                speakerNotes: {
                  ...data.speakerNotes,
                  [slideIndex]: e.target.value,
                },
              })
            }
            className="w-full px-3 py-2 text-sm text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#0B2240] dark:focus:border-indigo-400"
          />
        </div>
      }
      renderCanvas={(fullscreenMode) => (
        <Suspense
          fallback={
            <div className="aspect-video w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-center text-xs font-medium text-slate-500 dark:text-slate-400">
              Танилцуулгын слайдыг ачаалж байна...
            </div>
          }
        >
          <SlideCanvas
            data={data}
            slideIndex={slideIndex}
            direction={direction}
            animationKey={animationKey}
            isFullscreen={fullscreenMode}
          />
        </Suspense>
      )}
    />
  );
};
