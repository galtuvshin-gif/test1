import JSZip from 'jszip';
import type PptxGenJS from 'pptxgenjs';

const EMU_PER_INCH = 914400;

interface ParsedSlideShape {
  tag: 'sp' | 'pic' | 'graphicFrame' | 'cxnSp' | 'grpSp';
  start: number;
  end: number;
  spid: number;
  name: string;
  xIn: number;
  yIn: number;
  wIn: number;
  hIn: number;
  order: number;
}

const ANIMATABLE_TAGS = ['sp', 'pic', 'graphicFrame', 'cxnSp', 'grpSp'] as const;
type AnimatableTag = (typeof ANIMATABLE_TAGS)[number];

/**
 * Parses direct child shape nodes inside <p:spTree> and guarantees unique sequential
 * <p:cNvPr id="..."/> values (fixing pptxgenjs's table/chart ID reset bug).
 */
function normalizeAndCollectShapes(slideXml: string): {
  xml: string;
  shapes: ParsedSlideShape[];
} {
  const spTreeStartTag = '<p:spTree>';
  const spTreeEndTag = '</p:spTree>';
  const spTreeStart = slideXml.indexOf(spTreeStartTag);
  const spTreeEnd = slideXml.lastIndexOf(spTreeEndTag);
  if (spTreeStart === -1 || spTreeEnd === -1 || spTreeEnd <= spTreeStart) {
    return { xml: slideXml, shapes: [] };
  }

  const innerStart = spTreeStart + spTreeStartTag.length;
  const spTreeInner = slideXml.slice(innerStart, spTreeEnd);

  const shapes: ParsedSlideShape[] = [];
  const replacements: { start: number; end: number; text: string }[] = [];
  let nextSpId = 2;
  let order = 0;

  let cursor = 0;
  while (cursor < spTreeInner.length) {
    const lt = spTreeInner.indexOf('<', cursor);
    if (lt === -1) break;

    let matchedTag: AnimatableTag | null = null;
    for (const tag of ANIMATABLE_TAGS) {
      const openPrefix = `<p:${tag}`;
      if (spTreeInner.startsWith(openPrefix, lt)) {
        const afterChar = spTreeInner[lt + openPrefix.length];
        if (afterChar === '>' || afterChar === ' ' || afterChar === '/') {
          matchedTag = tag;
          break;
        }
      }
    }

    if (!matchedTag) {
      cursor = lt + 1;
      continue;
    }

    const openTag = `<p:${matchedTag}`;
    const closeTag = `</p:${matchedTag}>`;
    const firstTagEnd = spTreeInner.indexOf('>', lt);
    if (firstTagEnd === -1) break;

    let blockEnd = -1;
    if (spTreeInner[firstTagEnd - 1] === '/') {
      blockEnd = firstTagEnd + 1;
    } else {
      // Track nesting depth in case of nested <p:grpSp>
      let depth = 1;
      let scan = firstTagEnd + 1;
      while (scan < spTreeInner.length && depth > 0) {
        const nextOpen = spTreeInner.indexOf(openTag, scan);
        const nextClose = spTreeInner.indexOf(closeTag, scan);
        if (nextClose === -1) break;
        if (nextOpen !== -1 && nextOpen < nextClose) {
          const ch = spTreeInner[nextOpen + openTag.length];
          if (ch === '>' || ch === ' ' || ch === '/') {
            const subTagEnd = spTreeInner.indexOf('>', nextOpen);
            if (subTagEnd !== -1 && spTreeInner[subTagEnd - 1] !== '/') {
              depth += 1;
            }
          }
          scan = nextOpen + openTag.length;
        } else {
          depth -= 1;
          scan = nextClose + closeTag.length;
          if (depth === 0) {
            blockEnd = scan;
          }
        }
      }
    }

    if (blockEnd === -1) {
      cursor = lt + 1;
      continue;
    }

    const rawBlock = spTreeInner.slice(lt, blockEnd);
    const assignedId = nextSpId++;

    // Ensure the first <p:cNvPr id="..."/> in this shape block has a strictly unique spid
    const updatedBlock = rawBlock.replace(
      /(<p:cNvPr\b[^>]*\bid=")(\d+)(")/,
      `$1${assignedId}$3`
    );
    if (updatedBlock !== rawBlock) {
      replacements.push({ start: lt, end: blockEnd, text: updatedBlock });
    }

    const nameMatch = updatedBlock.match(/<p:cNvPr\b[^>]*\bname="([^"]*)"/);
    const offMatch = updatedBlock.match(/<a:off\b[^>]*\bx="(-?\d+)"[^>]*\by="(-?\d+)"/);
    const extMatch = updatedBlock.match(/<a:ext\b[^>]*\bcx="(-?\d+)"[^>]*\bcy="(-?\d+)"/);

    shapes.push({
      tag: matchedTag,
      start: lt,
      end: blockEnd,
      spid: assignedId,
      name: nameMatch?.[1] ?? '',
      xIn: offMatch ? Number(offMatch[1]) / EMU_PER_INCH : 0,
      yIn: offMatch ? Number(offMatch[2]) / EMU_PER_INCH : 0,
      wIn: extMatch ? Number(extMatch[1]) / EMU_PER_INCH : 0,
      hIn: extMatch ? Number(extMatch[2]) / EMU_PER_INCH : 0,
      order: order++,
    });

    cursor = blockEnd;
  }

  if (replacements.length === 0) {
    return { xml: slideXml, shapes };
  }

  let rebuiltInner = '';
  let prev = 0;
  for (const rep of replacements) {
    rebuiltInner += spTreeInner.slice(prev, rep.start) + rep.text;
    prev = rep.end;
  }
  rebuiltInner += spTreeInner.slice(prev);

  const rebuiltXml = slideXml.slice(0, innerStart) + rebuiltInner + slideXml.slice(spTreeEnd);
  return { xml: rebuiltXml, shapes };
}

function buildTransitionXml(slideIndex: number, totalSlides: number): string {
  // Cover & final executive closing use smooth Fade; content slides slide cleanly from right
  if (slideIndex === 0 || slideIndex === totalSlides - 1) {
    return '<p:transition spd="med" advClick="1"><p:fade thruBlk="0"/></p:transition>';
  }
  return '<p:transition spd="fast" advClick="1"><p:push dir="r"/></p:transition>';
}

function buildTimingXml(
  shapes: ParsedSlideShape[],
  slideIndex: number,
  totalSlides: number
): string {
  if (shapes.length === 0) return '';

  const isCoverOrClosing = slideIndex === 0 || slideIndex === totalSlides - 1;

  // On content slides keep the persistent header bar & footer static so transitions stay crisp,
  // while animating the slide section number/title and all body cards, charts, tables, and photos.
  const animatedShapes = shapes.filter((s) => {
    if (isCoverOrClosing) return true;
    // Persistent top & bottom divider hairlines / chrome metadata stay anchored
    if (s.yIn < 1.02 || s.yIn >= 5.18) {
      if (s.hIn <= 0.08 && s.wIn > 6) return false;
      // Animate header badge/number/kicker/title
      return s.xIn < 7.0 && s.yIn >= 0.2 && s.yIn <= 0.9 && s.hIn >= 0.18;
    }
    return true;
  });

  if (animatedShapes.length === 0) return '';

  // Sort gently top-to-bottom (0.35" band), preserving original draw order for card bg + label pairs
  const sorted = [...animatedShapes].sort((a, b) => {
    const bandA = Math.round(a.yIn / 0.35);
    const bandB = Math.round(b.yIn / 0.35);
    if (bandA !== bandB) return bandA - bandB;
    return a.order - b.order;
  });

  // Group shapes added within tiny positional proximity into clean staggered waves (max ~700ms total)
  const totalCount = sorted.length;
  const maxStaggerMs = isCoverOrClosing ? 700 : 620;

  let nextCtnId = 5;
  const effectNodes: string[] = [];
  const bldNodes: string[] = [];

  sorted.forEach((shape, idx) => {
    const delayMs =
      totalCount <= 1 ? 40 : Math.round(40 + (idx / (totalCount - 1)) * maxStaggerMs);

    const parCtnId = nextCtnId++;
    const setCtnId = nextCtnId++;
    const fxCtnId = nextCtnId++;

    const isHorizontalRule =
      (shape.tag === 'sp' || shape.tag === 'cxnSp') &&
      shape.hIn <= 0.08 &&
      shape.wIn >= 0.5;

    const isVerticalRule =
      (shape.tag === 'sp' || shape.tag === 'cxnSp') &&
      shape.wIn <= 0.08 &&
      shape.hIn >= 0.3;

    const isCardOrText =
      shape.tag === 'sp' &&
      !isHorizontalRule &&
      !isVerticalRule &&
      shape.hIn >= 0.14 &&
      shape.wIn >= 0.25;

    const presetId = isHorizontalRule || isVerticalRule ? '22' : '10'; // 22 = Wipe, 10 = Fade
    const presetSubtype = isHorizontalRule ? '8' : isVerticalRule ? '4' : '0';
    const filterExpr = isHorizontalRule
      ? 'wipe(right)'
      : isVerticalRule
      ? 'wipe(down)'
      : 'fade';
    const durMs =
      isHorizontalRule || isVerticalRule ? 380 : shape.tag === 'graphicFrame' ? 460 : 400;

    let extraRiseAnim = '';
    if (isCardOrText && shape.hIn < 3.4) {
      const animCtnId = nextCtnId++;
      extraRiseAnim =
        `<p:anim calcmode="lin" valueType="num">` +
        `<p:cBhvr additive="base">` +
        `<p:cTn id="${animCtnId}" dur="${durMs}" fill="hold"/>` +
        `<p:tgtEl><p:spTgt spid="${shape.spid}"/></p:tgtEl>` +
        `<p:attrNameLst><p:attrName>ppt_y</p:attrName></p:attrNameLst>` +
        `</p:cBhvr>` +
        `<p:tavLst>` +
        `<p:tav tm="0"><p:val><p:strVal val="#ppt_y+0.025"/></p:val></p:tav>` +
        `<p:tav tm="100000"><p:val><p:strVal val="#ppt_y"/></p:val></p:tav>` +
        `</p:tavLst>` +
        `</p:anim>`;
    }

    effectNodes.push(
      `<p:par>` +
        `<p:cTn id="${parCtnId}" presetID="${presetId}" presetClass="entr" presetSubtype="${presetSubtype}" fill="hold" grpId="0" nodeType="withEffect">` +
        `<p:stCondLst><p:cond delay="${delayMs}"/></p:stCondLst>` +
        `<p:childTnLst>` +
        `<p:set>` +
        `<p:cBhvr>` +
        `<p:cTn id="${setCtnId}" dur="1" fill="hold">` +
        `<p:stCondLst><p:cond delay="0"/></p:stCondLst>` +
        `</p:cTn>` +
        `<p:tgtEl><p:spTgt spid="${shape.spid}"/></p:tgtEl>` +
        `<p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst>` +
        `</p:cBhvr>` +
        `<p:to><p:strVal val="visible"/></p:to>` +
        `</p:set>` +
        `<p:animEffect transition="in" filter="${filterExpr}">` +
        `<p:cBhvr>` +
        `<p:cTn id="${fxCtnId}" dur="${durMs}"/>` +
        `<p:tgtEl><p:spTgt spid="${shape.spid}"/></p:tgtEl>` +
        `</p:cBhvr>` +
        `</p:animEffect>` +
        extraRiseAnim +
        `</p:childTnLst>` +
        `</p:cTn>` +
        `</p:par>`
    );

    bldNodes.push(`<p:bldP spid="${shape.spid}" grpId="0"/>`);
  });

  return (
    `<p:timing>` +
    `<p:tnLst>` +
    `<p:par>` +
    `<p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot">` +
    `<p:childTnLst>` +
    `<p:seq concurrent="1" nextAc="seek">` +
    `<p:cTn id="2" dur="indefinite" nodeType="mainSeq">` +
    `<p:childTnLst>` +
    `<p:par>` +
    `<p:cTn id="3" fill="hold">` +
    `<p:stCondLst><p:cond delay="0"/></p:stCondLst>` +
    `<p:childTnLst>` +
    `<p:par>` +
    `<p:cTn id="4" fill="hold">` +
    `<p:stCondLst><p:cond delay="0"/></p:stCondLst>` +
    `<p:childTnLst>${effectNodes.join('')}</p:childTnLst>` +
    `</p:cTn>` +
    `</p:par>` +
    `</p:childTnLst>` +
    `</p:cTn>` +
    `</p:par>` +
    `</p:childTnLst>` +
    `</p:cTn>` +
    `<p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst>` +
    `<p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst>` +
    `</p:seq>` +
    `</p:childTnLst>` +
    `</p:cTn>` +
    `</p:par>` +
    `</p:tnLst>` +
    `<p:bldLst>${bldNodes.join('')}</p:bldLst>` +
    `</p:timing>`
  );
}

/**
 * Post-processes a single slide XML string to inject OOXML slide transition and
 * automatic entrance animations in strict ECMA-376 <p:sld> child order.
 */
export function injectAnimationsIntoSlideXml(
  slideXml: string,
  slideIndex: number,
  totalSlides: number
): string {
  const { xml: cleanXml, shapes } = normalizeAndCollectShapes(slideXml);
  const transitionXml = buildTransitionXml(slideIndex, totalSlides);
  const timingXml = buildTimingXml(shapes, slideIndex, totalSlides);
  const injection = `${transitionXml}${timingXml}`;

  // Strip any existing transition/timing before injecting
  const stripped = cleanXml
    .replace(/<p:transition\b[\s\S]*?<\/p:transition>/g, '')
    .replace(/<p:transition\b[^>]*\/>/g, '')
    .replace(/<p:timing\b[\s\S]*?<\/p:timing>/g, '');

  // ECMA-376 <p:sld> order: cSld -> clrMapOvr -> transition -> timing -> extLst
  const extLstIdx = stripped.lastIndexOf('<p:extLst');
  if (extLstIdx !== -1 && extLstIdx > stripped.lastIndexOf('</p:cSld>')) {
    return stripped.slice(0, extLstIdx) + injection + stripped.slice(extLstIdx);
  }

  const closeSlideIdx = stripped.lastIndexOf('</p:sld>');
  if (closeSlideIdx !== -1) {
    return stripped.slice(0, closeSlideIdx) + injection + stripped.slice(closeSlideIdx);
  }

  return stripped;
}

/**
 * Post-processes a generated PPTX ArrayBuffer to add transitions & entrance animations
 * across every slide inside ppt/slides/slide*.xml.
 */
export async function applyPptxAnimations(pptxBuffer: ArrayBuffer | Uint8Array): Promise<Blob> {
  const zip = await JSZip.loadAsync(pptxBuffer);

  const slidePaths = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
    .sort((a, b) => {
      const numA = Number(a.match(/slide(\d+)\.xml$/i)?.[1] ?? 0);
      const numB = Number(b.match(/slide(\d+)\.xml$/i)?.[1] ?? 0);
      return numA - numB;
    });

  const totalSlides = slidePaths.length;
  await Promise.all(
    slidePaths.map(async (path, idx) => {
      const file = zip.file(path);
      if (!file) return;
      const originalXml = await file.async('string');
      const animatedXml = injectAnimationsIntoSlideXml(originalXml, idx, totalSlides);
      zip.file(path, animatedXml);
    })
  );

  return zip.generateAsync({
    type: 'blob',
    mimeType:
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
}

function triggerBrowserDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  setTimeout(() => {
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, 1500);
}

/**
 * Generates an animated .pptx file from a PptxGenJS instance and triggers download.
 */
export async function writeAnimatedPptxFile(
  pptx: PptxGenJS,
  fileName: string
): Promise<void> {
  const raw = (await pptx.write({ outputType: 'arraybuffer' })) as ArrayBuffer;
  const animatedBlob = await applyPptxAnimations(raw);
  triggerBrowserDownload(animatedBlob, fileName);
}
