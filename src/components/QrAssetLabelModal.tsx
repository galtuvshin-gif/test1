import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download, Printer, QrCode, X } from 'lucide-react';
import { MasterAssetItem } from '../types/inventory';

interface QrAssetLabelModalProps {
  asset: MasterAssetItem;
  onClose: () => void;
}

export const QrAssetLabelModal: React.FC<QrAssetLabelModalProps> = ({
  asset,
  onClose,
}) => {
  const qrPayload = `DMP-ASSET:${asset.assetId}`;
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(qrPayload, {
      width: 320,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0B2240',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setError('QR код үүсгэхэд алдаа гарлаа.');
      });

    return () => {
      active = false;
    };
  }, [qrPayload]);

  const handleDownloadStickerPng = async () => {
    if (!qrDataUrl) return;
    const canvas = document.createElement('canvas');
    canvas.width = 760;
    canvas.height = 380;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = '#0B2240';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

    // Header band
    ctx.fillStyle = '#0B2240';
    ctx.fillRect(10, 10, canvas.width - 20, 56);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 20px Arial, sans-serif';
    ctx.fillText('ДАРХАНЫ ТӨМӨРЛӨГИЙН ҮЙЛДВЭР ХХК · ҮНДСЭН ХӨРӨНГӨ', 28, 45);

    // QR Code
    const qrImg = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = qrDataUrl;
    });
    ctx.drawImage(qrImg, 28, 86, 260, 260);

    // Asset Text Details
    ctx.fillStyle = '#0B2240';
    ctx.font = 'bold 24px Arial, sans-serif';
    ctx.fillText(`ID: ${asset.assetId}`, 312, 114);

    ctx.fillStyle = '#334155';
    ctx.font = 'bold 18px Arial, sans-serif';
    ctx.fillText(`Код: ${asset.assetCode || '—'}`, 312, 146);

    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 20px Arial, sans-serif';
    const words = (asset.name || '').split(/\s+/);
    let line = '';
    let y = 190;
    let lineCount = 0;
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > 410 && line) {
        ctx.fillText(line, 312, y);
        line = w;
        y += 26;
        lineCount += 1;
        if (lineCount >= 2) break;
      } else {
        line = test;
      }
    }
    if (line && lineCount < 3) {
      ctx.fillText(line, 312, y);
    }

    ctx.fillStyle = '#475569';
    ctx.font = '16px Arial, sans-serif';
    ctx.fillText(`Нэгж: ${asset.departmentName}`.slice(0, 46), 312, 286);
    ctx.fillText(
      `Эд хариуцагч: ${asset.custodian || '—'} · ${asset.commissionedDate}`,
      312,
      316
    );
    ctx.fillStyle = '#94A3B8';
    ctx.font = '13px monospace';
    ctx.fillText(qrPayload, 312, 344);

    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `QR_${asset.assetId || asset.id}.png`;
    a.click();
  };

  const handlePrintSticker = () => {
    document.body.classList.add('printing-qr-label');
    const cleanup = () => {
      document.body.classList.remove('printing-qr-label');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.setTimeout(cleanup, 3000);
    window.print();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl max-w-lg w-full p-4 sm:p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <QrCode className="w-4 h-4 text-[#C2410C] dark:text-orange-400" />
            <h2 className="text-sm sm:text-base font-bold text-[#0B2240] dark:text-slate-100">
              Хөрөнгийн QR шошго хэвлэх
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-md cursor-pointer"
            aria-label="Хаах"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <p className="text-xs text-red-600 dark:text-red-400">{error}</p>
        )}

        {/* Printable Sticker Preview */}
        <div className="qr-sticker-print-area bg-white text-[#0F172A] border-2 border-[#0B2240] rounded-md overflow-hidden shadow-xs">
          <div className="bg-[#0B2240] text-white px-3.5 py-2 text-[11px] font-bold tracking-wide">
            ДАРХАНЫ ТӨМӨРЛӨГИЙН ҮЙЛДВЭР ХХК · ҮНДСЭН ХӨРӨНГӨ
          </div>
          <div className="p-3.5 flex items-center gap-3.5">
            <div className="w-28 h-28 sm:w-32 sm:h-32 shrink-0 bg-white border border-slate-200 rounded flex items-center justify-center p-1">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={qrPayload}
                  className="w-full h-full object-contain"
                />
              ) : (
                <span className="text-[11px] text-slate-400">Үүсгэж байна...</span>
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-1 text-xs">
              <p className="font-mono font-extrabold text-sm text-[#0B2240]">
                ID: {asset.assetId}
              </p>
              <p className="font-mono text-[11px] text-slate-600">
                Код: {asset.assetCode || '—'}
              </p>
              <p className="font-bold text-[#0F172A] leading-snug line-clamp-2">
                {asset.name}
              </p>
              <p className="text-[11px] text-slate-600 truncate">
                {asset.departmentName}
              </p>
              <p className="text-[11px] text-slate-500 truncate">
                Хариуцагч: {asset.custodian || '—'} · {asset.commissionedDate}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
          <button
            type="button"
            disabled={!qrDataUrl}
            onClick={() => void handleDownloadStickerPng()}
            className="inline-flex items-center gap-1.5 px-3.5 min-h-[40px] py-2 text-xs font-semibold text-[#0B2240] dark:text-slate-100 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-md cursor-pointer disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Шошго PNG татах</span>
          </button>
          <button
            type="button"
            disabled={!qrDataUrl}
            onClick={handlePrintSticker}
            className="inline-flex items-center gap-1.5 px-4 min-h-[40px] py-2 text-xs font-semibold text-white bg-[#0B2240] hover:bg-[#132F54] dark:bg-indigo-600 dark:hover:bg-indigo-500 rounded-md cursor-pointer disabled:opacity-50"
          >
            <Printer className="w-3.5 h-3.5 text-orange-300" />
            <span>Хэвлэх</span>
          </button>
        </div>
      </div>
    </div>
  );
};
