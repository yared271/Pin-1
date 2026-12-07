import React, { useState, useEffect } from 'react';
import {
  Grid,
  ChevronDown,
  RotateCcw,
  Search,
  Eye,
  EyeOff,
  Copy,
  Check,
  ArrowUpRight,
  ArrowDownLeft,
  Phone,
  RefreshCw,
  Wallet,
  Receipt,
  CreditCard,
  GitFork,
  QrCode,
  Landmark,
  Settings,
  Home,
  ChevronRight,
  ChevronLeft,
  Building2,
  CheckCircle2,
  Store,
  Plane,
  ShoppingCart,
  Film,
  HandCoins,
  Building,
  Globe,
  Bell,
  Fingerprint,
  Key,
  Lock,
  LogOut,
  UserCog,
  Sparkles,
  User,
  X,
  Send,
  BadgeDollarSign,
  LayoutGrid,
} from 'lucide-react';
import { CbeLogo } from './CbeLogo';
import { CbeAccount, Language, Transaction } from '../types/banking';
import { formatCurrency } from '../utils/smsParser';
import { formatCbeName } from '../utils/userDatabase';
import { formatCbeSmsMessage } from '../utils/cbeSmsFormatter';
import { LanguageModal, EthiopiaFlagIcon, UsaFlagIcon } from './LanguageModal';
import { CbeSmsModal } from './CbeSmsModal';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface CbeHomeScreenProps {
  currentLang: Language;
  onToggleLang: () => void;
  onSelectLang?: (lang: Language) => void;
  account: CbeAccount;
  userName?: string;
  logoUrl?: string;
  onOpenCashOut: () => void;
  onOpenMiniStatement: () => void;
  onOpenCards: () => void;
  onOpenBillShare: () => void;
  onOpenTransfer: () => void;
  onOpenOtherTransfers: () => void;
  onOpenAirtime: () => void;
  onOpenBills: () => void;
  onOpenCbeBirr: () => void;
  onOpenReceiveQr: () => void;
  onOpenReceiveModal: () => void;
  onOpenSearch: () => void;
  onOpenBranches: () => void;
  onOpenSettings: () => void;
  onOpenMyInfo?: () => void;
  onLogout: () => void;
  transactions?: any[];
  onOpenReceipt?: (tx: any) => void;
  userPin?: string;
  onUpdatePin?: (newPin: string) => void | Promise<void>;
  onRefresh?: () => Promise<void> | void;
  latestIncomingSmsTx?: Transaction | null;
  onDismissIncomingSms?: () => void;
}

export const CbeHomeScreen: React.FC<CbeHomeScreenProps> = ({
  currentLang,
  onToggleLang,
  onSelectLang,
  account,
  userName = 'User',
  logoUrl,
  onOpenCashOut,
  onOpenMiniStatement,
  onOpenCards,
  onOpenBillShare,
  onOpenTransfer,
  onOpenOtherTransfers,
  onOpenAirtime,
  onOpenBills,
  onOpenCbeBirr,
  onOpenReceiveQr,
  onOpenReceiveModal,
  onOpenSearch,
  onOpenBranches,
  onOpenSettings,
  onOpenMyInfo,
  onLogout,
  transactions = [],
  onOpenReceipt,
  userPin,
  onUpdatePin,
  onRefresh,
  latestIncomingSmsTx = null,
  onDismissIncomingSms,
}) => {
  const [hideBalance, setHideBalance] = useState(() => {
    const saved = localStorage.getItem('cbe_hide_balance_default');
    return saved === 'false' ? false : true;
  });
  const [copied, setCopied] = useState(false);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshToast, setRefreshToast] = useState(false);
  const [currentDateStr, setCurrentDateStr] = useState('');
  const [showLangModal, setShowLangModal] = useState(false);
  const [showCbeSmsModal, setShowCbeSmsModal] = useState(false);
  const [activeNavTab, setActiveNavTab] = useState<'home' | 'transactions' | 'settings'>('home');
  const [txFilterType, setTxFilterType] = useState<'all' | 'debited' | 'credited'>('all');
  const [txSearchQuery, setTxSearchQuery] = useState('');
  const [showTxSearchInput, setShowTxSearchInput] = useState(false);
  const [settingsSubView, setSettingsSubView] = useState<'main' | 'account_pref' | 'notifications' | 'biometric' | 'change_pin' | 'change_passphrase'>('main');
  const [currentPinInput, setCurrentPinInput] = useState('');
  const [newPinInput, setNewPinInput] = useState('');
  const [confirmNewPinInput, setConfirmNewPinInput] = useState('');
  const [showCurrentPin, setShowCurrentPin] = useState(false);
  const [showNewPin, setShowNewPin] = useState(false);
  const [showConfirmNewPin, setShowConfirmNewPin] = useState(false);
  const [pinChangeError, setPinChangeError] = useState('');
  const [pinChangeSuccess, setPinChangeSuccess] = useState('');
  const [biometricEnabled] = useState(false);
  const [shakeToRefresh, setShakeToRefresh] = useState(() => localStorage.getItem('cbe_shake_refresh') !== 'false');
  const [smsAlertsEnabled, setSmsAlertsEnabled] = useState(() => localStorage.getItem('cbe_sms_alerts_enabled') !== 'false');
  const [pushNotificationsEnabled, setPushNotificationsEnabled] = useState(() => localStorage.getItem('cbe_push_notifications_enabled') !== 'false');
  const [passphraseInput, setPassphraseInput] = useState(() => localStorage.getItem('cbe_login_passphrase') || '');
  const [passphraseSavedMsg, setPassphraseSavedMsg] = useState('');
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [privacyModalType, setPrivacyModalType] = useState<'privacy' | 'terms'>('privacy');

  useEffect(() => {
    const updateDateTime = () => {
      const now = new Date();
      const day = String(now.getDate()).padStart(2, '0');
      const monthsEn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const monthsAm = ['ጥር', 'የካቲት', 'መጋቢት', 'ሚያዝያ', 'ግንቦት', 'ሰኔ', 'ሐምሌ', 'ነሐሴ', 'መስከረም', 'ጥቅምት', 'ኅዳር', 'ታኅሣሥ'];
      const month = currentLang === 'am' ? monthsAm[now.getMonth()] : monthsEn[now.getMonth()];
      const year = now.getFullYear();

      let hours = now.getHours();
      const minutes = String(now.getMinutes()).padStart(2, '0');
      const ampm = hours >= 12 ? (currentLang === 'am' ? 'ከሰዓት' : 'PM') : (currentLang === 'am' ? 'ጥዋት' : 'AM');
      hours = hours % 12;
      hours = hours ? hours : 12;
      const hourStr = String(hours).padStart(2, '0');

      setCurrentDateStr(`${day} ${month} ${year} · ${hourStr}:${minutes} ${ampm}`);
    };

    updateDateTime();
    const interval = setInterval(updateDateTime, 1000);
    return () => clearInterval(interval);
  }, [currentLang]);

  const handleCopyAccount = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(account.accountNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRefresh = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    try {
      await onRefresh?.();
    } catch {
      // safe fallback
    }
    setRefreshToast(true);
    setTimeout(() => {
      setIsRefreshing(false);
      setTimeout(() => setRefreshToast(false), 2500);
    }, 600);
  };

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const last4 = account.accountNumber ? account.accountNumber.slice(-4) : '8612';
  const maskedAccount = currentLang === 'am' ? `የቁጠባ ሒሳብ 1 **** ${last4}` : `Saving Account 1 **** ${last4}`;
  const unmaskedAccount = `${currentLang === 'am' ? 'የቁጠባ ሒሳብ' : 'Saving Account'} ${account.accountNumber}`;

  const filteredTxs = transactions.filter((tx: any) => {
    const partyName = (tx.senderName || tx.receiverName || '').toLowerCase();
    const noteText = (tx.note || '').toLowerCase();
    const categoryText = (tx.category || '').toLowerCase();
    const matchesSearch = 
      partyName.includes(txSearchQuery.toLowerCase()) || 
      noteText.includes(txSearchQuery.toLowerCase()) || 
      categoryText.includes(txSearchQuery.toLowerCase());

    if (!matchesSearch) return false;

    if (txFilterType === 'debited') {
      return tx.type === 'outflow' || tx.type === 'transfer';
    }
    if (txFilterType === 'credited') {
      return tx.type === 'inflow';
    }
    return true; // 'all'
  });

  const formatTxDate = (isoString: string) => {
    try {
      const date = new Date(isoString);
      const day = String(date.getDate()).padStart(2, '0');
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const month = months[date.getMonth()];
      const year = String(date.getFullYear()).slice(-2);
      let hours = date.getHours();
      const minutes = String(date.getMinutes()).padStart(2, '0');
      const ampm = hours >= 12 ? 'PM' : 'AM';
      hours = hours % 12;
      hours = hours ? hours : 12;
      const hourStr = String(hours).padStart(2, '0');
      return `${day}-${month}-${year} ${hourStr}:${minutes} ${ampm}`;
    } catch {
      return '28-Sep-26 11:02 AM';
    }
  };

  const incomingSmsFormatted = latestIncomingSmsTx
    ? formatCbeSmsMessage(latestIncomingSmsTx, userName, account.accountNumber, account.balance)
    : null;

  return (
    <div className="w-full h-[100dvh] sm:max-w-[390px] sm:h-[844px] sm:max-h-[95dvh] bg-[#f1f3f7] text-slate-800 flex flex-col mx-auto relative sm:rounded-[32px] sm:border-[6px] sm:border-slate-900 shadow-2xl overflow-hidden font-sans select-none">
      {/* Top Phone-Style CBE Text Notification (shown when money is sent or received, with X close button) */}
      {incomingSmsFormatted && !showCbeSmsModal && (
        <div className="absolute top-2.5 left-2.5 right-2.5 z-50 bg-[#1b180e]/95 text-[#f3eee0] px-3.5 py-3 rounded-[22px] shadow-2xl border border-[#c5ad69]/45 backdrop-blur-md flex items-start gap-2.5 animate-in fade-in slide-in-from-top-4 duration-300">
          <button
            type="button"
            onClick={() => {
              setShowCbeSmsModal(true);
              onDismissIncomingSms?.();
            }}
            className="flex items-start gap-2.5 flex-1 min-w-0 text-left cursor-pointer"
          >
            <div className="w-9 h-9 rounded-full bg-[#b465f0] flex items-center justify-center text-[#1b180e] shrink-0 mt-0.5">
              <User className="w-4.5 h-4.5 fill-[#1b180e]/85 stroke-[#1b180e]" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-[12px] font-bold text-[#f5efe0] truncate">
                    CBE
                  </span>
                  <span className="text-[10.5px] font-medium text-[#d5c592] shrink-0">
                    • CBE Text
                  </span>
                </div>
                <span className="text-[10px] text-[#afa995] shrink-0">
                  {incomingSmsFormatted.timeLabel}
                </span>
              </div>
              <p className="text-[11.5px] leading-snug text-[#ede7d5] line-clamp-2 mt-0.5">
                {incomingSmsFormatted.bodyText}
              </p>
              <span className="text-[10px] font-semibold text-[#e6d598] underline mt-1 inline-block">
                {currentLang === 'am' ? 'መልዕክቱን ለማየት ይንኩ' : 'Tap to open CBE SMS'}
              </span>
            </div>
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDismissIncomingSms?.();
            }}
            className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 text-[#e7e1cf] hover:text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            aria-label="Close CBE Text"
            title={currentLang === 'am' ? 'አጥፋ' : 'Close'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Toast Notification when refreshed */}
      {refreshToast && (
        <div className="absolute top-12 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-[360px] bg-slate-900/95 text-white px-4 py-2.5 rounded-2xl shadow-xl flex items-center gap-2 text-xs font-semibold backdrop-blur-xs border border-white/10 animate-in fade-in slide-in-from-top-4 duration-300">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>
            {currentLang === 'am'
              ? 'ሒሳብዎ እና የቅርብ ጊዜ ዝውውሮችዎ ታድሰዋል!'
              : 'Balance and transactions refreshed successfully!'}
          </span>
        </div>
      )}

      {/* Dedicated High-Fidelity Settings Header Bar */}
      {activeNavTab === 'settings' && (
        <div className="bg-gradient-to-b from-[#4a147b] to-[#3f106b] text-white px-4 py-3 flex items-center justify-between shrink-0 select-none relative z-30 shadow-sm">
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                if (settingsSubView !== 'main') {
                  setSettingsSubView('main');
                } else {
                  setActiveNavTab('home');
                }
              }}
              className="text-white hover:opacity-80 transition-opacity flex items-center justify-center p-1 cursor-pointer"
            >
              {/* Back Arrow key ← */}
              <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="19" y1="12" x2="5" y2="12"></line>
                <polyline points="12 19 5 12 12 5"></polyline>
              </svg>
            </button>
            <span className="font-extrabold text-[17px] tracking-wide">
              {settingsSubView === 'main' ? 'Settings' : (
                settingsSubView === 'change_pin' ? 'Change PIN' :
                settingsSubView === 'account_pref' ? 'Account Preferences' :
                settingsSubView === 'notifications' ? 'Notification Preferences' :
                settingsSubView === 'biometric' ? 'Biometric Login' : 'Passphrase'
              )}
            </span>
          </div>
          
          <div className="flex items-center gap-4">
            <button
              onClick={onOpenSearch}
              className="text-white hover:opacity-80 transition-opacity p-1 cursor-pointer"
            >
              <Search className="w-5 h-5 stroke-[2.3]" />
            </button>
            <button 
              onClick={onOpenSettings}
              className="text-white hover:opacity-80 transition-opacity p-1 cursor-pointer flex flex-col justify-center items-center gap-0.75 w-5 h-5"
            >
              <span className="w-1.25 h-1.25 rounded-full bg-white block" />
              <span className="w-1.25 h-1.25 rounded-full bg-white block" />
              <span className="w-1.25 h-1.25 rounded-full bg-white block" />
            </button>
          </div>
        </div>
      )}

      {/* Scrollable Body Area inside Phone Shell */}
      <div className="flex-1 min-h-0 overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] flex flex-col bg-[#f1f3f7]">
      {/* 1. Royal CBE Purple Header Container + Curved Sheet Overlap behind ATM Card */}
      {activeNavTab !== 'settings' && (
        <div className="bg-gradient-to-b from-[#661494] via-[#5c1286] to-[#4e1073] text-white pt-3 relative z-10 shrink-0">
          {/* Top Greeting & Header Controls */}
          <div className="flex items-center justify-between gap-2 px-3.5 mb-3">
            <div className="flex items-center gap-2.5">
              {/* Open 4-Square Grid Button (matches reference header) */}
              <button
                onClick={onOpenMyInfo || onOpenSettings}
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white/95 flex items-center justify-center transition-colors cursor-pointer"
                title={currentLang === 'am' ? 'የግል መረጃ (My Information)' : 'My Information'}
              >
                <Grid className="w-4.5 h-4.5 stroke-[1.9]" />
              </button>
              <div>
                <div className="text-[11px] text-white/85 font-normal leading-none mb-0.5">
                  {currentLang === 'am' ? 'ሰላም,' : 'Hello,'}
                </div>
                <div className="text-[15px] font-bold text-white leading-tight tracking-tight">
                  {userName ? userName.trim().split(' ')[0] : 'Yared'}
                </div>
              </div>
            </div>

            {/* Controls: Language dropdown, Refresh, Search */}
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setShowLangModal(true)}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/12 border border-white/10 text-[11.5px] font-medium text-white/95 hover:bg-white/20 transition-colors cursor-pointer"
              >
                <span>{currentLang === 'am' ? 'አማርኛ' : 'English'}</span>
                <ChevronDown className="w-3.5 h-3.5 opacity-85" />
              </button>

              <button
                onClick={handleRefresh}
                className="w-9 h-9 rounded-full bg-white/12 hover:bg-white/20 text-white/95 flex items-center justify-center transition-colors cursor-pointer"
                title={currentLang === 'am' ? 'አድስ (Refresh)' : 'Refresh'}
              >
                <RotateCcw className={`w-4 h-4 stroke-[1.9] transition-transform ${isRefreshing ? 'animate-spin' : ''}`} />
              </button>

              <button
                onClick={onOpenSearch}
                className="w-9 h-9 rounded-full bg-white/12 hover:bg-white/20 text-white/95 flex items-center justify-center transition-colors cursor-pointer"
                title={currentLang === 'am' ? 'ፈልግ (Search)' : 'Search'}
              >
                <Search className="w-4.5 h-4.5 stroke-[1.9]" />
              </button>
            </div>
          </div>

          {/* 2. ATM Card overlapping curved #f1f3f7 background sheet */}
          <div className="relative px-3.5 pb-2">
            {/* Curved off-white backdrop behind bottom ~28% of ATM card */}
            <div className="absolute inset-x-0 bottom-0 top-[72%] bg-[#f1f3f7] rounded-t-[24px] pointer-events-none" />

            {/* Charcoal Black Bank ATM Card */}
            <div className="relative z-10 rounded-[18px] bg-gradient-to-br from-[#232428] via-[#1a1b1f] to-[#121316] px-4.5 pt-4 pb-3.5 shadow-[0_12px_24px_rgba(0,0,0,0.22)] border border-white/10 overflow-hidden text-white">
              {/* Subtle Dotted World Map Backdrop */}
              <div className="absolute inset-0 pointer-events-none opacity-20 overflow-hidden flex items-center justify-center">
                <svg viewBox="0 0 650 320" className="w-full h-full fill-[#c99d3b]">
                  <g>
                    <circle cx="80" cy="70" r="2.5" /><circle cx="95" cy="70" r="2.5" /><circle cx="110" cy="70" r="2.5" />
                    <circle cx="70" cy="85" r="2.5" /><circle cx="85" cy="85" r="2.5" /><circle cx="100" cy="85" r="2.5" /><circle cx="115" cy="85" r="2.5" /><circle cx="130" cy="85" r="2.5" />
                    <circle cx="65" cy="100" r="2.5" /><circle cx="80" cy="100" r="2.5" /><circle cx="95" cy="100" r="2.5" /><circle cx="110" cy="100" r="2.5" /><circle cx="125" cy="100" r="2.5" /><circle cx="140" cy="100" r="2.5" />
                    <circle cx="75" cy="115" r="2.5" /><circle cx="90" cy="115" r="2.5" /><circle cx="105" cy="115" r="2.5" /><circle cx="120" cy="115" r="2.5" /><circle cx="135" cy="115" r="2.5" />
                    <circle cx="85" cy="130" r="2.5" /><circle cx="100" cy="130" r="2.5" /><circle cx="115" cy="130" r="2.5" /><circle cx="130" cy="130" r="2.5" />
                    <circle cx="100" cy="145" r="2.5" /><circle cx="115" cy="145" r="2.5" /><circle cx="115" cy="160" r="2.5" />
                  </g>
                  <g>
                    <circle cx="140" cy="190" r="2.5" /><circle cx="155" cy="190" r="2.5" /><circle cx="170" cy="190" r="2.5" />
                    <circle cx="145" cy="205" r="2.5" /><circle cx="160" cy="205" r="2.5" /><circle cx="175" cy="205" r="2.5" /><circle cx="190" cy="205" r="2.5" />
                    <circle cx="150" cy="220" r="2.5" /><circle cx="165" cy="220" r="2.5" /><circle cx="180" cy="220" r="2.5" />
                    <circle cx="155" cy="235" r="2.5" /><circle cx="170" cy="235" r="2.5" />
                    <circle cx="160" cy="250" r="2.5" /><circle cx="165" cy="265" r="2.5" />
                  </g>
                  <g>
                    <circle cx="280" cy="70" r="2.5" /><circle cx="295" cy="70" r="2.5" /><circle cx="310" cy="70" r="2.5" />
                    <circle cx="275" cy="85" r="2.5" /><circle cx="290" cy="85" r="2.5" /><circle cx="305" cy="85" r="2.5" /><circle cx="320" cy="85" r="2.5" />
                    <circle cx="270" cy="100" r="2.5" /><circle cx="285" cy="100" r="2.5" /><circle cx="300" cy="100" r="2.5" /><circle cx="315" cy="100" r="2.5" />
                    <circle cx="275" cy="120" r="2.5" /><circle cx="290" cy="120" r="2.5" /><circle cx="305" cy="120" r="2.5" /><circle cx="320" cy="120" r="2.5" /><circle cx="335" cy="120" r="2.5" />
                    <circle cx="270" cy="135" r="2.5" /><circle cx="285" cy="135" r="2.5" /><circle cx="300" cy="135" r="2.5" /><circle cx="315" cy="135" r="2.5" /><circle cx="330" cy="135" r="2.5" /><circle cx="345" cy="135" r="2.5" />
                    <circle cx="280" cy="150" r="2.5" /><circle cx="295" cy="150" r="2.5" /><circle cx="310" cy="150" r="2.5" /><circle cx="325" cy="150" r="2.5" /><circle cx="340" cy="150" r="2.5" />
                    <circle cx="290" cy="165" r="2.5" /><circle cx="305" cy="165" r="2.5" /><circle cx="320" cy="165" r="2.5" /><circle cx="335" cy="165" r="2.5" />
                    <circle cx="300" cy="180" r="2.5" /><circle cx="315" cy="180" r="2.5" /><circle cx="330" cy="180" r="2.5" />
                    <circle cx="310" cy="210" r="2.5" /><circle cx="315" cy="225" r="2.5" />
                  </g>
                  <g>
                    <circle cx="360" cy="70" r="2.5" /><circle cx="375" cy="70" r="2.5" /><circle cx="390" cy="70" r="2.5" /><circle cx="405" cy="70" r="2.5" /><circle cx="420" cy="70" r="2.5" />
                    <circle cx="355" cy="85" r="2.5" /><circle cx="370" cy="85" r="2.5" /><circle cx="385" cy="85" r="2.5" /><circle cx="400" cy="85" r="2.5" /><circle cx="415" cy="85" r="2.5" />
                    <circle cx="370" cy="100" r="2.5" /><circle cx="385" cy="100" r="2.5" /><circle cx="400" cy="100" r="2.5" /><circle cx="415" cy="100" r="2.5" /><circle cx="430" cy="100" r="2.5" />
                    <circle cx="385" cy="115" r="2.5" /><circle cx="400" cy="115" r="2.5" /><circle cx="415" cy="115" r="2.5" /><circle cx="430" cy="115" r="2.5" />
                    <circle cx="395" cy="130" r="2.5" /><circle cx="410" cy="130" r="2.5" /><circle cx="425" cy="130" r="2.5" />
                    <circle cx="480" cy="200" r="2.5" /><circle cx="495" cy="200" r="2.5" /><circle cx="510" cy="200" r="2.5" />
                    <circle cx="470" cy="215" r="2.5" /><circle cx="485" cy="215" r="2.5" /><circle cx="500" cy="215" r="2.5" />
                  </g>
                </svg>
              </div>

              <div className="relative z-10 flex flex-col justify-between space-y-2.5">
                {/* Card Header with Gold 3D CBE Emblem + Tagline */}
                <div className="flex items-center gap-3">
                  <CbeLogo
                    customUrl={logoUrl && logoUrl !== '/cbe_white_logo.png' ? logoUrl : '/cbe_logo.png'}
                    isDarkBg={true}
                    size="md"
                    className="w-9 h-9 shrink-0 pointer-events-none"
                  />
                  <div className="flex flex-col min-w-0">
                    <h3 className="text-[13px] font-semibold text-[#d3b65e] tracking-tight leading-tight truncate">
                      {currentLang === 'am' ? 'የኢትዮጵያ ንግድ ባንክ' : 'Commercial Bank of Ethiopia'}
                    </h3>
                    <p className="text-[10px] font-mono text-[#c4a852] tracking-tight leading-tight truncate mt-0.5">
                      {currentLang === 'am' ? 'ሁሌም የሚተማመኑበት ባንክ!' : 'The bank you can always rely on!'}
                    </p>
                  </div>
                </div>

                {/* Centered Balance + Right-Aligned Eye Toggle */}
                <div className="relative flex items-center justify-center py-2">
                  <div className="flex items-baseline gap-1.5">
                    <span
                      className={`text-white leading-none ${
                        hideBalance
                          ? 'text-[21px] font-bold tracking-[0.2em] font-mono tabular-nums'
                          : 'text-[23px] font-bold tracking-tight font-sans tabular-nums'
                      }`}
                    >
                      {hideBalance ? '******' : formatCurrency(account.balance, '').trim()}
                    </span>
                    <span className="text-[12.5px] font-bold text-white/95 font-sans tracking-normal">
                      {currentLang === 'am' ? 'ብር' : 'ETB'}
                    </span>
                  </div>
                  <button
                    onClick={() => setHideBalance(!hideBalance)}
                    className="absolute right-0 text-white/55 hover:text-[#c99d3b] p-1 rounded-lg transition-colors cursor-pointer"
                    title={hideBalance ? 'Show Balance & Account' : 'Hide Balance & Account'}
                  >
                    {hideBalance ? (
                      <EyeOff className="w-5 h-5" />
                    ) : (
                      <Eye className="w-5 h-5 text-[#c99d3b]" />
                    )}
                  </button>
                </div>

                {/* Account Number Row */}
                <div className="flex items-center justify-center gap-2 text-[12.5px] font-medium text-[#d6c278] font-sans tracking-[0.01em] tabular-nums">
                  <span>
                    {hideBalance ? maskedAccount : unmaskedAccount}
                  </span>
                  <button
                    onClick={handleCopyAccount}
                    className="p-0.5 hover:text-white transition-colors cursor-pointer text-white/55"
                    title="Copy Account Number"
                  >
                    {copied ? (
                      <Check className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>

                {/* Centered Date & Time */}
                <div className="text-center text-[10.5px] text-neutral-400/90 tracking-tight">
                  {currentDateStr || '05 Dec 2026 · 12:11 PM'}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. Conditional Tab Views based on activeNavTab */}
      {activeNavTab === 'home' && (
        <div className="bg-[#f1f3f7] px-3.5 pt-1.5 pb-20 space-y-3.5 relative z-20 flex-1">
          {/* 3-Dot Gold Carousel Indicator matching reference photo */}
          <div className="flex items-center justify-center gap-1.5 pt-0.5 pb-0.5">
            <div className="w-6 h-1.5 rounded-full bg-[#b98c3a]" />
            <div className="w-1.5 h-1.5 rounded-full bg-[#b98c3a]/85" />
            <div className="w-1.5 h-1.5 rounded-full bg-[#b98c3a]/85" />
          </div>

          {/* 4 Circular Action Buttons (Cash Out, Mini Statement, Cards, Bill Share) */}
          <div className="grid grid-cols-4 gap-2 text-center relative items-start pt-0.5">
            {/* Button 1: Cash Out */}
            <button
              onClick={onOpenCashOut}
              className="flex flex-col items-center gap-1.5 group cursor-pointer"
            >
              <div className="w-12 h-12 rounded-full bg-white shadow-[0_2px_8px_rgba(15,23,42,0.06)] border border-slate-100/80 flex items-center justify-center text-[#5c1286] group-hover:scale-105 transition-transform">
                <svg viewBox="0 0 24 24" className="w-5.5 h-5.5 text-[#5c1286]" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M 12 20.5 A 8.5 8.5 0 1 1 20.5 12" />
                  <path d="M 8.5 3.5 L 12 3.5 L 12 7" />
                  <path d="M 16 3.5 L 21 3.5 L 21 8.5" />
                  <path d="M 14.5 10 L 21 3.5" />
                  <text x="12" y="14.5" textAnchor="middle" dominantBaseline="middle" fill="#5c1286" fontSize="8" fontWeight="bold" fontFamily="monospace" stroke="none">$</text>
                </svg>
              </div>
              <span className="text-[11px] font-semibold text-[#4a1272] leading-tight">
                {currentLang === 'am' ? 'ጥሬ ገንዘብ' : 'Cash Out'}
              </span>
            </button>

            {/* Button 2: Mini Statement */}
            <button
              onClick={onOpenMiniStatement}
              className="flex flex-col items-center gap-1.5 group cursor-pointer"
            >
              <div className="w-12 h-12 rounded-full bg-white shadow-[0_2px_8px_rgba(15,23,42,0.06)] border border-slate-100/80 flex items-center justify-center text-[#5c1286] group-hover:scale-105 transition-transform">
                <svg viewBox="0 0 24 24" className="w-5.5 h-5.5">
                  <path
                    d="M 5 2 L 7.5 4 L 10 2 L 12.5 4 L 15 2 L 17.5 4 L 20 2 L 20 22 L 17.5 20 L 15 22 L 12.5 20 L 10 22 L 7.5 20 L 5 22 Z"
                    fill="#5c1286"
                  />
                  <line x1="8" y1="8" x2="16" y2="8" stroke="white" strokeWidth="1.8" strokeLinecap="round" />
                  <line x1="8" y1="12" x2="16" y2="12" stroke="white" strokeWidth="1.8" strokeLinecap="round" />
                  <line x1="8" y1="16" x2="14" y2="16" stroke="white" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              </div>
              <span className="text-[11px] font-semibold text-[#4a1272] leading-tight">
                {currentLang === 'am' ? 'የሒሳብ መግለጫ' : 'Mini Statement'}
              </span>
            </button>

            {/* Button 3: Cards */}
            <button
              onClick={onOpenCards}
              className="flex flex-col items-center gap-1.5 group cursor-pointer"
            >
              <div className="w-12 h-12 rounded-full bg-white shadow-[0_2px_8px_rgba(15,23,42,0.06)] border border-slate-100/80 flex items-center justify-center text-[#5c1286] group-hover:scale-105 transition-transform">
                <svg viewBox="0 0 24 24" className="w-5.5 h-5.5 text-[#5c1286]" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2.5" y="5" width="19" height="14" rx="2.5" />
                  <line x1="2.5" y1="9.5" x2="21.5" y2="9.5" strokeWidth="2.5" />
                  <line x1="6" y1="14.5" x2="10" y2="14.5" strokeWidth="2.2" />
                </svg>
              </div>
              <span className="text-[11px] font-semibold text-[#4a1272] leading-tight">
                {currentLang === 'am' ? 'ካርዶች' : 'Cards'}
              </span>
            </button>

            {/* Button 4: Bill Share + Carousel Arrow */}
            <div className="relative">
              <button
                onClick={onOpenBillShare}
                className="flex flex-col items-center gap-1.5 group cursor-pointer w-full"
              >
                <div className="w-12 h-12 rounded-full bg-white shadow-[0_2px_8px_rgba(15,23,42,0.06)] border border-slate-100/80 flex items-center justify-center text-[#5c1286] group-hover:scale-105 transition-transform">
                  <svg viewBox="0 0 24 24" className="w-5.5 h-5.5 text-[#5c1286]" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="12" y1="20" x2="12" y2="13" />
                    <path d="M 12 13 Q 9 11 6.5 7.5" />
                    <path d="M 5.5 10.5 L 6.5 7 L 10 7.5" />
                    <path d="M 12 13 Q 15 11 17.5 7.5" />
                    <path d="M 14 7.5 L 17.5 7 L 18.5 10.5" />
                  </svg>
                </div>
                <span className="text-[11px] font-semibold text-[#4a1272] leading-tight">
                  {currentLang === 'am' ? 'ክፍያ ማጋራት' : 'Bill Share'}
                </span>
              </button>
              <button
                onClick={onOpenCards}
                className="absolute -right-0.5 top-7 w-5.5 h-5.5 rounded-full bg-white shadow-md border border-slate-200/70 flex items-center justify-center text-slate-600 hover:text-[#4a1272] cursor-pointer"
                aria-label="More options"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* 1. Primary & Lifestyle Service Cards matching reference photo size & colors */}
          <div className="grid grid-cols-2 gap-3 pt-0.5">
            {/* Card 1: CBE Transfer */}
            <button
              onClick={onOpenTransfer}
              className="px-3.5 py-3 bg-white rounded-2xl shadow-[0_2px_10px_rgba(15,23,42,0.05)] border border-slate-100/80 hover:border-[#5c1286]/25 flex items-center gap-3 text-left transition-all cursor-pointer h-[64px] group"
            >
              <div className="w-9 h-9 rounded-full bg-[#fdeaea] text-[#e04f4f] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <ArrowUpRight className="w-4.5 h-4.5 stroke-[2.3]" />
              </div>
              <div className="min-w-0">
                <div className="text-[13px] font-bold text-[#4a1272] leading-tight truncate">
                  {currentLang === 'am' ? 'የንግድ ባንክ ዝውውር' : 'CBE Transfer'}
                </div>
                <div className="text-[10.5px] font-medium text-slate-400 leading-tight mt-0.5">
                  {currentLang === 'am' ? 'ብር ላክ' : 'Send Money'}
                </div>
              </div>
            </button>

            {/* Card 2: Receive */}
            <button
              onClick={onOpenReceiveModal}
              className="px-3.5 py-3 bg-white rounded-2xl shadow-[0_2px_10px_rgba(15,23,42,0.05)] border border-slate-100/80 hover:border-emerald-400/40 flex items-center gap-3 text-left transition-all cursor-pointer h-[64px] group"
            >
              <div className="w-9 h-9 rounded-full bg-[#e5f5eb] text-[#49b675] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <ArrowDownLeft className="w-4.5 h-4.5 stroke-[2.3]" />
              </div>
              <div className="min-w-0">
                <div className="text-[13px] font-bold text-[#4a1272] leading-tight truncate">
                  {currentLang === 'am' ? 'ገንዘብ መቀበያ' : 'Receive'}
                </div>
                <div className="text-[10.5px] font-medium text-slate-400 leading-tight mt-0.5">
                  {currentLang === 'am' ? 'ክፍያ ተቀበል' : 'Get Paid'}
                </div>
              </div>
            </button>

            {/* Card 3: Airtime */}
            <button
              onClick={onOpenAirtime}
              className="p-3.5 bg-white rounded-2xl shadow-[0_2px_10px_rgba(15,23,42,0.05)] border border-slate-100/80 hover:border-[#5c1286]/25 flex flex-col items-center justify-center gap-2 text-center transition-all cursor-pointer h-[94px] group"
            >
              <Phone className="w-7 h-7 stroke-[2] fill-[#5e148a] text-[#5e148a] group-hover:scale-105 transition-transform" />
              <div className="text-[12px] font-bold text-[#4a1272] leading-tight">
                {currentLang === 'am' ? 'ሞባይል ካርድ' : 'Airtime'}
              </div>
            </button>

            {/* Card 4: Other Transfers */}
            <button
              onClick={onOpenOtherTransfers}
              className="p-3.5 bg-white rounded-2xl shadow-[0_2px_10px_rgba(15,23,42,0.05)] border border-slate-100/80 hover:border-[#5c1286]/25 flex flex-col items-center justify-center gap-2 text-center transition-all cursor-pointer h-[94px] group"
            >
              <RefreshCw className="w-7 h-7 stroke-[2.4] text-[#5e148a] group-hover:rotate-45 transition-transform" />
              <div className="text-[12px] font-bold text-[#4a1272] leading-tight">
                {currentLang === 'am' ? 'ሌሎች ዝውውሮች' : 'Other Transfers'}
              </div>
            </button>

            {/* Card 5: CBEBirr */}
            <button
              onClick={onOpenCbeBirr}
              className="p-3.5 bg-white rounded-2xl shadow-[0_2px_10px_rgba(15,23,42,0.05)] border border-slate-100/80 hover:border-[#5c1286]/25 flex flex-col items-center justify-center gap-2 text-center transition-all cursor-pointer h-[94px] group"
            >
              <Wallet className="w-7 h-7 text-[#5e148a] fill-[#5e148a] group-hover:scale-105 transition-transform" />
              <div className="text-[12px] font-bold text-[#4a1272] leading-tight">
                {currentLang === 'am' ? 'ንግድ ባንክ ብር' : 'CBEBirr'}
              </div>
            </button>

            {/* Card 6: Bills & Utilities */}
            <button
              onClick={onOpenBills}
              className="p-3.5 bg-white rounded-2xl shadow-[0_2px_10px_rgba(15,23,42,0.05)] border border-slate-100/80 hover:border-[#5c1286]/25 flex flex-col items-center justify-center gap-2 text-center transition-all cursor-pointer h-[94px] group"
            >
              <svg viewBox="0 0 24 24" className="w-7 h-7 group-hover:scale-105 transition-transform">
                <path
                  d="M 5 2 L 7.5 4 L 10 2 L 12.5 4 L 15 2 L 17.5 4 L 20 2 L 20 22 L 17.5 20 L 15 22 L 12.5 20 L 10 22 L 7.5 20 L 5 22 Z"
                  fill="#5e148a"
                />
                <line x1="8" y1="8" x2="16" y2="8" stroke="white" strokeWidth="1.8" strokeLinecap="round" />
                <line x1="8" y1="12" x2="16" y2="12" stroke="white" strokeWidth="1.8" strokeLinecap="round" />
                <line x1="8" y1="16" x2="14" y2="16" stroke="white" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
              <div className="text-[12px] font-bold text-[#4a1272] leading-tight">
                {currentLang === 'am' ? 'ክፍያዎች' : 'Bills & Utilities'}
              </div>
            </button>

            {/* 7. Banking */}
            <button
              onClick={onOpenTransfer}
              className="p-3.5 bg-white rounded-2xl shadow-[0_2px_10px_rgba(15,23,42,0.05)] border border-slate-100/80 hover:border-[#5c1286]/25 flex flex-col items-center justify-center gap-2 text-center transition-all cursor-pointer h-[94px] group"
            >
              <Landmark className="w-7 h-7 stroke-[2] text-[#5e148a] group-hover:scale-105 transition-transform" />
              <span className="text-[12px] font-bold text-[#4a1272] leading-tight">
                {currentLang === 'am' ? 'ባንክ' : 'Banking'}
              </span>
            </button>

            {/* 8. Government Services */}
            <button
              onClick={onOpenBills}
              className="p-3.5 bg-white rounded-2xl shadow-[0_2px_10px_rgba(15,23,42,0.05)] border border-slate-100/80 hover:border-[#5c1286]/25 flex flex-col items-center justify-center gap-2 text-center transition-all cursor-pointer h-[94px] group"
            >
              <Building2 className="w-7 h-7 stroke-[2] text-[#5e148a] group-hover:scale-105 transition-transform" />
              <span className="text-[12px] font-bold text-[#4a1272] leading-tight">
                {currentLang === 'am' ? 'የመንግስት አገልግሎቶች' : 'Government Services'}
              </span>
            </button>

            {/* 9. Pay to Merchant */}
            <button
              onClick={onOpenReceiveQr}
              className="p-3.5 bg-white rounded-2xl shadow-[0_2px_10px_rgba(15,23,42,0.05)] border border-slate-100/80 hover:border-[#5c1286]/25 flex flex-col items-center justify-center gap-2 text-center transition-all cursor-pointer h-[94px] group"
            >
              <Store className="w-7 h-7 stroke-[2] text-[#5e148a] group-hover:scale-105 transition-transform" />
              <span className="text-[12px] font-bold text-[#4a1272] leading-tight">
                {currentLang === 'am' ? 'ለነጋዴ ክፍያ' : 'Pay to Merchant'}
              </span>
            </button>

            {/* 10. Payment Request */}
            <button
              onClick={onOpenReceiveModal}
              className="p-3.5 bg-white rounded-2xl shadow-[0_2px_10px_rgba(15,23,42,0.05)] border border-slate-100/80 hover:border-[#5c1286]/25 flex flex-col items-center justify-center gap-2 text-center transition-all cursor-pointer h-[94px] group"
            >
              <Send className="w-7 h-7 stroke-[2] fill-[#5e148a] text-[#5e148a] group-hover:scale-105 transition-transform" />
              <span className="text-[12px] font-bold text-[#4a1272] leading-tight">
                {currentLang === 'am' ? 'የክፍያ ጥያቄ' : 'Payment Request'}
              </span>
            </button>

            {/* 11. Travel */}
            <button
              onClick={onOpenBills}
              className="p-3.5 bg-white rounded-2xl shadow-[0_2px_10px_rgba(15,23,42,0.05)] border border-slate-100/80 hover:border-[#5c1286]/25 flex flex-col items-center justify-center gap-2 text-center transition-all cursor-pointer h-[94px] group"
            >
              <Plane className="w-7 h-7 stroke-[2] fill-[#5e148a] text-[#5e148a] group-hover:scale-105 transition-transform" />
              <span className="text-[12px] font-bold text-[#4a1272] leading-tight">
                {currentLang === 'am' ? 'ጉዞ' : 'Travel'}
              </span>
            </button>

            {/* 12. Shopping */}
            <button
              onClick={onOpenBills}
              className="p-3.5 bg-white rounded-2xl shadow-[0_2px_10px_rgba(15,23,42,0.05)] border border-slate-100/80 hover:border-[#5c1286]/25 flex flex-col items-center justify-center gap-2 text-center transition-all cursor-pointer h-[94px] group"
            >
              <ShoppingCart className="w-7 h-7 stroke-[2] fill-[#5e148a] text-[#5e148a] group-hover:scale-105 transition-transform" />
              <span className="text-[12px] font-bold text-[#4a1272] leading-tight">
                {currentLang === 'am' ? 'ግዢ' : 'Shopping'}
              </span>
            </button>

            {/* 13. Entertainment */}
            <button
              onClick={onOpenBills}
              className="p-3.5 bg-white rounded-2xl shadow-[0_2px_10px_rgba(15,23,42,0.05)] border border-slate-100/80 hover:border-[#5c1286]/25 flex flex-col items-center justify-center gap-2 text-center transition-all cursor-pointer h-[94px] group"
            >
              <Film className="w-7 h-7 stroke-[2] text-[#5e148a] group-hover:scale-105 transition-transform" />
              <span className="text-[12px] font-bold text-[#4a1272] leading-tight">
                {currentLang === 'am' ? 'መዝናኛ' : 'Entertainment'}
              </span>
            </button>

            {/* 14. Pay for */}
            <button
              onClick={onOpenAirtime}
              className="p-3.5 bg-white rounded-2xl shadow-[0_2px_10px_rgba(15,23,42,0.05)] border border-slate-100/80 hover:border-[#5c1286]/25 flex flex-col items-center justify-center gap-2 text-center transition-all cursor-pointer h-[94px] group"
            >
              <HandCoins className="w-7 h-7 stroke-[2] text-[#5e148a] group-hover:scale-105 transition-transform" />
              <span className="text-[12px] font-bold text-[#4a1272] leading-tight">
                {currentLang === 'am' ? 'ክፍያ መፈጸሚያ' : 'Pay for'}
              </span>
            </button>

            {/* 15. Tax Payment */}
            <button
              onClick={onOpenBills}
              className="p-3.5 bg-white rounded-2xl shadow-[0_2px_10px_rgba(15,23,42,0.05)] border border-slate-100/80 hover:border-[#5c1286]/25 flex flex-col items-center justify-center gap-2 text-center transition-all cursor-pointer h-[94px] group"
            >
              <Receipt className="w-7 h-7 stroke-[2] text-[#5e148a] group-hover:scale-105 transition-transform" />
              <span className="text-[12px] font-bold text-[#4a1272] leading-tight">
                {currentLang === 'am' ? 'የግብር ክፍያ' : 'Tax Payment'}
              </span>
            </button>

            {/* 16. Ethiopian Shipping & Logistics */}
            <button
              onClick={onOpenBills}
              className="p-3.5 bg-white rounded-2xl shadow-[0_2px_10px_rgba(15,23,42,0.05)] border border-slate-100/80 hover:border-[#5c1286]/25 flex flex-col items-center justify-center gap-1.5 text-center transition-all cursor-pointer h-[94px] group"
            >
              <LayoutGrid className="w-7 h-7 stroke-[2] fill-[#5e148a] text-[#5e148a] group-hover:scale-105 transition-transform" />
              <span className="text-[11px] font-bold text-[#4a1272] leading-tight">
                {currentLang === 'am' ? 'የኢትዮጵያ ባሕር ትራንስፖርት' : 'Ethiopian Shipping & Logistics'}
              </span>
            </button>

            {/* 17. CBE Fast Loan */}
            <button
              onClick={onOpenCashOut}
              className="p-3.5 bg-white rounded-2xl shadow-[0_2px_10px_rgba(15,23,42,0.05)] border border-slate-100/80 hover:border-[#5c1286]/25 flex flex-col items-center justify-center gap-2 text-center transition-all cursor-pointer h-[94px] group"
            >
              <BadgeDollarSign className="w-7 h-7 stroke-[2] text-[#5e148a] group-hover:scale-105 transition-transform" />
              <span className="text-[12px] font-bold text-[#4a1272] leading-tight">
                {currentLang === 'am' ? 'CBE ፈጣን ብድር' : 'CBE Fast Loan'}
              </span>
            </button>
          </div>
        </div>
      )}

      {activeNavTab === 'transactions' && (
        <div className="flex-1 flex flex-col bg-[#e9edf2] relative">
          {/* Single Gold Indicator matching Home */}
          <div className="flex items-center justify-center py-2 relative z-10 bg-[#e9edf2]">
            <div className="w-5 h-1.5 rounded-full bg-[#ba9135]" />
          </div>

          {/* Container body */}
          <div className="bg-white rounded-t-[28px] px-5 pt-5 pb-6 relative z-20 flex-1 flex flex-col shadow-xs animate-in slide-in-from-bottom-4 duration-300">
            {/* Filter Tabs & Search Icon matching image exactly */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 mb-4 relative">
              <div className="flex items-center gap-6 text-sm font-bold">
                <button
                  onClick={() => { setTxFilterType('all'); }}
                  className={`pb-2.5 relative font-extrabold text-[13px] transition-colors cursor-pointer ${txFilterType === 'all' ? 'text-[#461a84]' : 'text-slate-400'}`}
                >
                  All
                  {txFilterType === 'all' && <div className="absolute bottom-0 left-0 right-0 h-0.75 bg-[#461a84] rounded-full animate-in fade-in" />}
                </button>
                <button
                  onClick={() => { setTxFilterType('debited'); }}
                  className={`pb-2.5 relative font-extrabold text-[13px] transition-colors cursor-pointer ${txFilterType === 'debited' ? 'text-[#461a84]' : 'text-slate-400'}`}
                >
                  Debited
                  {txFilterType === 'debited' && <div className="absolute bottom-0 left-0 right-0 h-0.75 bg-[#461a84] rounded-full animate-in fade-in" />}
                </button>
                <button
                  onClick={() => { setTxFilterType('credited'); }}
                  className={`pb-2.5 relative font-extrabold text-[13px] transition-colors cursor-pointer ${txFilterType === 'credited' ? 'text-[#461a84]' : 'text-slate-400'}`}
                >
                  Credited
                  {txFilterType === 'credited' && <div className="absolute bottom-0 left-0 right-0 h-0.75 bg-[#461a84] rounded-full animate-in fade-in" />}
                </button>
              </div>
              
              <button
                onClick={() => setShowTxSearchInput(!showTxSearchInput)}
                className={`p-1.5 rounded-full transition-colors cursor-pointer ${showTxSearchInput ? 'bg-[#461a84]/10 text-[#461a84]' : 'text-slate-500 hover:text-[#461a84]'}`}
              >
                <Search className="w-5 h-5 stroke-[2.3]" />
              </button>
            </div>

            {/* Dynamic Interactive Search Bar */}
            {showTxSearchInput && (
              <div className="mb-4 animate-in slide-in-from-top-2 duration-200">
                <input
                  autoFocus
                  type="text"
                  placeholder={currentLang === 'am' ? 'በስም ወይም በምድብ ፈልግ...' : 'Search transactions...'}
                  value={txSearchQuery}
                  onChange={(e) => setTxSearchQuery(e.target.value)}
                  className="w-full px-4 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:border-[#461a84] font-semibold text-slate-800 placeholder-slate-400"
                />
              </div>
            )}

            {/* Scrollable Transaction Ledger Items (Exactly matching image slips!) */}
            <div className="space-y-3.5 flex-1 overflow-y-auto max-h-[460px] pr-0.5">
              {filteredTxs.length > 0 ? (
                filteredTxs.map((tx: any) => {
                  const isInflow = tx.type === 'inflow';
                  // For debited/outflow transfers, display the person you sent money to (receiverName)!
                  // For credited/inflow transfers, display who sent you money (senderName)!
                  const rawName = isInflow
                    ? (tx.senderName || 'Deposit')
                    : (tx.receiverName || tx.senderName || 'Transfer');
                  const partyName = formatCbeName(rawName);
                  
                  return (
                    <div
                      key={tx.id}
                      onClick={() => onOpenReceipt?.(tx)}
                      className="w-full bg-[#f8f9fa] hover:bg-slate-100 p-4 rounded-[22px] border border-slate-100 flex items-center justify-between transition-all cursor-pointer active:scale-[0.99] group shadow-2xs"
                    >
                      <div className="flex items-center gap-3">
                        {/* Transaction Icon / Logo */}
                        {tx.category === 'Airtime Topup' && tx.receiverBank?.toLowerCase().includes('ethio') ? (
                          <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 bg-white border border-slate-100 p-1.5 shadow-xs">
                            <img src="/ethio_telecom.svg" className="w-full h-full object-contain" alt="Ethio" />
                          </div>
                        ) : tx.category === 'Airtime Topup' && tx.receiverBank?.toLowerCase().includes('safari') ? (
                          <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 bg-white border border-slate-100 p-1.5 shadow-xs">
                            <img src="/safaricom.svg" className="w-full h-full object-contain rounded-full" alt="Safaricom" />
                          </div>
                        ) : tx.category === 'Telebirr Transfer' || tx.transferMode === 'cbe_birr' ? (
                          <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 bg-white border border-slate-100 p-1.5 shadow-xs">
                            <img src="/cbe_birr.svg" className="w-full h-full object-contain" alt="CBE Birr" />
                          </div>
                        ) : isInflow ? (
                          <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 bg-emerald-50 text-emerald-500" title="Credit / Deposit">
                            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                              <line x1="12" y1="5" x2="12" y2="19"></line>
                              <polyline points="19 12 12 19 5 12"></polyline>
                            </svg>
                          </div>
                        ) : (
                          <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 bg-rose-50 text-rose-500" title="Debit / Outflow">
                            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                              <line x1="12" y1="19" x2="12" y2="5"></line>
                              <polyline points="5 12 12 5 19 12"></polyline>
                            </svg>
                          </div>
                        )}
                        
                        <div className="space-y-0.5 text-left">
                          <h4 className="font-extrabold text-[#461a84] text-[12.5px] leading-tight group-hover:text-purple-900 transition-colors truncate max-w-[150px]">
                            {partyName}
                          </h4>
                          <p className="text-[10px] text-slate-400 font-bold font-mono">
                            {formatTxDate(tx.timestamp)}
                          </p>
                        </div>
                      </div>

                      <div className="text-right space-y-1.5 shrink-0">
                        {/* Dynamic Amount text and color matching inflow (green +) or outflow (red -) */}
                        <span className={`text-[13px] font-extrabold tracking-wide font-mono ${isInflow ? 'text-emerald-500' : 'text-rose-500'}`}>
                          {isInflow ? '+' : '-'}{formatCurrency(tx.amount, '').trim()} ETB
                        </span>
                        <div className="text-[7.5px] font-extrabold tracking-wider text-purple-700 bg-purple-50 border border-purple-100/70 px-2 py-0.5 rounded-md text-center uppercase block font-sans">
                          {tx.category || 'ACCOUNT TO ACCOUNT'}
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="flex flex-col items-center justify-center py-20 text-slate-400 text-center">
                  <p className="text-xs font-bold">{currentLang === 'am' ? 'ምንም ዝውውር አልተገኘም' : 'No transactions found'}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeNavTab === 'settings' && (
        <div className="flex-1 flex flex-col bg-[#461a84] relative">
          
          {settingsSubView === 'main' ? (
            /* ================= MAIN SETTINGS VIEW ================= */
            <div className="bg-[#f8f9fa] px-5 pt-6 pb-36 relative z-20 flex-1 flex flex-col shadow-xs animate-in slide-in-from-bottom-4 duration-300 text-left overflow-y-auto">
              
              {/* Preferences Section */}
              <div className="space-y-3">
                <h3 className="text-[#461a84] font-extrabold text-[14px] sm:text-[15px] px-1 tracking-wide">
                  Preferences
                </h3>
                
                {/* 1. Language Box */}
                <button
                  onClick={() => setShowLangModal(true)}
                  className="w-full bg-white p-4 rounded-[18px] border border-slate-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)] flex items-center justify-between hover:border-purple-300 transition-all cursor-pointer text-left active:scale-[0.99]"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-purple-50 flex items-center justify-center text-[#461a84]">
                      <Globe className="w-5 h-5 stroke-[2]" />
                    </div>
                    <div>
                      <h4 className="font-extrabold text-slate-800 text-[12.5px] leading-tight">
                        Language
                      </h4>
                      <p className="text-[10.5px] text-slate-400 font-bold mt-0.5">
                        {currentLang === 'am' ? 'አማርኛ' : 'English'}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-4.5 h-4.5 text-slate-300" />
                </button>

                {/* 2. Account Preferences */}
                <button
                  onClick={() => setSettingsSubView('account_pref')}
                  className="w-full bg-white p-4 rounded-[18px] border border-slate-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)] flex items-center justify-between hover:border-purple-300 transition-all cursor-pointer text-left active:scale-[0.99]"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-purple-50 flex items-center justify-center text-[#461a84]">
                      <UserCog className="w-5 h-5 stroke-[2]" />
                    </div>
                    <div>
                      <h4 className="font-extrabold text-slate-800 text-[12.5px] leading-tight">
                        Account Preferences
                      </h4>
                      <p className="text-[10.5px] text-slate-400 font-bold mt-0.5">
                        Configure layout & balance
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-4.5 h-4.5 text-slate-300" />
                </button>

                {/* 3. Notification Preferences */}
                <button
                  onClick={() => setSettingsSubView('notifications')}
                  className="w-full bg-white p-4 rounded-[18px] border border-slate-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)] flex items-center justify-between hover:border-purple-300 transition-all cursor-pointer text-left active:scale-[0.99]"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-purple-50 flex items-center justify-center text-[#461a84]">
                      <Bell className="w-5 h-5 stroke-[2]" />
                    </div>
                    <div>
                      <h4 className="font-extrabold text-slate-800 text-[12.5px] leading-tight">
                        Notification Preferences
                      </h4>
                      <p className="text-[10.5px] text-slate-400 font-bold mt-0.5">
                        SMS & Push alerts active
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-4.5 h-4.5 text-slate-300" />
                </button>
              </div>

              {/* Security Settings Section */}
              <div className="space-y-3 mt-6">
                <h3 className="text-[#461a84] font-extrabold text-[14px] sm:text-[15px] px-1 tracking-wide">
                  Security Settings
                </h3>

                {/* 1. Biometric Login (Disabled for now) */}
                <button
                  onClick={() => setSettingsSubView('biometric')}
                  className="w-full bg-white p-4 rounded-[18px] border border-slate-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)] flex items-center justify-between hover:border-slate-200 transition-all cursor-pointer text-left active:scale-[0.99]"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                      <Fingerprint className="w-5 h-5 stroke-[2]" />
                    </div>
                    <div>
                      <h4 className="font-extrabold text-slate-700 text-[12.5px] leading-tight">
                        Biometric Login
                      </h4>
                      <p className="text-[10.5px] text-slate-400 font-bold mt-0.5">
                        {currentLang === 'am' ? 'ለጊዜው ጠፍቷል (Off)' : 'Off for now'}
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-slate-100 text-slate-500">
                    OFF
                  </span>
                </button>

                {/* 2. Change PIN */}
                <button
                  onClick={() => {
                    setSettingsSubView('change_pin');
                    setPinChangeError('');
                    setPinChangeSuccess('');
                    setCurrentPinInput('');
                    setNewPinInput('');
                    setConfirmNewPinInput('');
                    setShowCurrentPin(false);
                    setShowNewPin(false);
                    setShowConfirmNewPin(false);
                  }}
                  className="w-full bg-white p-4 rounded-[18px] border border-slate-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)] flex items-center justify-between hover:border-purple-300 transition-all cursor-pointer text-left active:scale-[0.99]"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-purple-50 flex items-center justify-center text-[#461a84]">
                      <Key className="w-5 h-5 stroke-[2]" />
                    </div>
                    <div>
                      <h4 className="font-extrabold text-slate-800 text-[12.5px] leading-tight">
                        Change PIN
                      </h4>
                      <p className="text-[10.5px] text-slate-400 font-bold mt-0.5">
                        Update your 6-digit mobile PIN
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-4.5 h-4.5 text-slate-300" />
                </button>

                {/* PWA Install Button */}
                {(isInstallable || isIOS) && !isInstalled && (
                  <button
                    onClick={() => {
                      if (isIOS) setShowIOSGuide(true);
                      else install();
                    }}
                    className="w-full bg-[#461a84]/5 p-4 rounded-[18px] border border-[#461a84]/20 shadow-[0_2px_10px_rgba(0,0,0,0.02)] flex items-center justify-between hover:border-[#461a84]/40 transition-all cursor-pointer text-left active:scale-[0.99] group"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-[#461a84] flex items-center justify-center text-white group-hover:scale-110 transition-transform">
                        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                          <polyline points="7 10 12 15 17 10" />
                          <line x1="12" y1="15" x2="12" y2="3" />
                        </svg>
                      </div>
                      <div>
                        <h4 className="font-extrabold text-[#461a84] text-[12.5px] leading-tight">
                          Install Application
                        </h4>
                        <p className="text-[10.5px] text-slate-400 font-bold mt-0.5">
                          Add CBE Mobile to your home screen
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4.5 h-4.5 text-[#461a84]/40" />
                  </button>
                )}

                {/* 3. Change Passphrase */}
                <button
                  onClick={() => setSettingsSubView('change_passphrase')}
                  className="w-full bg-white p-4 rounded-[18px] border border-slate-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)] flex items-center justify-between hover:border-purple-300 transition-all cursor-pointer text-left active:scale-[0.99]"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-purple-50 flex items-center justify-center text-[#461a84]">
                      <Lock className="w-5 h-5 stroke-[2]" />
                    </div>
                    <div>
                      <h4 className="font-extrabold text-slate-800 text-[12.5px] leading-tight">
                        Change Passphrase
                      </h4>
                      <p className="text-[10.5px] text-slate-400 font-bold mt-0.5">
                        Set login sentence phrase
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-4.5 h-4.5 text-slate-300" />
                </button>

                {/* 4. Log out Box in Red matching the image exactly */}
                <button
                  onClick={onLogout}
                  className="w-full bg-white p-4 rounded-[18px] border border-slate-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)] flex items-center justify-between hover:border-rose-300 transition-all cursor-pointer text-left active:scale-[0.99]"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-rose-50 flex items-center justify-center text-rose-500">
                      <LogOut className="w-5 h-5 stroke-[2]" />
                    </div>
                    <div>
                      <h4 className="font-extrabold text-rose-500 text-[12.5px] leading-tight">
                        Log out
                      </h4>
                      <p className="text-[10.5px] text-rose-400/80 font-bold mt-0.5">
                        Sign out of this session
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-4.5 h-4.5 text-rose-300" />
                </button>
              </div>

              {/* Version & Privacy Footer matching Screenshot_20261002-100902.jpg */}
              <div className="text-center pt-8 pb-4 mt-auto shrink-0 space-y-1">
                <p className="text-[10.5px] font-extrabold text-slate-400">
                  Version: 1.0
                </p>
                <div className="flex items-center justify-center gap-1.5 text-[10.5px] font-extrabold text-[#461a84] underline-offset-2">
                  <span
                    onClick={() => {
                      setPrivacyModalType('privacy');
                      setShowPrivacyModal(true);
                    }}
                    className="hover:underline cursor-pointer text-slate-500 hover:text-[#461a84] transition-colors"
                  >
                    Privacy policy
                  </span>
                  <span className="text-slate-300">|</span>
                  <span
                    onClick={() => {
                      setPrivacyModalType('terms');
                      setShowPrivacyModal(true);
                    }}
                    className="hover:underline cursor-pointer text-slate-500 hover:text-[#461a84] transition-colors"
                  >
                    Terms and Conditions
                  </span>
                </div>
              </div>

            </div>
          ) : (
            /* ================= SUB-VIEWS FOR INTERACTIVE PREFERENCES ================= */
            <div className="bg-[#e9edf2] px-5 pt-5 pb-24 relative z-20 flex-1 flex flex-col shadow-xs animate-in slide-in-from-right-4 duration-200 text-left overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
              
              {/* Subview Header */}
              <div className="flex items-center gap-3 border-b border-slate-100 pb-4 mb-5">
                <button
                  onClick={() => setSettingsSubView('main')}
                  className="w-8 h-8 rounded-full bg-purple-50 flex items-center justify-center text-[#461a84] cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5 stroke-[2.5]" />
                </button>
                <h4 className="font-extrabold text-[#461a84] text-sm uppercase tracking-wider">
                  {settingsSubView === 'change_pin' && 'Change PIN'}
                  {settingsSubView === 'account_pref' && 'Account Preferences'}
                  {settingsSubView === 'notifications' && 'Notification Preferences'}
                  {settingsSubView === 'biometric' && 'Biometric Login'}
                  {settingsSubView === 'change_passphrase' && 'Change Passphrase'}
                </h4>
              </div>

              {/* Subview Body Content */}
              {settingsSubView === 'change_pin' && (
                <div className="space-y-4">
                  <p className="text-xs text-slate-400 font-semibold leading-relaxed">
                    Update your 6-digit mobile banking PIN securely. Keep it private.
                  </p>

                  <div className="space-y-3.5">
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Current PIN</label>
                      <div className="relative">
                        <input
                          type={showCurrentPin ? 'text' : 'password'}
                          inputMode="numeric"
                          maxLength={6}
                          placeholder="Enter current PIN"
                          value={currentPinInput}
                          onChange={(e) => {
                            setPinChangeError('');
                            setCurrentPinInput(e.target.value.replace(/\D/g, ''));
                          }}
                          className="w-full p-3.5 pr-11 bg-slate-50 border border-slate-200 rounded-2xl font-bold font-mono tracking-widest text-sm focus:border-[#461a84] outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowCurrentPin((prev) => !prev)}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#461a84] cursor-pointer"
                        >
                          {showCurrentPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">New PIN (6 digits)</label>
                      <div className="relative">
                        <input
                          type={showNewPin ? 'text' : 'password'}
                          inputMode="numeric"
                          maxLength={6}
                          placeholder="Enter new 6-digit PIN"
                          value={newPinInput}
                          onChange={(e) => {
                            setPinChangeError('');
                            setNewPinInput(e.target.value.replace(/\D/g, ''));
                          }}
                          className="w-full p-3.5 pr-11 bg-slate-50 border border-slate-200 rounded-2xl font-bold font-mono tracking-widest text-sm focus:border-[#461a84] outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPin((prev) => !prev)}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#461a84] cursor-pointer"
                        >
                          {showNewPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Confirm New PIN (6 digits)</label>
                      <div className="relative">
                        <input
                          type={showConfirmNewPin ? 'text' : 'password'}
                          inputMode="numeric"
                          maxLength={6}
                          placeholder="Re-enter new 6-digit PIN"
                          value={confirmNewPinInput}
                          onChange={(e) => {
                            setPinChangeError('');
                            setConfirmNewPinInput(e.target.value.replace(/\D/g, ''));
                          }}
                          className="w-full p-3.5 pr-11 bg-slate-50 border border-slate-200 rounded-2xl font-bold font-mono tracking-widest text-sm focus:border-[#461a84] outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmNewPin((prev) => !prev)}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#461a84] cursor-pointer"
                        >
                          {showConfirmNewPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {pinChangeError && (
                      <p className="text-xs font-bold text-rose-500 bg-rose-50 p-2.5 rounded-xl border border-rose-100 text-center">{pinChangeError}</p>
                    )}
                    {pinChangeSuccess && (
                      <p className="text-xs font-bold text-emerald-600 bg-emerald-50 p-2.5 rounded-xl border border-emerald-100 text-center">{pinChangeSuccess}</p>
                    )}

                    <button
                      type="button"
                      onClick={async () => {
                        setPinChangeError('');
                        setPinChangeSuccess('');
                        const cleanCurrent = currentPinInput.trim();
                        const cleanNew = newPinInput.trim();
                        const cleanConfirm = confirmNewPinInput.trim();
                        if (!cleanCurrent || !cleanNew || !cleanConfirm) {
                          setPinChangeError('Please fill in all PIN fields.');
                          return;
                        }
                        const expected = (userPin || localStorage.getItem('cbe_custom_pin') || '1234').trim();
                        if (cleanCurrent !== expected) {
                          setPinChangeError('Incorrect current PIN.');
                          return;
                        }
                        if (cleanNew.length !== 6) {
                          setPinChangeError('New PIN must be exactly 6 digits.');
                          return;
                        }
                        if (cleanNew !== cleanConfirm) {
                          setPinChangeError('New PIN and confirmation do not match.');
                          return;
                        }
                        if (onUpdatePin) {
                          await onUpdatePin(cleanNew);
                        } else {
                          localStorage.setItem('cbe_custom_pin', cleanNew);
                        }
                        setPinChangeSuccess('Your 6-digit PIN has been successfully changed!');
                        setCurrentPinInput('');
                        setNewPinInput('');
                        setConfirmNewPinInput('');
                      }}
                      className="w-full py-4 bg-[#461a84] hover:bg-[#3a146f] text-white font-extrabold text-xs rounded-full shadow-md cursor-pointer transition-all mt-4"
                    >
                      Update Mobile PIN
                    </button>
                  </div>
                </div>
              )}

              {settingsSubView === 'account_pref' && (
                <div className="space-y-4">
                  <p className="text-xs text-slate-500 font-semibold">
                    Configure your account visibility and preferences.
                  </p>
                  
                  <div className="bg-white p-4.5 rounded-3xl space-y-3.5 border border-slate-100 shadow-2xs">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-700">Hide balance by default</span>
                      <input
                        type="checkbox"
                        checked={hideBalance}
                        onChange={(e) => {
                          const val = e.target.checked;
                          setHideBalance(val);
                          localStorage.setItem('cbe_hide_balance_default', String(val));
                        }}
                        className="w-4.5 h-4.5 accent-[#461a84] rounded-lg cursor-pointer"
                      />
                    </div>
                    <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                      <span className="text-xs font-bold text-slate-700">Enable Shake to Refresh</span>
                      <input
                        type="checkbox"
                        checked={shakeToRefresh}
                        onChange={(e) => {
                          const val = e.target.checked;
                          setShakeToRefresh(val);
                          localStorage.setItem('cbe_shake_refresh', String(val));
                        }}
                        className="w-4.5 h-4.5 accent-[#461a84] cursor-pointer"
                      />
                    </div>
                  </div>

                  {onOpenMyInfo && (
                    <button
                      type="button"
                      onClick={onOpenMyInfo}
                      className="w-full py-3.5 bg-[#461a84] hover:bg-[#3a146f] text-white font-extrabold text-xs rounded-full shadow-md cursor-pointer transition-all"
                    >
                      View My Account Information
                    </button>
                  )}
                </div>
              )}

              {settingsSubView === 'notifications' && (
                <div className="space-y-4">
                  <p className="text-xs text-slate-500 font-semibold">
                    Toggle your real-time banking notifications.
                  </p>
                  
                  <div className="bg-white p-4.5 rounded-3xl space-y-4 border border-slate-100 shadow-2xs">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-xs font-bold text-slate-700 block">SMS Alerts</span>
                        <span className="text-[9.5px] text-slate-400 font-medium">Alert on transfers and deposits</span>
                      </div>
                      <input
                        type="checkbox"
                        checked={smsAlertsEnabled}
                        onChange={(e) => {
                          const val = e.target.checked;
                          setSmsAlertsEnabled(val);
                          localStorage.setItem('cbe_sms_alerts_enabled', String(val));
                        }}
                        className="w-5 h-5 accent-[#461a84] cursor-pointer"
                      />
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-100 pt-3.5">
                      <div>
                        <span className="text-xs font-bold text-slate-700 block">Push Notifications</span>
                        <span className="text-[9.5px] text-slate-400 font-medium">Offers and monthly reports</span>
                      </div>
                      <input
                        type="checkbox"
                        checked={pushNotificationsEnabled}
                        onChange={(e) => {
                          const val = e.target.checked;
                          setPushNotificationsEnabled(val);
                          localStorage.setItem('cbe_push_notifications_enabled', String(val));
                        }}
                        className="w-5 h-5 accent-[#461a84] cursor-pointer"
                      />
                    </div>
                  </div>
                </div>
              )}

              {settingsSubView === 'biometric' && (
                <div className="space-y-4">
                  <p className="text-xs text-slate-500 font-semibold leading-relaxed">
                    {currentLang === 'am'
                      ? 'የጣት አሻራ (Fingerprint / Biometric) መግቢያ ለጊዜው ጠፍቷል። እባክዎ የይለፍ ፒን (PIN) ይጠቀሙ።'
                      : 'Fingerprint / Biometric password login is turned OFF for now. Please use your PIN.'}
                  </p>

                  <div className="bg-white border border-slate-200 p-5 rounded-3xl flex items-center justify-between opacity-85">
                    <div>
                      <span className="text-xs font-bold text-slate-700 block">Fingerprint / Face ID</span>
                      <span className="text-[10px] text-slate-400 font-bold mt-0.5 block">
                        {currentLang === 'am' ? 'ለጊዜው ጠፍቷል (Off)' : 'Disabled for now'}
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={biometricEnabled}
                      disabled
                      className="w-5 h-5 accent-slate-400 cursor-not-allowed"
                    />
                  </div>
                </div>
              )}

              {settingsSubView === 'change_passphrase' && (
                <div className="space-y-4">
                  <p className="text-xs text-slate-500 font-semibold leading-relaxed">
                    Set a customized greeting login passphrase sentence.
                  </p>

                  <div className="space-y-3">
                    <input
                      type="text"
                      value={passphraseInput}
                      onChange={(e) => {
                        setPassphraseSavedMsg('');
                        setPassphraseInput(e.target.value);
                      }}
                      placeholder="e.g. Always rely on Commercial Bank!"
                      className="w-full p-4 bg-white border border-slate-200 rounded-2xl font-bold text-xs outline-none focus:border-[#461a84]"
                    />
                    {passphraseSavedMsg && (
                      <p className="text-xs font-bold text-emerald-600 bg-emerald-50 p-2.5 rounded-xl border border-emerald-100 text-center">
                        {passphraseSavedMsg}
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        localStorage.setItem('cbe_login_passphrase', passphraseInput.trim());
                        setPassphraseSavedMsg('Passphrase saved successfully!');
                        setTimeout(() => {
                          setPassphraseSavedMsg('');
                          setSettingsSubView('main');
                        }, 900);
                      }}
                      className="w-full py-3.5 bg-[#461a84] hover:bg-[#3a146f] text-white font-extrabold text-xs rounded-full shadow-md cursor-pointer"
                    >
                      Save Passphrase
                    </button>
                  </div>
                </div>
              )}

            </div>
          )}

        </div>
      )}
      </div>

      {/* Bottom Dock Navigation Bar anchored inside Phone Shell matching reference photo */}
      <div className="shrink-0 relative bg-white border-t border-slate-200/70 px-5 py-2.5 flex items-center justify-between z-30">
        {/* Floating Center Scan QR Pill - Only visible on Home Tab */}
        {activeNavTab === 'home' && (
          <div className="absolute -top-11 left-1/2 -translate-x-1/2 z-40">
            <button
              onClick={onOpenReceiveQr}
              className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#6d1499] hover:bg-[#5b1080] active:scale-95 text-white text-[13px] font-semibold shadow-[0_6px_18px_rgba(109,20,153,0.42)] cursor-pointer whitespace-nowrap"
            >
              <QrCode className="w-4.5 h-4.5 stroke-[2.1]" />
              <span className="tracking-wide">{currentLang === 'am' ? 'QR ይቃኙ' : 'Scan QR'}</span>
            </button>
          </div>
        )}

        {/* Left Tab: Home */}
        <button
          onClick={() => setActiveNavTab('home')}
          className={`flex items-center justify-center gap-2 cursor-pointer transition-all ${
            activeNavTab === 'home'
              ? 'bg-[#eee4d3] text-[#4d1274] rounded-full px-5 py-2 font-bold text-[12.5px]'
              : 'text-[#4d1274]/85 hover:bg-slate-100 rounded-full p-2.5'
          }`}
          title={currentLang === 'am' ? 'ዋና ገጽ' : 'Home'}
        >
          <Home className={`w-5 h-5 ${activeNavTab === 'home' ? 'fill-[#4d1274] stroke-[#4d1274]' : 'stroke-[2]'}`} />
          {activeNavTab === 'home' && (
            <span>{currentLang === 'am' ? 'ዋና ገጽ' : 'Home'}</span>
          )}
        </button>

        {/* Center Tab: Transactions */}
        <button
          onClick={() => setActiveNavTab('transactions')}
          className={`flex items-center justify-center gap-2 cursor-pointer transition-all ${
            activeNavTab === 'transactions'
              ? 'bg-[#eee4d3] text-[#4d1274] rounded-full px-5 py-2 font-bold text-[12.5px]'
              : 'text-[#4d1274]/85 hover:bg-slate-100 rounded-full p-2.5'
          }`}
          title={currentLang === 'am' ? 'ዝውውሮች' : 'Transactions'}
        >
          <Landmark className="w-5 h-5 stroke-[2]" />
          {activeNavTab === 'transactions' && (
            <span>{currentLang === 'am' ? 'ዝውውሮች' : 'Transactions'}</span>
          )}
        </button>

        {/* Right Tab: Settings */}
        <button
          onClick={() => setActiveNavTab('settings')}
          className={`flex items-center justify-center gap-2 cursor-pointer transition-all ${
            activeNavTab === 'settings'
              ? 'bg-[#eee4d3] text-[#4d1274] rounded-full px-5 py-2 font-bold text-[12.5px]'
              : 'text-[#4d1274]/85 hover:bg-slate-100 rounded-full p-2.5'
          }`}
          title={currentLang === 'am' ? 'ቅንብሮች' : 'Settings'}
        >
          <Settings className="w-5 h-5 stroke-[2]" />
          {activeNavTab === 'settings' && (
            <span>{currentLang === 'am' ? 'ቅንብሮች' : 'Settings'}</span>
          )}
        </button>
      </div>

      {/* Language Modal */}
      <LanguageModal
        isOpen={showLangModal}
        currentLang={currentLang}
        onSelectLang={(lang) => {
          if (onSelectLang) {
            onSelectLang(lang);
          } else if (lang !== currentLang) {
            onToggleLang();
          }
        }}
        onClose={() => setShowLangModal(false)}
      />

      {/* Full CBE SMS / Text Thread Modal matching reference screenshot */}
      <CbeSmsModal
        isOpen={showCbeSmsModal}
        onClose={() => setShowCbeSmsModal(false)}
        userName={userName}
        account={account}
        transactions={transactions}
        currentLang={currentLang}
        onOpenReceipt={onOpenReceipt}
      />

      {/* 4. Complete, Gorgeous interactive CBE Privacy Policy & Terms Modal */}
      {showPrivacyModal && (
        <div className="fixed inset-0 z-50 bg-[#121016]/80 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200 select-none">
          <div className="bg-white text-slate-800 w-full max-w-sm rounded-[32px] overflow-hidden shadow-2xl border border-slate-200 flex flex-col h-[520px] max-h-[85vh]">
            
            {/* Header bar matching branding */}
            <div className="bg-[#461a84] text-white p-4.5 flex items-center justify-between shrink-0">
              <h3 className="font-extrabold text-xs uppercase tracking-wider">
                {privacyModalType === 'privacy' ? 'CBE Privacy Policy' : 'CBE Terms & Conditions'}
              </h3>
              <button
                onClick={() => setShowPrivacyModal(false)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors cursor-pointer text-xs font-bold"
              >
                ✕
              </button>
            </div>

            {/* Scrollable body contents */}
            <div className="flex-1 p-6 overflow-y-auto text-left space-y-4 text-xs font-medium text-slate-600 leading-relaxed">
              {privacyModalType === 'privacy' ? (
                <>
                  <p className="font-bold text-slate-800 text-sm">Commercial Bank of Ethiopia (CBE)</p>
                  <p>
                    Commercial Bank of Ethiopia is highly committed to protecting and respecting your personal privacy. This Mobile Banking Privacy Policy outlines how your confidential personal information and secure transactions are safeguarded.
                  </p>
                  <h4 className="font-bold text-[#461a84] pt-1">1. Local Device Security</h4>
                  <p>
                    Your personal identification number (PIN), biometric facial templates, fingerprint configurations, and passphrases are stored strictly in an encrypted secure enclave on your local physical device. CBE never transmits, accesses, or saves these variables on our remote servers.
                  </p>
                  <h4 className="font-bold text-[#461a84] pt-1">2. Secure Transaction Ledger</h4>
                  <p>
                    To execute secure funds transfer (including Peer-to-Peer, utility bill pay, airtime top-up, and cash-out requests), our backend utilizes industry-grade end-to-end encryption protocols.
                  </p>
                  <h4 className="font-bold text-[#461a84] pt-1">3. Third-Party Access</h4>
                  <p>
                    CBE does not sell, lease, or distribute your private account details, balance logs, or contact records to any unauthorized third-party marketing entities.
                  </p>
                  <p className="text-[10px] text-slate-400 italic pt-2">
                    Last updated: October 2026. Commercial Bank of Ethiopia. All Rights Reserved.
                  </p>
                </>
              ) : (
                <>
                  <p className="font-bold text-slate-800 text-sm">CBE Mobile Banking Terms & Conditions</p>
                  <p>
                    Welcome to the Commercial Bank of Ethiopia (CBE) mobile banking service application. By accessing or executing financial transactions on this platform, you agree to comply with the legal clauses listed below.
                  </p>
                  <h4 className="font-bold text-[#701484] pt-1">1. User Security Obligation</h4>
                  <p>
                    The authorized account owner is solely responsible for maintaining the confidentiality of their 4-digit mobile transaction PIN and secure login passphrase. You must not share your credential keys with third parties under any circumstances.
                  </p>
                  <h4 className="font-bold text-[#701484] pt-1">2. Authorized Transactions</h4>
                  <p>
                    All successful financial transactions executed via your local device biometric check or verified PIN entry shall be deemed authorized and non-reversible. Please verify beneficiary names and bank account numbers prior to confirming transfers.
                  </p>
                  <h4 className="font-bold text-[#701484] pt-1">3. System Service Limits</h4>
                  <p>
                    For cardless ATM withdrawals and transfer limits, a single-transaction limit of 10,000 ETB and a daily limit of 50,000 ETB are strictly enforced.
                  </p>
                  <p className="text-[10px] text-slate-400 italic pt-2">
                    Last updated: October 2026. Commercial Bank of Ethiopia. All Rights Reserved.
                  </p>
                </>
              )}
            </div>

            {/* Sticky footer button */}
            <div className="p-4 border-t border-slate-100 shrink-0 bg-slate-50 flex justify-end">
              <button
                onClick={() => setShowPrivacyModal(false)}
                className="px-6 py-2.5 bg-[#701484] hover:bg-[#620d69] text-white font-extrabold text-[11px] rounded-xl cursor-pointer"
              >
                Close & Return
              </button>
            </div>

          </div>
        </div>
      )}
      {/* iOS Installation Guide Overlay */}
      {showIOSGuide && (
        <div className="fixed inset-0 z-[60] bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-6 animate-in fade-in">
          <div className="bg-white w-full max-w-sm rounded-[32px] overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="bg-[#701484] p-6 text-center">
              <div className="w-16 h-16 bg-white rounded-2xl mx-auto mb-4 flex items-center justify-center shadow-lg">
                <img src="/cbe_logo.png" className="w-12 h-12 object-contain" alt="CBE Logo" />
              </div>
              <h3 className="text-white font-black text-lg">Install on iPhone</h3>
            </div>
            <div className="p-8 space-y-6">
              <div className="flex items-start gap-4">
                <div className="w-8 h-8 rounded-full bg-purple-50 text-[#701484] flex items-center justify-center font-black shrink-0">1</div>
                <p className="text-slate-600 text-sm font-bold pt-1">
                  Tap the <span className="text-[#701484]">Share</span> button in the bottom Safari toolbar.
                </p>
              </div>
              <div className="flex items-start gap-4">
                <div className="w-8 h-8 rounded-full bg-purple-50 text-[#701484] flex items-center justify-center font-black shrink-0">2</div>
                <p className="text-slate-600 text-sm font-bold pt-1">
                  Scroll down and tap <span className="text-[#701484]">Add to Home Screen</span>.
                </p>
              </div>
              <button
                onClick={() => setShowIOSGuide(false)}
                className="w-full py-4 bg-[#701484] text-white font-black rounded-2xl shadow-xl shadow-purple-200 active:scale-95 transition-transform"
              >
                GOT IT
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
