import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

export function useSlideScale(isFullscreen = false) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState<number>(0.75);

  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateScale = () => {
      const w = el.clientWidth;
      if (w > 0) {
        setScale(w / 1280);
      }
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, [isFullscreen]);

  return { containerRef, scale };
}

interface UseSlideDeckOptions {
  totalSlides: number;
  isActive: boolean;
  allowFShortcut?: boolean;
  autoPlayIntervalMs?: number;
}

export function useSlideDeck({
  totalSlides,
  isActive,
  allowFShortcut = false,
  autoPlayIntervalMs = 6500,
}: UseSlideDeckOptions) {
  const [[slideIndex, direction], setSlideState] = useState<[number, number]>([0, 1]);
  const [animationKey, setAnimationKey] = useState<number>(1);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isAutoPlaying, setIsAutoPlaying] = useState<boolean>(false);

  const goPrev = useCallback(() => {
    setIsAutoPlaying(false);
    setSlideState(([prev]) => (prev > 0 ? [prev - 1, -1] : [prev, -1]));
  }, []);

  const goNext = useCallback(() => {
    setIsAutoPlaying(false);
    setSlideState(([prev]) =>
      prev < totalSlides - 1 ? [prev + 1, 1] : [prev, 1]
    );
  }, [totalSlides]);

  const goToSlide = useCallback((targetIndex: number) => {
    setIsAutoPlaying(false);
    setSlideState(([prev]) => {
      if (targetIndex === prev) return [prev, 1];
      return [targetIndex, targetIndex > prev ? 1 : -1];
    });
  }, []);

  const replayAnimation = useCallback(() => {
    setAnimationKey((k) => k + 1);
  }, []);

  const toggleAutoPlay = useCallback(() => {
    setIsAutoPlaying((v) => !v);
  }, []);

  useEffect(() => {
    if (!isActive && !isFullscreen) {
      setIsAutoPlaying(false);
      return;
    }
    if (!isAutoPlaying || totalSlides <= 1) return;

    const timer = window.setInterval(() => {
      setSlideState(([prev]) => [(prev + 1) % totalSlides, 1]);
    }, autoPlayIntervalMs);

    return () => window.clearInterval(timer);
  }, [isActive, isFullscreen, isAutoPlaying, totalSlides, autoPlayIntervalMs]);

  useEffect(() => {
    if (!isActive && !isFullscreen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }

      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (e.key === 'Escape' && isFullscreen) {
        e.preventDefault();
        setIsFullscreen(false);
      } else if (allowFShortcut && e.key.toLowerCase() === 'f' && isActive) {
        e.preventDefault();
        setIsFullscreen((v) => !v);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isActive, isFullscreen, allowFShortcut, goNext, goPrev]);

  return {
    slideIndex,
    direction,
    animationKey,
    isFullscreen,
    setIsFullscreen,
    isAutoPlaying,
    toggleAutoPlay,
    goPrev,
    goNext,
    goToSlide,
    replayAnimation,
  };
}
