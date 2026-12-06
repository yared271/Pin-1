import React, { useState, useEffect } from 'react';
import { User, Phone, CreditCard, Lock, ArrowRight, RefreshCw, Copy, Check, Loader2 } from 'lucide-react';
import { CbeLogo } from './CbeLogo';
import { Language } from '../types/banking';
import { generateValidCbeAccountNumber } from '../utils/userDatabase';

interface CbeRegisterScreenProps {
  currentLang: Language;
  onToggleLang: () => void;
  onRegisterSuccess: (userData: {
    fullName: string;
    accountNumber: string;
    phone: string;
    pin: string;
  }) => Promise<{ success: boolean; error?: string } | void> | void;
  onGoToLogin: () => void;
}

export const CbeRegisterScreen: React.FC<CbeRegisterScreenProps> = ({
  currentLang,
  onToggleLang,
  onRegisterSuccess,
  onGoToLogin,
}) => {
  const [fullName, setFullName] = useState('');
  const [knownAccounts, setKnownAccounts] = useState<string[]>([]);
  const [accountNumber, setAccountNumber] = useState(() => generateValidCbeAccountNumber());
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [error, setError] = useState('');
  const [copiedAccount, setCopiedAccount] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/accounts')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data || !Array.isArray(data.accounts)) return;
        const existing = data.accounts
          .map((a: { accountNumber?: string }) => (a.accountNumber || '').replace(/\D/g, ''))
          .filter(Boolean);
        setKnownAccounts(existing);
        setAccountNumber((prev) =>
          existing.includes(prev) ? generateValidCbeAccountNumber(existing) : prev
        );
      })
      .catch(() => {
        // Offline / static hosting fallback uses local generator
      });
    return () => {
      active = false;
    };
  }, []);

  const handleRegenerateAccount = () => {
    setAccountNumber(generateValidCbeAccountNumber(knownAccounts));
    setError('');
  };

  const handleCopyAccount = () => {
    navigator.clipboard.writeText(accountNumber);
    setCopiedAccount(true);
    setTimeout(() => setCopiedAccount(false), 1800);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError('');

    const cleanAcc = accountNumber.replace(/\D/g, '');
    const cleanPhone = phone.replace(/\D/g, '');
    const nameParts = fullName.trim().split(/\s+/);
    if (!fullName.trim() || nameParts.length < 2) {
      setError(
        currentLang === 'am'
          ? 'እባክዎ ሙሉ ስምዎን ከአያትዎ ጋር (ቢያንስ 2-3 ስም) ያስገቡ'
          : 'Please enter your full name (First, Father, Grandfather)'
      );
      return;
    }
    if (!/^1000\d{9}$/.test(cleanAcc)) {
      setError(
        currentLang === 'am'
          ? 'እባክዎ ትክክለኛ ባለ 13 አሃዝ የንግድ ባንክ ሒሳብ ቁጥር (በ1000 የሚጀምር) ያስገቡ'
          : 'Account number must be a valid 13-digit CBE number starting with 1000'
      );
      return;
    }
    if (cleanPhone.length < 9) {
      setError(
        currentLang === 'am'
          ? 'እባክዎ ትክክለኛ ስልክ ቁጥር ያስገቡ'
          : 'Please enter your registered phone number'
      );
      return;
    }
    if (pin.length !== 6) {
      setError(
        currentLang === 'am'
          ? 'እባክዎ ባለ 6 አሃዝ ፒን (PIN) ያስገቡ'
          : 'Please set a 6-digit PIN (e.g. 123456)'
      );
      return;
    }
    if (pin !== confirmPin) {
      setError(
        currentLang === 'am'
          ? 'ያስገቧቸው ፒን ቁጥሮች አልተመሳሰሉም'
          : 'PIN numbers do not match'
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await onRegisterSuccess({
        fullName: fullName.trim(),
        accountNumber: cleanAcc,
        phone: phone.trim(),
        pin,
      });
      if (result && !result.success) {
        setError(
          result.error ||
            (currentLang === 'am'
              ? 'ምዝገባው አልተሳካም፣ እባክዎ ሌላ ሒሳብ ቁጥር ይሞክሩ'
              : 'Registration failed. Please try another account number.')
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full sm:max-w-[390px] min-h-[100dvh] sm:min-h-0 sm:h-[780px] sm:max-h-[92dvh] bg-white text-slate-800 flex flex-col justify-between mx-auto relative sm:rounded-[32px] sm:border-[6px] sm:border-slate-900 shadow-2xl overflow-hidden font-sans">
      {/* Top Header */}
      <div className="p-4 pt-5 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <CbeLogo size="sm" className="w-8 h-8" />
          <span className="text-xs font-bold text-[#c59b27] uppercase tracking-wider font-serif">
            {currentLang === 'am' ? 'የኢትዮጵያ ንግድ ባንክ' : 'Commercial Bank of Ethiopia'}
          </span>
        </div>

        <button
          onClick={onToggleLang}
          className="px-3 py-1 rounded-full bg-white shadow-sm border border-slate-200 text-xs font-semibold text-slate-700"
        >
          {currentLang === 'am' ? 'አማርኛ' : 'English'}
        </button>
      </div>

      {/* Main Registration Form */}
      <div className="px-6 py-3 space-y-4 flex-1 min-h-0 overflow-y-auto">
        <div className="text-center space-y-1">
          <div className="flex justify-center mb-1">
            <CbeLogo size="lg" className="w-20 h-20" />
          </div>
          <h1 className="text-lg font-black text-slate-900 tracking-tight">
            {currentLang === 'am' ? 'የ-CBE ሞባይል ባንኪንግ ምዝገባ' : 'Register CBE Mobile Banking'}
          </h1>
          <p className="text-xs text-slate-500">
            {currentLang === 'am' ? 'ይፋዊ የሂሳብ መረጃዎን ያስገቡና ቋሚ ፒን (PIN) ያዘጋጁ' : 'Set up your account and permanent security PIN'}
          </p>
        </div>

        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-3 text-xs">
          {/* Full Name */}
          <div className="space-y-1">
            <label className="text-slate-600 font-semibold block">
              {currentLang === 'am' ? 'የሂሳብ ባለቤት ሙሉ ስም (ከአያት ጋር)' : 'Full Name (with Grandfather name)'}
            </label>
            <div className="relative">
              <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#c59b27]" />
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={currentLang === 'am' ? 'ምሳሌ፡ አበበ ከበደ ወልደ' : 'e.g. Abebe Kebede Wolde'}
                className="w-full pl-10 pr-3 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-800 font-bold focus:border-[#c59b27] outline-none shadow-sm"
              />
            </div>
          </div>

          {/* Account Number */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-slate-600 font-semibold block">
                {currentLang === 'am' ? 'የተሰጠዎት የንግድ ባንክ ሒሳብ ቁጥር' : 'CBE Assigned Account Number'}
              </label>
              <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                {currentLang === 'am' ? 'ባለ 13 አሃዝ ትክክለኛ ቁጥር' : 'Valid 13-Digit CBE'}
              </span>
            </div>
            <div className="relative flex items-center gap-1.5">
              <div className="relative flex-1">
                <CreditCard className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#c59b27]" />
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={13}
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, '').slice(0, 13))}
                  placeholder="1000000000000"
                  className="w-full pl-10 pr-3 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-800 font-sans tabular-nums font-bold tracking-wide focus:border-[#c59b27] outline-none shadow-sm"
                />
              </div>
              <button
                type="button"
                onClick={handleCopyAccount}
                className="p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 transition-colors cursor-pointer shrink-0"
                title={currentLang === 'am' ? 'ሒሳብ ቁጥር ቅዳ' : 'Copy Account Number'}
              >
                {copiedAccount ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={handleRegenerateAccount}
                className="p-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-[#a67c18] transition-colors cursor-pointer shrink-0"
                title={currentLang === 'am' ? 'አዲስ ቁጥር ፍጠር' : 'Generate New Account Number'}
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Phone Number */}
          <div className="space-y-1">
            <label className="text-slate-600 font-semibold block">
              {currentLang === 'am' ? 'ስልክ ቁጥር (የመግቢያ ስልክ)' : 'Phone Number (Login Phone)'}
            </label>
            <div className="relative">
              <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#c59b27]" />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder={currentLang === 'am' ? '09... ወይም 07...' : '09... or 07...'}
                className="w-full pl-10 pr-3 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-800 font-mono font-bold focus:border-[#c59b27] outline-none shadow-sm"
              />
            </div>
          </div>

          {/* 6-Digit PIN & Confirm PIN */}
          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="space-y-1">
              <label className="text-slate-600 font-semibold block">
                {currentLang === 'am' ? 'ባለ 6 አሃዝ ፒን (PIN)' : 'Set 6-Digit PIN'}
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#c59b27]" />
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                  placeholder="123456"
                  className="w-full pl-10 pr-3 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-800 font-mono font-bold text-center tracking-[0.2em] focus:border-[#c59b27] outline-none shadow-sm"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-slate-600 font-semibold block">
                {currentLang === 'am' ? 'ፒኑን ይድገሙ' : 'Confirm PIN'}
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#c59b27]" />
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={confirmPin}
                  onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
                  placeholder="123456"
                  className="w-full pl-10 pr-3 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-800 font-mono font-bold text-center tracking-[0.2em] focus:border-[#c59b27] outline-none shadow-sm"
                />
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <div className="pt-3">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 px-6 rounded-2xl bg-[#c59b27] hover:bg-[#b0891e] active:scale-[0.98] disabled:opacity-70 text-white font-bold text-sm shadow-md shadow-[#c59b27]/25 flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{currentLang === 'am' ? 'በመመዝገብ ላይ...' : 'Registering...'}</span>
                </>
              ) : (
                <>
                  <span>{currentLang === 'am' ? 'ይመዝገቡና ይቀጥሉ' : 'Register & Continue'}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>

        <div className="text-center pt-2">
          <button
            onClick={onGoToLogin}
            className="text-xs font-semibold text-[#74117c] hover:underline"
          >
            {currentLang === 'am' ? 'ቀደም ሲል ተመዝግበዋል? ይግቡ' : 'Already have an account? Login'}
          </button>
        </div>
      </div>

      {/* Footer */}
      <div className="pb-5 text-center text-xs text-slate-400">
        © Commercial Bank of Ethiopia
      </div>
    </div>
  );
};
