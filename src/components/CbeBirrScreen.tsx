import React, { useState } from 'react';
import { ChevronLeft, Search, Banknote } from 'lucide-react';
import { CbeAccount, Language, Transaction } from '../types/banking';
import { formatEnglishNameOnly } from '../utils/userDatabase';
import { CbePaymentConfirmFlow } from './CbePaymentConfirmFlow';
import { CbeLoadingOverlay } from './CbeLoadingOverlay';

interface CbeBirrScreenProps {
  currentLang: Language;
  account: CbeAccount;
  userName?: string;
  userPin?: string;
  onBack: () => void;
  onTransferSuccess: (tx: Transaction) => void;
}

export const CbeBirrScreen: React.FC<CbeBirrScreenProps> = ({
  currentLang,
  account,
  userName = 'Yared Nigusse Teshome',
  userPin = '1234',
  onBack,
  onTransferSuccess,
}) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [selectedOption, setSelectedOption] = useState<string>('');
  const [amount, setAmount] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [confirmStep, setConfirmStep] = useState<'closed' | 'confirm' | 'pin'>('closed');

  const menuOptions = [
    {
      id: 'own_wallet',
      title: 'Transfer to own CBEBirr wallet',
      subtitle: 'Transfer to own CBEBirr wallet',
    },
    {
      id: 'other_wallet',
      title: 'Transfer to other CBEbirr wallet',
      subtitle: 'Transfer to other CBEbirr wallet',
    },
    {
      id: 'agent',
      title: 'Transfer to CBEBirr Agent',
      subtitle: 'Transfer to CBEBirr Agent',
    },
  ];

  const handleSelectOption = (optionTitle: string) => {
    setSelectedOption(optionTitle);
    setAmount('');
    setError('');
    setStep(2);
  };

  const handleContinue = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFloat(amount);
    if (!amount || isNaN(parsedAmount) || parsedAmount <= 0) {
      setError(currentLang === 'am' ? 'እባክዎ ትክክለኛ መጠን ያስገቡ' : 'Please enter a valid amount');
      return;
    }
    if (parsedAmount > account.balance) {
      setError(currentLang === 'am' ? 'በቂ ቀሪ ሂሳብ የለዎትም' : 'Insufficient balance');
      return;
    }

    setConfirmStep('confirm');
  };

  const getReceiverLabel = () => {
    if (selectedOption.includes('Agent')) return 'CBEBirr Agent (A0982)';
    if (selectedOption.includes('other')) return 'CBEBirr Wallet (0912***456)';
    return 'CBEBirr Wallet';
  };

  const executeConfirmedCbeBirr = () => {
    setConfirmStep('closed');
    const parsedAmount = parseFloat(amount);
    const receiver = getReceiverLabel();
    setLoading(true);

    setTimeout(() => {
      setLoading(false);
      const reference = 'FT26' + Math.floor(10000000 + Math.random() * 90000000);

      const newTx: Transaction = {
        id: reference,
        referenceNumber: reference,
        transferMode: 'cbe_birr',
        accountId: account.id,
        senderName: formatEnglishNameOnly(userName),
        senderAccount: account.accountNumber,
        receiverName: receiver,
        receiverAccount: 'Wallet-7821',
        receiverBank: 'CBE Birr',
        amount: parsedAmount,
        fee: 0,
        vat: 0,
        currency: 'ETB',
        type: 'outflow',
        category: 'Telebirr Transfer',
        timestamp: new Date().toISOString(),
        status: 'completed',
        note: selectedOption,
        hash: 'cbe-birr-hash-' + Math.random().toString(36).substring(2, 9),
        channel: 'CBE Birr',
      };

      onTransferSuccess(newTx);
    }, 700);
  };

  const maskedFromAcc = account.accountNumber.length >= 5
    ? `${account.accountNumber[0]}********${account.accountNumber.slice(-4)}`
    : account.accountNumber;

  return (
    <div className="w-full sm:max-w-[390px] min-h-[100dvh] sm:min-h-0 sm:h-[780px] sm:max-h-[92dvh] bg-[#e9edf2] text-slate-800 flex flex-col justify-between mx-auto relative sm:rounded-[32px] sm:border-[6px] sm:border-slate-900 shadow-2xl overflow-hidden font-sans select-none animate-in fade-in">
      {/* Header */}
      <div className="bg-gradient-to-b from-[#4a147b] to-[#3f106b] text-white p-3.5 flex items-center justify-between shrink-0 shadow-md">
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              if (step === 2) {
                setStep(1);
              } else {
                onBack();
              }
            }}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h2 className="font-bold text-sm tracking-wide">CBEBirr</h2>
        </div>
        <button className="p-1.5 hover:bg-white/10 rounded-full transition-colors cursor-pointer">
          <Search className="w-4.5 h-4.5" />
        </button>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 min-h-0 overflow-y-auto bg-[#e9edf2] p-4 flex flex-col [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
        {step === 1 ? (
          <div className="space-y-4 animate-in slide-in-from-right-4 duration-200">
            {menuOptions.map((opt) => (
              <button
                key={opt.id}
                onClick={() => handleSelectOption(opt.title)}
                className="w-full bg-white p-4.5 rounded-3xl shadow-sm border border-slate-100 flex items-center justify-between hover:border-purple-300 hover:shadow-md transition-all text-left cursor-pointer active:scale-[0.99]"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-[#461a84]/5 p-2 shadow-xs flex items-center justify-center shrink-0">
                    <img src="/cbe_birr.svg" className="w-full h-full object-contain" alt="CBE Birr" />
                  </div>

                  <div>
                    <h3 className="font-extrabold text-slate-800 text-xs sm:text-[13px] leading-snug">
                      {opt.title}
                    </h3>
                    <p className="text-[10px] text-slate-400 font-medium mt-0.5">
                      {opt.subtitle}
                    </p>
                  </div>
                </div>

                <ChevronLeft className="w-5 h-5 text-purple-600 rotate-180 shrink-0" />
              </button>
            ))}
          </div>
        ) : (
          <div className="space-y-6 animate-in slide-in-from-right-4 duration-200 flex-1 flex flex-col justify-between">
            <div className="space-y-5">
              <div className="bg-purple-50/50 border border-purple-100 p-4 rounded-3xl">
                <span className="text-[10px] text-[#461a84] uppercase font-extrabold tracking-wider block mb-1">
                  Selected Type
                </span>
                <h4 className="font-extrabold text-[#461a84] text-[13px] leading-snug">
                  {selectedOption}
                </h4>
              </div>

              <form onSubmit={handleContinue} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 block uppercase tracking-wider">
                    Amount
                  </label>

                  <div className="relative flex items-center">
                    <div className="absolute left-3.5 w-9.5 h-9.5 rounded-full bg-purple-100/70 flex items-center justify-center text-[#461a84]">
                      <Banknote className="w-5 h-5" />
                    </div>

                    <input
                      autoFocus
                      type="number"
                      step="0.01"
                      placeholder="Enter Amount"
                      value={amount}
                      onChange={(e) => {
                        setAmount(e.target.value);
                        setError('');
                      }}
                      className="w-full py-4.5 pl-15 pr-5 bg-white border border-slate-200 rounded-[22px] font-semibold text-slate-800 placeholder-slate-400 text-sm focus:border-[#461a84] focus:ring-1 focus:ring-[#461a84] outline-none transition-all shadow-2xs"
                    />
                  </div>
                </div>

                {error && (
                  <p className="text-xs font-bold text-rose-500 bg-rose-50 p-2.5 rounded-xl border border-rose-100 text-center">
                    {error}
                  </p>
                )}
              </form>
            </div>

            <div className="pt-6 shrink-0">
              <button
                onClick={handleContinue}
                type="button"
                className="w-full py-4 bg-[#461a84] hover:bg-[#3a146f] active:scale-[0.98] text-white font-extrabold text-sm rounded-full shadow-lg transition-all cursor-pointer text-center"
              >
                Continue
              </button>
            </div>
          </div>
        )}
      </div>

      <CbeLoadingOverlay visible={loading} />

      <CbePaymentConfirmFlow
        step={confirmStep}
        details={{
          fromName: formatEnglishNameOnly(userName),
          fromAccountMasked: maskedFromAcc,
          toName: getReceiverLabel(),
          toAccountMasked: 'Wallet-7821',
          amount: parseFloat(amount) || 0,
        }}
        expectedPin={userPin}
        currentLang={currentLang}
        onCancel={() => setConfirmStep('closed')}
        onContinueToPin={() => setConfirmStep('pin')}
        onPinVerified={executeConfirmedCbeBirr}
      />
    </div>
  );
};
