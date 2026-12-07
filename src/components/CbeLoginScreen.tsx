import React, { useState } from 'react';
import {
  Bell,
  ChevronDown,
  LayoutGrid,
  Lock,
  Fingerprint,
  Loader2,
  Info,
  Eye,
  EyeOff,
  ArrowRight,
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
        : 'Biometrics is turned OFF for now. Please login using your PIN.'
    );
  };

  const handleBellClick = () => {
    setErrorMsg('');
    setInfoMessage(
      currentLang === 'am'
        ? 'የንግድ ባንክ ማሳወቂያዎች ንቁ ናቸው። ለመቀጠል ፒንዎን ያስገቡ።'
        : 'CBE notifications are active. Enter your PIN to view recent activity.'
    );
  };

  const handleGridClick = () => {
    setErrorMsg('');
    setInfoMessage(
      currentLang === 'am'
        ? 'የኢትዮጵያ ንግድ ባንክ ሞባይል ባንኪንግ (Version 1.0)'
        : 'Commercial Bank of Ethiopia Mobile Banking (v1.0)'
    );
  };

  return (
    <div className="w-full h-[100dvh] sm:max-w-[390px] sm:h-[844px] sm:max-h-[95dvh] bg-white text-slate-800 flex flex-col justify-between mx-auto relative sm:rounded-[32px] sm:border-[6px] sm:border-slate-900 shadow-2xl overflow-hidden font-sans select-none">
      {/* Top Bar matching screenshot: Bell left, Language pill center, Grid right */}
      <div className="px-5 pt-5 pb-2 flex items-center justify-between shrink-0">
        <button
          type="button"
          onClick={handleBellClick}
          className="w-10 h-10 rounded-full bg-white shadow-[0_2px_12px_rgba(15,23,42,0.08)] border border-slate-100 flex items-center justify-center text-slate-700 hover:bg-slate-50 active:scale-95 transition-all cursor-pointer"
          aria-label="Notifications"
        >
          <Bell className="w-4.5 h-4.5 stroke-[1.9]" />
        </button>

        <button
          type="button"
          onClick={() => setShowLangModal(true)}
          className="px-4 py-1.5 rounded-full bg-white shadow-[0_2px_12px_rgba(15,23,42,0.08)] border border-slate-100 flex items-center gap-1.5 text-[12.5px] font-semibold text-slate-700 hover:bg-slate-50 active:scale-95 transition-all cursor-pointer"
        >
          <span>{currentLang === 'am' ? 'አማርኛ' : 'English'}</span>
          <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
        </button>

        <button
          type="button"
          onClick={handleGridClick}
          className="w-10 h-10 rounded-full bg-white shadow-[0_2px_12px_rgba(15,23,42,0.08)] border border-slate-100 flex items-center justify-center text-slate-700 hover:bg-slate-50 active:scale-95 transition-all cursor-pointer"
          aria-label="Services"
        >
          <LayoutGrid className="w-4.5 h-4.5 stroke-[1.9]" />
        </button>
      </div>

      {/* Main Content */}
      <form
        onSubmit={handleLogin}
        className="flex-1 min-h-0 flex flex-col justify-between px-6 pt-3 pb-5 overflow-y-auto"
      >
        <div className="my-auto flex flex-col items-center text-center w-full space-y-4">
          {/* Official Transparent Emblem on Pure White */}
          <div className="flex justify-center">
            <CbeLogo
              customUrl={logoUrl && logoUrl !== '/cbe_gold_logo.jpg' ? logoUrl : undefined}
              isDarkBg={false}
              size="xl"
              className="w-24 h-24"
            />
          </div>

          {/* Bilingual Gold Bank Titles matching screenshot */}
          <div className="space-y-1">
            <h1 className="text-[21px] font-bold text-[#b88d2c] leading-snug tracking-tight font-serif">
              የኢትዮጵያ ንግድ ባንክ
            </h1>
            <p className="text-[11px] font-bold text-[#9c7823] uppercase tracking-[0.06em]">
              COMMERCIAL BANK OF ETHIOPIA
            </p>
          </div>

          {/* Subtle Divider */}
          <div className="w-14 h-[1px] bg-slate-200/80 mx-auto" />

          {/* Welcome Back / Custom Passphrase */}
          <p className="text-[13.5px] text-slate-400 font-medium">
            {savedPassphrase ||
              (currentLang === 'am' ? 'እንኳን በደህና መጡ' : 'Welcome back')}
          </p>

          {errorMsg && (
            <div className="w-full p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-semibold text-center">
              {errorMsg}
            </div>
          )}

          {infoMessage && (
            <div className="w-full p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 font-medium flex items-center gap-2 text-left">
              <Info className="w-4 h-4 text-amber-600 shrink-0" />
              <span>{infoMessage}</span>
            </div>
          )}

          {/* PIN Input Card matching screenshot */}
          <div className="w-full pt-1">
            <div className="relative flex items-center rounded-2xl bg-white border border-[#e3d2ec] focus-within:border-[#7c1692] shadow-[0_6px_22px_rgba(124,22,146,0.07)] px-4 py-3.5 transition-all">
              <Lock className="w-4.5 h-4.5 text-[#b88d2c] shrink-0 mr-3 stroke-[2]" />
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
                placeholder={currentLang === 'am' ? 'ፒን' : 'P I N'}
                className="w-full bg-transparent text-slate-800 placeholder:text-slate-600 placeholder:font-medium text-sm font-bold tracking-[0.25em] outline-none font-sans"
                autoComplete="off"
              />
              <button
                type="button"
                onClick={() => setShowPin((prev) => !prev)}
                className="text-slate-400 hover:text-[#7c1692] p-0.5 cursor-pointer transition-colors"
                title={showPin ? 'Hide PIN' : 'Show PIN'}
              >
                {showPin ? <EyeOff className="w-4.5 h-4.5 text-[#7c1692]" /> : <Eye className="w-4.5 h-4.5" />}
              </button>
            </div>
          </div>

          {/* Biometrics Circular Button (Kept OFF for now per user request) */}
          <div className="pt-3 flex flex-col items-center">
            <button
              type="button"
              onClick={handleBiometricsClick}
              className="w-14 h-14 rounded-full bg-[#7c1692]/45 hover:bg-[#7c1692]/55 active:scale-95 text-white shadow-sm flex items-center justify-center transition-all cursor-pointer relative"
              title={currentLang === 'am' ? 'የጣት አሻራ ለጊዜው ጠፍቷል' : 'Biometrics Off for now'}
            >
              <Fingerprint className="w-7 h-7 stroke-[1.9]" />
            </button>
            <span className="mt-2.5 text-[10.5px] font-bold text-slate-400 uppercase tracking-[0.06em]">
              {currentLang === 'am' ? 'የጣት አሻራ (OFF)' : 'USE BIOMETRICS (OFF)'}
            </span>
          </div>
        </div>

        {/* Bottom Gold Login Button + Copyright */}
        <div className="w-full pt-4 space-y-3.5 shrink-0">
          <button
            type="submit"
            disabled={isProcessing}
            className="w-full py-3.5 px-6 rounded-2xl bg-[#b38b34] hover:bg-[#9f7a2b] active:scale-[0.985] disabled:opacity-75 text-white font-bold text-[15px] shadow-md shadow-[#b38b34]/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4.5 h-4.5 animate-spin" />
                <span>{currentLang === 'am' ? 'በማረጋገጥ ላይ...' : 'Authenticating...'}</span>
              </>
            ) : (
              <>
                <span>{currentLang === 'am' ? 'ግባ' : 'Login'}</span>
                <ArrowRight className="w-4.5 h-4.5 stroke-[2.2]" />
              </>
            )}
          </button>

          <p className="text-[11px] text-slate-400 text-center">
            © Commercial Bank of Ethiopia
          </p>
        </div>
      </form>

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
