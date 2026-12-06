import React, { useRef, useState } from 'react';
import { ArrowLeft, MoreVertical, User, RefreshCw, Camera } from 'lucide-react';
import { CbeAccount, Language, Transaction } from '../types/banking';
import { formatCbeSmsMessage } from '../utils/cbeSmsFormatter';
import { captureElementToPng, triggerPngDownload } from '../utils/screenshotHelper';

interface CbeSmsModalProps {
  isOpen: boolean;
  onClose: () => void;
  userName: string;
  account: CbeAccount;
  transactions: Transaction[];
  currentLang: Language;
  onOpenReceipt?: (tx: Transaction) => void;
}

export const CbeSmsModal: React.FC<CbeSmsModalProps> = ({
  isOpen,
  onClose,
  userName,
  account,
  transactions,
  onOpenReceipt,
}) => {
  const smsShellRef = useRef<HTMLDivElement>(null);
  const [isSavingShot, setIsSavingShot] = useState(false);
  const [isFlashing, setIsFlashing] = useState(false);
  const [shotToast, setShotToast] = useState('');

  if (!isOpen) return null;

  // Show up to 5 most recent transactions ordered oldest -> newest like a real SMS thread
  const recentTxs = [...transactions].slice(0, 5).reverse();
  const latestTx = recentTxs[recentTxs.length - 1];
  const latestFormatted = latestTx
    ? formatCbeSmsMessage(latestTx, userName, account.accountNumber, account.balance)
    : null;

  const handleSaveSmsScreenshot = async () => {
    if (isSavingShot || !smsShellRef.current) return;
    setIsSavingShot(true);
    setIsFlashing(true);
    setTimeout(() => setIsFlashing(false), 200);
    try {
      const pngDataUrl = await captureElementToPng(smsShellRef.current, '#16130b');
      const refTag = latestTx?.referenceNumber || 'CBE_SMS';
      triggerPngDownload(pngDataUrl, `CBE_SMS_${refTag}.png`);
      setShotToast('SMS screenshot saved!');
      setTimeout(() => setShotToast(''), 2500);
    } catch (err) {
      console.error('SMS screenshot error:', err);
      setShotToast('Unable to capture screenshot');
      setTimeout(() => setShotToast(''), 2500);
    } finally {
      setIsSavingShot(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-0 sm:p-4 animate-in fade-in duration-150">
      {isFlashing && (
        <div className="fixed inset-0 z-[60] bg-white/90 pointer-events-none" />
      )}
      <div
        ref={smsShellRef}
        className="w-full sm:max-w-[390px] h-[100dvh] sm:h-[780px] sm:max-h-[92dvh] bg-[#16130b] text-[#e7e1cf] flex flex-col mx-auto relative sm:rounded-[32px] sm:border-[6px] sm:border-slate-900 shadow-2xl overflow-hidden font-sans select-text"
      >
        {/* Top Android Messages Bar matching reference screenshot */}
        <div className="bg-[#1b180e] px-3.5 py-3 flex items-center justify-between border-b border-white/5 shrink-0">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-full text-[#e7e1cf] hover:bg-white/10 transition-colors cursor-pointer"
              aria-label="Back"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-[#b465f0] flex items-center justify-center text-[#1b180e] shrink-0">
                <User className="w-5 h-5 fill-[#1b180e]/85 stroke-[#1b180e]" />
              </div>
              <span className="text-[17px] font-medium text-[#f5efe0] tracking-tight">
                CBE
              </span>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleSaveSmsScreenshot}
              disabled={isSavingShot}
              className="p-1.5 rounded-full text-[#e7e1cf]/85 hover:bg-white/10 transition-colors cursor-pointer disabled:opacity-50"
              aria-label="Take Screenshot"
              title="Save Screenshot (PNG)"
            >
              <Camera className="w-4.5 h-4.5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-full text-[#e7e1cf]/80 hover:bg-white/10 cursor-pointer relative"
              aria-label="More options"
            >
              <MoreVertical className="w-5 h-5" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-400" />
            </button>
          </div>
        </div>

        {shotToast && (
          <div className="mx-3.5 mt-2 px-3 py-1.5 bg-[#282419] border border-[#c5ad69]/40 text-[#f5efe0] text-xs font-semibold rounded-xl text-center">
            {shotToast}
          </div>
        )}

        {/* SMS Thread Body */}
        <div className="flex-1 min-h-0 overflow-y-auto px-3.5 py-4 space-y-4">
          {/* Promo / previous CBE message at top matching screenshot */}
          <div className="max-w-[88%] space-y-1">
            <div className="bg-[#282419] rounded-2xl rounded-tl-md px-4 py-3 text-[13.5px] leading-[1.45] text-[#ede7d5]">
              <p>
                የኢትዮጵያ ንግድ ባንክ፣ ሁሌም የሚተማመኑበት ባንክ!
              </p>
              <span className="underline text-[#ede7d5] break-all text-[13px] block mt-0.5">
                https://combanketh.et/holidays
              </span>
            </div>
            <div className="bg-[#232016] rounded-2xl px-4 py-4 flex flex-col items-center justify-center gap-1.5 text-center border border-white/5">
              <RefreshCw className="w-4 h-4 text-[#d5cfb8]" />
              <span className="text-[12.5px] text-[#e2dcc8] font-medium">
                Tap to load preview
              </span>
            </div>
          </div>

          {/* Older transaction SMS bubbles (if any) */}
          {recentTxs.slice(0, -1).map((tx) => {
            const formatted = formatCbeSmsMessage(
              tx,
              userName,
              account.accountNumber,
              account.balance
            );
            return (
              <div key={tx.id} className="max-w-[90%] space-y-1">
                <div className="bg-[#282419] rounded-2xl rounded-tl-md px-4 py-3 text-[13.5px] leading-[1.45] text-[#ede7d5]">
                  <p>{formatted.bodyText}</p>
                  <p className="mt-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (onOpenReceipt) {
                          onClose();
                          onOpenReceipt(tx);
                        }
                      }}
                      className="underline text-[#ede7d5] hover:text-amber-300 text-left break-all cursor-pointer"
                    >
                      {formatted.receiptUrl}
                    </button>{' '}
                    for feedback:
                    <br />
                    <span className="underline text-[#ede7d5] break-all">
                      {formatted.feedbackUrl}
                    </span>
                  </p>
                </div>
              </div>
            );
          })}

          {/* Unread divider directly above latest message */}
          <div className="space-y-1.5 pt-1">
            <div className="flex items-center gap-2">
              <div className="flex-1 h-px bg-[#6e5f36]" />
              <span className="text-[11px] font-medium text-[#c5ad69]">
                Unread
              </span>
              <div className="flex-1 h-px bg-[#6e5f36]" />
            </div>
            <div className="text-center text-[11px] text-[#afa995]">
              {latestFormatted?.timeLabel || '11:51 AM'}
            </div>
          </div>

          {/* Latest Transaction SMS Bubble */}
          {latestTx && latestFormatted ? (
            <div key={latestTx.id} className="max-w-[90%] space-y-1">
              <div className="bg-[#282419] rounded-2xl rounded-tl-md px-4 py-3.5 text-[14px] leading-[1.45] text-[#f3eee0] shadow-sm">
                <p>{latestFormatted.bodyText}</p>
                <p className="mt-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (onOpenReceipt) {
                        onClose();
                        onOpenReceipt(latestTx);
                      }
                    }}
                    className="underline text-[#f3eee0] hover:text-amber-300 text-left break-all cursor-pointer"
                  >
                    {latestFormatted.receiptUrl}
                  </button>{' '}
                  for feedback:
                  <br />
                  <span className="underline text-[#f3eee0] break-all">
                    {latestFormatted.feedbackUrl}
                  </span>
                </p>
              </div>

              <div className="pl-1 text-[11px] font-medium text-[#5fc0d8] flex items-center gap-1">
                <span>•</span>
                <span>1: Ethio telecom</span>
              </div>
            </div>
          ) : (
            <div className="max-w-[90%] space-y-1">
              <div className="bg-[#282419] rounded-2xl rounded-tl-md px-4 py-3.5 text-[14px] leading-[1.45] text-[#f3eee0]">
                <p>
                  Dear {userName} Your current balance is ETB
                  {account.balance.toLocaleString('en-US', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                  . Thanks for Banking with CBE.
                </p>
              </div>
              <div className="pl-1 text-[11px] font-medium text-[#5fc0d8] flex items-center gap-1">
                <span>•</span>
                <span>1: Ethio telecom</span>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Carrier Non-Reply Bar matching screenshot */}
        <div className="p-3 bg-[#16130b] shrink-0">
          <div className="bg-[#242117] rounded-2xl px-4 py-3 text-center text-[12.5px] text-[#c7c1ae] leading-snug">
            Sender can&apos;t accept replies. Contact them directly.{' '}
            <span className="underline text-[#e6d598]">Learn more</span>
          </div>
        </div>
      </div>
    </div>
  );
};
