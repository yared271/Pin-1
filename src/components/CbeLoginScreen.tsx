import React, { useState } from 'react';
import {
  Lock,
  Fingerprint,
  Loader2,
  Info,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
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
  logoUrl,
}) => {
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [showLangModal, setShowLangModal] = useState(false);

  const savedPassphrase =
    typeof window !== 'undefined' ? localStorage.getItem('cbe_login_passphrase') || '' : '';

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isProcessing) return;
    setErrorMsg('');
    setInfoMessage('');

    if (!pin) {
      setErrorMsg(
        currentLang === 'am'
          ? 'እባክዎ ፒን (PIN) ያስገቡ'
          : 'Please enter your PIN to login'
      );
      return;
    }

    setIsProcessing(true);
    try {
      const res = await onLoginWithPin(pin);
      setIsProcessing(false);
      if (!res.success) {
        setErrorMsg(
          res.error ||
            (currentLang === 'am'
              ? 'የተሳሳተ የይለፍ ፒን አስገብተዋል፣ እባክዎ ደግመው ይሞክሩ'
              : 'Invalid PIN entered. Please try again.')
        );
      }
    } catch {
      setIsProcessing(false);
      setErrorMsg(
        currentLang === 'am'
          ? 'የኔትወርክ ግንኙነት ችግር፣ እባክዎ ደግመው ይሞክሩ'
          : 'Network connection error. Please try again.'
      );
    }
  };

  const handleBiometricsClick = () => {
    setErrorMsg('');
    setInfoMessage(
      currentLang === 'am'
        ? 'የጣት አሻራ (Fingerprint) መግቢያ ለጊዜው ጠፍቷል። እባክዎ ፒን (PIN) ተጠቅመው ይግቡ።'
        : 'Fingerprint login is turned OFF for now. Please sign in with your PIN.'
    );
  };

  return (
    <div className="w-full h-[100dvh] sm:max-w-[390px] sm:h-[844px] sm:max-h-[95dvh] bg-white text-slate-800 flex flex-col justify-between mx-auto relative sm:rounded-[32px] sm:border-[6px] sm:border-slate-900 shadow-2xl overflow-hidden font-sans select-none">
      {/* Top Header matching classic CBE Login & Register style */}
      <div className="p-4 pt-5 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <CbeLogo customUrl={logoUrl} size="sm" className="w-8 h-8" />
          <span className="text-xs font-bold text-[#c59b27] uppercase tracking-wider font-serif">
            {currentLang === 'am' ? 'የኢትዮጵያ ንግድ ባንክ' : 'Commercial Bank of Ethiopia'}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setShowLangModal(true)}
          className="px-3 py-1 rounded-full bg-white shadow-sm border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
        >
          {currentLang === 'am' ? 'አማርኛ' : 'English'}
        </button>
      </div>

      {/* Main Classic Login Body */}
      <form
        onSubmit={handleLogin}
        className="px-6 py-4 flex-1 min-h-0 flex flex-col justify-center space-y-5 overflow-y-auto"
      >
        {/* Center Identity */}
        <div className="text-center space-y-2">
          <div className="flex justify-center mb-2">
            <CbeLogo
              customUrl={logoUrl}
              isDarkBg={false}
              size="xl"
              className="w-24 h-24"
            />
          </div>
          <h1 className="text-xl font-black text-slate-900 tracking-tight">
            {currentLang === 'am' ? 'እንኳን በደህና መጡ' : 'Welcome Back'}
          </h1>
          <p className="text-xs text-slate-500 font-medium">
            {savedPassphrase ||
              (currentLang === 'am'
                ? 'ሁሌም የሚተማመኑበት ባንክ!'
                : 'The bank you can always rely on!')}
          </p>
        </div>

        {errorMsg && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-semibold text-center">
            {errorMsg}
          </div>
        )}

        {infoMessage && (
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 font-medium flex items-center gap-2 text-left">
            <Info className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{infoMessage}</span>
          </div>
        )}

        {/* PIN Input */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-600 block">
            {currentLang === 'am' ? 'የይለፍ ፒን (PIN)' : 'Security PIN'}
          </label>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#c59b27]" />
            <input
              type={showPin ? 'text' : 'password'}
              inputMode="numeric"
              maxLength={6}
              value={pin}
              disabled={isProcessing}
              onChange={(e) => {
                setPin(e.target.value.replace(/\D/g, ''));
                if (errorMsg) setErrorMsg('');
                if (infoMessage) setInfoMessage('');
              }}
              placeholder={currentLang === 'am' ? 'ፒን ያስገቡ' : 'Enter your PIN'}
              className="w-full pl-10 pr-10 py-3 bg-white border border-slate-200 rounded-xl text-slate-800 font-mono font-bold text-base tracking-[0.25em] focus:border-[#c59b27] outline-none shadow-sm"
              autoComplete="off"
            />
            <button
              type="button"
              onClick={() => setShowPin((prev) => !prev)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#461a84] cursor-pointer"
              title={showPin ? 'Hide PIN' : 'Show PIN'}
            >
              {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Submit & Disabled Fingerprint Row */}
        <div className="space-y-3 pt-1">
          <button
            type="submit"
            disabled={isProcessing}
            className="w-full py-3.5 px-6 rounded-2xl bg-[#c59b27] hover:bg-[#b0891e] active:scale-[0.98] disabled:opacity-70 text-white font-bold text-sm shadow-md shadow-[#c59b27]/25 flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{currentLang === 'am' ? 'በማረጋገጥ ላይ...' : 'Authenticating...'}</span>
              </>
            ) : (
              <>
                <span>{currentLang === 'am' ? 'ግባ' : 'Login'}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleBiometricsClick}
            className="w-full py-2.5 px-4 rounded-xl bg-slate-50 border border-slate-200/80 text-slate-400 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer hover:bg-slate-100 transition-colors"
          >
            <Fingerprint className="w-4 h-4 opacity-70" />
            <span>
              {currentLang === 'am'
                ? 'የጣት አሻራ (ለጊዜው ጠፍቷል)'
                : 'Fingerprint Login (Off for now)'}
            </span>
          </button>
        </div>
      </form>

      {/* Footer */}
      <div className="pb-5 px-6 text-center space-y-1 shrink-0">
        <div className="flex items-center justify-center gap-1.5 text-[11px] font-semibold text-emerald-700">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>
            {currentLang === 'am'
              ? 'ደህንነቱ የተጠበቀ የሞባይል ባንኪንግ'
              : 'Secured CBE Mobile Banking'}
          </span>
        </div>
        <p className="text-[11px] text-slate-400">
          © Commercial Bank of Ethiopia
        </p>
      </div>

      {/* Language Selector Modal */}
      <LanguageModal
        isOpen={showLangModal}
        currentLang={currentLang}
        onSelectLang={(lang) => {
          if (onSelectLang) {
            onSelectLang(lang);
          } else if (lang !== currentLang) {
            onToggleLang();
          }
          setShowLangModal(false);
        }}
        onClose={() => setShowLangModal(false)}
      />
    </div>
  );
};
