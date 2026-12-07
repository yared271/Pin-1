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

  const [activeSubScreen, setActiveSubScreen] = useState<
    'my_info' | 'change_pin' | 'biometrics' | 'notifications' | 'change_passphrase' | 'privacy' | 'terms' | 'reset' | null
  >(null);

  // PIN change state
  const [currentPinInput, setCurrentPinInput] = useState('');
  const [newPinInput, setNewPinInput] = useState('');
  const [confirmPinInput, setConfirmPinInput] = useState('');
  const [showCurrentPin, setShowCurrentPin] = useState(false);
  const [showNewPin, setShowNewPin] = useState(false);
  const [showConfirmPin, setShowConfirmPin] = useState(false);
  const [pinError, setPinError] = useState('');
  const [pinSuccess, setPinSuccess] = useState(false);

  // Notification & Passphrase state (persisted)
  const [smsAlertsEnabled, setSmsAlertsEnabled] = useState(() => {
    const saved = localStorage.getItem('cbe_sms_alerts_enabled');
    return saved === null ? true : saved === 'true';
  });
  const [pushNotificationsEnabled, setPushNotificationsEnabled] = useState(() => {
    const saved = localStorage.getItem('cbe_push_notifications_enabled');
    return saved === null ? true : saved === 'true';
  });
  const [passphraseInput, setPassphraseInput] = useState(
    () => localStorage.getItem('cbe_login_passphrase') || ''
  );
  const [passphraseSavedMsg, setPassphraseSavedMsg] = useState('');
  const [showSearchBar, setShowSearchBar] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Biometrics toggle state (OFF for now)
  const [biometricsEnabled] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setActiveSubScreen(null);
      setCurrentPinInput('');
      setNewPinInput('');
      setConfirmPinInput('');
      setPinError('');
      setPinSuccess(false);
      setShowSearchBar(false);
      setSearchQuery('');
      setPassphraseSavedMsg('');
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

  const executeSystemReset = async () => {
    try {
      await fetch('/api/state/reset', { method: 'POST' });
    } catch {
      // ignore network error and still reset local storage
    }
    localStorage.clear();
    window.location.reload();
  };

  const matchesSearch = (keywords: string) => {
    const q = searchQuery.trim().toLowerCase();
    return !q || keywords.toLowerCase().includes(q);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-0 sm:p-3 overflow-hidden animate-in fade-in">
      <div className="w-full h-[100dvh] sm:max-w-[390px] sm:h-[844px] sm:max-h-[95dvh] bg-[#e9edf2] text-slate-800 flex flex-col justify-between mx-auto relative sm:rounded-[32px] sm:border-[6px] sm:border-slate-900 shadow-2xl overflow-hidden font-sans">
        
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
            <button
              type="button"
              onClick={() => {
                setShowSearchBar((prev) => !prev);
                setSearchQuery('');
              }}
              className="p-1.5 text-white hover:text-purple-200 transition-colors cursor-pointer"
              title="Search Settings"
            >
              <Search className="w-5 h-5 stroke-[2.2]" />
            </button>
            <button
              type="button"
              onClick={() => setActiveSubScreen('my_info')}
              className="p-1 text-white hover:text-purple-200 transition-colors cursor-pointer"
              title="My Account Information"
            >
              <MoreVertical className="w-5 h-5" />
            </button>
          </div>
        </div>

        {showSearchBar && (
          <div className="px-4 py-2.5 bg-white border-b border-slate-200 shrink-0">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={currentLang === 'am' ? 'ቅንብሮችን ይፈልጉ...' : 'Search settings...'}
              className="w-full px-3.5 py-2 bg-slate-100 rounded-xl text-xs font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-purple-400"
              autoFocus
            />
          </div>
        )}

        {/* Main Settings Content Area */}
        <div className="flex-1 px-4 pt-4 pb-8 space-y-5 overflow-y-auto">
          {/* Section 1: Preferences */}
          {(matchesSearch('language english amharic') ||
            matchesSearch('account preferences profile info') ||
            matchesSearch('notification sms push alerts')) && (
            <div className="space-y-2.5">
              <h2 className="text-sm font-bold text-[#461a84] tracking-tight">
                Preferences
              </h2>

              <div className="space-y-2">
                {matchesSearch('language english amharic') && (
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
                )}

                {matchesSearch('account preferences profile info') && (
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
                )}

                {matchesSearch('notification sms push alerts') && (
                  <div
                    onClick={() => setActiveSubScreen('notifications')}
                    className="bg-white rounded-2xl p-4 border border-slate-100 shadow-2xs flex items-center justify-between hover:border-purple-200 transition-all cursor-pointer"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="w-9 h-9 rounded-xl bg-purple-50 text-[#461a84] flex items-center justify-center shrink-0">
                        <Bell className="w-5 h-5 stroke-[2]" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-800">Notification Preferences</div>
                        <div className="text-[11px] text-slate-400 font-medium">
                          {smsAlertsEnabled || pushNotificationsEnabled ? 'Alerts enabled' : 'Alerts muted'}
                        </div>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Section 2: Security Settings */}
          {(matchesSearch('biometric fingerprint face') ||
            matchesSearch('change pin password') ||
            matchesSearch('change passphrase phrase')) && (
            <div className="space-y-2.5">
              <h2 className="text-sm font-bold text-[#461a84] tracking-tight">
                Security Settings
              </h2>

              <div className="space-y-2">
                {matchesSearch('biometric fingerprint face') && (
                  <div
                    onClick={() => setActiveSubScreen('biometrics')}
                    className="bg-white rounded-2xl p-4 border border-slate-100 shadow-2xs flex items-center justify-between hover:border-slate-200 transition-all cursor-pointer"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center shrink-0">
                        <Fingerprint className="w-5 h-5 stroke-[2]" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-700">Biometric Login</div>
                        <div className="text-[10.5px] text-slate-400 font-medium">
                          {biometricsEnabled ? 'Active' : currentLang === 'am' ? 'ለጊዜው ጠፍቷል (Off)' : 'Off for now'}
                        </div>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-slate-100 text-slate-500">
                      OFF
                    </span>
                  </div>
                )}

                {matchesSearch('change pin password') && (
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
                )}

                {matchesSearch('change passphrase phrase') && (
                  <div
                    onClick={() => setActiveSubScreen('change_passphrase')}
                    className="bg-white rounded-2xl p-4 border border-slate-100 shadow-2xs flex items-center justify-between hover:border-purple-200 transition-all cursor-pointer"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="w-9 h-9 rounded-xl bg-purple-50 text-[#461a84] flex items-center justify-center shrink-0">
                        <Lock className="w-5 h-5 stroke-[2]" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-800">Change Passphrase</div>
                        <div className="text-[11px] text-slate-400 font-medium">Set greeting passphrase</div>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Section 3: Maintenance & Actions */}
          <div className="space-y-2.5">
            <h2 className="text-sm font-bold text-slate-400 tracking-tight uppercase text-[10px]">
              Advanced / Maintenance
            </h2>

            <div className="space-y-2">
              {/* Install App as PWA / Chrome shortcut */}
              <CbeInstallPrompt currentLang={currentLang} variant="settings_item" />

              {/* Switch User Simulator for P2P Testing */}
              {matchesSearch('switch user account logout') && (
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
              )}

              {/* System Reset */}
              {matchesSearch('reset clear system') && (
                <div
                  onClick={() => setActiveSubScreen('reset')}
                  className="bg-white rounded-2xl p-4 border border-slate-100 shadow-2xs flex items-center justify-between hover:border-rose-200 transition-all cursor-pointer group"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                      <RefreshCcw className="w-5 h-5 stroke-[2]" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-rose-600">Full System Reset</div>
                      <div className="text-[10px] text-rose-400 font-medium">Clear all data and start fresh</div>
                    </div>
                  </div>
                  <X className="w-4 h-4 text-rose-300" />
                </div>
              )}

              {/* Log out */}
              {matchesSearch('log out sign out') && (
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
              )}
            </div>
          </div>

          {/* Version Info */}
          <div className="pt-6 pb-4 text-center space-y-1 text-slate-500">
            <div className="text-[11px] font-semibold text-slate-400">Version: 1.0</div>
            <div className="text-[11px] font-bold flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setActiveSubScreen('privacy')}
                className="text-purple-800 underline cursor-pointer"
              >
                Privacy policy
              </button>
              <span className="text-slate-300">|</span>
              <button
                type="button"
                onClick={() => setActiveSubScreen('terms')}
                className="text-purple-800 underline cursor-pointer"
              >
                Terms and Conditions
              </button>
            </div>
          </div>
        </div>

      </div>

      {/* Notification Preferences Modal */}
      {activeSubScreen === 'notifications' && (
        <div className="fixed inset-0 z-60 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white w-full max-w-[360px] rounded-3xl p-5 space-y-4 shadow-2xl border border-slate-100 animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Bell className="w-5 h-5 text-[#461a84]" />
                <h3 className="text-sm font-bold text-slate-800">Notification Preferences</h3>
              </div>
              <button onClick={() => setActiveSubScreen(null)} className="p-1 rounded-full text-slate-400 hover:bg-slate-100 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3">
              <label className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl cursor-pointer">
                <div>
                  <span className="text-xs font-bold text-slate-800 block">SMS Alerts</span>
                  <span className="text-[10px] text-slate-400">Alert on transfers and deposits</span>
                </div>
                <input
                  type="checkbox"
                  checked={smsAlertsEnabled}
                  onChange={(e) => {
                    const val = e.target.checked;
                    setSmsAlertsEnabled(val);
                    localStorage.setItem('cbe_sms_alerts_enabled', String(val));
                  }}
                  className="w-4.5 h-4.5 accent-[#461a84] cursor-pointer"
                />
              </label>
              <label className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl cursor-pointer">
                <div>
                  <span className="text-xs font-bold text-slate-800 block">Push Notifications</span>
                  <span className="text-[10px] text-slate-400">Offers and monthly reports</span>
                </div>
                <input
                  type="checkbox"
                  checked={pushNotificationsEnabled}
                  onChange={(e) => {
                    const val = e.target.checked;
                    setPushNotificationsEnabled(val);
                    localStorage.setItem('cbe_push_notifications_enabled', String(val));
                  }}
                  className="w-4.5 h-4.5 accent-[#461a84] cursor-pointer"
                />
              </label>
            </div>
            <button onClick={() => setActiveSubScreen(null)} className="w-full py-3 bg-[#461a84] text-white rounded-xl text-xs font-bold cursor-pointer">
              Done
            </button>
          </div>
        </div>
      )}

      {/* Change Passphrase Modal */}
      {activeSubScreen === 'change_passphrase' && (
        <div className="fixed inset-0 z-60 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white w-full max-w-[360px] rounded-3xl p-5 space-y-4 shadow-2xl border border-slate-100 animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Lock className="w-5 h-5 text-[#461a84]" />
                <h3 className="text-sm font-bold text-slate-800">Change Passphrase</h3>
              </div>
              <button onClick={() => setActiveSubScreen(null)} className="p-1 rounded-full text-slate-400 hover:bg-slate-100 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <input
              type="text"
              value={passphraseInput}
              onChange={(e) => {
                setPassphraseSavedMsg('');
                setPassphraseInput(e.target.value);
              }}
              placeholder="e.g. Always rely on Commercial Bank!"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 outline-none focus:border-[#461a84]"
            />
            {passphraseSavedMsg && (
              <p className="text-xs font-bold text-emerald-700 bg-emerald-50 p-2.5 rounded-xl text-center">
                {passphraseSavedMsg}
              </p>
            )}
            <button
              type="button"
              onClick={() => {
                localStorage.setItem('cbe_login_passphrase', passphraseInput.trim());
                setPassphraseSavedMsg('Passphrase saved!');
                setTimeout(() => {
                  setPassphraseSavedMsg('');
                  setActiveSubScreen(null);
                }, 900);
              }}
              className="w-full py-3 bg-[#461a84] text-white rounded-xl text-xs font-bold cursor-pointer"
            >
              Save Passphrase
            </button>
          </div>
        </div>
      )}

      {/* Change PIN Modal */}
      {activeSubScreen === 'change_pin' && (
        <div className="fixed inset-0 z-60 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white w-full max-w-[360px] rounded-3xl p-5 space-y-4 shadow-2xl border border-slate-100 animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-[#461a84]" />
                <h3 className="text-sm font-bold text-slate-800">Change PIN</h3>
              </div>
              <button onClick={() => setActiveSubScreen(null)} className="p-1 rounded-full text-slate-400 hover:bg-slate-100 cursor-pointer">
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
          <div className="bg-white w-full max-w-[360px] rounded-3xl p-5 space-y-3 shadow-2xl text-center">
            <Fingerprint className="w-12 h-12 text-slate-400 mx-auto" />
            <h3 className="text-sm font-bold text-slate-800">Biometric Login (OFF)</h3>
            <p className="text-xs text-slate-500">
              {currentLang === 'am'
                ? 'የጣት አሻራ መግቢያ ለጊዜው ጠፍቷል። እባክዎ ፒን (PIN) ይጠቀሙ።'
                : 'Fingerprint password is turned OFF for now. All other settings remain open.'}
            </p>
            <button onClick={() => setActiveSubScreen(null)} className="w-full py-3 bg-[#461a84] text-white rounded-xl text-xs font-bold cursor-pointer">
              Close
            </button>
          </div>
        </div>
      )}

      {/* Reset Confirmation Modal */}
      {activeSubScreen === 'reset' && (
        <div className="fixed inset-0 z-60 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white w-full max-w-[360px] rounded-3xl p-5 space-y-4 shadow-2xl text-center">
            <RefreshCcw className="w-10 h-10 text-rose-500 mx-auto" />
            <h3 className="text-sm font-bold text-slate-800">Full System Reset</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              This will clear all local session data and reset balances. Continue?
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setActiveSubScreen(null)}
                className="flex-1 py-2.5 bg-slate-100 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeSystemReset}
                className="flex-1 py-2.5 bg-rose-600 text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                Reset
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Privacy & Terms Modal */}
      {(activeSubScreen === 'privacy' || activeSubScreen === 'terms') && (
        <div className="fixed inset-0 z-60 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white w-full max-w-[360px] rounded-3xl p-5 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-sm font-bold text-[#461a84]">
                {activeSubScreen === 'privacy' ? 'Privacy Policy' : 'Terms and Conditions'}
              </h3>
              <button onClick={() => setActiveSubScreen(null)} className="p-1 rounded-full text-slate-400 hover:bg-slate-100 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {activeSubScreen === 'privacy'
                ? 'Your PIN and account preferences are stored securely for your Commercial Bank of Ethiopia mobile banking session.'
                : 'Please verify recipient names and 13-digit CBE account numbers before confirming any fund transfer.'}
            </p>
            <button onClick={() => setActiveSubScreen(null)} className="w-full py-2.5 bg-[#461a84] text-white rounded-xl text-xs font-bold cursor-pointer">
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
