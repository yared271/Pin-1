import React, { useState } from 'react';
import {
  Globe,
  Lock,
  Fingerprint,
  Loader2,
  Info,
  Eye,
  EyeOff,
  X,
  ChevronDown,
  ChevronUp,
  Delete,
} from 'lucide-react';
import { CbeLogo } from './CbeLogo';
import { Language } from '../types/banking';
import { LanguageModal } from './LanguageModal';

interface CbeLoginScreenProps {
  currentLang: Language;
  onToggleLang: () => void;
  onSelectLang?: (lang: Language) => void;
  onLoginSuccess?: () => void;
  onLoginWithPin: (pin: string) => Promise<{ success: boolean; error?: string }>;
  logoUrl?: string;
}

export const CbeLoginScreen: React.FC<CbeLoginScreenProps> = ({
  currentLang,
  onToggleLang,
  onSelectLang,
  onLoginWithPin,
}) => {
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [showKeypad, setShowKeypad] = useState(true);
  const [errorToast, setErrorToast] = useState<{ title: string; message: string } | null>(null);
  const [fieldError, setFieldError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [showLangModal, setShowLangModal] = useState(false);

  const handleLogin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isProcessing) return;
    setErrorToast(null);
    setFieldError('');
    setInfoMessage('');

    if (!pin) {
      setFieldError(
        currentLang === 'am' ? 'ይህ መስክ ያስፈልጋል' : 'This field is required'
      );
      setErrorToast({
        title: currentLang === 'am' ? 'ስህተት' : 'Error',
        message: currentLang === 'am' ? 'እባክዎ ፒን (PIN) ያስገቡ' : 'PIN is required.',
      });
      return;
    }

    setIsProcessing(true);

    try {
      const res = await onLoginWithPin(pin);
      setIsProcessing(false);
      if (!res.success) {
        setFieldError(currentLang === 'am' ? 'የተሳሳተ ፒን' : 'Invalid PIN');
        setErrorToast({
          title: currentLang === 'am' ? 'ስህተት' : 'Error',
          message: currentLang === 'am' ? 'የተሳሳተ የይለፍ ፒን አስገብተዋል' : 'Invalid PIN entered.',
        });
      }
    } catch {
      setIsProcessing(false);
      setErrorToast({
        title: currentLang === 'am' ? 'ስህተት' : 'Error',
        message: currentLang === 'am' ? 'የኔትወርክ ግንኙነት ችግር' : 'Network connection error.',
      });
    }
  };

  const handleDigitPress = (digit: string) => {
    if (isProcessing) return;
    setFieldError('');
    setErrorToast(null);
    setPin((prev) => (prev.length < 6 ? prev + digit : prev));
  };

  const handleBackspace = () => {
    if (isProcessing) return;
    setFieldError('');
    setErrorToast(null);
    setPin((prev) => prev.slice(0, -1));
  };

  const handleBiometricsClick = () => {
    setErrorToast(null);
    setInfoMessage(
      currentLang === 'am'
        ? 'ባዮሜትሪክ (የጣት አሻራ) ለጊዜው ተሰናክሏል። እባክዎ ፒን (PIN) ተጠቅመው ይግቡ።'
        : 'Biometrics is currently disabled. Please login using your PIN.'
    );
  };

  return (
    <div className="w-full h-[100dvh] sm:max-w-[390px] sm:h-[844px] sm:max-h-[95dvh] bg-[#f7f5f8] text-slate-800 flex flex-col justify-between mx-auto relative sm:rounded-[32px] sm:border-[6px] sm:border-slate-900 shadow-2xl overflow-hidden font-sans select-none">
      {/* Top-Right Language Selector (matching reference photo) */}
      <div className="flex items-center justify-end px-5 pt-4 pb-1 shrink-0">
        <button
          type="button"
          onClick={() => setShowLangModal(true)}
          className="flex items-center gap-1 px-2 py-1 rounded-full text-[11.5px] font-bold text-[#6e1b85] hover:bg-[#6e1b85]/8 transition-colors cursor-pointer"
        >
          <Globe className="w-3.5 h-3.5 text-[#6e1b85]" />
          <span>{currentLang === 'am' ? 'AM' : 'EN'}</span>
        </button>
      </div>

      {/* Main Content */}
      <form
        onSubmit={handleLogin}
        className="flex-1 min-h-0 flex flex-col justify-between w-full"
      >
        {/* Center Identity + PIN + Gold Login Pill */}
        <div className="flex flex-col items-center text-center w-full max-w-[330px] mx-auto px-4 pt-4 my-auto">
          {/* Circular Logo Container */}
          <div className="w-24 h-24 rounded-full bg-[#efecef] border border-slate-200/70 flex items-center justify-center shadow-[0_2px_12px_rgba(0,0,0,0.03)] pointer-events-none select-none overflow-hidden">
            <CbeLogo
              isDarkBg={false}
              size="lg"
              className="w-20 h-20 object-contain"
            />
          </div>

          {/* Bank Title & Welcome */}
          <h1 className="mt-4 text-[15.5px] font-medium text-slate-800 tracking-tight leading-snug">
            {currentLang === 'am' ? 'የኢትዮጵያ ንግድ ባንክ' : 'Commercial Bank of Ethiopia'}
          </h1>
          <p className="mt-2.5 text-[13.5px] text-slate-600 font-normal">
            {currentLang === 'am' ? 'እንኳን ደህና መጡ' : 'Welcome'}
          </p>

          {infoMessage && (
            <div className="w-full mt-3 p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 font-medium flex items-center gap-2 text-left">
              <Info className="w-4 h-4 text-amber-600 shrink-0" />
              <span>{infoMessage}</span>
            </div>
          )}

          {/* PIN Input Field */}
          <div className="w-full text-left mt-5">
            <div
              className={`relative flex items-center rounded-[14px] border px-3.5 py-3 transition-all ${
                fieldError
                  ? 'border-[#d93025]'
                  : 'border-slate-500/75 focus-within:border-[#6e1b85]'
              } bg-transparent`}
            >
              <Lock className="w-4 h-4 text-[#6e1b85] shrink-0 mr-2.5 stroke-[2]" />
              <input
                type={showPin ? 'text' : 'password'}
                inputMode="numeric"
                maxLength={6}
                value={pin}
                disabled={isProcessing}
                onChange={(e) => {
                  setPin(e.target.value.replace(/\D/g, ''));
                  if (fieldError) setFieldError('');
                  if (errorToast) setErrorToast(null);
                }}
                placeholder="PIN"
                style={{
                  color: '#1e293b',
                  WebkitTextFillColor: '#1e293b',
                }}
                className="w-full bg-transparent text-slate-800 placeholder:text-slate-400 placeholder:font-normal text-sm font-semibold outline-none tracking-widest font-sans"
                autoComplete="off"
              />
              <button
                type="button"
                onClick={() => setShowPin(!showPin)}
                className="text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer transition-colors"
                title={showPin ? 'Hide PIN' : 'Show PIN'}
              >
                {showPin ? <EyeOff className="w-4 h-4 text-[#6e1b85]" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {fieldError && (
              <p className="text-[11px] text-[#d93025] font-normal pl-1 mt-1">
                {fieldError}
              </p>
            )}
          </div>

          {/* Gold Capsule Login Button */}
          <button
            type="submit"
            disabled={isProcessing}
            className="w-full mt-5 py-3.5 px-6 rounded-full bg-[#b98b3a] hover:bg-[#a67b30] active:scale-[0.985] text-white font-semibold text-[14px] shadow-sm flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-80"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{currentLang === 'am' ? 'በማረጋገጥ ላይ...' : 'Authenticating...'}</span>
              </>
            ) : (
              <span>{currentLang === 'am' ? 'ግባ' : 'Login'}</span>
            )}
          </button>
        </div>

        {/* Bottom Numeric Keypad matching reference photo */}
        <div className="w-full pt-2 pb-3 px-3 shrink-0">
          <div className="flex justify-center pb-1">
            <button
              type="button"
              onClick={() => setShowKeypad((prev) => !prev)}
              className="p-1 text-slate-500 hover:text-slate-700 cursor-pointer transition-colors"
              aria-label={showKeypad ? 'Hide keypad' : 'Show keypad'}
            >
              {showKeypad ? (
                <ChevronDown className="w-4 h-4" />
              ) : (
                <ChevronUp className="w-4 h-4" />
              )}
            </button>
          </div>

          {showKeypad && (
            <div className="grid grid-cols-3 gap-2">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => handleDigitPress(digit)}
                  className="h-12 rounded-xl bg-[#edeaef] hover:bg-[#e4e0e7] active:bg-[#d8d3dc] active:scale-[0.97] text-[18px] font-medium text-slate-800 flex items-center justify-center transition-all cursor-pointer"
                >
                  {digit}
                </button>
              ))}

              <button
                type="button"
                onClick={handleBiometricsClick}
                className="h-12 rounded-xl bg-[#edeaef]/45 hover:bg-[#e4e0e7]/70 active:scale-[0.97] text-slate-400 flex items-center justify-center transition-all cursor-pointer"
                title={currentLang === 'am' ? 'ባዮሜትሪክ ለጊዜው ጠፍቷል (Off)' : 'Biometrics Off'}
              >
                <Fingerprint className="w-5 h-5 opacity-60" />
              </button>

              <button
                type="button"
                onClick={() => handleDigitPress('0')}
                className="h-12 rounded-xl bg-[#edeaef] hover:bg-[#e4e0e7] active:bg-[#d8d3dc] active:scale-[0.97] text-[18px] font-medium text-slate-800 flex items-center justify-center transition-all cursor-pointer"
              >
                0
              </button>

              <button
                type="button"
                onClick={handleBackspace}
                className="h-12 rounded-xl bg-[#edeaef] hover:bg-[#e4e0e7] active:bg-[#d8d3dc] active:scale-[0.97] text-slate-700 flex items-center justify-center transition-all cursor-pointer"
                title="Delete"
              >
                <Delete className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>
      </form>

      {/* Red Error Floating Toast overlapping bottom keypad */}
      {errorToast && (
        <div className="absolute bottom-5 left-4 right-4 z-50 animate-in slide-in-from-bottom-5 duration-200">
          <div className="bg-[#da3826] text-white rounded-2xl px-4 py-3 shadow-2xl flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-6 h-6 rounded-full bg-white flex items-center justify-center shrink-0">
                <span className="text-[#da3826] font-black text-xs leading-none">!</span>
              </div>
              <div className="text-left leading-tight">
                <h4 className="font-bold text-white text-[13px]">
                  {errorToast.title}
                </h4>
                <p className="text-[11.5px] text-white/95 font-normal mt-0.5">
                  {errorToast.message}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setErrorToast(null)}
              className="text-white/85 hover:text-white p-1 cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Language Selection Modal */}
      <LanguageModal
        isOpen={showLangModal}
        currentLang={currentLang}
        onSelectLang={(lang: Language) => {
          if (onSelectLang) onSelectLang(lang);
          else if (lang !== currentLang) onToggleLang();
          setShowLangModal(false);
        }}
        onClose={() => setShowLangModal(false)}
      />
    </div>
  );
};
