import { domToCanvas } from 'modern-screenshot';
import { jsPDF } from 'jspdf';

export function isRunningInIframe(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function sanitizePdfFileName(raw: string): string {
  const cleaned = (raw || 'document')
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\s+/g, '_')
    .slice(0, 90);
  return cleaned.toLowerCase().endsWith('.pdf') ? cleaned : `${cleaned}.pdf`;
}

async function waitForImages(root: HTMLElement): Promise<void> {
  const imgs = Array.from(root.querySelectorAll('img'));
  await Promise.all(
    imgs.map(async (img) => {
      try {
        if (!img.complete) {
          await new Promise<void>((resolve) => {
            const done = () => resolve();
            img.addEventListener('load', done, { once: true });
            img.addEventListener('error', done, { once: true });
            setTimeout(done, 2500);
          });
        }
        if (typeof img.decode === 'function') {
          await img.decode().catch(() => undefined);
        }
      } catch {
        // Ignore broken image decode errors so PDF still exports
      }
    })
  );
}

/**
 * Renders one or more `<article>` A4 sheets inside `containerEl` into a crisp,
 * multi-page A4 PDF file and triggers a direct browser download (works inside
 * sandboxed iframes and on mobile iOS/Android without relying on window.print).
 */
export async function exportPrintSheetsToPdf(
  containerEl: HTMLElement | null,
  fileName: string
): Promise<{ pageCount: number }> {
  if (!containerEl) {
    throw new Error('Хэвлэх хуудас олдсонгүй.');
  }

  const foundArticles = Array.from(containerEl.querySelectorAll('article'));
  const sheets: HTMLElement[] =
    foundArticles.length > 0 ? foundArticles : [containerEl];

  const stage = document.createElement('div');
  stage.style.position = 'fixed';
  stage.style.left = '-14000px';
  stage.style.top = '0';
  stage.style.width = '794px';
  stage.style.background = '#ffffff';
  stage.style.color = '#0f172a';
  stage.style.pointerEvents = 'none';
  stage.style.zIndex = '-1';
  document.body.appendChild(stage);

  try {
    if (document.fonts && 'ready' in document.fonts) {
      await document.fonts.ready.catch(() => undefined);
    }

    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });

    const marginMm = 10;
    const printableW = 210 - marginMm * 2; // 190mm
    const printableH = 297 - marginMm * 2; // 277mm

    let pdfPageCount = 0;

    for (const sheet of sheets) {
      stage.innerHTML = '';

      const clone = sheet.cloneNode(true) as HTMLElement;
      clone.classList.add('pdf-capture-sheet');
      clone.classList.remove('mb-8', 'shadow-sm', 'border', 'border-slate-300');
      stage.appendChild(clone);

      await waitForImages(clone);
      await new Promise((r) => setTimeout(r, 40));

      const canvas = await domToCanvas(clone, {
        scale: 2,
        backgroundColor: '#ffffff',
        width: 794,
      });

      if (!canvas.width || !canvas.height) continue;

      const totalImgHeightMm = (canvas.height * printableW) / canvas.width;

      if (totalImgHeightMm <= printableH + 1) {
        if (pdfPageCount > 0) pdf.addPage();
        const imgData = canvas.toDataURL('image/jpeg', 0.94);
        pdf.addImage(
          imgData,
          'JPEG',
          marginMm,
          marginMm,
          printableW,
          Math.min(totalImgHeightMm, printableH),
          undefined,
          'FAST'
        );
        pdfPageCount += 1;
      } else {
        const pageSlicePx = Math.floor((printableH * canvas.width) / printableW);
        let offsetY = 0;

        while (offsetY < canvas.height) {
          const remainingPx = canvas.height - offsetY;
          const sliceH = Math.min(pageSlicePx, remainingPx);

          const sliceCanvas = document.createElement('canvas');
          sliceCanvas.width = canvas.width;
          sliceCanvas.height = sliceH;
          const ctx = sliceCanvas.getContext('2d');
          if (ctx) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
            ctx.drawImage(
              canvas,
              0,
              offsetY,
              canvas.width,
              sliceH,
              0,
              0,
              canvas.width,
              sliceH
            );
          }

          if (pdfPageCount > 0) pdf.addPage();
          const sliceHeightMm = (sliceH * printableW) / canvas.width;
          const sliceData = sliceCanvas.toDataURL('image/jpeg', 0.94);
          pdf.addImage(
            sliceData,
            'JPEG',
            marginMm,
            marginMm,
            printableW,
            sliceHeightMm,
            undefined,
            'FAST'
          );
          pdfPageCount += 1;
          offsetY += sliceH;
        }
      }
    }

    if (pdfPageCount === 0) {
      throw new Error('PDF хуудас үүсгэж чадсангүй.');
    }

    pdf.save(sanitizePdfFileName(fileName));
    return { pageCount: pdfPageCount };
  } finally {
    stage.remove();
  }
}
