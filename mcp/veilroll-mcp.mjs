#!/usr/bin/env node
/**
 * VeilRoll Zero-Dependency MCP Server (stdio JSON-RPC 2.0)
 * Exposes BEP20 USDT invoicing, on-chain receipt verification, balance reads,
 * and live Zama FHEVM BSC Testnet contract status checks.
 */

import readline from "node:readline";

export const BSC_MAINNET_RPC = process.env.BSC_MAINNET_RPC || "https://bsc-dataseed.bnbchain.org/";
export const BSC_TESTNET_RPC =
  process.env.BSC_TESTNET_RPC || "https://data-seed-prebsc-1-s1.bnbchain.org:8545";

export const BSC_USDT_CONTRACT = "0x55d398326f99059fF775485246999027B3197955";
export const BSC_USDT_DECIMALS = 18;
export const DEFAULT_PAY_TO = "0x61515a25cbb855ff66851c8699fdcaf3b5d5fc5b";
export const TRANSFER_TOPIC =
  "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";

export const ZAMA_BSC_TESTNET = {
  chainId: 97,
  cUSDCMock: "0xbD875FBC6048461f703691793049Da082CeF9e78",
  usdcMock: "0xF468c93b4F9c5Fc72698d0674B7C5c61ceD124DC",
  wrapperRegistry: "0x84c5B9669b1BA109D31096c64AFEF1473Ac4Db43",
  aclHost: "0x9Adac873Ae2f737AF011f0778305Cff0B220ac36",
  fhevmExecutor: "0x24f6bBCd97E2FE90E43cb9C32B89A9828d8Ece08",
};

const APP_BASE_URL = "https://jhon-anti.github.io/veilroll-bsc/";

export function isAddress(addr) {
  return typeof addr === "string" && /^0x[a-fA-F0-9]{40}$/.test(addr);
}

export function isTxHash(hash) {
  return typeof hash === "string" && /^0x[a-fA-F0-9]{64}$/.test(hash);
}

export function parseUnits(amountStr, decimals = BSC_USDT_DECIMALS) {
  const s = String(amountStr).trim();
  if (!/^\d+(\.\d+)?$/.test(s)) {
    throw new Error(`Invalid decimal amount: ${s}`);
  }
  const [whole, frac = ""] = s.split(".");
  if (frac.length > decimals) {
    throw new Error(`Too many decimal places (max ${decimals}): ${s}`);
  }
  const paddedFrac = frac.padEnd(decimals, "0");
  return BigInt(whole) * 10n ** BigInt(decimals) + BigInt(paddedFrac || "0");
}

export function formatUnits(value, decimals = BSC_USDT_DECIMALS, maxFrac = 6) {
  const v = BigInt(value);
  const base = 10n ** BigInt(decimals);
  const whole = v / base;
  const frac = (v % base).toString().padStart(decimals, "0").slice(0, maxFrac).replace(/0+$/, "");
  return frac ? `${whole}.${frac}` : `${whole}`;
}

export function encodeERC20Transfer(to, amountWei) {
  if (!isAddress(to)) {
    throw new Error(`Invalid recipient address: ${to}`);
  }
  const amount = BigInt(amountWei);
  if (amount <= 0n) {
    throw new Error("Transfer amount must be positive");
  }
  const selector = "0xa9059cbb";
  const addrWord = to.toLowerCase().slice(2).padStart(64, "0");
  const amtWord = amount.toString(16).padStart(64, "0");
  return `${selector}${addrWord}${amtWord}`;
}

export function decodeAbiString(hex) {
  if (!hex || hex === "0x") return "";
  const clean = hex.startsWith("0x") ? hex.slice(2) : hex;
  if (clean.length < 128) return "";
  const length = Number.parseInt(clean.slice(64, 128), 16);
  const dataHex = clean.slice(128, 128 + length * 2);
  return Buffer.from(dataHex, "hex").toString("utf8");
}

async function rpcCall(rpcUrl, method, params = []) {
  const res = await fetch(rpcUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  if (!res.ok) {
    throw new Error(`RPC HTTP error ${res.status}`);
  }
  const json = await res.json();
  if (json.error) {
    throw new Error(`RPC error: ${json.error.message || JSON.stringify(json.error)}`);
  }
  return json.result;
}

export function createBep20Invoice({ amount = "200", to = DEFAULT_PAY_TO, memo = "VeilRoll Enterprise" } = {}) {
  if (!isAddress(to)) throw new Error(`Invalid recipient address: ${to}`);
  const amountWei = parseUnits(amount, BSC_USDT_DECIMALS);
  const calldata = encodeERC20Transfer(to, amountWei);
  const params = new URLSearchParams({ amount: String(amount), memo: String(memo) });
  if (to.toLowerCase() !== DEFAULT_PAY_TO.toLowerCase()) {
    params.set("to", to);
  }
  return {
    network: "BNB Smart Chain (BEP20)",
    chainId: 56,
    tokenContract: BSC_USDT_CONTRACT,
    tokenSymbol: "USDT",
    decimals: BSC_USDT_DECIMALS,
    to,
    amount: String(amount),
    amountWei: amountWei.toString(),
    amountHex: `0x${amountWei.toString(16)}`,
    calldata,
    memo: String(memo),
    checkoutUrl: `${APP_BASE_URL}?${params.toString()}`,
    bscscanAddressUrl: `https://bscscan.com/token/${BSC_USDT_CONTRACT}?a=${to}`,
  };
}

export async function readBscUsdtBalance({ address = DEFAULT_PAY_TO, rpcUrl = BSC_MAINNET_RPC } = {}) {
  if (!isAddress(address)) throw new Error(`Invalid address: ${address}`);
  const data = "0x70a08231" + address.toLowerCase().slice(2).padStart(64, "0");
  const [blockHex, balHex, bnbHex] = await Promise.all([
    rpcCall(rpcUrl, "eth_blockNumber", []),
    rpcCall(rpcUrl, "eth_call", [{ to: BSC_USDT_CONTRACT, data }, "latest"]),
    rpcCall(rpcUrl, "eth_getBalance", [address, "latest"]),
  ]);
  const usdtWei = BigInt(balHex || "0x0");
  const bnbWei = BigInt(bnbHex || "0x0");
  return {
    chainId: 56,
    address,
    blockNumber: Number.parseInt(blockHex, 16),
    usdtContract: BSC_USDT_CONTRACT,
    usdtWei: usdtWei.toString(),
    usdtBalance: formatUnits(usdtWei, 18, 6),
    bnbBalance: formatUnits(bnbWei, 18, 6),
  };
}

export async function verifyBscUsdtReceipt({
  txHash,
  expectedTo = DEFAULT_PAY_TO,
  minAmount = "1",
  rpcUrl = BSC_MAINNET_RPC,
}) {
  if (!isTxHash(txHash)) throw new Error(`Invalid transaction hash: ${txHash}`);
  if (!isAddress(expectedTo)) throw new Error(`Invalid recipient address: ${expectedTo}`);
  const minWei = parseUnits(minAmount, BSC_USDT_DECIMALS);
  const receipt = await rpcCall(rpcUrl, "eth_getTransactionReceipt", [txHash]);
  if (!receipt) {
    return { verified: false, reason: "Transaction receipt not found yet", txHash };
  }
  if (receipt.status !== "0x1") {
    return { verified: false, reason: "Transaction reverted or failed", txHash, status: receipt.status };
  }
  const targetTopic = "0x" + expectedTo.toLowerCase().slice(2).padStart(64, "0");
  const matchingLogs = (receipt.logs || []).filter(
    (log) =>
      log.address?.toLowerCase() === BSC_USDT_CONTRACT.toLowerCase() &&
      log.topics?.[0]?.toLowerCase() === TRANSFER_TOPIC &&
      log.topics?.[2]?.toLowerCase() === targetTopic,
  );
  const totalReceivedWei = matchingLogs.reduce((acc, log) => acc + BigInt(log.data || "0x0"), 0n);
  const verified = matchingLogs.length > 0 && totalReceivedWei >= minWei;
  return {
    verified,
    reason: verified
      ? "Verified BEP20 USDT Transfer on BNB Smart Chain"
      : matchingLogs.length === 0
        ? "No matching BEP20 USDT Transfer log to recipient"
        : `Received amount below minimum (${formatUnits(totalReceivedWei, 18)} < ${minAmount})`,
    txHash,
    blockNumber: Number.parseInt(receipt.blockNumber, 16),
    expectedTo,
    totalReceivedWei: totalReceivedWei.toString(),
    totalReceivedUSDT: formatUnits(totalReceivedWei, 18, 6),
    requiredUSDT: String(minAmount),
    matchingTransferCount: matchingLogs.length,
  };
}

export async function getZamaBscTestnetStatus({ rpcUrl = BSC_TESTNET_RPC } = {}) {
  const [chainHex, blockHex, symbolHex, decHex, aclCode, execCode, regCode] = await Promise.all([
    rpcCall(rpcUrl, "eth_chainId", []),
    rpcCall(rpcUrl, "eth_blockNumber", []),
    rpcCall(rpcUrl, "eth_call", [{ to: ZAMA_BSC_TESTNET.cUSDCMock, data: "0x95d89b41" }, "latest"]),
    rpcCall(rpcUrl, "eth_call", [{ to: ZAMA_BSC_TESTNET.cUSDCMock, data: "0x313ce567" }, "latest"]),
    rpcCall(rpcUrl, "eth_getCode", [ZAMA_BSC_TESTNET.aclHost, "latest"]),
    rpcCall(rpcUrl, "eth_getCode", [ZAMA_BSC_TESTNET.fhevmExecutor, "latest"]),
    rpcCall(rpcUrl, "eth_getCode", [ZAMA_BSC_TESTNET.wrapperRegistry, "latest"]),
  ]);
  return {
    chainId: Number.parseInt(chainHex, 16),
    blockNumber: Number.parseInt(blockHex, 16),
    cUSDCMock: {
      address: ZAMA_BSC_TESTNET.cUSDCMock,
      symbol: decodeAbiString(symbolHex),
      decimals: Number.parseInt(decHex || "0x0", 16),
    },
    contractsLive: {
      aclHost: Boolean(aclCode && aclCode !== "0x"),
      fhevmExecutor: Boolean(execCode && execCode !== "0x"),
      wrapperRegistry: Boolean(regCode && regCode !== "0x"),
    },
    addresses: ZAMA_BSC_TESTNET,
  };
}

const TOOLS = [
  {
    name: "veilroll_create_bep20_invoice",
    description:
      "Generate a BNB Smart Chain (BEP20 USDT, 18 decimals) payment link and ERC-20 transfer(address,uint256) calldata.",
    inputSchema: {
      type: "object",
      properties: {
        amount: { type: "string", description: "Amount in USDT (e.g., '200')", default: "200" },
        to: { type: "string", description: "Recipient BSC address", default: DEFAULT_PAY_TO },
        memo: { type: "string", description: "Invoice memo", default: "VeilRoll Enterprise" },
      },
    },
  },
  {
    name: "veilroll_verify_bsc_usdt_receipt",
    description:
      "Verify a real BEP20 USDT Transfer log on BNB Smart Chain Mainnet via eth_getTransactionReceipt.",
    inputSchema: {
      type: "object",
      required: ["txHash"],
      properties: {
        txHash: { type: "string", description: "0x-prefixed transaction hash" },
        expectedTo: { type: "string", default: DEFAULT_PAY_TO },
        minAmount: { type: "string", default: "1" },
      },
    },
  },
  {
    name: "veilroll_read_bsc_usdt_balance",
    description: "Read live USDT (BEP20) and BNB balances on BNB Smart Chain Mainnet.",
    inputSchema: {
      type: "object",
      properties: {
        address: { type: "string", default: DEFAULT_PAY_TO },
      },
    },
  },
  {
    name: "veilroll_zama_bsc_testnet_status",
    description:
      "Query live Zama FHEVM contracts (cUSDCMock, ACL, Executor, WrapperRegistry) on BSC Testnet (chainId 97).",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
];

export async function handleToolCall(name, args = {}) {
  switch (name) {
    case "veilroll_create_bep20_invoice":
      return createBep20Invoice(args);
    case "veilroll_verify_bsc_usdt_receipt":
      return await verifyBscUsdtReceipt(args);
    case "veilroll_read_bsc_usdt_balance":
      return await readBscUsdtBalance(args);
    case "veilroll_zama_bsc_testnet_status":
      return await getZamaBscTestnetStatus(args);
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

export async function handleRpcMessage(msg) {
  const { id, method, params } = msg;
  if (method === "initialize") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2024-11-05",
        serverInfo: { name: "veilroll-bsc-mcp", version: "1.0.0" },
        capabilities: { tools: {} },
      },
    };
  }
  if (method === "notifications/initialized") {
    return null;
  }
  if (method === "tools/list") {
    return { jsonrpc: "2.0", id, result: { tools: TOOLS } };
  }
  if (method === "tools/call") {
    try {
      const data = await handleToolCall(params?.name, params?.arguments || {});
      return {
        jsonrpc: "2.0",
        id,
        result: { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] },
      };
    } catch (err) {
      return {
        jsonrpc: "2.0",
        id,
        result: {
          isError: true,
          content: [{ type: "text", text: err instanceof Error ? err.message : String(err) }],
        },
      };
    }
  }
  return {
    jsonrpc: "2.0",
    id,
    error: { code: -32601, message: `Method not found: ${method}` },
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on("line", async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const msg = JSON.parse(trimmed);
      const reply = await handleRpcMessage(msg);
      if (reply) {
        process.stdout.write(`${JSON.stringify(reply)}\n`);
      }
    } catch (err) {
      process.stdout.write(
        `${JSON.stringify({
          jsonrpc: "2.0",
          id: null,
          error: { code: -32700, message: err instanceof Error ? err.message : "Parse error" },
        })}\n`,
      );
    }
  });
}
