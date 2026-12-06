import React, { useState, useEffect } from 'react';
import {
  ChevronLeft,
  Search,
  MoreVertical,
  Globe,
  UserCheck,
  Bell,
  Fingerprint,
  KeyRound,
  Lock,
  LogOut,
  ChevronRight,
  X,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  RefreshCcw,
  Users,
  Sparkles,
} from 'lucide-react';
import { Language } from '../types/banking';
import { CbeMyInformationScreen } from './CbeMyInformationScreen';
import { CbeInstallPrompt } from './CbeInstallPrompt';

interface CbeSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentLang: Language;
  onToggleLang: () => void;
  userProfile: {
    fullName: string;
    accountNumber: string;
    phone: string;
    pin: string;
  };
  onUpdatePin: (newPin: string) => void | Promise<void>;
  onLogout: () => void;
}

export const CbeSettingsModal: React.FC<CbeSettingsModalProps> = ({
  isOpen,
  onClose,
  currentLang,
  onToggleLang,
  userProfile,
  onUpdatePin,
  onLogout,
}) => {
  const activePin = (userProfile.pin || localStorage.getItem('cbe_custom_pin') || '1234').trim();

  const [activeSubScreen, setActiveSubScreen] = useState<'my_info' | 'change_pin' | 'biometrics' | 'reset' | null>(null);

  // PIN change state
  const [currentPinInput, setCurrentPinInput] = useState('');
  const [newPinInput, setNewPinInput] = useState('');
  const [confirmPinInput, setConfirmPinInput] = useState('');
  const [showCurrentPin, setShowCurrentPin] = useState(false);
  const [showNewPin, setShowNewPin] = useState(false);
  const [showConfirmPin, setShowConfirmPin] = useState(false);
  const [pinError, setPinError] = useState('');
  const [pinSuccess, setPinSuccess] = useState(false);

  // Biometrics toggle state
  const [biometricsEnabled, setBiometricsEnabled] = useState(true);

  useEffect(() => {
    if (!isOpen) {
      setActiveSubScreen(null);
      setCurrentPinInput('');
      setNewPinInput('');
      setConfirmPinInput('');
      setPinError('');
      setPinSuccess(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (activeSubScreen === 'change_pin') {
      setCurrentPinInput('');
      setNewPinInput('');
      setConfirmPinInput('');
      setShowCurrentPin(false);
      setShowNewPin(false);
      setShowConfirmPin(false);
      setPinError('');
      setPinSuccess(false);
    }
  }, [activeSubScreen]);

  if (!isOpen) return null;

  if (activeSubScreen === 'my_info') {
    return (
      <CbeMyInformationScreen
        currentLang={currentLang}
        userProfile={userProfile}
        onBack={() => setActiveSubScreen(null)}
      />
    );
  }

  const handleChangePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError('');
    setPinSuccess(false);

    const cleanCurrent = currentPinInput.trim();
    const cleanNew = newPinInput.trim();
    const cleanConfirm = confirmPinInput.trim();

    if (!cleanCurrent || !cleanNew || !cleanConfirm) {
      setPinError('Please fill in all PIN fields.');
      return;
    }

    if (cleanCurrent !== activePin) {
      setPinError('Incorrect current PIN! Please try again.');
      return;
    }

    if (cleanNew.length !== 6) {
      setPinError('New PIN must be exactly 6 digits!');
      return;
    }

    if (cleanNew !== cleanConfirm) {
      setPinError('New PIN and Confirmation do not match!');
      return;
    }

    await onUpdatePin(cleanNew);
    localStorage.setItem('cbe_custom_pin', cleanNew);
    setPinSuccess(true);
    setCurrentPinInput('');
    setNewPinInput('');
    setConfirmPinInput('');

    setTimeout(() => {
      setPinSuccess(false);
      setActiveSubScreen(null);
    }, 1500);
  };

  const handleSystemReset = async () => {
    if (confirm('Warning: This will clear all transactions and reset all user balances to 5 Million ETB. Proceed?')) {
      try {
        const res = await fetch('/api/state/reset', { method: 'POST' });
        if (res.ok) {
          localStorage.clear();
          window.location.reload();
        }
      } catch (e) {
        localStorage.clear();
        window.location.reload();
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-0 sm:p-4 overflow-hidden animate-in fade-in">
      <div className="w-full sm:max-w-[390px] h-[100dvh] sm:h-[780px] sm:max-h-[92dvh] bg-[#e9edf2] text-slate-800 flex flex-col justify-between mx-auto relative sm:rounded-[32px] sm:border-[6px] sm:border-slate-900 shadow-2xl overflow-hidden font-sans">
        
        {/* Top Header Bar */}
        <div className="bg-gradient-to-b from-[#4a147b] to-[#3f106b] px-4 pt-3.5 pb-3.5 flex items-center justify-between text-white shrink-0 sticky top-0 z-20 shadow-sm">
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="p-1.5 rounded-full text-white hover:bg-white/10 active:scale-95 transition-all cursor-pointer"
              title="Back"
            >
              <ChevronLeft className="w-6 h-6 stroke-[2.5]" />
            </button>
            <h1 className="text-base font-medium tracking-wide">
              Settings
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button className="p-1.5 text-white hover:text-purple-200 transition-colors cursor-pointer">
              <Search className="w-5 h-5 stroke-[2.2]" />
            </button>
            <button className="p-1 text-white hover:text-purple-200 transition-colors cursor-pointer">
              <MoreVertical className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Main Settings Content Area */}
        <div className="flex-1 px-4 pt-4 pb-8 space-y-5 overflow-y-auto">
          {/* Section 1: Preferences */}
          <div className="space-y-2.5">
            <h2 className="text-sm font-bold text-[#461a84] tracking-tight">
              Preferences
            </h2>

            <div className="space-y-2">
              <div
                onClick={onToggleLang}
                className="bg-white rounded-2xl p-4 border border-slate-100 shadow-2xs flex items-center justify-between hover:border-purple-200 transition-all cursor-pointer"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-purple-50 text-[#461a84] flex items-center justify-center shrink-0">
                    <Globe className="w-5 h-5 stroke-[2]" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-800">Language</div>
                    <div className="text-[11px] text-slate-400 font-medium">
                      {currentLang === 'am' ? 'አማርኛ (Amharic)' : 'English'}
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </div>

              <div
                onClick={() => setActiveSubScreen('my_info')}
                className="bg-white rounded-2xl p-4 border border-slate-100 shadow-2xs flex items-center justify-between hover:border-purple-200 transition-all cursor-pointer"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-purple-50 text-[#461a84] flex items-center justify-center shrink-0">
                    <UserCheck className="w-5 h-5 stroke-[2]" />
                  </div>
                  <span className="text-xs font-bold text-slate-800">
                    Account Preferences
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </div>
            </div>
          </div>

          {/* Section 2: Security Settings */}
          <div className="space-y-2.5">
            <h2 className="text-sm font-bold text-[#461a84] tracking-tight">
              Security Settings
            </h2>

            <div className="space-y-2">
              <div
                onClick={() => setActiveSubScreen('biometrics')}
                className="bg-slate-100/90 rounded-2xl p-4 border border-slate-200/80 shadow-2xs flex items-center justify-between hover:border-purple-200 transition-all cursor-pointer"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-purple-100/80 text-[#461a84] flex items-center justify-center shrink-0">
                    <Fingerprint className="w-5 h-5 stroke-[2]" />
                  </div>
                  <span className="text-xs font-bold text-slate-800">
                    Biometric Login
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </div>

              <div
                onClick={() => setActiveSubScreen('change_pin')}
                className="bg-white rounded-2xl p-4 border border-slate-100 shadow-2xs flex items-center justify-between hover:border-purple-200 transition-all cursor-pointer"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-purple-50 text-[#461a84] flex items-center justify-center shrink-0">
                    <KeyRound className="w-5 h-5 stroke-[2]" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-800">Change PIN</div>
                    <div className="text-[11px] text-slate-400 font-medium">Update your 6-digit mobile PIN</div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </div>
            </div>
          </div>

          {/* Section 3: Maintenance & Actions */}
          <div className="space-y-2.5">
            <h2 className="text-sm font-bold text-slate-400 tracking-tight uppercase text-[10px]">
              Advanced / Maintenance
            </h2>

            <div className="space-y-2">
              {/* Install App as PWA / Chrome shortcut */}
              <CbeInstallPrompt currentLang={currentLang} variant="settings_item" />

              {/* Switch User Simulator for P2P Testing */}
              <div
                onClick={onLogout}
                className="bg-white rounded-2xl p-4 border border-slate-100 shadow-2xs flex items-center justify-between hover:border-purple-200 transition-all cursor-pointer"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                    <Users className="w-5 h-5 stroke-[2]" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-800">Switch User / Account</div>
                    <div className="text-[10px] text-slate-400 font-medium">Test P2P Transfers with another phone</div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </div>

              {/* System Reset */}
              <div
                onClick={handleSystemReset}
                className="bg-white rounded-2xl p-4 border border-slate-100 shadow-2xs flex items-center justify-between hover:border-rose-200 transition-all cursor-pointer group"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                    <RefreshCcw className="w-5 h-5 stroke-[2]" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-rose-600">Full System Reset</div>
                    <div className="text-[10px] text-rose-400 font-medium">Clear all data and start with 5M ETB</div>
                  </div>
                </div>
                <X className="w-4 h-4 text-rose-300" />
              </div>

              {/* Log out */}
              <div
                onClick={onLogout}
                className="bg-white rounded-2xl p-4 border border-slate-100 shadow-2xs flex items-center justify-between hover:border-rose-200 transition-all cursor-pointer group"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                    <LogOut className="w-5 h-5 stroke-[2]" />
                  </div>
                  <span className="text-xs font-bold text-slate-600">
                    Log out
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </div>
            </div>
          </div>

          {/* Version Info */}
          <div className="pt-6 pb-4 text-center space-y-1 text-slate-500">
            <div className="text-[11px] font-semibold text-slate-400">Version: 1.0</div>
            <div className="text-[11px] font-bold flex items-center justify-center gap-2">
              <span className="text-purple-800 underline">Privacy policy</span>
              <span className="text-slate-300">|</span>
              <span className="text-purple-800 underline">Terms and Conditions</span>
            </div>
          </div>
        </div>

      </div>

      {/* Change PIN Modal */}
      {activeSubScreen === 'change_pin' && (
        <div className="fixed inset-0 z-60 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white w-full max-w-sm rounded-3xl p-5 space-y-4 shadow-2xl border border-slate-100 animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-[#461a84]" />
                <h3 className="text-sm font-bold text-slate-800">Change PIN</h3>
              </div>
              <button onClick={() => setActiveSubScreen(null)} className="p-1 rounded-full text-slate-400 hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            {pinError && <div className="p-3 bg-rose-50 text-rose-700 text-xs font-semibold rounded-xl">{pinError}</div>}
            {pinSuccess && <div className="p-3 bg-emerald-50 text-emerald-700 text-xs font-semibold rounded-xl">6-digit PIN updated successfully!</div>}

            <form onSubmit={handleChangePinSubmit} className="space-y-3">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                  Current PIN*
                </label>
                <div className="relative">
                  <input
                    type={showCurrentPin ? 'text' : 'password'}
                    inputMode="numeric"
                    value={currentPinInput}
                    onChange={(e) => {
                      setPinError('');
                      setCurrentPinInput(e.target.value.replace(/\D/g, ''));
                    }}
                    maxLength={6}
                    placeholder="Enter current PIN"
                    className="w-full px-3.5 py-2.5 pr-10 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 tracking-widest outline-none focus:border-[#461a84]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPin(!showCurrentPin)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer"
                  >
                    {showCurrentPin ? <EyeOff className="w-4 h-4 text-[#461a84]" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                  New PIN (6 digits)*
                </label>
                <div className="relative">
                  <input
                    type={showNewPin ? 'text' : 'password'}
                    inputMode="numeric"
                    value={newPinInput}
                    onChange={(e) => {
                      setPinError('');
                      setNewPinInput(e.target.value.replace(/\D/g, ''));
                    }}
                    maxLength={6}
                    placeholder="Enter 6-digit new PIN"
                    className="w-full px-3.5 py-2.5 pr-10 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 tracking-widest outline-none focus:border-[#461a84]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPin(!showNewPin)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer"
                  >
                    {showNewPin ? <EyeOff className="w-4 h-4 text-[#461a84]" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                  Confirm New PIN (6 digits)*
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPin ? 'text' : 'password'}
                    inputMode="numeric"
                    value={confirmPinInput}
                    onChange={(e) => {
                      setPinError('');
                      setConfirmPinInput(e.target.value.replace(/\D/g, ''));
                    }}
                    maxLength={6}
                    placeholder="Confirm 6-digit new PIN"
                    className="w-full px-3.5 py-2.5 pr-10 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 tracking-widest outline-none focus:border-[#461a84]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPin(!showConfirmPin)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer"
                  >
                    {showConfirmPin ? <EyeOff className="w-4 h-4 text-[#461a84]" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-[#461a84] hover:bg-[#3a146f] text-white font-bold text-xs rounded-xl shadow-md transition-all cursor-pointer mt-2"
              >
                Save New PIN
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Biometrics Modal */}
      {activeSubScreen === 'biometrics' && (
        <div className="fixed inset-0 z-60 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white w-full max-w-sm rounded-3xl p-5 space-y-4 shadow-2xl text-center">
            <Fingerprint className="w-12 h-12 text-[#461a84] mx-auto" />
            <h3 className="text-sm font-bold text-slate-800">Biometric Login</h3>
            <button onClick={() => setActiveSubScreen(null)} className="w-full py-3 bg-[#461a84] text-white rounded-xl text-xs font-bold">Enable Fingerprint</button>
            <button onClick={() => setActiveSubScreen(null)} className="text-xs text-slate-400">Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
};
