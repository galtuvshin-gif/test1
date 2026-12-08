import React, { useState } from 'react';
import { Check, Download, Info, Loader2, Printer } from 'lucide-react';
import {
  exportPrintSheetsToPdf,
  isRunningInIframe,
} from '../utils/exportPdf';

interface PrintPdfActionButtonsProps {
  sheetsContainerRef: React.RefObject<HTMLDivElement | null>;
  pdfFileName: string;
  compact?: boolean;
}

export const PrintPdfActionButtons: React.FC<PrintPdfActionButtonsProps> = ({
  sheetsContainerRef,
  pdfFileName,
  compact = false,
}) => {
  const [pdfBusy, setPdfBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'info' | 'error';
    text: string;
  } | null>(null);

  const handleDownloadPdf = async () => {
    if (pdfBusy) return;
    setPdfBusy(true);
    setFeedback(null);
    try {
      const { pageCount } = await exportPrintSheetsToPdf(
        sheetsContainerRef.current,
        pdfFileName
      );
      setFeedback({
        type: 'success',
        text: `${pageCount} хуудастай PDF файл татагдлаа.`,
      });
      setTimeout(() => setFeedback(null), 4000);
    } catch (err) {
      console.error('PDF export failed:', err);
      setFeedback({
        type: 'error',
        text: 'PDF бэлтгэхэд алдаа гарлаа. Хэвлэх товчоор оролдоно уу.',
      });
    } finally {
      setPdfBusy(false);
    }
  };

  const handlePrint = () => {
    const insideIframe = isRunningInIframe();
    try {
      window.print();
    } catch {
      // Ignore browser errors in sandboxed iframes
    }
    if (insideIframe) {
      setFeedback({
        type: 'info',
        text: 'Урьдчилан харах цонхонд Хэвлэх хаагдсан бол "PDF татах" товчоор шууд файлаар авч хэвлэнэ үү.',
      });
    }
  };

  return (
    <div className="flex flex-col items-stretch sm:items-end gap-1.5">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={pdfBusy}
          onClick={() => void handleDownloadPdf()}
          className={`${
            compact ? 'min-h-[38px] px-3.5 py-1.5' : 'min-h-[40px] px-4 py-2'
          } inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-white bg-[#C2410C] hover:bg-[#9A3412] disabled:opacity-60 rounded-xl shadow-xs transition-colors cursor-pointer`}
        >
          {pdfBusy ? (
            <Loader2 className="w-4 h-4 animate-spin shrink-0" />
          ) : (
            <Download className="w-4 h-4 shrink-0" />
          )}
          <span>{pdfBusy ? 'PDF бэлтгэж байна...' : 'PDF татах'}</span>
        </button>

        <button
          type="button"
          disabled={pdfBusy}
          onClick={handlePrint}
          className={`${
            compact ? 'min-h-[38px] px-3.5 py-1.5' : 'min-h-[40px] px-3.5 py-2'
          } inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-white bg-[#0B1736] hover:bg-[#14295C] dark:bg-indigo-600 dark:hover:bg-indigo-500 disabled:opacity-60 rounded-xl shadow-xs transition-colors cursor-pointer`}
        >
          <Printer className="w-4 h-4 text-orange-300 shrink-0" />
          <span>Хэвлэх</span>
        </button>
      </div>

      {feedback && (
        <div
          className={`inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-lg ${
            feedback.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
              : feedback.type === 'error'
              ? 'bg-red-50 dark:bg-red-950/70 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800'
              : 'bg-amber-50 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
          }`}
        >
          {feedback.type === 'success' ? (
            <Check className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <Info className="w-3.5 h-3.5 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}
    </div>
  );
};
