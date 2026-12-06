import React, { useState, useEffect } from 'react';
import { X, Delete, Check } from 'lucide-react';
import { Language } from '../types/banking';
import { CbeLoadingOverlay } from './CbeLoadingOverlay';

export interface PaymentConfirmDetails {
  fromName: string;
  fromAccountMasked: string;
  toName: string;
  toAccountMasked: string;
  amount: number;
  fee?: number;
  vat?: number;
  remark?: string;
}

interface CbePaymentConfirmFlowProps {
  step: 'closed' | 'confirm' | 'pin';
  details: PaymentConfirmDetails;
  expectedPin: string;
  currentLang: Language;
  onCancel: () => void;
  onContinueToPin: () => void;
  onPinVerified: () => void;
}

export const CbePaymentConfirmFlow: React.FC<CbePaymentConfirmFlowProps> = ({
  step,
  details,
  expectedPin,
  currentLang,
  onCancel,
  onContinueToPin,
  onPinVerified,
}) => {
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    if (step === 'pin') {
      setPinInput('');
      setPinError('');
      setVerifying(false);
    }
  }, [step]);

  if (step === 'closed') return null;

  const formattedTotal = details.amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const handleDigit = (digit: string) => {
    if (verifying) return;
    if (pinInput.length >= 6) return;
    setPinError('');
    setPinInput((prev) => prev + digit);
  };

  const handleBackspace = () => {
    if (verifying) return;
    setPinError('');
    setPinInput((prev) => prev.slice(0, -1));
  };

  const handleSubmitPin = () => {
    if (verifying) return;
    const cleanExpected = (expectedPin || '1234').trim();

    if (pinInput.length < 4) {
      setPinError(
        currentLang === 'am' ? 'እባክዎ ፒንዎን ያስገቡ' : 'Please enter your PIN'
      );
      return;
    }

    if (pinInput !== cleanExpected) {
      setPinError(
        currentLang === 'am'
          ? 'የተሳሳተ ፒን! እባክዎ ደግመው ይሞክሩ'
          : 'Incorrect PIN. Please try again.'
      );
      setPinInput('');
      return;
    }

    setVerifying(false);
    onPinVerified();
  };

  return (
    <div
      className="absolute inset-0 z-50 bg-black/50 backdrop-blur-[1px] flex items-end justify-center animate-in fade-in duration-150 select-none"
      onClick={onCancel}
    >
      <CbeLoadingOverlay visible={verifying} />
      {step === 'confirm' && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full bg-white rounded-t-[28px] px-6 pt-3 pb-6 shadow-2xl animate-in slide-in-from-bottom duration-200"
        >
          {/* Top Drag Handle */}
          <div className="w-10 h-1 bg-slate-300 rounded-full mx-auto mb-4" />

          {/* Title */}
          <h3 className="text-center text-[15px] font-bold text-[#3b1b72] mb-4">
            {currentLang === 'am' ? 'እባክዎ ያረጋግጡ' : 'Please Confirm'}
          </h3>

          {/* Summary Rows matching Photo 3 */}
          <div className="divide-y divide-slate-100">
            {/* From */}
            <div className="flex items-start justify-between py-3 gap-4">
              <span className="text-xs text-slate-400 font-medium shrink-0">
                {currentLang === 'am' ? 'ከ' : 'From'}
              </span>
              <div className="text-right min-w-0">
                <div className="text-[13px] font-bold text-slate-800 truncate">
                  {details.fromName}
                </div>
                <div className="text-xs font-mono text-slate-500 mt-0.5">
                  {details.fromAccountMasked}
                </div>
              </div>
            </div>

            {/* To */}
            <div className="flex items-start justify-between py-3 gap-4">
              <span className="text-xs text-slate-400 font-medium shrink-0">
                {currentLang === 'am' ? 'ወደ' : 'To'}
              </span>
              <div className="text-right min-w-0">
                <div className="text-[13px] font-bold text-slate-800 truncate">
                  {details.toName}
                </div>
                <div className="text-xs font-mono text-slate-500 mt-0.5">
                  {details.toAccountMasked}
                </div>
              </div>
            </div>

            {/* Total Amount */}
            <div className="flex items-center justify-between py-4 gap-4">
              <span className="text-xs font-bold text-slate-800">
                {currentLang === 'am' ? 'ጠቅላላ መጠን' : 'Total Amount'}
              </span>
              <div className="flex items-baseline gap-1 text-[#3b1b72]">
                <span className="text-[22px] font-extrabold tabular-nums tracking-tight">
                  {formattedTotal}
                </span>
                <span className="text-xs font-bold">ETB</span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-3 pt-3">
            <button
              type="button"
              onClick={onCancel}
              className="py-3.5 rounded-xl bg-[#eef0f4] hover:bg-slate-200 active:scale-[0.98] text-[#3b1b72] text-sm font-semibold transition-all cursor-pointer"
            >
              {currentLang === 'am' ? 'ሰርዝ' : 'Cancel'}
            </button>
            <button
              type="button"
              onClick={onContinueToPin}
              className="py-3.5 rounded-xl bg-[#381a73] hover:bg-[#492392] active:scale-[0.98] text-white text-sm font-semibold shadow-sm transition-all cursor-pointer"
            >
              {currentLang === 'am' ? 'ቀጥል' : 'Continue'}
            </button>
          </div>
        </div>
      )}

      {step === 'pin' && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full sm:max-w-[390px] bg-white rounded-t-[28px] px-5 pt-3 pb-5 shadow-2xl animate-in slide-in-from-bottom duration-200 relative"
        >
          {/* Top Bar: Drag Handle + Red Close X Button */}
          <div className="relative flex items-center justify-center mb-2">
            <div className="w-10 h-1 bg-slate-300 rounded-full" />
            <button
              type="button"
              onClick={onCancel}
              className="absolute right-0 top-0 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-rose-500 flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4 stroke-[2.5]" />
            </button>
          </div>

          {/* Title */}
          <h3 className="text-center text-[15px] font-semibold text-[#3b1b72] mt-2 mb-5">
            {currentLang === 'am'
              ? 'ለማረጋገጥ ፒንዎን ያስገቡ'
              : 'Enter your PIN to confirm'}
          </h3>

          {/* 6 PIN Circles matching Photo 2 */}
          <div className="flex items-center justify-center gap-3.5 mb-3">
            {[0, 1, 2, 3, 4, 5].map((idx) => {
              const filled = idx < pinInput.length;
              return (
                <div
                  key={idx}
                  className={`w-4 h-4 rounded-full border-[1.5px] transition-all ${
                    filled
                      ? 'bg-[#381a73] border-[#381a73] scale-110'
                      : 'border-slate-300 bg-white'
                  }`}
                />
              );
            })}
          </div>

          {/* PIN Error */}
          <div className="min-h-[20px] text-center mb-1">
            {pinError ? (
              <span className="text-xs font-semibold text-rose-500">
                {pinError}
              </span>
            ) : null}
          </div>

          {/* Centered Cancel Link */}
          <div className="text-center mb-4">
            <button
              type="button"
              onClick={onCancel}
              disabled={verifying}
              className="text-xs font-medium text-slate-500 hover:text-slate-800 py-1 px-4 cursor-pointer"
            >
              {currentLang === 'am' ? 'ሰርዝ' : 'Cancel'}
            </button>
          </div>

          {/* 3x4 Numeric Keypad matching Photo 2 */}
          <div className="grid grid-cols-3 gap-2.5">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                disabled={verifying}
                onClick={() => handleDigit(digit)}
                className="h-12 rounded-xl bg-[#f3f4f6] hover:bg-slate-200 active:scale-[0.97] text-[17px] font-semibold text-slate-800 flex items-center justify-center transition-all cursor-pointer"
              >
                {digit}
              </button>
            ))}

            {/* Backspace */}
            <button
              type="button"
              disabled={verifying}
              onClick={handleBackspace}
              className="h-12 rounded-xl bg-[#f3f4f6] hover:bg-slate-200 active:scale-[0.97] text-rose-500 flex items-center justify-center transition-all cursor-pointer"
              aria-label="Backspace"
            >
              <Delete className="w-5 h-5 stroke-[2]" />
            </button>

            {/* Zero */}
            <button
              type="button"
              disabled={verifying}
              onClick={() => handleDigit('0')}
              className="h-12 rounded-xl bg-[#f3f4f6] hover:bg-slate-200 active:scale-[0.97] text-[17px] font-semibold text-slate-800 flex items-center justify-center transition-all cursor-pointer"
            >
              0
            </button>

            {/* Submit Checkmark */}
            <button
              type="button"
              disabled={verifying}
              onClick={handleSubmitPin}
              className={`h-12 rounded-xl flex items-center justify-center transition-all cursor-pointer active:scale-[0.97] ${
                pinInput.length >= 4
                  ? 'bg-[#381a73] text-white shadow-sm hover:bg-[#492392]'
                  : 'bg-[#f3f4f6] text-slate-400 hover:bg-slate-200'
              }`}
              aria-label="Confirm PIN"
            >
              <Check className="w-5 h-5 stroke-[2.5]" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
