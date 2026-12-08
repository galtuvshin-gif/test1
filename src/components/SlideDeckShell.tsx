import React, { useRef } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCw,
} from 'lucide-react';

export interface SlideMetaItem {
  index: number;
  code: string;
  title: string;
  subtitle: string;
}

interface SlideDeckShellProps {
  slidesMeta: SlideMetaItem[];
  railTitle: string;
  slideIndex: number;
  totalSlides: number;
  isFullscreen: boolean;
  isAutoPlaying: boolean;
  onSelectSlide: (index: number) => void;
  onPrev: () => void;
  onNext: () => void;
  onReplay: () => void;
  onToggleAutoPlay: () => void;
  onOpenFullscreen: () => void;
  onCloseFullscreen: () => void;
  fullscreenFooterLeft: React.ReactNode;
  fullscreenFooterExtraControls?: React.ReactNode;
  fullscreenTopNotice?: React.ReactNode;
  belowCanvas?: React.ReactNode;
  railMaxHeightClass?: string;
  renderCanvas: (fullscreenMode: boolean) => React.ReactNode;
}

export const SlideDeckShell: React.FC<SlideDeckShellProps> = ({
  slidesMeta,
  railTitle,
  slideIndex,
  totalSlides,
  isFullscreen,
  isAutoPlaying,
  onSelectSlide,
  onPrev,
  onNext,
  onReplay,
  onToggleAutoPlay,
  onOpenFullscreen,
  onCloseFullscreen,
  fullscreenFooterLeft,
  fullscreenFooterExtraControls,
  fullscreenTopNotice,
  belowCanvas,
  railMaxHeightClass,
  renderCanvas,
}) => {
  const currentMeta = slidesMeta[slideIndex] || slidesMeta[0];
  const paddedTotal = String(totalSlides).padStart(2, '0');
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    if (!t) return;
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current) return;
    const t = e.changedTouches[0];
    if (!t) return;
    const dx = t.clientX - touchStartRef.current.x;
    const dy = t.clientY - touchStartRef.current.y;
    touchStartRef.current = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0 && slideIndex < totalSlides - 1) {
        onNext();
      } else if (dx > 0 && slideIndex > 0) {
        onPrev();
      }
    }
  };

  return (
    <>
      <div className="flex-1 max-w-[1440px] w-full min-w-0 mx-auto px-2.5 sm:px-5 lg:px-2 py-3 sm:py-5 grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
        <aside className="order-2 lg:order-1 lg:col-span-3 w-full min-w-0 v35-card rounded-3xl overflow-hidden print:hidden">
          <div className="px-4 py-3 border-b border-slate-200/70 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/70 flex items-center justify-between">
            <span className="text-xs font-extrabold text-[#0B1736] dark:text-slate-100">{railTitle}</span>
            <span className="text-xs font-mono text-slate-400">16:9</span>
          </div>
          <div
            className={`p-2 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-1 ${
              railMaxHeightClass
                ? `max-h-[340px] lg:max-h-none ${railMaxHeightClass} overflow-y-auto`
                : 'max-h-[340px] lg:max-h-none overflow-y-auto lg:overflow-visible'
            }`}
          >
            {slidesMeta.map((slide) => {
              const active = slide.index === slideIndex;
              return (
                <button
                  key={slide.index}
                  type="button"
                  onClick={() => onSelectSlide(slide.index)}
                  className={`w-full min-h-[48px] text-left px-3.5 py-2.5 rounded-2xl transition-all flex items-start gap-3 cursor-pointer ${
                    active
                      ? 'bg-[#0B1736] dark:bg-indigo-600 text-white shadow-sm'
                      : 'hover:bg-slate-100/80 dark:hover:bg-slate-800/80 text-slate-800 dark:text-slate-200'
                  }`}
                >
                  <span
                    className={`font-mono text-xs font-bold pt-0.5 shrink-0 ${
                      active ? 'text-orange-300' : 'text-[#C2410C] dark:text-orange-400'
                    }`}
                  >
                    {slide.code}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold truncate">{slide.title}</p>
                    <p
                      className={`text-[11.5px] truncate mt-0.5 ${
                        active ? 'text-indigo-200/80' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {slide.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        <section className="order-1 lg:order-2 lg:col-span-9 w-full min-w-0 space-y-3 sm:space-y-4">
          <div className="v35-card rounded-2xl px-3 sm:px-4 py-2 sm:py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3 print:hidden">
            <div className="flex items-center gap-2 text-xs sm:text-sm min-w-0 flex-1">
              <span className="font-mono font-bold text-[#C2410C] dark:text-orange-400 tabular-nums shrink-0">
                {currentMeta.code} / {paddedTotal}
              </span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-600 shrink-0">
                ·
              </span>
              <span className="font-bold text-[#0B1736] dark:text-slate-100 truncate">
                {currentMeta.title}
              </span>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar w-full sm:w-auto max-w-full shrink-0">
              <button
                type="button"
                onClick={onToggleAutoPlay}
                className={`min-h-[40px] sm:min-h-0 inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isAutoPlaying
                    ? 'bg-[#0B1736] dark:bg-indigo-600 text-white hover:bg-[#14295C] dark:hover:bg-indigo-500'
                    : 'text-slate-700 dark:text-slate-200 bg-slate-100/90 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700'
                }`}
              >
                {isAutoPlaying ? (
                  <Pause className="w-3.5 h-3.5" />
                ) : (
                  <Play className="w-3.5 h-3.5" />
                )}
                <span className="sm:hidden">
                  {isAutoPlaying ? 'Зогс' : 'Тоглуулах'}
                </span>
                <span className="hidden sm:inline">
                  {isAutoPlaying ? 'Зогсоох' : 'Авто тоглуулах'}
                </span>
              </button>

              <button
                type="button"
                onClick={onReplay}
                title="Анимац давтах"
                aria-label="Анимац давтах"
                className="min-h-[40px] min-w-[40px] sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100/90 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Анимац давтах</span>
              </button>

              <div className="flex items-center bg-slate-100/80 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700 rounded-xl overflow-hidden shrink-0">
                <button
                  type="button"
                  onClick={onPrev}
                  disabled={slideIndex === 0}
                  aria-label="Өмнөх слайд"
                  className="min-h-[40px] min-w-[40px] sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center p-1.5 text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-700 disabled:opacity-35 transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onNext}
                  disabled={slideIndex === totalSlides - 1}
                  aria-label="Дараагийн слайд"
                  className="min-h-[40px] min-w-[40px] sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center p-1.5 text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-700 disabled:opacity-35 border-l border-slate-200/70 dark:border-slate-700 transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={onOpenFullscreen}
                className="min-h-[40px] sm:min-h-0 inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 text-xs font-semibold text-white bg-[#C2410C] hover:bg-[#9A3412] rounded-xl shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span className="sm:hidden">Дэлгэц</span>
                <span className="hidden sm:inline">Дэлгэцээр тоглуулах</span>
              </button>
            </div>
          </div>

          <div
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            className="touch-pan-y"
          >
            {renderCanvas(false)}
          </div>

          <p className="lg:hidden text-center text-[11px] text-slate-400 print:hidden">
            Слайд солихын тулд зүүн/баруун тийш шударна уу
          </p>

          {belowCanvas}
        </section>
      </div>

      {isFullscreen && (
        <div
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="fixed inset-0 z-50 bg-[#050B14] flex flex-col justify-between p-3 sm:p-4 lg:p-8 pb-[calc(0.75rem+env(safe-area-inset-bottom))] print:hidden"
        >
          <div className="flex-1 flex items-center justify-center min-h-0 min-w-0">
            <div className="w-full max-w-[min(1280px,calc((100dvh-136px)*16/9))]">
              {renderCanvas(true)}
            </div>
          </div>

          {fullscreenTopNotice}

          <div className="max-w-[1280px] w-full mx-auto flex flex-wrap items-center justify-between text-slate-300 text-xs pt-2 gap-2 sm:gap-4">
            <div className="hidden sm:flex items-center gap-3 min-w-0 truncate">
              {fullscreenFooterLeft}
            </div>

            <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 w-full sm:w-auto shrink-0">
              <button
                type="button"
                onClick={onToggleAutoPlay}
                className={`min-h-[40px] sm:min-h-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isAutoPlaying
                    ? 'bg-white text-[#0B2240] font-semibold'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                }`}
              >
                {isAutoPlaying ? (
                  <Pause className="w-3.5 h-3.5" />
                ) : (
                  <Play className="w-3.5 h-3.5" />
                )}
                {isAutoPlaying ? 'Зогсоох' : 'Авто'}
              </button>

              {fullscreenFooterExtraControls}

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onPrev}
                  disabled={slideIndex === 0}
                  className="min-h-[40px] min-w-[40px] sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center p-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-white cursor-pointer"
                  aria-label="Өмнөх слайд"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="font-mono px-1.5 sm:px-2 tabular-nums text-white">
                  {currentMeta.code} / {paddedTotal}
                </span>
                <button
                  type="button"
                  onClick={onNext}
                  disabled={slideIndex === totalSlides - 1}
                  className="min-h-[40px] min-w-[40px] sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center p-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-white cursor-pointer"
                  aria-label="Дараагийн слайд"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={onCloseFullscreen}
                className="min-h-[40px] sm:min-h-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#C2410C] hover:bg-[#9A3412] text-white font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Minimize2 className="w-3.5 h-3.5" />
                <span>Гарах</span>
                <span className="hidden sm:inline">(Esc)</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

