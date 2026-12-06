import html2canvas from 'html2canvas';
import { OFFICIAL_CBE_LOGO_DATA_URL } from '../assets/cbeOfficialLogoBase64';

export interface ReceiptCanvasData {
  referenceNumber: string;
  formattedAmount: string;
  senderName: string;
  senderAccount: string;
  receiverName: string;
  receiverAccount: string;
  formattedDate: string;
  reason: string;
  totalDebited: string;
  serviceCharge: string;
  vat: string;
  disasterRecovery: string;
  qrCodeDataUrl?: string;
  logoUrl?: string;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!src.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawTopRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.closePath();
}

function splitByTokens(
  text: string,
  tokens: string[]
): Array<{ text: string; bold: boolean }> {
  if (!tokens.length) return [{ text, bold: false }];
  let result: Array<{ text: string; bold: boolean }> = [{ text, bold: false }];
  for (const token of tokens) {
    if (!token) continue;
    const next: Array<{ text: string; bold: boolean }> = [];
    for (const part of result) {
      if (part.bold) {
        next.push(part);
        continue;
      }
      const idx = part.text.indexOf(token);
      if (idx === -1) {
        next.push(part);
      } else {
        if (idx > 0) next.push({ text: part.text.slice(0, idx), bold: false });
        next.push({ text: token, bold: true });
        const after = part.text.slice(idx + token.length);
        if (after) next.push({ text: after, bold: false });
      }
    }
    result = next;
  }
  return result;
}

interface StyledWord {
  text: string;
  bold: boolean;
}

function wrapStyledParagraph(
  ctx: CanvasRenderingContext2D,
  runs: Array<{ text: string; bold: boolean }>,
  maxWidth: number,
  fontSize: number
): StyledWord[][] {
  const words: StyledWord[] = [];
  for (const run of runs) {
    const parts = run.text.split(/(\s+)/);
    for (const part of parts) {
      if (!part) continue;
      words.push({ text: part, bold: run.bold });
    }
  }

  const lines: StyledWord[][] = [];
  let currentLine: StyledWord[] = [];
  let currentWidth = 0;

  for (const word of words) {
    if (/^\s+$/.test(word.text) && currentLine.length === 0) {
      continue;
    }
    ctx.font = `${word.bold ? '700' : '400'} ${fontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
    const wordWidth = ctx.measureText(word.text).width;

    if (
      currentWidth + wordWidth > maxWidth &&
      currentLine.length > 0 &&
      !/^\s+$/.test(word.text)
    ) {
      // Trim trailing whitespace on current line
      while (
        currentLine.length > 0 &&
        /^\s+$/.test(currentLine[currentLine.length - 1].text)
      ) {
        currentLine.pop();
      }
      lines.push(currentLine);
      currentLine = [word];
      currentWidth = wordWidth;
    } else {
      currentLine.push(word);
      currentWidth += wordWidth;
    }
  }

  if (currentLine.length > 0) {
    while (
      currentLine.length > 0 &&
      /^\s+$/.test(currentLine[currentLine.length - 1].text)
    ) {
      currentLine.pop();
    }
    if (currentLine.length > 0) {
      lines.push(currentLine);
    }
  }

  return lines;
}

function wrapPlainText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let currentLine = '';

  for (const word of words) {
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    if (ctx.measureText(testLine).width > maxWidth && currentLine) {
      lines.push(currentLine);
      currentLine = word;
    } else {
      currentLine = testLine;
    }
  }
  if (currentLine) lines.push(currentLine);
  return lines;
}

/**
 * Generates an ultra-crisp PNG receipt image matching the official CBE Mobile Banking
 * screenshot layout 1:1 directly via Canvas 2D.
 */
export async function generateCbeReceiptPng(data: ReceiptCanvasData): Promise<string> {
  const scale = 2.5;
  const width = 400;
  const sheetPadX = 20;
  const cardPadX = 20;
  const cardPadY = 22;
  const innerWidth = width - sheetPadX * 2 - cardPadX * 2;

  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d')!;

  const summaryText = `ETB ${data.formattedAmount} has been debited from ${data.senderName} ${data.senderAccount} for ${data.receiverName} ${data.receiverAccount} on ${data.formattedDate} with transaction ID: ${data.referenceNumber}.`;
  // Bold only amount, sender name, receiver name, date, and transaction ID (matching official CBE screenshot)
  const boldTokens = [
    `ETB ${data.formattedAmount}`,
    data.senderName,
    data.receiverName,
    data.formattedDate,
    data.referenceNumber,
  ].filter(Boolean);

  const summaryRuns = splitByTokens(summaryText, boldTokens);
  const summaryLines = wrapStyledParagraph(mCtx, summaryRuns, innerWidth, 13.5);

  mCtx.font = '400 13.5px "Plus Jakarta Sans", system-ui, sans-serif';
  const reasonLines = wrapPlainText(mCtx, `Reason: ${data.reason}`, innerWidth);

  const feeText = `Total Amount Debited: ETB${data.totalDebited} with Service Charge of ETB${data.serviceCharge}, VAT (15%) of ETB${data.vat} and Disaster Recovery (5%) of ETB${data.disasterRecovery}.`;
  mCtx.font = '400 13px "Plus Jakarta Sans", system-ui, sans-serif';
  const feeLines = wrapPlainText(mCtx, feeText, innerWidth);

  const bannerHeight = 148;
  const sheetTop = 122;
  const badgeCx = width / 2;
  const badgeCy = sheetTop; // Straddles purple banner and white sheet
  const subtitleY = sheetTop + 62;
  const cardTop = subtitleY + 22;

  const qrSize = 142;
  const qrFramePad = 10;
  const qrBoxSize = qrSize + qrFramePad * 2;

  const cardContentH =
    cardPadY +
    26 + // "Transaction Summary"
    summaryLines.length * 21.5 +
    4 +
    reasonLines.length * 20.5 +
    6 +
    feeLines.length * 20 +
    18 +
    qrBoxSize +
    22 +
    44 + // CBE footer row
    cardPadY;

  const height = cardTop + cardContentH + 46;

  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(scale, scale);

  // Full White Canvas Base
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);

  // Top Vibrant CBE Purple Banner
  const grad = ctx.createLinearGradient(0, 0, 0, bannerHeight);
  grad.addColorStop(0, '#78198e');
  grad.addColorStop(1, '#6f1386');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, bannerHeight);

  // Top-left Shield Checkmark + "Thank you" / "Success"
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(31, 44);
  ctx.lineTo(20, 48.5);
  ctx.lineTo(20, 56.5);
  ctx.quadraticCurveTo(20, 65.5, 31, 69.5);
  ctx.quadraticCurveTo(42, 65.5, 42, 56.5);
  ctx.lineTo(42, 48.5);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#73168a';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(26, 56.5);
  ctx.lineTo(29.5, 60);
  ctx.lineTo(36, 53.5);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Thank you', 54, 56);
  ctx.font = '400 13px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.fillText('Success', 54, 74);

  // Curved White Sheet overlapping bottom of purple banner
  ctx.fillStyle = '#ffffff';
  drawTopRoundedRect(ctx, 0, sheetTop, width, height - sheetTop, 28);
  ctx.fill();

  // Centered Floating Purple Checkmark Badge with Thick White Ring
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(badgeCx, badgeCy, 41, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#74168b';
  ctx.beginPath();
  ctx.arc(badgeCx, badgeCy, 35, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(badgeCx - 13.5, badgeCy + 1);
  ctx.lineTo(badgeCx - 3.5, badgeCy + 11);
  ctx.lineTo(badgeCx + 14.5, badgeCy - 9);
  ctx.stroke();

  // Subtitle
  ctx.fillStyle = '#1f2937';
  ctx.font = '500 14px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Transaction Completed Successfully!', width / 2, subtitleY);
  ctx.textAlign = 'left';

  // Soft Light-Gray Summary Card with Subtle Elevation Shadow
  const cardX = sheetPadX;
  const cardW = width - sheetPadX * 2;
  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.08)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 3;
  drawRoundedRect(ctx, cardX, cardTop, cardW, cardContentH, 16);
  ctx.fillStyle = '#f4f5f7';
  ctx.fill();
  ctx.restore();

  drawRoundedRect(ctx, cardX, cardTop, cardW, cardContentH, 16);
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.55)';
  ctx.lineWidth = 1;
  ctx.stroke();

  let cursorY = cardTop + cardPadY + 6;
  const textX = cardX + cardPadX;

  // Card label
  ctx.fillStyle = '#71717a';
  ctx.font = '400 12.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Transaction Summary', textX, cursorY);
  cursorY += 26;

  // Summary paragraph with exact bold highlights
  for (const line of summaryLines) {
    let drawX = textX;
    for (const seg of line) {
      ctx.font = `${seg.bold ? '700' : '400'} 13.5px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.fillStyle = seg.bold ? '#09090b' : '#18181b';
      ctx.fillText(seg.text, drawX, cursorY);
      drawX += ctx.measureText(seg.text).width;
    }
    cursorY += 21.5;
  }

  cursorY += 4;

  // Reason line
  ctx.font = '400 13.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = '#18181b';
  for (const line of reasonLines) {
    ctx.fillText(line, textX, cursorY);
    cursorY += 20.5;
  }

  cursorY += 6;

  // Fee breakdown paragraph
  ctx.font = '400 13px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = '#18181b';
  for (const line of feeLines) {
    ctx.fillText(line, textX, cursorY);
    cursorY += 20;
  }

  cursorY += 14;

  // Framed QR Code
  const qrBoxX = (width - qrBoxSize) / 2;
  drawRoundedRect(ctx, qrBoxX, cursorY, qrBoxSize, qrBoxSize, 14);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#52525b';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  if (data.qrCodeDataUrl) {
    try {
      const qrImg = await loadImage(data.qrCodeDataUrl);
      ctx.drawImage(qrImg, qrBoxX + qrFramePad, cursorY + qrFramePad, qrSize, qrSize);
    } catch {
      // Ignore if QR image fails
    }
  }
  cursorY += qrBoxSize + 20;

  // CBE Footer (Gold CBE Emblem + Commercial Bank of Ethiopia)
  const footerCenterY = cursorY + 18;
  const logoSrc =
    data.logoUrl && !data.logoUrl.includes('cbe_white_logo')
      ? data.logoUrl
      : OFFICIAL_CBE_LOGO_DATA_URL;

  const titleText = 'Commercial Bank of Ethiopia';
  const sloganText = 'The bank you can always rely on!';
  ctx.font = 'bold 13.5px "Plus Jakarta Sans", system-ui, sans-serif';
  const titleW = ctx.measureText(titleText).width;
  const logoSize = 38;
  const totalFooterW = logoSize + 10 + titleW;
  const footerStartX = (width - totalFooterW) / 2;

  try {
    const logoImg = await loadImage(logoSrc);
    ctx.drawImage(logoImg, footerStartX, footerCenterY - logoSize / 2, logoSize, logoSize);
  } catch {
    ctx.fillStyle = '#74168b';
    ctx.beginPath();
    ctx.arc(footerStartX + logoSize / 2, footerCenterY, 16, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#3f3f46';
  ctx.font = 'bold 13.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(titleText, footerStartX + logoSize + 10, footerCenterY - 2);
  ctx.fillStyle = '#52525b';
  ctx.font = 'italic 12px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(sloganText, footerStartX + logoSize + 10, footerCenterY + 15);

  return canvas.toDataURL('image/png');
}

/**
 * Triggers a reliable PNG download from a data URL using a Blob URL
 * so mobile browsers and iframe sandboxes handle downloads cleanly.
 */
export function triggerPngDownload(dataUrl: string, filename: string) {
  let downloadHref = dataUrl;
  let objectUrlToRevoke: string | null = null;

  try {
    const parts = dataUrl.split(',');
    if (parts.length === 2 && parts[0].includes('base64')) {
      const mimeMatch = parts[0].match(/:(.*?);/);
      const mime = mimeMatch ? mimeMatch[1] : 'image/png';
      const byteString = atob(parts[1]);
      const ab = new ArrayBuffer(byteString.length);
      const ia = new Uint8Array(ab);
      for (let i = 0; i < byteString.length; i++) {
        ia[i] = byteString.charCodeAt(i);
      }
      const blob = new Blob([ab], { type: mime });
      objectUrlToRevoke = URL.createObjectURL(blob);
      downloadHref = objectUrlToRevoke;
    }
  } catch {
    // Fallback to raw dataUrl
  }

  const link = document.createElement('a');
  link.download = filename;
  link.href = downloadHref;
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  if (objectUrlToRevoke) {
    setTimeout(() => URL.revokeObjectURL(objectUrlToRevoke!), 15000);
  }
}

let sharedColorCanvasCtx: CanvasRenderingContext2D | null = null;
function getColorProbeCtx(): CanvasRenderingContext2D | null {
  if (!sharedColorCanvasCtx && typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = 1;
    c.height = 1;
    sharedColorCanvasCtx = c.getContext('2d', { willReadFrequently: true });
  }
  return sharedColorCanvasCtx;
}

const UNSUPPORTED_COLOR_FN_RE = /\b(oklch|oklab|lab|lch|color-mix|color)\s*\(/i;

function resolveSingleColorToRgba(expr: string, fallback = 'rgba(0, 0, 0, 0)'): string {
  const ctx = getColorProbeCtx();
  if (!ctx) return fallback;
  try {
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = '#010203';
    ctx.fillStyle = expr;
    // If browser ignored the invalid value (e.g. unresolved CSS var), fillStyle stays #010203
    if (ctx.fillStyle === '#010203' && !expr.includes('1, 2, 3')) {
      return fallback;
    }
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    if (a === 255) return `rgb(${r}, ${g}, ${b})`;
    return `rgba(${r}, ${g}, ${b}, ${Number((a / 255).toFixed(3))})`;
  } catch {
    return fallback;
  }
}

function replaceUnsupportedColorsInValue(
  input: string,
  fallbackColor = 'transparent'
): string {
  if (!input || !UNSUPPORTED_COLOR_FN_RE.test(input)) return input;

  let out = '';
  let i = 0;
  while (i < input.length) {
    const slice = input.slice(i);
    const match = slice.match(/^(oklch|oklab|lab|lch|color-mix|color)\s*\(/i);
    if (match) {
      const startParen = i + match[0].length - 1;
      let depth = 0;
      let j = startParen;
      while (j < input.length) {
        if (input[j] === '(') depth++;
        else if (input[j] === ')') {
          depth--;
          if (depth === 0) {
            j++;
            break;
          }
        }
        j++;
      }
      const fullExpr = input.slice(i, j);
      out += resolveSingleColorToRgba(fullExpr, fallbackColor);
      i = j;
    } else {
      out += input[i];
      i++;
    }
  }
  return out;
}

/**
 * Captures any DOM element cleanly to a PNG data URL, neutralizing Tailwind v4
 * oklch()/oklab()/color-mix() functions in both computed inline styles and stylesheets.
 */
export async function captureElementToPng(
  element: HTMLElement,
  backgroundColor = '#ffffff'
): Promise<string> {
  // Snapshot browser-resolved computed styles before cloning
  const liveNodes = [element, ...Array.from(element.querySelectorAll<HTMLElement>('*'))];
  const colorProps = [
    'color',
    'background-color',
    'background-image',
    'border-top-color',
    'border-right-color',
    'border-bottom-color',
    'border-left-color',
    'outline-color',
    'text-decoration-color',
    'box-shadow',
    'fill',
    'stroke',
  ] as const;

  const styleSnapshots: Array<Record<string, string>> = liveNodes.map((node) => {
    const cs = window.getComputedStyle(node);
    const snap: Record<string, string> = {};
    for (const prop of colorProps) {
      const val = cs.getPropertyValue(prop);
      if (val && UNSUPPORTED_COLOR_FN_RE.test(val)) {
        const fallback =
          prop === 'background-color'
            ? backgroundColor
            : prop === 'color'
              ? '#1e293b'
              : prop === 'box-shadow'
                ? 'none'
                : 'transparent';
        snap[prop] = replaceUnsupportedColorsInValue(val, fallback);
      }
    }
    return snap;
  });

  const captureIdAttr = 'data-cbe-shot-target';
  element.setAttribute(captureIdAttr, '1');

  try {
    const canvas = await html2canvas(element, {
      scale: 2.5,
      useCORS: true,
      backgroundColor,
      logging: false,
      onclone: (doc) => {
        // 1. Sanitize all <style> tags so html2canvas CSS parser never sees oklch/oklab/color-mix
        doc.querySelectorAll('style').forEach((styleTag) => {
          const raw = styleTag.textContent || '';
          if (UNSUPPORTED_COLOR_FN_RE.test(raw)) {
            styleTag.textContent = replaceUnsupportedColorsInValue(raw, 'transparent');
          }
        });

        // 2. Replace <link rel="stylesheet"> with sanitized inline <style> rules
        doc.querySelectorAll('link[rel="stylesheet"]').forEach((linkEl) => {
          const href = (linkEl as HTMLLinkElement).href;
          let sanitizedCss = '';
          try {
            for (const sheet of Array.from(document.styleSheets)) {
              if (sheet.href === href && sheet.cssRules) {
                sanitizedCss = Array.from(sheet.cssRules)
                  .map((r) => replaceUnsupportedColorsInValue(r.cssText, 'transparent'))
                  .join('\n');
                break;
              }
            }
          } catch {
            // Cross-origin sheet
          }
          if (sanitizedCss) {
            const replacement = doc.createElement('style');
            replacement.textContent = sanitizedCss;
            linkEl.parentNode?.replaceChild(replacement, linkEl);
          } else {
            linkEl.remove();
          }
        });

        // 3. Apply resolved safe colors to cloned target subtree
        const clonedTarget = doc.querySelector<HTMLElement>(`[${captureIdAttr}="1"]`);
        if (clonedTarget) {
          if (element.scrollHeight > element.clientHeight) {
            clonedTarget.style.overflow = 'visible';
            clonedTarget.style.maxHeight = 'none';
            clonedTarget.style.height = 'auto';
          }
          const clonedNodes = [
            clonedTarget,
            ...Array.from(clonedTarget.querySelectorAll<HTMLElement>('*')),
          ];
          clonedNodes.forEach((node, idx) => {
            const snap = styleSnapshots[idx];
            if (snap) {
              Object.entries(snap).forEach(([prop, val]) => {
                node.style.setProperty(prop, val, 'important');
              });
            }
            node.style.backdropFilter = 'none';
            (node.style as any).webkitBackdropFilter = 'none';
          });
        }
      },
    });
    return canvas.toDataURL('image/png');
  } finally {
    element.removeAttribute(captureIdAttr);
  }
}
