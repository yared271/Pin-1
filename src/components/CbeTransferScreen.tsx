import React, { useState, useRef, useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  User,
  Trash2,
  Plus,
  ChevronDown,
  AlertCircle,
  Building2,
  RotateCcw,
  Eye,
  EyeOff,
  Wallet,
  CheckCircle2,
  Calculator,
  Loader2,
} from 'lucide-react';
import { CbeAccount, Language, Transaction } from '../types/banking';
import { generateSecurityHash } from '../utils/smsParser';
import { findUserByAccountOrPhone, formatEnglishNameOnly, formatCbeName, getAllUsers } from '../utils/userDatabase';
import { VERIFIED_CBE_BENEFICIARIES } from '../data/initialData';
import { CbePaymentConfirmFlow } from './CbePaymentConfirmFlow';
import { CbeLoadingOverlay } from './CbeLoadingOverlay';

interface CbeTransferScreenProps {
  currentLang: Language;
  account: CbeAccount;
  userName?: string;
  userPin?: string;
  onBack: () => void;
  onTransferSuccess: (tx: Transaction) => void;
}

interface RecentTransferItem {
  id: string;
  name: string;
  maskedAccount: string;
  fullAccount: string;
}

const DEFAULT_RECENT_TRANSFERS: RecentTransferItem[] = [
  { id: '1', name: 'Kaleb Zewedu Woldesenbet', maskedAccount: '1********7646', fullAccount: '1000348297646' },
  { id: '2', name: 'Meron G/meskel Kebede', maskedAccount: '1********2178', fullAccount: '1000217821789' },
  { id: '3', name: 'Mikiyas Kasa Birhanu', maskedAccount: '1********5051', fullAccount: '1000505150512' },
  { id: '4', name: 'Betelihem Molla Morka', maskedAccount: '1********4801', fullAccount: '1000480148013' },
];

export const CbeTransferScreen: React.FC<CbeTransferScreenProps> = ({
  currentLang,
  account,
  userName = 'User',
  userPin = '1234',
  onBack,
  onTransferSuccess,
}) => {
  const [confirmStep, setConfirmStep] = useState<'closed' | 'confirm' | 'pin'>('closed');
  const amountInputRef = useRef<HTMLInputElement>(null);

  const [accountType, setAccountType] = useState<'other' | 'own'>('other');
  const [accountNumber, setAccountNumber] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [amount, setAmount] = useState('');
  const [remark, setRemark] = useState('MB transfer');
  const [showRemarkInput, setShowRemarkInput] = useState(false);
  const [hideFromBalance, setHideFromBalance] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [isVerifiedAccount, setIsVerifiedAccount] = useState(false);
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [activeListTab, setActiveListTab] = useState<'recent' | 'beneficiaries'>('recent');
  const [registeredUsers, setRegisteredUsers] = useState<Array<{ fullName: string; accountNumber: string; phone: string }>>([]);
  const lookupSeqRef = useRef(0);

  useEffect(() => {
    const ownAccClean = (account.accountNumber || '').replace(/\D/g, '');
    const localMap = new Map<string, { fullName: string; accountNumber: string; phone: string }>();
    Object.values(getAllUsers()).forEach((u) => {
      const acc = (u?.userProfile?.accountNumber || '').replace(/\D/g, '');
      if (acc && acc !== ownAccClean) {
        localMap.set(acc, {
          fullName: formatEnglishNameOnly(u.userProfile.fullName),
          accountNumber: acc,
          phone: u.userProfile.phone,
        });
      }
    });
    setRegisteredUsers(Array.from(localMap.values()));

    let active = true;
    fetch('/api/accounts')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data || !Array.isArray(data.accounts)) return;
        const merged = new Map(localMap);
        data.accounts.forEach((a: { fullName?: string; accountNumber?: string; phone?: string }) => {
          const acc = (a.accountNumber || '').replace(/\D/g, '');
          if (acc && acc !== ownAccClean) {
            merged.set(acc, {
              fullName: formatEnglishNameOnly(a.fullName || 'CBE Customer'),
              accountNumber: acc,
              phone: a.phone || '',
            });
          }
        });
        setRegisteredUsers(Array.from(merged.values()));
      })
      .catch(() => {
        // Offline mode uses localMap
      });
    return () => {
      active = false;
    };
  }, [account.accountNumber]);

  // Persistent Recent Transfers state
  const [recentTransfers, setRecentTransfers] = useState<RecentTransferItem[]>(() => {
    try {
      const saved = localStorage.getItem('cbe_recent_transfers');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length >= 0) {
          return parsed;
        }
      }
    } catch (e) {
      console.error('Failed to parse recent transfers', e);
    }
    return DEFAULT_RECENT_TRANSFERS;
  });

  const updateRecentTransfers = (newList: RecentTransferItem[]) => {
    setRecentTransfers(newList);
    try {
      localStorage.setItem('cbe_recent_transfers', JSON.stringify(newList));
    } catch (e) {
      console.error('Failed to save recent transfers', e);
    }
  };

  const maskAccountNumber = (acc: string) => {
    const clean = (acc || '').replace(/\D/g, '');
    if (clean.length >= 5) {
      return `${clean[0]}********${clean.slice(-4)}`;
    }
    return acc || '1********8612';
  };

  const ownMaskedAccount = maskAccountNumber(account.accountNumber);

  const fallbackSampleName = (clean: string) => {
    const sampleNames = [
      'Selamawit Tadesse Haile',
      'Mikyas Kassa Birhanu',
      'Dawit Kebede Asfaw',
      'Abebe Bikila Gebre',
      'Bethel Worku Mekonnen',
      'Chala Tolossa Dadi',
      'Ermias Bekele Wolde',
      'Tigist Mengistu Bekele',
    ];
    const hashIdx =
      clean.split('').reduce((acc, c) => acc + parseInt(c, 10), 0) % sampleNames.length;
    return sampleNames[hashIdx];
  };

  const handleAccountChange = (val: string) => {
    const clean = val.replace(/\D/g, '').slice(0, 13);
    setAccountNumber(clean);
    setIsVerifiedAccount(false);
    lookupSeqRef.current += 1;
    const seq = lookupSeqRef.current;

    if (clean.length < 9) {
      setIsLookingUp(false);
      return;
    }

    const match = findUserByAccountOrPhone(clean);
    if (match && match.userProfile.fullName) {
      setRecipientName(formatEnglishNameOnly(match.userProfile.fullName));
      setIsVerifiedAccount(true);
      setIsLookingUp(false);
      return;
    }

    const verified = VERIFIED_CBE_BENEFICIARIES.find(
      (b) => b.accountNumber === clean || b.phone === clean
    );
    if (verified) {
      setRecipientName(formatEnglishNameOnly(verified.fullName));
      setIsVerifiedAccount(true);
      setIsLookingUp(false);
      return;
    }

    // Query backend /api/lookup first before falling back so registered friends' real names resolve cleanly
    setIsLookingUp(true);
    fetch(`/api/lookup?identifier=${encodeURIComponent(clean)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (seq !== lookupSeqRef.current) return;
        setIsLookingUp(false);
        if (data && data.found && data.fullName) {
          setRecipientName(formatEnglishNameOnly(data.fullName));
          setIsVerifiedAccount(true);
        } else {
          setRecipientName((prev) => prev.trim() || fallbackSampleName(clean));
        }
      })
      .catch(() => {
        if (seq !== lookupSeqRef.current) return;
        setIsLookingUp(false);
        setRecipientName((prev) => prev.trim() || fallbackSampleName(clean));
      });
  };

  const handleSelectRecent = (item: RecentTransferItem) => {
    setError(null);
    setAccountType('other');
    setAccountNumber(item.fullAccount);
    setRecipientName(formatEnglishNameOnly(item.name));
    setIsVerifiedAccount(true);
    setIsLookingUp(false);
    setTimeout(() => {
      amountInputRef.current?.focus();
      amountInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 50);
  };

  const handleDeleteRecent = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const updated = recentTransfers.filter((t) => t.id !== id);
    updateRecentTransfers(updated);
  };

  const handleClearAllRecent = () => {
    updateRecentTransfers([]);
  };

  const handleResetDefaults = () => {
    updateRecentTransfers(DEFAULT_RECENT_TRANSFERS);
  };

  const handleContinue = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanAcc = accountNumber.replace(/\D/g, '');
    if (cleanAcc.length < 10) {
      setError(
        currentLang === 'am'
          ? 'እባክዎ ትክክለኛ የንግድ ባንክ ሒሳብ ቁጥር ያስገቡ (ቢያንስ 10 አሃዝ)'
          : 'Please enter a valid CBE account number (at least 10 digits)'
      );
      return;
    }

    let currentRecipient = recipientName.trim();
    if (accountType === 'other' && !isVerifiedAccount) {
      const localMatch = findUserByAccountOrPhone(cleanAcc);
      if (localMatch?.userProfile?.fullName) {
        currentRecipient = formatEnglishNameOnly(localMatch.userProfile.fullName);
        setIsVerifiedAccount(true);
      } else {
        try {
          setIsLookingUp(true);
          const res = await fetch(`/api/lookup?identifier=${encodeURIComponent(cleanAcc)}`);
          if (res.ok) {
            const data = await res.json();
            if (data?.found && data.fullName) {
              currentRecipient = formatEnglishNameOnly(data.fullName);
              setIsVerifiedAccount(true);
            }
          }
        } catch {
          // ignore network error
        } finally {
          setIsLookingUp(false);
        }
      }
    }

    const resolvedName = formatCbeName(currentRecipient || fallbackSampleName(cleanAcc));
    setRecipientName(resolvedName);

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      setError(
        currentLang === 'am'
          ? 'እባክዎ ትክክለኛ የብር መጠን ያስገቡ'
          : 'Please enter a valid transfer amount (ETB)'
      );
      return;
    }

    if (numAmount > account.balance) {
      setError(
        currentLang === 'am'
          ? 'በቂ ሂሳብ የለዎትም (Insufficient balance)'
          : 'Insufficient account balance'
      );
      return;
    }

    setConfirmStep('confirm');
  };

  const executeConfirmedTransfer = () => {
    setConfirmStep('closed');
    const cleanAcc = accountNumber.replace(/\D/g, '');
    const resolvedRecipient = formatCbeName(
      recipientName.trim() || 'Selamawit Tadesse Haile'
    );
    const numAmount = parseFloat(amount);

    // Save to Recent Transfers list
    const maskedAcc = maskAccountNumber(cleanAcc);
    const existingIndex = recentTransfers.findIndex(
      (t) => t.fullAccount === cleanAcc || t.name.toLowerCase() === resolvedRecipient.toLowerCase()
    );

    let updatedList: RecentTransferItem[] = [];
    if (existingIndex >= 0) {
      const item = recentTransfers[existingIndex];
      updatedList = [item, ...recentTransfers.filter((_, idx) => idx !== existingIndex)];
    } else {
      const newItem: RecentTransferItem = {
        id: `rec-${Date.now()}`,
        name: resolvedRecipient,
        maskedAccount: maskedAcc,
        fullAccount: cleanAcc,
      };
      updatedList = [newItem, ...recentTransfers];
    }
    updateRecentTransfers(updatedList);

    setLoading(true);

    setTimeout(() => {
      setLoading(false);
      const randomSuffix = Math.floor(10000000 + Math.random() * 90000000);
      const ftCode = `FT26${randomSuffix}`;

      const newTx: Transaction = {
        id: ftCode,
        referenceNumber: ftCode,
        transferMode: 'cbe_to_cbe',
        accountId: account.id,
        senderName: formatEnglishNameOnly(userName || 'Yared Nigusse Teshome'),
        senderAccount: `ETB-${account.accountNumber.slice(-4)}`,
        receiverName: formatEnglishNameOnly(resolvedRecipient),
        receiverAccount: cleanAcc,
        receiverBank: 'Commercial Bank of Ethiopia',
        amount: numAmount,
        fee: 1.00,
        vat: 0.15,
        currency: 'ETB',
        type: 'outflow',
        category: 'CBE to CBE Transfer',
        timestamp: new Date().toISOString(),
        status: 'completed',
        note: remark.trim() ? remark.trim().replace(/mb transfer/i, 'MB Transfer') : 'MB Transfer',
        channel: 'CBE Mobile App',
        hash: generateSecurityHash(ftCode, numAmount, userName, resolvedRecipient),
      };

      onTransferSuccess(newTx);
    }, 750);
  };

  const resolvedSenderName = formatEnglishNameOnly(userName || 'Yared Nigusse Teshome');
  const resolvedRecipientDisplay = formatEnglishNameOnly(recipientName || 'Recipient');
  const recipientMasked = maskAccountNumber(accountNumber);

  return (
    <div className="w-full sm:max-w-[390px] min-h-[100dvh] sm:min-h-0 sm:h-[780px] sm:max-h-[92dvh] bg-[#4a147b] text-slate-800 flex flex-col justify-between mx-auto relative sm:rounded-[32px] sm:border-[6px] sm:border-slate-900 shadow-2xl overflow-hidden font-sans">
      {/* Header Bar */}
      <div className="bg-gradient-to-b from-[#4a147b] to-[#3f106b] px-4 pt-3.5 pb-3.5 flex items-center justify-between text-white shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            disabled={loading}
            className="p-1 rounded-full text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-6 h-6 stroke-[2.5]" />
          </button>
          <h1 className="text-base font-medium tracking-wide">
            CBE Transfer
          </h1>
        </div>

        <button
          onClick={handleResetDefaults}
          className="text-xs text-purple-200 hover:text-white flex items-center gap-1 cursor-pointer transition-colors"
          title="Reset to default list"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset</span>
        </button>
      </div>

      {/* Main Body */}
      <div className="bg-[#e9edf2] rounded-t-3xl pt-4 px-4 pb-6 flex-1 min-h-0 flex flex-col overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
        {error && (
          <div className="mb-3 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-semibold flex items-center gap-2 animate-in fade-in">
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleContinue} className="space-y-3">
          {/* Account Type Selector Tabs */}
          <div className="grid grid-cols-2 gap-3 mb-1">
            <button
              type="button"
              onClick={() => {
                setAccountType('other');
                setAccountNumber('');
                setRecipientName('');
              }}
              className={`p-3 rounded-xl border flex items-center justify-between text-xs font-medium transition-all cursor-pointer ${
                accountType === 'other'
                  ? 'border-[#461a84] bg-white text-slate-800 shadow-sm'
                  : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300'
              }`}
            >
              <span>Other Account</span>
              <div
                className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                  accountType === 'other' ? 'border-[#461a84]' : 'border-slate-300'
                }`}
              >
                {accountType === 'other' && (
                  <div className="w-2.5 h-2.5 rounded-full bg-[#461a84]" />
                )}
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setAccountType('own');
                setAccountNumber(account.accountNumber);
                setRecipientName(resolvedSenderName);
              }}
              className={`p-3 rounded-xl border flex items-center justify-between text-xs font-medium transition-all cursor-pointer ${
                accountType === 'own'
                  ? 'border-amber-400 bg-white text-slate-800 shadow-sm'
                  : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300'
              }`}
            >
              <span>Own Account</span>
              <div
                className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                  accountType === 'own' ? 'border-amber-400' : 'border-amber-400/80'
                }`}
              >
                {accountType === 'own' && (
                  <div className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                )}
              </div>
            </button>
          </div>

          {/* From Account Card */}
          <div className="bg-[#28211e] text-white rounded-xl p-3.5 flex items-center justify-between shadow-sm">
            <div>
              <span className="text-[11px] text-slate-300/80 font-medium block">
                {currentLang === 'am' ? 'ከአካውንት' : 'From Account'}
              </span>
              <div className="text-xs font-bold text-white tracking-tight mt-0.5">
                {currentLang === 'am'
                  ? `የቁጠባ ሒሳብ - ${ownMaskedAccount}`
                  : `Saving Account ${ownMaskedAccount}`}
              </div>
              <div className="flex items-center gap-2 mt-1">
                <div className="flex items-baseline gap-1">
                  <span
                    className={`text-white leading-none ${
                      hideFromBalance
                        ? 'text-sm font-bold font-mono tracking-[0.18em]'
                        : 'text-[16px] font-bold font-sans tabular-nums tracking-tight'
                    }`}
                  >
                    {hideFromBalance
                      ? '******'
                      : account.balance.toLocaleString('en-US', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                  </span>
                  <span className="text-[11px] font-bold text-white/90 font-sans">
                    {currentLang === 'am' ? 'ብር' : 'ETB'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setHideFromBalance(!hideFromBalance)}
                  className="p-1 text-slate-300 hover:text-amber-400 transition-colors cursor-pointer"
                  title={hideFromBalance ? 'Show Balance' : 'Hide Balance'}
                >
                  {hideFromBalance ? (
                    <EyeOff className="w-4 h-4 text-slate-300" />
                  ) : (
                    <Eye className="w-4 h-4 text-amber-400" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="button"
              className="flex flex-col items-end gap-1 text-xs font-medium text-white hover:opacity-80 transition-opacity cursor-pointer"
            >
              <ChevronDown className="w-4 h-4 text-slate-300" />
              <span className="text-[11px] text-slate-300 font-semibold">
                {currentLang === 'am' ? 'ቀይር' : 'Change'}
              </span>
            </button>
          </div>

          {/* Recipient Name Preview Row matching Photo 2 */}
          {recipientName.trim() && (
            <div className="flex items-center gap-4 px-1 pt-0.5 text-xs">
              <span className="text-slate-400 font-medium shrink-0">Name</span>
              <span className="font-bold italic text-slate-800 truncate">
                {recipientName}
              </span>
            </div>
          )}

          {/* Input 1: Account Number */}
          <div className="relative">
            <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#461a84] pointer-events-none">
              <Building2 className="w-5 h-5 stroke-[1.8]" />
            </div>
            <input
              type="text"
              inputMode="numeric"
              value={accountNumber}
              onChange={(e) => handleAccountChange(e.target.value)}
              placeholder="Account Number"
              maxLength={13}
              className="w-full pl-11 pr-11 py-3 bg-white border border-slate-300/80 rounded-2xl text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:border-[#461a84] focus:ring-1 focus:ring-[#461a84] outline-none transition-all shadow-xs font-mono"
            />
            <div className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
              <User className="w-5 h-5 stroke-[1.8]" />
            </div>
          </div>

          {/* Input 2: Recipient Full Name */}
          <div className="space-y-1">
            <div className="relative">
              <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                <User className="w-5 h-5 stroke-[1.8]" />
              </div>
              <input
                type="text"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="Enter Recipient Full Name*"
                className="w-full pl-11 pr-4 py-3 bg-white border border-slate-300/80 rounded-2xl text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:border-[#461a84] focus:ring-1 focus:ring-[#461a84] outline-none transition-all shadow-xs"
              />
            </div>
            {isLookingUp && accountType === 'other' && (
              <div className="flex items-center gap-1.5 px-2 text-[10.5px] text-purple-700 font-semibold">
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                <span>
                  {currentLang === 'am' ? 'የሒሳብ ባለቤቱን በማረጋገጥ ላይ...' : 'Verifying CBE account holder...'}
                </span>
              </div>
            )}
            {isVerifiedAccount && !isLookingUp && accountType === 'other' && (
              <div className="flex items-center gap-1.5 px-2 text-[10.5px] text-emerald-700 font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>
                  {currentLang === 'am'
                    ? 'የተረጋገጠ የንግድ ባንክ ሒሳብ (ብር በቀጥታ ይገባል)'
                    : 'Verified CBE Account — live balance credit enabled'}
                </span>
              </div>
            )}
          </div>

          {/* Input 3: Amount */}
          <div className="relative">
            <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none">
              <Wallet className="w-5 h-5 stroke-[1.8]" />
            </div>
            <input
              ref={amountInputRef}
              type="number"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Amount*"
              className="w-full pl-11 pr-11 py-3 bg-white border border-slate-300/80 rounded-2xl text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:border-[#461a84] focus:ring-1 focus:ring-[#461a84] outline-none transition-all shadow-xs font-mono"
            />
            <div className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
              <Calculator className="w-4.5 h-4.5 stroke-[1.8]" />
            </div>
          </div>

          {/* Remark Line */}
          <div className="pt-0.5 pb-0.5">
            {!showRemarkInput ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowRemarkInput(true)}
                  className="text-xs font-semibold text-slate-800 hover:text-[#461a84] flex items-center gap-1.5 cursor-pointer"
                >
                  <span className="w-4 h-4 rounded border border-slate-400 flex items-center justify-center text-slate-600">
                    <Plus className="w-3 h-3" />
                  </span>
                  <span>Add remark</span>
                </button>
                <span className="text-[11px] text-slate-400 italic">
                  *Default: {remark}
                </span>
              </div>
            ) : (
              <input
                type="text"
                value={remark}
                onChange={(e) => setRemark(e.target.value)}
                placeholder="Remark / Note"
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:border-[#461a84] outline-none"
              />
            )}
          </div>

          {/* Continue Button */}
          <button
            type="submit"
            className="w-full py-3.5 bg-[#461a84] hover:bg-[#3a146f] active:scale-[0.99] text-white font-bold text-sm rounded-full shadow-md transition-all cursor-pointer"
          >
            Continue
          </button>
        </form>

        {/* Recent Transfers / Beneficiaries Tabs */}
        <div className="mt-5 space-y-2.5">
          <div className="flex items-center justify-between border-b border-slate-200/80 pb-0">
            <div className="flex items-center gap-6">
              <button
                type="button"
                onClick={() => setActiveListTab('recent')}
                className={`pb-2 text-xs font-bold transition-colors cursor-pointer border-b-2 ${
                  activeListTab === 'recent'
                    ? 'text-slate-800 border-slate-700'
                    : 'text-slate-400 border-transparent hover:text-slate-600'
                }`}
              >
                Recent Transfers
              </button>
              <button
                type="button"
                onClick={() => setActiveListTab('beneficiaries')}
                className={`pb-2 text-xs font-bold transition-colors cursor-pointer border-b-2 ${
                  activeListTab === 'beneficiaries'
                    ? 'text-slate-800 border-slate-700'
                    : 'text-slate-400 border-transparent hover:text-slate-600'
                }`}
              >
                Beneficiaries
              </button>
            </div>
            <div className="flex items-center gap-3 pb-2">
              {activeListTab === 'recent' && recentTransfers.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearAllRecent}
                  className="text-xs font-semibold text-[#461a84] hover:underline cursor-pointer"
                >
                  Clear all
                </button>
              )}
              {activeListTab === 'recent' && recentTransfers.length < DEFAULT_RECENT_TRANSFERS.length && (
                <button
                  type="button"
                  onClick={handleResetDefaults}
                  className="text-xs font-semibold text-slate-400 hover:text-[#461a84] cursor-pointer flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>

          {activeListTab === 'beneficiaries' ? (
            <div className="space-y-2">
              {registeredUsers.length > 0 && (
                <div className="space-y-2 pb-1">
                  <div className="text-[10.5px] font-bold text-emerald-700 uppercase tracking-wider px-1 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>
                      {currentLang === 'am' ? 'የተመዘገቡ የ-CBE ተጠቃሚዎች' : 'Registered CBE Users (Live Credit)'}
                    </span>
                  </div>
                  {registeredUsers.map((u) => (
                    <div
                      key={u.accountNumber}
                      onClick={() =>
                        handleSelectRecent({
                          id: u.accountNumber,
                          name: u.fullName,
                          maskedAccount: maskAccountNumber(u.accountNumber),
                          fullAccount: u.accountNumber,
                        })
                      }
                      className="bg-white rounded-xl p-3 border border-emerald-100 flex items-center justify-between shadow-xs hover:border-emerald-300 transition-all cursor-pointer group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-full bg-emerald-50 text-emerald-700 font-bold text-xs flex items-center justify-center shrink-0 tracking-wider">
                          {u.fullName
                            .split(' ')
                            .map((n) => n[0])
                            .join('')
                            .slice(0, 2)
                            .toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-800 group-hover:text-[#461a84] transition-colors truncate">
                            {u.fullName}
                          </div>
                          <div className="text-[11px] font-sans tabular-nums text-slate-500 mt-0.5">
                            {u.accountNumber}
                          </div>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-emerald-600 shrink-0" />
                    </div>
                  ))}
                </div>
              )}

              {VERIFIED_CBE_BENEFICIARIES.map((b) => (
                <div
                  key={b.accountNumber}
                  onClick={() =>
                    handleSelectRecent({
                      id: b.accountNumber,
                      name: b.fullName,
                      maskedAccount: maskAccountNumber(b.accountNumber),
                      fullAccount: b.accountNumber,
                    })
                  }
                  className="bg-white rounded-xl p-3 border border-slate-100 flex items-center justify-between shadow-xs hover:border-purple-200 transition-all cursor-pointer group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-purple-50 text-[#461a84] font-bold text-xs flex items-center justify-center shrink-0 tracking-wider">
                      {b.fullName
                        .split(' ')
                        .map((n) => n[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-800 group-hover:text-[#461a84] transition-colors truncate">
                        {b.fullName}
                      </div>
                      <div className="text-[11px] font-sans tabular-nums text-slate-400 mt-0.5">
                        {b.accountNumber}
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#461a84] shrink-0" />
                </div>
              ))}
            </div>
          ) : recentTransfers.length === 0 ? (
            <div className="text-center py-6 text-xs text-slate-400 bg-white rounded-xl border border-slate-100 flex flex-col items-center justify-center space-y-2">
              <span>No recent transfers</span>
              <button
                type="button"
                onClick={handleResetDefaults}
                className="px-3 py-1.5 rounded-lg bg-purple-50 text-[#461a84] text-xs font-semibold border border-purple-100 hover:bg-purple-100 transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restore Default List</span>
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {recentTransfers.map((item) => (
                <div
                  key={item.id}
                  onClick={() => handleSelectRecent(item)}
                  className="bg-white rounded-xl p-3 border border-slate-100 flex items-center justify-between shadow-xs hover:border-purple-200 transition-all cursor-pointer group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-slate-100 text-slate-600 font-bold text-xs flex items-center justify-center shrink-0 tracking-wider">
                      {item.name
                        .split(' ')
                        .map((n) => n[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-800 group-hover:text-[#461a84] transition-colors truncate">
                        {item.name}
                      </div>
                      <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                        {item.maskedAccount}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => handleDeleteRecent(e, item.id)}
                      className="p-1 text-slate-300 hover:text-rose-500 transition-colors cursor-pointer"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4 stroke-[1.8]" />
                    </button>
                    <ChevronRight className="w-4 h-4 text-[#461a84]" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Dimmed Photo-2 Loading Overlay */}
      <CbeLoadingOverlay visible={loading} />

      {/* Bottom Sheets: Please Confirm -> Enter your PIN to confirm */}
      <CbePaymentConfirmFlow
        step={confirmStep}
        details={{
          fromName: resolvedSenderName,
          fromAccountMasked: ownMaskedAccount,
          toName: resolvedRecipientDisplay,
          toAccountMasked: recipientMasked,
          amount: parseFloat(amount) || 0,
          fee: 1.0,
          vat: 0.15,
          remark,
        }}
        expectedPin={userPin}
        currentLang={currentLang}
        onCancel={() => setConfirmStep('closed')}
        onContinueToPin={() => setConfirmStep('pin')}
        onPinVerified={executeConfirmedTransfer}
      />
    </div>
  );
};
