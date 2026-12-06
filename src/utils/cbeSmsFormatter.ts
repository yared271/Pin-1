import { Transaction } from '../types/banking';
import { formatEnglishNameOnly } from './userDatabase';

export function maskCbeAccountStars(acc?: string, fallbackLast4 = '4173'): string {
  const digits = (acc || '').replace(/\D/g, '');
  if (digits.length >= 4) {
    const first = digits.length >= 10 ? digits[0] : '1';
    return `${first}********${digits.slice(-4)}`;
  }
  return `1********${fallbackLast4}`;
}

export function formatEtbNumber(amount: number): string {
  return (Number(amount) || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function getReceiptUrlForTx(tx: Transaction): string {
  const ref = (tx.referenceNumber || tx.id || 'FT262277V0S0').replace(/[^a-zA-Z0-9]/g, '');
  const hashSuffix = (tx.hash || '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 12);
  const code = `hfHCx${ref.slice(-6)}${hashSuffix || 'HOBZhcksrEPS4X6'}`.slice(0, 22);
  return `https://mbreciept.cbe.com.et/v2-${code}`;
}

export function formatCbeSmsMessage(
  tx: Transaction,
  ownerFullName: string,
  ownerAccountNumber: string,
  currentAccountBalance: number
): {
  bodyText: string;
  receiptUrl: string;
  feedbackUrl: string;
  isCredit: boolean;
  timeLabel: string;
} {
  const cleanOwner = formatEnglishNameOnly(ownerFullName || 'Yared Nigusse Teshome');
  const ownerMasked = maskCbeAccountStars(ownerAccountNumber, '4173');
  const amountStr = formatEtbNumber(tx.amount);
  const effectiveBalance =
    typeof (tx as any).balanceAfter === 'number'
      ? (tx as any).balanceAfter
      : currentAccountBalance;
  const balanceStr = formatEtbNumber(effectiveBalance);
  const receiptUrl = getReceiptUrlForTx(tx);
  const feedbackUrl = 'https://forms.gle/kGNGQpG3mQCCk3iD6';

  let timeLabel = '11:51 AM';
  try {
    const d = new Date(tx.timestamp);
    if (!isNaN(d.getTime())) {
      let h = d.getHours();
      const m = String(d.getMinutes()).padStart(2, '0');
      const ampm = h >= 12 ? 'PM' : 'AM';
      h = h % 12 || 12;
      timeLabel = `${h}:${m} ${ampm}`;
    }
  } catch {
    // Keep fallback timeLabel
  }

  const isCredit = tx.type === 'inflow';

  if (isCredit) {
    const senderName = formatEnglishNameOnly(tx.senderName || 'Adane Ebabu Lagasu');
    const senderMasked = maskCbeAccountStars(tx.senderAccount, '0995');
    return {
      bodyText: `Dear ${cleanOwner} You have received ETB ${amountStr} from account ${senderMasked} (${senderName}) to your account ${ownerMasked}. Your current balance is ETB${balanceStr}. Thanks for Banking with CBE.`,
      receiptUrl,
      feedbackUrl,
      isCredit: true,
      timeLabel,
    };
  }

  const receiverName = formatEnglishNameOnly(tx.receiverName || 'CBE Customer');
  const receiverMasked = maskCbeAccountStars(tx.receiverAccount, '8612');
  const fee = Number(tx.fee || 0);
  const vat = Number(tx.vat || 0);
  const total = Number(tx.amount) + fee + vat;

  const chargeText =
    fee > 0 || vat > 0
      ? ` with Service Charge of ETB${formatEtbNumber(fee)}, 15% VAT of ETB${formatEtbNumber(vat)} (Total ETB${formatEtbNumber(total)})`
      : '';

  return {
    bodyText: `Dear ${cleanOwner} Your Account ${ownerMasked} has been debited with ETB ${amountStr} for ${receiverName} (${receiverMasked})${chargeText}. Your current balance is ETB${balanceStr}. Thanks for Banking with CBE.`,
    receiptUrl,
    feedbackUrl,
    isCredit: false,
    timeLabel,
  };
}
