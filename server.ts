import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STATE_FILE = path.join(__dirname, 'shared_banking_state.json');

// Default initial registry of users
const DEFAULT_STATE = {
  users: {
    '0911824902': {
      userProfile: {
        fullName: 'Yared Nigusse Teshome',
        accountNumber: '1000475184173',
        phone: '0911824902',
        pin: '1234',
      },
      accounts: [
        {
          id: 'cbe-primary',
          nameEn: 'CBE Saving Account',
          nameAm: 'የኢትዮጵያ ንግድ ባንክ የቁጠባ ሒሳብ',
          accountNumber: '1000475184173',
          accountTypeEn: 'Saving Account - 1*********4173',
          accountTypeAm: 'የቁጠባ ሒሳብ - 1*********4173',
          balance: 5000000.0,
          currency: 'ETB',
          isPrimary: true,
        },
        {
          id: 'cbe-birr',
          nameEn: 'CBE Birr Wallet',
          nameAm: 'ንግድ ባንክ ብር (CBE Birr)',
          accountNumber: '0911824902',
          accountTypeEn: 'Mobile Wallet Account',
          accountTypeAm: 'የሞባይል ዋሌት ሒሳብ',
          balance: 14820.5,
          currency: 'ETB',
          isPrimary: false,
        },
      ],
      transactions: [
        {
          id: 'FT262277V0S0',
          referenceNumber: 'FT262277V0S0',
          transferMode: 'cbe_to_cbe',
          accountId: 'cbe-primary',
          senderName: 'Yared Nigusse Teshome',
          senderAccount: 'ETB-4173',
          receiverName: 'Mikyas Kassa Birhanu',
          receiverAccount: 'ETB-8612',
          receiverBank: 'Commercial Bank of Ethiopia',
          amount: 2130.0,
          fee: 1.0,
          vat: 0.15,
          currency: 'ETB',
          type: 'outflow',
          category: 'CBE to CBE Transfer',
          timestamp: new Date(Date.now() - 3600000 * 2).toISOString(),
          status: 'completed',
          note: 'MB Transfer',
          channel: 'CBE Mobile App',
          balanceAfter: 5000000.0,
          hash: '0x8f2a1b9c3e4d5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0',
        },
      ],
    },
    '0912345678': {
      userProfile: {
        fullName: 'Abebe Kebede Wolde',
        accountNumber: '1000348291111',
        phone: '0912345678',
        pin: '1111',
      },
      accounts: [
        {
          id: 'cbe-primary',
          nameEn: 'CBE Saving Account',
          nameAm: 'የኢትዮጵያ ንግድ ባንክ የቁጠባ ሒሳብ',
          accountNumber: '1000348291111',
          accountTypeEn: 'Saving Account - 1*********1111',
          accountTypeAm: 'የቁጠባ ሒሳብ - 1*********1111',
          balance: 1000000.0,
          currency: 'ETB',
          isPrimary: true,
        },
        {
          id: 'cbe-birr',
          nameEn: 'CBE Birr Wallet',
          nameAm: 'ንግድ ባንክ ብር (CBE Birr)',
          accountNumber: '0912345678',
          accountTypeEn: 'Mobile Wallet Account',
          accountTypeAm: 'የሞባይል ዋሌት ሒሳብ',
          balance: 14820.5,
          currency: 'ETB',
          isPrimary: false,
        },
      ],
      transactions: [],
    },
  },
};

function digitsOnly(val: string | undefined | null): string {
  return String(val || '').replace(/\D/g, '');
}

function maskCbeStars(acc: string | undefined | null, fallback = '4173'): string {
  const digits = digitsOnly(acc);
  if (digits.length >= 4) {
    const first = digits.length >= 10 ? digits[0] : '1';
    return `${first}********${digits.slice(-4)}`;
  }
  return `1********${fallback}`;
}

function formatEtb(amount: number): string {
  return (Number(amount) || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function buildReceiptLink(referenceNumber: string, hash: string): string {
  const ref = (referenceNumber || 'FT262277V0S0').replace(/[^a-zA-Z0-9]/g, '');
  const hashSuffix = (hash || '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 12);
  const code = `hfHCx${ref.slice(-6)}${hashSuffix || 'HOBZhcksrEPS4X6'}`.slice(0, 22);
  return `https://mbreciept.cbe.com.et/v2-${code}`;
}

function buildCreditSms(params: {
  receiverName: string;
  amount: number;
  senderName: string;
  senderAccount: string;
  receiverAccount: string;
  balanceAfter: number;
  referenceNumber: string;
  hash: string;
}): string {
  const receiptUrl = buildReceiptLink(params.referenceNumber, params.hash);
  return `Dear ${params.receiverName} You have received ETB ${formatEtb(params.amount)} from account ${maskCbeStars(params.senderAccount, '0995')} (${params.senderName}) to your account ${maskCbeStars(params.receiverAccount, '8612')}. Your current balance is ETB${formatEtb(params.balanceAfter)}. Thanks for Banking with CBE. ${receiptUrl} for feedback: https://forms.gle/kGNGQpG3mQCCk3iD6`;
}

function buildDebitSms(params: {
  senderName: string;
  amount: number;
  receiverName: string;
  receiverAccount: string;
  senderAccount: string;
  fee: number;
  vat: number;
  balanceAfter: number;
  referenceNumber: string;
  hash: string;
}): string {
  const receiptUrl = buildReceiptLink(params.referenceNumber, params.hash);
  const total = params.amount + params.fee + params.vat;
  const chargeText =
    params.fee > 0 || params.vat > 0
      ? ` with Service Charge of ETB${formatEtb(params.fee)}, 15% VAT of ETB${formatEtb(params.vat)} (Total ETB${formatEtb(total)})`
      : '';
  return `Dear ${params.senderName} Your Account ${maskCbeStars(params.senderAccount, '4173')} has been debited with ETB ${formatEtb(params.amount)} for ${params.receiverName} (${maskCbeStars(params.receiverAccount, '8612')})${chargeText}. Your current balance is ETB${formatEtb(params.balanceAfter)}. Thanks for Banking with CBE. ${receiptUrl} for feedback: https://forms.gle/kGNGQpG3mQCCk3iD6`;
}

function createUserRecord(params: {
  fullName: string;
  accountNumber: string;
  phone: string;
  pin?: string;
  primaryBalance?: number;
}) {
  const cleanPhone = params.phone.trim();
  const cleanAcc = params.accountNumber.trim();
  const digitsPhone = digitsOnly(cleanPhone);
  const defaultBalance = digitsPhone === '0911824902' ? 5000000.0 : 1000000.0;
  const startBalance = typeof params.primaryBalance === 'number' ? params.primaryBalance : defaultBalance;
  const accLast4 = cleanAcc.slice(-4) || '0000';

  return {
    userProfile: {
      fullName: params.fullName.trim(),
      accountNumber: cleanAcc,
      phone: cleanPhone,
      pin: (params.pin || '123456').trim(),
    },
    accounts: [
      {
        id: 'cbe-primary',
        nameEn: 'CBE Saving Account',
        nameAm: 'የኢትዮጵያ ንግድ ባንክ የቁጠባ ሒሳብ',
        accountNumber: cleanAcc,
        accountTypeEn: `Saving Account - 1*********${accLast4}`,
        accountTypeAm: `የቁጠባ ሒሳብ - 1*********${accLast4}`,
        balance: Number(startBalance.toFixed(2)),
        currency: 'ETB',
        isPrimary: true,
      },
      {
        id: 'cbe-birr',
        nameEn: 'CBE Birr Wallet',
        nameAm: 'ንግድ ባንክ ብር (CBE Birr)',
        accountNumber: cleanPhone,
        accountTypeEn: 'Mobile Wallet Account',
        accountTypeAm: 'የሞባይል ዋሌት ሒሳብ',
        balance: 14820.5,
        currency: 'ETB',
        isPrimary: false,
      },
    ],
    transactions: [],
  };
}

function findUserKeyByPhone(users: Record<string, any>, phone: string): string | null {
  const clean = phone.trim();
  const digits = digitsOnly(clean);
  if (!digits) return null;

  if (users[clean]) return clean;
  if (users[digits]) return digits;

  for (const key of Object.keys(users)) {
    const keyDigits = digitsOnly(key);
    const profilePhoneDigits = digitsOnly(users[key]?.userProfile?.phone);
    if (keyDigits === digits || profilePhoneDigits === digits) {
      return key;
    }
    if (digits.length >= 9) {
      const tail9 = digits.slice(-9);
      if (keyDigits.endsWith(tail9) || profilePhoneDigits.endsWith(tail9)) {
        return key;
      }
    }
  }
  return null;
}

function findUserKeyByIdentifier(
  users: Record<string, any>,
  identifier: string,
  excludeKey?: string | null
): string | null {
  const cleanDigits = digitsOnly(identifier);
  if (cleanDigits.length < 9) return null;

  for (const key of Object.keys(users)) {
    if (excludeKey && key === excludeKey) continue;
    const user = users[key];
    const profile = user?.userProfile;
    if (!profile) continue;

    const accDigits = digitsOnly(profile.accountNumber);
    const phoneDigits = digitsOnly(profile.phone);
    const allAccountDigits = Array.isArray(user.accounts)
      ? user.accounts.map((a: any) => digitsOnly(a?.accountNumber)).filter(Boolean)
      : [];

    if (
      accDigits === cleanDigits ||
      phoneDigits === cleanDigits ||
      allAccountDigits.includes(cleanDigits)
    ) {
      return key;
    }

    const tail9 = cleanDigits.slice(-9);
    if (phoneDigits && phoneDigits.endsWith(tail9) && cleanDigits.length <= 12) {
      return key;
    }
    if (
      cleanDigits.length >= 10 &&
      ((accDigits && accDigits.endsWith(cleanDigits)) ||
        allAccountDigits.some((d: string) => d.endsWith(cleanDigits)))
    ) {
      return key;
    }
  }
  return null;
}

function loadState() {
  try {
    if (fs.existsSync(STATE_FILE)) {
      const content = fs.readFileSync(STATE_FILE, 'utf-8');
      const parsed = JSON.parse(content);
      if (parsed && parsed.users) {
        return parsed;
      }
    }
  } catch (err) {
    console.error('Error loading state file, resetting to defaults:', err);
  }
  saveState(DEFAULT_STATE);
  return JSON.parse(JSON.stringify(DEFAULT_STATE));
}

function saveState(data: any) {
  try {
    fs.writeFileSync(STATE_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error saving state file:', err);
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // API Route: Register a new user (or claim an auto-seeded pre-credited account)
  app.post('/api/register', (req, res) => {
    const { fullName, accountNumber, phone, pin } = req.body || {};
    if (
      typeof fullName !== 'string' ||
      typeof accountNumber !== 'string' ||
      typeof phone !== 'string' ||
      typeof pin !== 'string' ||
      !fullName.trim() ||
      !accountNumber.trim() ||
      !phone.trim() ||
      !pin.trim()
    ) {
      return res.status(400).json({ error: 'Missing registration details' });
    }

    const state = loadState();
    const cleanPhone = phone.trim();
    const cleanAcc = digitsOnly(accountNumber);
    const cleanName = fullName.trim();
    const cleanPin = pin.trim();

    if (cleanAcc.length !== 13 || !cleanAcc.startsWith('1000')) {
      return res.status(400).json({ error: 'Account number must be a valid 13-digit CBE number starting with 1000' });
    }

    const existingPhoneKey = findUserKeyByPhone(state.users, cleanPhone);
    const existingAccKey = findUserKeyByIdentifier(state.users, cleanAcc);

    // 1. If an auto-seeded stub account already received funds under this account number, claim & upgrade it
    if (
      existingAccKey &&
      existingAccKey !== existingPhoneKey &&
      state.users[existingAccKey]?.userProfile?.pin === '123456'
    ) {
      const stub = state.users[existingAccKey];
      const stubPrimary = stub.accounts?.find((a: any) => a.id === 'cbe-primary' || a.isPrimary);
      const preCreditedBalance = Number(stubPrimary?.balance || 0);
      const baseBalance = digitsOnly(cleanPhone) === '0911824902' ? 5000000.0 : 1000000.0;
      const upgraded = createUserRecord({
        fullName: cleanName,
        accountNumber: cleanAcc,
        phone: cleanPhone,
        pin: cleanPin,
        primaryBalance: baseBalance + preCreditedBalance,
      });
      upgraded.transactions = stub.transactions || [];
      delete state.users[existingAccKey];
      state.users[cleanPhone] = upgraded;
      saveState(state);
      return res.json({ success: true, user: state.users[cleanPhone] });
    }

    // Reject if a different real user already owns this exact account number
    if (existingAccKey && existingAccKey !== existingPhoneKey) {
      return res.status(409).json({ error: 'This CBE account number is already assigned to another user' });
    }

    if (!existingPhoneKey) {
      state.users[cleanPhone] = createUserRecord({
        fullName: cleanName,
        accountNumber: cleanAcc,
        phone: cleanPhone,
        pin: cleanPin,
      });
      saveState(state);
      return res.json({ success: true, user: state.users[cleanPhone] });
    }

    // Update existing user's profile & account number if re-registering on the same phone
    const existingUser = state.users[existingPhoneKey];
    const accLast4 = cleanAcc.slice(-4) || '0000';
    existingUser.userProfile = {
      ...existingUser.userProfile,
      fullName: cleanName,
      accountNumber: cleanAcc,
      phone: cleanPhone,
      pin: cleanPin,
    };
    if (Array.isArray(existingUser.accounts)) {
      existingUser.accounts = existingUser.accounts.map((acc: any) => {
        if (acc.id === 'cbe-primary' || acc.isPrimary) {
          return {
            ...acc,
            accountNumber: cleanAcc,
            accountTypeEn: `Saving Account - 1*********${accLast4}`,
            accountTypeAm: `የቁጠባ ሒሳብ - 1*********${accLast4}`,
          };
        }
        if (acc.id === 'cbe-birr') {
          return { ...acc, accountNumber: cleanPhone };
        }
        return acc;
      });
    }
    saveState(state);
    return res.json({ success: true, user: existingUser });
  });

  // API Route: Login by PIN (or optional phone + PIN) across devices
  app.post('/api/login', (req, res) => {
    const { phone, pin } = req.body || {};
    if (typeof pin !== 'string' || !pin.trim()) {
      return res.status(400).json({ error: 'PIN required' });
    }
    const cleanPin = pin.trim();
    const state = loadState();

    if (typeof phone === 'string' && phone.trim()) {
      const key = findUserKeyByPhone(state.users, phone.trim());
      if (key && state.users[key]?.userProfile?.pin === cleanPin) {
        return res.json({ success: true, user: state.users[key] });
      }
      return res.status(401).json({ error: 'Incorrect security PIN' });
    }

    const matchedEntry = Object.values(state.users).find(
      (u: any) => u?.userProfile?.pin === cleanPin
    );
    if (matchedEntry) {
      return res.json({ success: true, user: matchedEntry });
    }
    return res.status(401).json({ error: 'Incorrect security PIN' });
  });

  // API Route: Safe recipient account lookup by CBE account number or phone (no PINs or balances exposed)
  app.get('/api/lookup', (req, res) => {
    const identifier = typeof req.query.identifier === 'string' ? req.query.identifier : '';
    const cleanDigits = digitsOnly(identifier);
    if (cleanDigits.length < 9) {
      return res.json({ found: false });
    }

    const state = loadState();
    const matchedKey = findUserKeyByIdentifier(state.users, cleanDigits);
    if (!matchedKey) {
      return res.json({ found: false });
    }

    const profile = state.users[matchedKey].userProfile;
    return res.json({
      found: true,
      fullName: profile.fullName,
      accountNumber: profile.accountNumber,
      phone: profile.phone,
    });
  });

  // API Route: Directory of registered account holders (public metadata only, no PINs/balances)
  app.get('/api/accounts', (_req, res) => {
    const state = loadState();
    const accounts = Object.values(state.users).map((u: any) => ({
      fullName: u.userProfile?.fullName || 'CBE Customer',
      accountNumber: u.userProfile?.accountNumber || '',
      phone: u.userProfile?.phone || '',
    }));
    res.json({ accounts });
  });

  // API Route: Get specific user state (loaded dynamically by their phone number session)
  app.get('/api/state', (req, res) => {
    const phone = typeof req.query.phone === 'string' ? req.query.phone : '';
    if (!phone.trim()) {
      return res.status(400).json({ error: 'Phone parameter required' });
    }
    const state = loadState();
    const matchedKey = findUserKeyByPhone(state.users, phone);
    if (!matchedKey) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json(state.users[matchedKey]);
  });

  // API Route: Update state for a specific user
  app.post('/api/state/update', (req, res) => {
    const { phone, userProfile, accounts, transactions } = req.body || {};
    if (typeof phone !== 'string' || !phone.trim()) {
      return res.status(400).json({ error: 'Phone required' });
    }
    const cleanPhone = phone.trim();
    const state = loadState();
    let userKey = findUserKeyByPhone(state.users, cleanPhone);

    if (!userKey) {
      if (!userProfile || !userProfile.fullName) {
        return res.status(404).json({ error: 'User not found' });
      }
      userKey = cleanPhone;
      const newRecord = createUserRecord({
        fullName: userProfile.fullName,
        accountNumber: userProfile.accountNumber || '1000475184173',
        phone: cleanPhone,
        pin: userProfile.pin || '123456',
      });
      if (Array.isArray(accounts) && accounts.length > 0) newRecord.accounts = accounts;
      if (Array.isArray(transactions)) newRecord.transactions = transactions;
      state.users[userKey] = newRecord;
    } else {
      if (userProfile) state.users[userKey].userProfile = userProfile;
      if (Array.isArray(accounts)) state.users[userKey].accounts = accounts;
      if (Array.isArray(transactions)) state.users[userKey].transactions = transactions;
    }

    saveState(state);
    res.json({ success: true, user: state.users[userKey] });
  });

  // API Route: Atomic cross-account transfer between registered users (deducts sender, credits receiver)
  app.post('/api/transfer', (req, res) => {
    const { senderPhone, senderProfile, transaction } = req.body || {};
    if (!transaction || typeof transaction !== 'object') {
      return res.status(400).json({ error: 'Missing transfer details' });
    }

    const amount = Number(transaction.amount);
    const fee = Number(transaction.fee || 0);
    const vat = Number(transaction.vat || 0);
    if (!Number.isFinite(amount) || amount <= 0 || !Number.isFinite(fee) || fee < 0 || !Number.isFinite(vat) || vat < 0) {
      return res.status(400).json({ error: 'Invalid transfer amount or fee' });
    }

    const state = loadState();
    const requestedPhone = typeof senderPhone === 'string' && senderPhone.trim()
      ? senderPhone.trim()
      : (typeof senderProfile?.phone === 'string' && senderProfile.phone.trim() ? senderProfile.phone.trim() : '');

    let senderKey = requestedPhone ? findUserKeyByPhone(state.users, requestedPhone) : null;
    if (!senderKey && senderProfile?.accountNumber) {
      senderKey = findUserKeyByIdentifier(state.users, senderProfile.accountNumber);
    }

    // If the sender registered offline and doesn't exist on the server yet, sync them first
    if (!senderKey && senderProfile && senderProfile.fullName && (requestedPhone || senderProfile.phone)) {
      const targetKey = (requestedPhone || senderProfile.phone).trim();
      state.users[targetKey] = createUserRecord({
        fullName: senderProfile.fullName,
        accountNumber: senderProfile.accountNumber || '1000475184173',
        phone: targetKey,
        pin: senderProfile.pin || '123456',
      });
      senderKey = targetKey;
    }

    if (!senderKey && !requestedPhone) {
      senderKey = findUserKeyByPhone(state.users, '0911824902');
    }

    const sender = senderKey ? state.users[senderKey] : null;
    if (!sender) {
      return res.status(404).json({ error: 'Sender user not found' });
    }

    const totalCost = Number((amount + fee + vat).toFixed(2));
    const targetSenderAcc =
      sender.accounts.find((a: any) => a.id === transaction.accountId) ||
      sender.accounts.find((a: any) => a.isPrimary) ||
      sender.accounts[0];

    if (!targetSenderAcc || targetSenderAcc.balance < totalCost) {
      return res.status(400).json({ error: 'Insufficient balance for this transfer' });
    }

    // 1. Deduct from sender's account
    let senderBalanceAfter = targetSenderAcc.balance;
    sender.accounts = sender.accounts.map((acc: any) => {
      if (acc.id === targetSenderAcc.id) {
        const newBal = Math.max(0, acc.balance - totalCost);
        senderBalanceAfter = Number(newBal.toFixed(2));
        return { ...acc, balance: senderBalanceAfter };
      }
      return acc;
    });

    const txTimestamp = new Date().toISOString();
    const recAccRaw = digitsOnly(transaction.receiverAccount || transaction.payeePhone);
    const isP2pCbeOrBirr =
      transaction.transferMode === 'cbe_to_cbe' || transaction.transferMode === 'cbe_birr';

    // 2. Match existing receiver strictly by account number or phone (excluding self)
    let receiverPhoneKey = findUserKeyByIdentifier(state.users, recAccRaw, senderKey);

    // If CBE transfer / CBEBirr to a valid >= 9 digit account/phone not yet on server, auto-create receiver account so credited funds wait for them
    if (!receiverPhoneKey && isP2pCbeOrBirr && recAccRaw.length >= 9) {
      const isPhone =
        (recAccRaw.startsWith('09') || recAccRaw.startsWith('07')) && recAccRaw.length === 10;
      const normalizedPhone = isPhone
        ? recAccRaw
        : recAccRaw.startsWith('251') && recAccRaw.length === 12
        ? `0${recAccRaw.slice(3)}`
        : `09${recAccRaw.slice(-8)}`;
      const normalizedAcc = isPhone ? `1000${recAccRaw.slice(-9)}` : recAccRaw;

      if (!state.users[normalizedPhone] && normalizedPhone !== sender.userProfile.phone) {
        state.users[normalizedPhone] = createUserRecord({
          fullName: String(transaction.receiverName || 'CBE Customer').trim(),
          accountNumber: normalizedAcc,
          phone: normalizedPhone,
          pin: '123456',
          primaryBalance: 0,
        });
        receiverPhoneKey = normalizedPhone;
      }
    }

    const receiver = receiverPhoneKey ? state.users[receiverPhoneKey] : null;
    const finalReceiverName = receiver
      ? receiver.userProfile.fullName
      : String(transaction.receiverName || 'CBE Customer').trim();
    const finalReceiverAccount = receiver
      ? receiver.userProfile.accountNumber
      : String(transaction.receiverAccount || '');

    const senderTx = {
      ...transaction,
      senderName: sender.userProfile.fullName,
      senderAccount: `ETB-${sender.userProfile.accountNumber.slice(-4)}`,
      receiverName: finalReceiverName,
      receiverAccount: finalReceiverAccount,
      type: 'outflow',
      timestamp: txTimestamp,
      balanceAfter: senderBalanceAfter,
      rawSms: buildDebitSms({
        senderName: sender.userProfile.fullName,
        amount,
        receiverName: finalReceiverName,
        receiverAccount: finalReceiverAccount,
        senderAccount: sender.userProfile.accountNumber,
        fee,
        vat,
        balanceAfter: senderBalanceAfter,
        referenceNumber: transaction.referenceNumber || transaction.id,
        hash: transaction.hash || '',
      }),
    };

    sender.transactions = [senderTx, ...(sender.transactions || [])];

    // 3. Credit receiver in real-time
    if (receiver) {
      const creditToWallet = transaction.transferMode === 'cbe_birr';
      const targetRecAcc =
        (creditToWallet
          ? receiver.accounts.find((a: any) => a.id === 'cbe-birr')
          : receiver.accounts.find((a: any) => a.id === 'cbe-primary' || a.isPrimary)) ||
        receiver.accounts[0];

      let receiverBalanceAfter = targetRecAcc ? targetRecAcc.balance : 0;
      receiver.accounts = receiver.accounts.map((acc: any) => {
        if (targetRecAcc && acc.id === targetRecAcc.id) {
          const newBal = acc.balance + amount;
          receiverBalanceAfter = Number(newBal.toFixed(2));
          return { ...acc, balance: receiverBalanceAfter };
        }
        return acc;
      });

      const receiverTxId = `FT-IN-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
      const receiverTx = {
        ...transaction,
        id: receiverTxId,
        referenceNumber: transaction.referenceNumber || transaction.id,
        accountId: targetRecAcc ? targetRecAcc.id : 'cbe-primary',
        senderName: sender.userProfile.fullName,
        senderAccount: sender.userProfile.accountNumber,
        receiverName: receiver.userProfile.fullName,
        receiverAccount: receiver.userProfile.accountNumber,
        amount,
        fee: 0,
        vat: 0,
        type: 'inflow',
        category: creditToWallet ? 'Telebirr Transfer' : 'CBE to CBE Transfer',
        timestamp: txTimestamp,
        status: 'completed',
        balanceAfter: receiverBalanceAfter,
        rawSms: buildCreditSms({
          receiverName: receiver.userProfile.fullName,
          amount,
          senderName: sender.userProfile.fullName,
          senderAccount: sender.userProfile.accountNumber,
          receiverAccount: receiver.userProfile.accountNumber,
          balanceAfter: receiverBalanceAfter,
          referenceNumber: transaction.referenceNumber || transaction.id,
          hash: transaction.hash || '',
        }),
      };

      receiver.transactions = [receiverTx, ...(receiver.transactions || [])];
    }

    saveState(state);

    return res.json({
      success: true,
      senderAccounts: sender.accounts,
      senderTransactions: sender.transactions,
      receiverCredited: Boolean(receiver),
      receiverName: finalReceiverName,
    });
  });

  // API Route: Reset server state
  app.post('/api/state/reset', (_req, res) => {
    saveState(DEFAULT_STATE);
    res.json({ success: true, state: DEFAULT_STATE });
  });

  // Serve static assets from public directory
  app.use(express.static(path.join(__dirname, 'public')));

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Full-Stack CBE Server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
