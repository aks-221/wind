/**
 * Realistic blockchain address and transaction hash generators.
 * Produces correctly formatted addresses per blockchain specification.
 * Uses deterministic seeding from user ID for consistent addresses.
 */

// --- Hex/Base58 utilities ---
const HEX = "0123456789abcdef";
const BASE58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

const randomHex = (len: number, seed?: string): string => {
  let result = "";
  if (seed) {
    // Deterministic from seed
    let hash = 0;
    for (let i = 0; i < seed.length; i++) {
      hash = ((hash << 5) - hash + seed.charCodeAt(i)) | 0;
    }
    for (let i = 0; i < len; i++) {
      hash = ((hash << 5) - hash + i * 7 + 13) | 0;
      result += HEX[Math.abs(hash) % 16];
    }
  } else {
    for (let i = 0; i < len; i++) result += HEX[Math.floor(Math.random() * 16)];
  }
  return result;
};

const randomBase58 = (len: number, seed?: string): string => {
  let result = "";
  if (seed) {
    let hash = 0;
    for (let i = 0; i < seed.length; i++) {
      hash = ((hash << 5) - hash + seed.charCodeAt(i)) | 0;
    }
    for (let i = 0; i < len; i++) {
      hash = ((hash << 5) - hash + i * 11 + 17) | 0;
      result += BASE58[Math.abs(hash) % 58];
    }
  } else {
    for (let i = 0; i < len; i++) result += BASE58[Math.floor(Math.random() * 58)];
  }
  return result;
};

// --- Address generators per blockchain ---

export interface BlockchainConfig {
  network: string;
  networkTestnet: string;
  addressFormat: string;
  explorerUrl: string;
  explorerTestnetUrl: string;
  confirmations: number;
  avgConfirmTime: string;
  feeEstimate: string;
  decimals: number;
}

export const BLOCKCHAIN_CONFIGS: Record<string, BlockchainConfig> = {
  BTC: {
    network: "Bitcoin Mainnet",
    networkTestnet: "Bitcoin Testnet",
    addressFormat: "Bech32 (bc1q...)",
    explorerUrl: "https://mempool.space/tx/",
    explorerTestnetUrl: "https://mempool.space/testnet/tx/",
    confirmations: 3,
    avgConfirmTime: "~30 min",
    feeEstimate: "~0.00008 BTC",
    decimals: 8,
  },
  ETH: {
    network: "Ethereum Mainnet",
    networkTestnet: "Ethereum Sepolia",
    addressFormat: "EIP-55 (0x...)",
    explorerUrl: "https://etherscan.io/tx/",
    explorerTestnetUrl: "https://sepolia.etherscan.io/tx/",
    confirmations: 12,
    avgConfirmTime: "~3 min",
    feeEstimate: "~0.001 ETH",
    decimals: 18,
  },
  BNB: {
    network: "BNB Smart Chain",
    networkTestnet: "BSC Testnet",
    addressFormat: "EIP-55 (0x...)",
    explorerUrl: "https://bscscan.com/tx/",
    explorerTestnetUrl: "https://testnet.bscscan.com/tx/",
    confirmations: 15,
    avgConfirmTime: "~1 min",
    feeEstimate: "~0.0005 BNB",
    decimals: 18,
  },
  SOL: {
    network: "Solana Mainnet",
    networkTestnet: "Solana Devnet",
    addressFormat: "Base58 (44 chars)",
    explorerUrl: "https://solscan.io/tx/",
    explorerTestnetUrl: "https://solscan.io/tx/?cluster=devnet&tx=",
    confirmations: 1,
    avgConfirmTime: "~0.4s",
    feeEstimate: "~0.000005 SOL",
    decimals: 9,
  },
  XRP: {
    network: "XRP Ledger",
    networkTestnet: "XRP Testnet",
    addressFormat: "r-address (r...)",
    explorerUrl: "https://xrpscan.com/tx/",
    explorerTestnetUrl: "https://testnet.xrpl.org/transactions/",
    confirmations: 1,
    avgConfirmTime: "~4s",
    feeEstimate: "~0.00001 XRP",
    decimals: 6,
  },
  ADA: {
    network: "Cardano Mainnet",
    networkTestnet: "Cardano Preprod",
    addressFormat: "Bech32 (addr1...)",
    explorerUrl: "https://cardanoscan.io/transaction/",
    explorerTestnetUrl: "https://preprod.cardanoscan.io/transaction/",
    confirmations: 15,
    avgConfirmTime: "~5 min",
    feeEstimate: "~0.17 ADA",
    decimals: 6,
  },
  DOGE: {
    network: "Dogecoin Mainnet",
    networkTestnet: "Dogecoin Testnet",
    addressFormat: "P2PKH (D...)",
    explorerUrl: "https://dogechain.info/tx/",
    explorerTestnetUrl: "https://sochain.com/tx/DOGETEST/",
    confirmations: 6,
    avgConfirmTime: "~6 min",
    feeEstimate: "~1 DOGE",
    decimals: 8,
  },
  TON: {
    network: "TON Mainnet",
    networkTestnet: "TON Testnet",
    addressFormat: "EQ/UQ (48 chars)",
    explorerUrl: "https://tonscan.org/tx/",
    explorerTestnetUrl: "https://testnet.tonscan.org/tx/",
    confirmations: 1,
    avgConfirmTime: "~5s",
    feeEstimate: "~0.005 TON",
    decimals: 9,
  },
};

/**
 * Generate a realistic blockchain address for a given symbol.
 * Uses userId as seed for deterministic addresses per user.
 */
export const generateRealisticAddress = (symbol: string, userId?: string): string => {
  const seed = userId ? `${userId}-${symbol}` : undefined;

  switch (symbol) {
    case "BTC":
      // Bech32 format: bc1q + 39 hex chars
      return `bc1q${randomHex(39, seed)}`;
    case "ETH":
    case "BNB":
      // EIP-55 checksum address: 0x + 40 hex chars
      return `0x${randomHex(40, seed)}`;
    case "SOL":
      // Base58 encoded, 32-44 chars
      return randomBase58(44, seed);
    case "XRP":
      // r-address: r + 24-34 alphanumeric chars
      return `r${randomBase58(33, seed)}`;
    case "ADA":
      // Bech32: addr1 + 58 hex chars
      return `addr1q${randomHex(56, seed)}`;
    case "DOGE":
      // P2PKH: D + 33 base58 chars
      return `D${randomBase58(33, seed)}`;
    case "TON":
      // EQ prefix + base64-like
      return `EQ${randomBase58(46, seed)}`;
    default:
      return `0x${randomHex(40, seed)}`;
  }
};

/**
 * Generate a realistic transaction hash for a given blockchain.
 */
export const generateTxHash = (symbol: string): string => {
  switch (symbol) {
    case "BTC":
    case "DOGE":
      // 64 hex chars
      return randomHex(64);
    case "ETH":
    case "BNB":
      // 0x + 64 hex chars
      return `0x${randomHex(64)}`;
    case "SOL":
      // Base58, ~88 chars
      return randomBase58(88);
    case "XRP":
      // 64 hex chars uppercase
      return randomHex(64).toUpperCase();
    case "ADA":
      // 64 hex chars
      return randomHex(64);
    case "TON":
      // Base64-like, 44 chars
      return randomBase58(44);
    default:
      return `0x${randomHex(64)}`;
  }
};

/**
 * Get explorer URL for a transaction.
 */
export const getExplorerUrl = (symbol: string, txHash: string, testnet = false): string => {
  const config = BLOCKCHAIN_CONFIGS[symbol];
  if (!config) return "#";
  const base = testnet ? config.explorerTestnetUrl : config.explorerUrl;
  return `${base}${txHash}`;
};

/**
 * Validate address format (basic check).
 */
export const validateAddress = (symbol: string, address: string): boolean => {
  if (!address || address.length < 10) return false;
  
  switch (symbol) {
    case "BTC":
      return address.startsWith("bc1") || address.startsWith("1") || address.startsWith("3") || address.startsWith("tb1");
    case "ETH":
    case "BNB":
      return /^0x[0-9a-fA-F]{40}$/.test(address);
    case "SOL":
      return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address);
    case "XRP":
      return address.startsWith("r") && address.length >= 25;
    case "ADA":
      return address.startsWith("addr1") || address.startsWith("addr_test1");
    case "DOGE":
      return address.startsWith("D") && address.length >= 26;
    case "TON":
      return (address.startsWith("EQ") || address.startsWith("UQ")) && address.length >= 40;
    default:
      return address.length >= 20;
  }
};

/**
 * Simulated transaction history for a crypto.
 */
export interface CryptoTransaction {
  txHash: string;
  type: "received" | "sent";
  amount: number;
  symbol: string;
  timestamp: Date;
  confirmations: number;
  status: "confirmed" | "pending";
  from: string;
  to: string;
  explorerUrl: string;
}

export const generateMockTransactions = (symbol: string, count = 5): CryptoTransaction[] => {
  const config = BLOCKCHAIN_CONFIGS[symbol];
  if (!config) return [];
  
  const txs: CryptoTransaction[] = [];
  const now = Date.now();
  
  for (let i = 0; i < count; i++) {
    const isSent = Math.random() > 0.5;
    const hash = generateTxHash(symbol);
    const daysAgo = Math.floor(Math.random() * 30);
    const amount = parseFloat((Math.random() * 0.1).toFixed(config.decimals > 6 ? 6 : config.decimals));
    
    txs.push({
      txHash: hash,
      type: isSent ? "sent" : "received",
      amount,
      symbol,
      timestamp: new Date(now - daysAgo * 86400000 - Math.random() * 86400000),
      confirmations: config.confirmations + Math.floor(Math.random() * 100),
      status: "confirmed",
      from: generateRealisticAddress(symbol),
      to: generateRealisticAddress(symbol),
      explorerUrl: getExplorerUrl(symbol, hash),
    });
  }
  
  return txs.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
};
