import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  Maximize2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { compressImageFiles } from '../utils/imageUtils';

interface MultiPhotoGalleryUploaderProps {
  photos: string[];
  onChange: (nextPhotos: string[]) => void;
  title?: string;
  subtitle?: string;
  showActBadges?: boolean;
  onError?: (msg: string) => void;
  onBusyChange?: (busy: boolean) => void;
}

export const MultiPhotoGalleryUploader: React.FC<MultiPhotoGalleryUploaderProps> = ({
  photos,
  onChange,
  title = 'Хөрөнгийн фото зургууд',
  subtitle = 'Олон зураг зэрэг чирж оруулах эсвэл сонгох боломжтой (тоо хязгааргүй)',
  showActBadges = false,
  onError,
  onBusyChange,
}) => {
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const reportError = (msg: string) => {
    setLocalError(msg);
    onError?.(msg);
  };

  const setBusyState = (val: boolean) => {
    setBusy(val);
    onBusyChange?.(val);
  };

  const handleFiles = async (fileList: FileList | File[] | null | undefined) => {
    if (!fileList || fileList.length === 0) return;
    setLocalError(null);
    setBusyState(true);
    try {
      const compressed = await compressImageFiles(fileList);
      if (compressed.length > 0) {
        onChange([...photos, ...compressed]);
      }
    } catch (err) {
      reportError(
        err instanceof Error ? err.message : 'Зураг хавсаргахад алдаа гарлаа.'
      );
    } finally {
      setBusyState(false);
    }
  };

  const handleRemove = (index: number) => {
    const next = photos.filter((_, idx) => idx !== index);
    onChange(next);
    if (lightboxIndex !== null) {
      if (next.length === 0) setLightboxIndex(null);
      else if (lightboxIndex >= next.length) setLightboxIndex(next.length - 1);
    }
  };

  const handleMove = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= photos.length) return;
    const next = [...photos];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onChange(next);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold text-[#0B2240] dark:text-slate-100">
            {title}{' '}
            <span className="font-mono text-[#C2410C] dark:text-orange-400">({photos.length} зураг)</span>
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">{subtitle}</p>
        </div>

        <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0B2240] hover:bg-[#132F54] dark:bg-indigo-600 dark:hover:bg-indigo-500 rounded-md cursor-pointer">
          <ImagePlus className="w-3.5 h-3.5 text-orange-300" />
          <span>{busy ? 'Боловсруулж байна...' : '+ Зураг нэмэх'}</span>
          <input
            type="file"
            accept="image/*"
            multiple
            disabled={busy}
            onChange={(e) => {
              const files = e.target.files ? Array.from(e.target.files) : [];
              e.target.value = '';
              void handleFiles(files);
            }}
            className="sr-only"
          />
        </label>
      </div>

      {localError && (
        <div className="px-3 py-2 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-md text-xs font-medium text-red-700 dark:text-red-300">
          {localError}
        </div>
      )}

      {/* Dropzone */}
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void handleFiles(e.dataTransfer.files);
        }}
        className={`block w-full rounded-lg border border-dashed px-4 py-4 text-center cursor-pointer transition-colors ${
          dragging
            ? 'border-[#C2410C] dark:border-orange-400 bg-orange-50/70 dark:bg-orange-950/30'
            : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100/80 dark:hover:bg-slate-800'
        }`}
      >
        <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 text-slate-600 dark:text-slate-300">
          <div className="w-8 h-8 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-[#C2410C] dark:text-orange-400 shrink-0">
            <Upload className="w-4 h-4" />
          </div>
          <div className="text-xs text-center sm:text-left">
            <p className="font-semibold text-[#0B2240] dark:text-slate-100">
              {busy
                ? 'Зургуудыг шахаж бэлтгэж байна...'
                : 'Нэг эсвэл хэд хэдэн зургийг энд чирж оруулах эсвэл дарж сонгоно уу'}
            </p>
            <p className="text-[11px] text-slate-400 dark:text-slate-400">
              JPG, PNG, WEBP формат дэмжинэ · Хэдэн ч зураг дараалан нэмэх боломжтой
            </p>
          </div>
        </div>
        <input
          type="file"
          accept="image/*"
          multiple
          disabled={busy}
          onChange={(e) => {
            const files = e.target.files ? Array.from(e.target.files) : [];
            e.target.value = '';
            void handleFiles(files);
          }}
          className="sr-only"
        />
      </label>

      {/* Gallery Grid */}
      {photos.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 pt-1">
          {photos.map((src, idx) => (
            <div
              key={`${idx}-${src.slice(0, 32)}`}
              className="group relative rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 overflow-hidden"
            >
              <div
                className="aspect-[4/3] w-full overflow-hidden cursor-pointer bg-slate-100 dark:bg-slate-900"
                onClick={() => setLightboxIndex(idx)}
              >
                <img
                  src={src}
                  alt={`Зураг #${idx + 1}`}
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform"
                />
              </div>

              <div className="absolute top-1.5 left-1.5 flex items-center gap-1">
                <span className="px-1.5 py-0.5 text-[10px] font-mono font-bold bg-[#0B2240]/85 text-white rounded">
                  #{idx + 1}
                </span>
                {showActBadges && idx < 2 && (
                  <span className="px-1.5 py-0.5 text-[9.5px] font-semibold bg-[#C2410C]/90 text-white rounded">
                    Акт {idx + 1}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => setLightboxIndex(idx)}
                title="Томруулж харах"
                className="absolute top-1.5 right-1.5 p-1 bg-white/90 dark:bg-slate-900/90 hover:bg-white dark:hover:bg-slate-800 text-[#0B2240] dark:text-slate-100 rounded shadow-xs opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
              >
                <Maximize2 className="w-3 h-3" />
              </button>

              <div className="px-2 py-1.5 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between gap-1">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => handleMove(idx, -1)}
                    title="Урагшлуулах"
                    className="p-1 text-slate-500 dark:text-slate-400 hover:text-[#0B2240] dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowLeft className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === photos.length - 1}
                    onClick={() => handleMove(idx, 1)}
                    title="Хойшлуулах"
                    className="p-1 text-slate-500 dark:text-slate-400 hover:text-[#0B2240] dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemove(idx)}
                  title="Зураг устгах"
                  className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10.5px] font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 rounded cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Устгах</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Lightbox Fullscreen Preview */}
      {lightboxIndex !== null && photos[lightboxIndex] && (
        <div
          className="fixed inset-0 z-[70] bg-slate-950/85 flex items-center justify-center p-4"
          onClick={() => setLightboxIndex(null)}
        >
          <div
            className="relative max-w-4xl w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/80 text-xs">
              <span className="font-bold text-[#0B2240] dark:text-slate-100 font-mono">
                Зураг #{lightboxIndex + 1} / {photos.length}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={lightboxIndex <= 0}
                  onClick={() => setLightboxIndex((i) => (i !== null ? Math.max(0, i - 1) : null))}
                  className="px-2.5 py-1 border border-slate-300 dark:border-slate-700 rounded bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer"
                >
                  Өмнөх
                </button>
                <button
                  type="button"
                  disabled={lightboxIndex >= photos.length - 1}
                  onClick={() =>
                    setLightboxIndex((i) =>
                      i !== null ? Math.min(photos.length - 1, i + 1) : null
                    )
                  }
                  className="px-2.5 py-1 border border-slate-300 dark:border-slate-700 rounded bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer"
                >
                  Дараах
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxIndex(null)}
                  className="p-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="bg-slate-900 flex items-center justify-center max-h-[78vh] overflow-auto p-3">
              <img
                src={photos[lightboxIndex]}
                alt={`Зураг #${lightboxIndex + 1}`}
                className="max-h-[72vh] w-auto object-contain rounded"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
