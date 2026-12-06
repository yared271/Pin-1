import React, { useEffect, useState, useRef } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Receipt,
  Share2,
} from 'lucide-react';
import { CbeLogo } from './CbeLogo';
import { Language, Transaction } from '../types/banking';
import { toTitleCaseEnglish } from '../utils/userDatabase';
import {
  generateCbeReceiptPng,
  triggerPngDownload,
  captureElementToPng,
} from '../utils/screenshotHelper';
import { OFFICIAL_CBE_LOGO_DATA_URL } from '../assets/cbeOfficialLogoBase64';

// Authentic CBE Viewfinder Screenshot Icon
const ScreenshotViewfinderIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M 4 8 L 4 5 C 4 4.4 4.4 4 5 4 L 8 4" />
    <path d="M 16 4 L 19 4 C 19.6 4 20 4.4 20 5 L 20 8" />
    <path d="M 20 16 L 20 19 C 20 19.6 19.6 20 19 20 L 16 20" />
    <path d="M 8 20 L 5 20 C 4.4 20 4 19.6 4 19 L 4 16" />
    <circle cx="12" cy="12" r="3.2" strokeWidth="2.2" />
  </svg>
);

interface CbeSuccessScreenProps {
  transaction: Transaction;
  currentLang: Language;
  onClose: () => void;
  onOpenReceiptDetails: () => void;
  logoUrl?: string;
}

export const CbeSuccessScreen: React.FC<CbeSuccessScreenProps> = ({
  transaction,
  currentLang,
  onClose,
  onOpenReceiptDetails,
  logoUrl,
}) => {
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isFlashing, setIsFlashing] = useState<boolean>(false);
  const [isSavingShot, setIsSavingShot] = useState<boolean>(false);
  const receiptCardRef = useRef<HTMLDivElement>(null);

  const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
  const serviceCharge = transaction.fee !== undefined ? Number(transaction.fee) : 1.00;
  const vat = transaction.vat !== undefined ? Number(transaction.vat) : round2(serviceCharge * 0.15);
  const disasterRecovery = round2(serviceCharge * 0.05);
  const rawAmount = Number(transaction.amount) || 2130.00;
  const totalDebited = round2(rawAmount + serviceCharge + vat + disasterRecovery);

  const formatAccountForSlip = (acc?: string, fallback = '0997') => {
    if (!acc) return `ETB-${fallback}`;
    if (acc.startsWith('ETB-')) return acc;
    const digits = acc.replace(/\D/g, '');
    if (digits.length >= 4) {
      return `ETB-${digits.slice(-4)}`;
    }
    return `ETB-${digits || fallback}`;
  };

  const formatSlipDate = (ts?: string) => {
    const d = ts ? new Date(ts) : new Date();
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const month = months[d.getMonth()] || 'Aug';
    const day = String(d.getDate()).padStart(2, '0');
    const year = d.getFullYear();
    let hours = d.getHours();
    const minutes = String(d.getMinutes()).padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12;
    const hourStr = String(hours).padStart(2, '0');
    return `${month} ${day}, ${year} ${hourStr}:${minutes} ${ampm}`;
  };

  const senderDisplayName = toTitleCaseEnglish(transaction.senderName || 'Wajira Yadeta Lidi');
  const senderAccountDisplay = formatAccountForSlip(transaction.senderAccount, '0997');
  const receiverDisplayName = toTitleCaseEnglish(transaction.receiverName || 'Yared Nigusse Teshome');
  const receiverAccountDisplay = formatAccountForSlip(transaction.receiverAccount, '8612');
  const formattedDate = formatSlipDate(transaction.timestamp);
  const formattedAmount = rawAmount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const rawReason = transaction.note || 'MB Transfer';
  const cleanReason = rawReason.replace(/mb transfer/i, 'MB Transfer');
  const refNo = transaction.referenceNumber || 'FT262277V0S0';

  useEffect(() => {
    const qrPayload = JSON.stringify({
      bank: 'Commercial Bank of Ethiopia',
      id: refNo,
      amount: `${rawAmount} ETB`,
      from: `${senderDisplayName} ${senderAccountDisplay}`,
      to: `${receiverDisplayName} ${receiverAccountDisplay}`,
      date: formattedDate,
      reason: cleanReason,
      totalDebited: `ETB${totalDebited.toFixed(2)}`,
      status: 'VERIFIED_SUCCESS_CBE',
    });

    QRCode.toDataURL(qrPayload, {
      width: 320,
      margin: 1,
      color: {
        dark: '#000000',
        light: '#ffffff',
      },
    })
      .then((url) => setQrCodeDataUrl(url))
      .catch((err) => console.error('QR code generation failed', err));
  }, [refNo, senderDisplayName, senderAccountDisplay, receiverDisplayName, receiverAccountDisplay, formattedDate, rawAmount, totalDebited, cleanReason]);

  const buildReceiptPng = async (): Promise<string> => {
    try {
      return await generateCbeReceiptPng({
        referenceNumber: refNo,
        formattedAmount,
        senderName: senderDisplayName,
        senderAccount: senderAccountDisplay,
        receiverName: receiverDisplayName,
        receiverAccount: receiverAccountDisplay,
        formattedDate,
        reason: cleanReason,
        totalDebited: totalDebited.toFixed(2),
        serviceCharge: serviceCharge.toFixed(2),
        vat: vat.toFixed(2),
        disasterRecovery: disasterRecovery.toFixed(2),
        qrCodeDataUrl,
        logoUrl:
          logoUrl && !logoUrl.includes('cbe_white_logo')
            ? logoUrl
            : OFFICIAL_CBE_LOGO_DATA_URL,
      });
    } catch {
      if (receiptCardRef.current) {
        return await captureElementToPng(receiptCardRef.current, '#e3e7ee');
      }
      throw new Error('Could not generate receipt screenshot');
    }
  };

  const handleShare = async () => {
    const text = `ETB ${formattedAmount} has been debited from ${senderDisplayName} ${senderAccountDisplay} for ${receiverDisplayName} ${receiverAccountDisplay} on ${formattedDate} with transaction ID: ${refNo}. Reason: ${cleanReason}\nTotal Amount Debited: ETB${totalDebited.toFixed(2)} with Service Charge of ETB${serviceCharge.toFixed(2)}, VAT (15%) of ETB${vat.toFixed(2)} and Disaster Recovery (5%) of ETB${disasterRecovery.toFixed(2)}.`;
    try {
      if (navigator.share) {
        const pngDataUrl = await buildReceiptPng();
        const res = await fetch(pngDataUrl);
        const blob = await res.blob();
        const file = new File([blob], `CBE_Receipt_${refNo}.png`, { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ title: 'CBE Transaction Summary', text, files: [file] });
          return;
        }
        await navigator.share({ title: 'CBE Transaction Summary', text });
        return;
      }
    } catch {
      // Fallback to clipboard below
    }
    try {
      await navigator.clipboard.writeText(text);
      setToastMessage('Transaction summary copied to clipboard!');
      setTimeout(() => setToastMessage(null), 2500);
    } catch {
      setToastMessage('Ready to share!');
      setTimeout(() => setToastMessage(null), 2500);
    }
  };

  const handleScreenshot = async () => {
    if (isSavingShot) return;
    setIsSavingShot(true);
    setIsFlashing(true);
    setTimeout(() => setIsFlashing(false), 220);

    try {
      const pngDataUrl = await buildReceiptPng();
      triggerPngDownload(pngDataUrl, `CBE_Transaction_${refNo}.png`);
      setToastMessage(
        currentLang === 'am'
          ? 'ስክሪንሾት በተሳካ ሁኔታ ተቀምጧል!'
          : 'Screenshot saved successfully!'
      );
      setTimeout(() => setToastMessage(null), 2800);
    } catch (err) {
      console.error('Screenshot failed:', err);
      setToastMessage('Unable to capture screenshot');
      setTimeout(() => setToastMessage(null), 2500);
    } finally {
      setIsSavingShot(false);
    }
  };

  return (
    <div className="w-full sm:max-w-[390px] min-h-[100dvh] sm:min-h-0 sm:h-[780px] sm:max-h-[92dvh] bg-[#74168b] text-slate-800 flex flex-col justify-between mx-auto relative sm:rounded-[32px] sm:border-[6px] sm:border-slate-900 shadow-2xl overflow-hidden font-sans select-none">
      {/* Camera Shutter Flash Overlay */}
      {isFlashing && (
        <div className="fixed inset-0 z-50 bg-white/95 pointer-events-none animate-out fade-out duration-200" />
      )}

      {/* Top Vibrant CBE Purple Banner */}
      <div className="bg-gradient-to-b from-[#78198e] to-[#6f1386] text-white pt-5 pb-12 px-5 relative shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 flex items-center justify-center shrink-0">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 2L4 5.2V11.2C4 16.2 7.4 20.8 12 22C16.6 20.8 20 16.2 20 11.2V5.2L12 2Z"
                  fill="white"
                />
                <path
                  d="M8.5 11.8L11 14.3L15.5 9.8"
                  stroke="#73168a"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <div>
              <h1 className="text-[16px] font-bold text-white tracking-wide leading-tight font-sans">
                Thank you
              </h1>
              <p className="text-[12px] text-white/95 font-normal leading-tight">
                Success
              </p>
            </div>
          </div>

          <button
            onClick={handleScreenshot}
            disabled={isSavingShot}
            className="w-9 h-9 rounded-xl hover:bg-white/15 text-white flex items-center justify-center transition-all cursor-pointer active:scale-95"
            title="Take Screenshot"
          >
            <ScreenshotViewfinderIcon className="w-5 h-5 text-white stroke-[2.2]" />
          </button>
        </div>
      </div>

      {/* Curved White Sheet with Overlapping Checkmark Badge */}
      <div className="bg-white rounded-t-[28px] -mt-6 px-4 pt-0 pb-4 flex-1 min-h-0 flex flex-col justify-between relative z-10">
        {/* Overlapping Solid Purple Circular Checkmark with White Ring */}
        <div className="flex flex-col items-center text-center -mt-9 mb-2.5 shrink-0 relative z-20">
          <div className="w-[72px] h-[72px] rounded-full bg-[#74168b] border-[5px] border-white flex items-center justify-center text-white shadow-sm">
            <Check className="w-8 h-8 stroke-[3.5]" />
          </div>
          <h2 className="text-[13.5px] font-medium text-zinc-800 tracking-tight font-sans mt-2">
            Transaction Completed Successfully!
          </h2>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] pb-2">

          {/* Transaction Summary Card */}
          <div
            ref={receiptCardRef}
            className="bg-[#f4f5f7] rounded-2xl p-4 border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.06)] space-y-2.5 text-left"
          >
            <div className="text-[11.5px] font-normal text-zinc-500">
              Transaction Summary
            </div>

            <div className="space-y-1.5 text-[12.5px] leading-[1.52] text-zinc-900 font-sans">
              <p>
                <strong className="font-bold text-zinc-950">
                  ETB {formattedAmount}
                </strong>{' '}
                has been debited from{' '}
                <strong className="font-bold text-zinc-950">
                  {senderDisplayName}
                </strong>{' '}
                {senderAccountDisplay} for{' '}
                <strong className="font-bold text-zinc-950">
                  {receiverDisplayName}
                </strong>{' '}
                {receiverAccountDisplay} on{' '}
                <strong className="font-bold text-zinc-950">
                  {formattedDate}
                </strong>{' '}
                with transaction ID:{' '}
                <strong className="font-bold text-zinc-950">
                  {refNo}
                </strong>
                .
              </p>

              <p className="text-[12.5px] text-zinc-900 leading-snug">
                Reason: {cleanReason}
              </p>

              <p className="text-[12px] text-zinc-900 font-normal leading-[1.45]">
                Total Amount Debited: ETB{totalDebited.toFixed(2)} with Service Charge of ETB{serviceCharge.toFixed(2)}, VAT (15%) of ETB{vat.toFixed(2)} and Disaster Recovery (5%) of ETB{disasterRecovery.toFixed(2)}.
              </p>
            </div>

            {/* Centered Framed QR Code + CBE Branding */}
            <div className="flex flex-col items-center justify-center pt-2 space-y-3">
              <div className="bg-white p-2 rounded-xl border-[1.5px] border-zinc-600 inline-flex items-center justify-center shadow-2xs">
                {qrCodeDataUrl ? (
                  <img
                    src={qrCodeDataUrl}
                    alt="CBE Verification QR Code"
                    className="w-32 h-32 object-contain select-none"
                  />
                ) : (
                  <div className="w-32 h-32 bg-slate-100 rounded-md animate-pulse" />
                )}
              </div>

              <div className="flex items-center gap-2.5 pt-0.5 pointer-events-none select-none">
                <div className="w-9 h-9 rounded-full flex items-center justify-center shrink-0">
                  <CbeLogo isDarkBg={false} size="sm" className="w-9 h-9 shrink-0" />
                </div>
                <div>
                  <h4 className="text-[12px] font-bold text-zinc-700 leading-tight">
                    Commercial Bank of Ethiopia
                  </h4>
                  <p className="text-[10.5px] italic text-zinc-600 leading-tight">
                    The bank you can always rely on!
                  </p>
                </div>
              </div>
            </div>
          </div>

          {toastMessage && (
            <div className="mt-2 p-2 bg-slate-900 text-white text-xs font-semibold rounded-xl text-center shadow-lg animate-in fade-in">
              {toastMessage}
            </div>
          )}
        </div>

        <div className="space-y-3 pt-2 shrink-0">
          {/* 3 Action Buttons Row: Receipt, Screenshot, Share */}
          <div className="flex items-center justify-around gap-2 px-1">
            <button
              onClick={onOpenReceiptDetails}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11.5px] font-medium text-slate-700 hover:text-[#4b1a85] hover:bg-slate-200/50 transition-all cursor-pointer"
            >
              <Receipt className="w-4 h-4 text-slate-700 stroke-[2]" />
              <span>Receipt</span>
            </button>

            <button
              onClick={handleScreenshot}
              disabled={isSavingShot}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11.5px] font-medium text-slate-700 hover:text-[#4b1a85] hover:bg-slate-200/50 transition-all cursor-pointer"
            >
              <ScreenshotViewfinderIcon className="w-4 h-4 text-slate-700" />
              <span>Screenshot</span>
            </button>

            <button
              onClick={handleShare}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11.5px] font-medium text-slate-700 hover:text-[#4b1a85] hover:bg-slate-200/50 transition-all cursor-pointer"
            >
              <Share2 className="w-4 h-4 text-slate-700 stroke-[2]" />
              <span>Share</span>
            </button>
          </div>

          {/* Wide Capsule Pill Close Button */}
          <button
            onClick={onClose}
            className="w-full py-2.5 px-6 rounded-full bg-[#d4d7de] hover:bg-[#c8ccd4] active:scale-[0.99] text-[#3e1772] font-medium text-[13px] transition-all cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
