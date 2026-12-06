import { CbeAccount, Transaction } from '../types/banking';
import { INITIAL_CBE_TRANSACTIONS } from '../data/initialData';

export interface UserRecord {
  userProfile: {
    fullName: string;
    accountNumber: string;
    phone: string;
    pin: string;
  };
  accounts: CbeAccount[];
  transactions: Transaction[];
}

export function toTitleCaseEnglish(name: string): string {
  if (!name) return 'CBE Customer';
  // 1. Remove anything in parentheses, e.g. "(ያሬድ ንጉሴ)" or "(KALEB ZEWEDU WOLDESENBET)"
  let cleaned = name.replace(/\([^)]*\)/g, '');
  // 2. Remove any Ethiopic / Amharic characters
  cleaned = cleaned.replace(/[\u1200-\u137F]/g, '');
  // 3. Remove punctuation / numbers / symbols except letters, hyphens, apostrophes and spaces
  cleaned = cleaned.replace(/[^a-zA-Z\s'-]/g, ' ');
  // 4. Normalize whitespace
  cleaned = cleaned.replace(/\s+/g, ' ').trim();

  if (!cleaned) return 'CBE Customer';

  // 5. Convert each word to Title Case: only first letter capitalized, rest lowercase
  return cleaned
    .split(' ')
    .filter(Boolean)
    .map((word) => {
      if (word.length <= 1) return word.toUpperCase();
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ');
}

export function formatCbeName(name: string): string {
  return toTitleCaseEnglish(name);
}

export function formatEnglishNameOnly(name: string): string {
  return toTitleCaseEnglish(name);
}

const STORAGE_KEY = 'cbe_users_database_v7';
const ACTIVE_PHONE_KEY = 'cbe_active_user_phone';
const IS_REGISTERED_KEY = 'cbe_is_registered';

const DEFAULT_USERS: Record<string, UserRecord> = {
  "0911824902": {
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
        balance: 5000000.00, // 5 Million ETB for Yared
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
        balance: 14820.50,
        currency: 'ETB',
        isPrimary: false,
      },
    ],
    transactions: INITIAL_CBE_TRANSACTIONS,
  },
  "0912345678": {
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
        balance: 1000000.00, // 1 Million ETB for customers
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
        balance: 14820.50,
        currency: 'ETB',
        isPrimary: false,
      },
    ],
    transactions: [],
  }
};

export function getAllUsers(): Record<string, UserRecord> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return { ...DEFAULT_USERS, ...parsed };
      }
    }
  } catch (e) {
    console.error('Failed to load user database from localStorage', e);
  }
  return { ...DEFAULT_USERS };
}

export function saveUsers(users: Record<string, UserRecord>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
  } catch (e) {
    console.error('Failed to save user database to localStorage', e);
  }
}

export function getUserByPhone(phone: string): UserRecord | null {
  const users = getAllUsers();
  const clean = phone.trim().replace(/\D/g, '');
  for (const pKey of Object.keys(users)) {
    const cleanKey = pKey.replace(/\D/g, '');
    if (cleanKey === clean || (clean.length >= 9 && cleanKey.endsWith(clean.slice(-9)))) {
      return users[pKey];
    }
  }
  return null;
}

export function generateValidCbeAccountNumber(existingAccounts: string[] = []): string {
  const existingSet = new Set(existingAccounts.map((a) => a.replace(/\D/g, '')));
  const localUsers = getAllUsers();
  Object.values(localUsers).forEach((u) => {
    if (u?.userProfile?.accountNumber) {
      existingSet.add(u.userProfile.accountNumber.replace(/\D/g, ''));
    }
  });

  for (let i = 0; i < 50; i++) {
    const nineDigits = String(Math.floor(Math.random() * 1000000000)).padStart(9, '0');
    const candidate = `1000${nineDigits}`;
    if (!existingSet.has(candidate)) {
      return candidate;
    }
  }
  return `1000${String(Date.now()).slice(-9)}`;
}

export function findUserByAccountOrPhone(identifier: string): UserRecord | null {
  const users = getAllUsers();
  const clean = identifier.trim().replace(/\D/g, '');
  if (!clean) return null;

  for (const pKey of Object.keys(users)) {
    const user = users[pKey];
    const userAcc = user.userProfile.accountNumber.replace(/\D/g, '');
    const userPhone = user.userProfile.phone.replace(/\D/g, '');
    const allAccDigits = (user.accounts || []).map((a) => a.accountNumber.replace(/\D/g, ''));

    if (userAcc === clean || userPhone === clean || allAccDigits.includes(clean)) {
      return user;
    }
    if (
      clean.length >= 9 &&
      ((clean.length <= 12 && userPhone.endsWith(clean.slice(-9))) ||
        userAcc.endsWith(clean) ||
        allAccDigits.some((d) => d.endsWith(clean)))
    ) {
      return user;
    }
  }
  return null;
}

export function registerNewUser(profile: {
  fullName: string;
  accountNumber: string;
  phone: string;
  pin: string;
}): UserRecord {
  const users = getAllUsers();
  const cleanPhone = profile.phone.trim();
  const cleanAccount = profile.accountNumber.trim().replace(/\D/g, '');
  const startingBalance = cleanPhone.replace(/\D/g, '') === '0911824902' ? 5000000.00 : 1000000.00;

  // Claim any pre-credited local stub for this account number if present
  const existingStubEntry = Object.entries(users).find(
    ([k, u]) =>
      k !== cleanPhone &&
      u.userProfile.pin === '123456' &&
      u.userProfile.accountNumber.replace(/\D/g, '') === cleanAccount
  );
  let bonusBalance = 0;
  let inheritedTransactions: Transaction[] = [];
  if (existingStubEntry) {
    const [stubKey, stubUser] = existingStubEntry;
    const stubPrimary = stubUser.accounts.find((a) => a.id === 'cbe-primary' || a.isPrimary);
    bonusBalance = Number(stubPrimary?.balance || 0);
    inheritedTransactions = stubUser.transactions || [];
    delete users[stubKey];
  }

  const newUser: UserRecord = {
    userProfile: {
      fullName: profile.fullName.trim(),
      accountNumber: cleanAccount,
      phone: cleanPhone,
      pin: profile.pin.trim(),
    },
    accounts: [
      {
        id: 'cbe-primary',
        nameEn: 'CBE Saving Account',
        nameAm: 'የኢትዮጵያ ንግድ ባንክ የቁጠባ ሒሳብ',
        accountNumber: cleanAccount,
        accountTypeEn: `Saving Account - 1*********${cleanAccount.slice(-4)}`,
        accountTypeAm: `የቁጠባ ሒሳብ - 1*********${cleanAccount.slice(-4)}`,
        balance: Number((startingBalance + bonusBalance).toFixed(2)),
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
        balance: 14820.50,
        currency: 'ETB',
        isPrimary: false,
      }
    ],
    transactions: inheritedTransactions,
  };

  users[cleanPhone] = newUser;
  saveUsers(users);

  localStorage.setItem(ACTIVE_PHONE_KEY, cleanPhone);
  localStorage.setItem(IS_REGISTERED_KEY, 'true');
  localStorage.setItem('cbe_user_full_name', newUser.userProfile.fullName);
  localStorage.setItem('cbe_custom_pin', newUser.userProfile.pin);

  return newUser;
}

export function updateUserRecord(phone: string, updates: Partial<UserRecord>): UserRecord | null {
  const users = getAllUsers();
  const user = getUserByPhone(phone);

  if (!user) {
    if (!updates.userProfile) return null;
    const key = updates.userProfile.phone || phone.trim();
    const newRecord: UserRecord = {
      userProfile: updates.userProfile,
      accounts: updates.accounts || [],
      transactions: updates.transactions || [],
    };
    users[key] = newRecord;
    saveUsers(users);
    return newRecord;
  }

  const key = user.userProfile.phone;
  const updatedUser: UserRecord = {
    ...user,
    ...updates,
    userProfile: updates.userProfile || user.userProfile,
    accounts: updates.accounts || user.accounts,
    transactions: updates.transactions || user.transactions,
  };

  users[key] = updatedUser;
  saveUsers(users);
  return updatedUser;
}

export function executeBirrTransfer(
  senderPhone: string,
  transaction: Transaction
): {
  success: boolean;
  senderAccounts: CbeAccount[];
  senderTransactions: Transaction[];
  receiverFound: boolean;
  receiverName?: string;
} {
  const users = getAllUsers();
  const sender = getUserByPhone(senderPhone || '0911824902');

  if (!sender) {
    throw new Error('Sender account not found');
  }

  const amount = Number(transaction.amount);
  const totalCost = amount + (transaction.fee || 0) + (transaction.vat || 0);
  const targetSenderAcc =
    sender.accounts.find((a) => a.id === transaction.accountId) ||
    sender.accounts.find((a) => a.isPrimary) ||
    sender.accounts[0];

  let senderBalanceAfter = targetSenderAcc ? targetSenderAcc.balance : 0;

  // 1. Deduct from sender's account
  const updatedSenderAccounts = sender.accounts.map((acc) => {
    if (targetSenderAcc && acc.id === targetSenderAcc.id) {
      const newBal = Math.max(0, acc.balance - totalCost);
      senderBalanceAfter = Number(newBal.toFixed(2));
      return { ...acc, balance: senderBalanceAfter };
    }
    return acc;
  });

  const senderTx: Transaction = {
    ...transaction,
    type: 'outflow',
    timestamp: new Date().toISOString(),
    balanceAfter: senderBalanceAfter,
  };

  const updatedSenderTransactions = [senderTx, ...sender.transactions];
  sender.accounts = updatedSenderAccounts;
  sender.transactions = updatedSenderTransactions;
  users[sender.userProfile.phone] = sender;

  // 2. Check if receiver is a registered user
  const recIdentifier = transaction.receiverAccount || transaction.payeePhone || '';
  const receiverUser = findUserByAccountOrPhone(recIdentifier);
  const isP2pCbeOrBirr =
    transaction.transferMode === 'cbe_to_cbe' || transaction.transferMode === 'cbe_birr';
  let receiverFound = false;
  let receiverName: string | undefined;

  if (receiverUser && receiverUser.userProfile.phone !== sender.userProfile.phone) {
    receiverFound = true;
    receiverName = receiverUser.userProfile.fullName;

    const creditToWallet = transaction.transferMode === 'cbe_birr';
    const targetRecAcc =
      (creditToWallet
        ? receiverUser.accounts.find((a) => a.id === 'cbe-birr')
        : receiverUser.accounts.find((a) => a.id === 'cbe-primary' || a.isPrimary)) ||
      receiverUser.accounts[0];

    let receiverBalanceAfter = targetRecAcc ? targetRecAcc.balance : 0;

    // Credit receiver's matching account
    receiverUser.accounts = receiverUser.accounts.map((acc) => {
      if (targetRecAcc && acc.id === targetRecAcc.id) {
        const newBal = acc.balance + amount;
        receiverBalanceAfter = Number(newBal.toFixed(2));
        return { ...acc, balance: receiverBalanceAfter };
      }
      return acc;
    });

    // Create incoming transaction for receiver
    const receiverTx: Transaction = {
      ...transaction,
      id: `FT-IN-${Date.now().toString(36).toUpperCase()}`,
      referenceNumber: transaction.referenceNumber,
      accountId: targetRecAcc ? targetRecAcc.id : 'cbe-primary',
      senderName: sender.userProfile.fullName,
      senderAccount: `ETB-${sender.userProfile.accountNumber.slice(-4)}`,
      receiverName: receiverUser.userProfile.fullName,
      receiverAccount: `ETB-${receiverUser.userProfile.accountNumber.slice(-4)}`,
      type: 'inflow',
      category: creditToWallet ? 'Telebirr Transfer' : 'CBE to CBE Transfer',
      timestamp: new Date().toISOString(),
      fee: 0,
      vat: 0,
      status: 'completed',
      balanceAfter: receiverBalanceAfter,
    };

    receiverUser.transactions = [receiverTx, ...receiverUser.transactions];
    users[receiverUser.userProfile.phone] = receiverUser;
  } else if (isP2pCbeOrBirr && recIdentifier) {
    // If receiver is not yet registered in local database, auto-seed account so funds exist
    const cleanReceiver = recIdentifier.replace(/\D/g, '');
    if (cleanReceiver.length >= 9) {
      const isPhone = cleanReceiver.startsWith('09') || cleanReceiver.startsWith('07') || cleanReceiver.length === 10;
      const targetPhone = isPhone ? cleanReceiver : `09${cleanReceiver.slice(-8)}`;
      const targetAcc = isPhone ? `1000${cleanReceiver.slice(-9)}` : cleanReceiver;
      const newReceiverName = transaction.receiverName || 'CBE Customer';

      const newRecUser: UserRecord = {
        userProfile: {
          fullName: newReceiverName,
          accountNumber: targetAcc,
          phone: targetPhone,
          pin: '123456',
        },
        accounts: [
          {
            id: 'cbe-primary',
            nameEn: 'CBE Saving Account',
            nameAm: 'የኢትዮጵያ ንግድ ባንክ የቁጠባ ሒሳብ',
            accountNumber: targetAcc,
            accountTypeEn: `Saving Account - ${targetAcc.slice(0, 1)}*********${targetAcc.slice(-4)}`,
            accountTypeAm: `የቁጠባ ሒሳብ - ${targetAcc.slice(0, 1)}*********${targetAcc.slice(-4)}`,
            balance: Number(amount.toFixed(2)),
            currency: 'ETB',
            isPrimary: true,
          },
          {
            id: 'cbe-birr',
            nameEn: 'CBE Birr Wallet',
            nameAm: 'ንግድ ባንክ ብር (CBE Birr)',
            accountNumber: targetPhone,
            accountTypeEn: 'Mobile Wallet Account',
            accountTypeAm: 'የሞባይል ዋሌት ሒሳብ',
            balance: 14820.5,
            currency: 'ETB',
            isPrimary: false,
          }
        ],
        transactions: [
          {
            ...transaction,
            id: `FT-IN-${Date.now().toString(36).toUpperCase()}`,
            senderName: sender.userProfile.fullName,
            senderAccount: `ETB-${sender.userProfile.accountNumber.slice(-4)}`,
            receiverName: newReceiverName,
            receiverAccount: `ETB-${targetAcc.slice(-4)}`,
            type: 'inflow',
            category: 'CBE to CBE Transfer',
            timestamp: new Date().toISOString(),
            fee: 0,
            vat: 0,
            status: 'completed',
            balanceAfter: Number(amount.toFixed(2)),
          }
        ]
      };
      users[targetPhone] = newRecUser;
      receiverFound = true;
      receiverName = newReceiverName;
    }
  }

  saveUsers(users);

  return {
    success: true,
    senderAccounts: updatedSenderAccounts,
    senderTransactions: updatedSenderTransactions,
    receiverFound,
    receiverName,
  };
}
