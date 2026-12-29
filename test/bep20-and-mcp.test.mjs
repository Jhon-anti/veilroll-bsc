import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import test from "node:test";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { JsonRpcProvider, Wallet } from "ethers";
import { MemoryStorage, ZamaSDK } from "@zama-fhe/sdk";
import { bscTestnet } from "@zama-fhe/sdk/chains";
import { createConfig } from "@zama-fhe/sdk/ethers";
import { node } from "@zama-fhe/sdk/node";

import {
  BSC_TESTNET_RPC,
  BSC_USDT_CONTRACT,
  DEFAULT_PAY_TO,
  ZAMA_BSC_TESTNET,
  createBep20Invoice,
  encodeERC20Transfer,
  getZamaBscTestnetStatus,
  parseUnits,
  readBscUsdtBalance,
} from "../mcp/veilroll-mcp.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const mcpScript = path.resolve(__dirname, "../mcp/veilroll-mcp.mjs");

test("1. encodes 200 USDT BEP20 (18 decimals) transfer calldata accurately", () => {
  const wei = parseUnits("200", 18);
  assert.equal(wei, 200000000000000000000n);
  assert.equal(`0x${wei.toString(16)}`, "0xad78ebc5ac6200000");

  const calldata = encodeERC20Transfer(DEFAULT_PAY_TO, wei);
  assert.ok(calldata.startsWith("0xa9059cbb"));
  assert.equal(calldata.length, 10 + 64 + 64);
  assert.equal(calldata.slice(10, 74), DEFAULT_PAY_TO.toLowerCase().slice(2).padStart(64, "0"));
  assert.equal(calldata.slice(74), wei.toString(16).padStart(64, "0"));

  const invoice = createBep20Invoice({ amount: "200", memo: "VeilRoll Enterprise" });
  assert.equal(invoice.chainId, 56);
  assert.equal(invoice.tokenContract, BSC_USDT_CONTRACT);
  assert.equal(invoice.amountHex, "0xad78ebc5ac6200000");
  assert.ok(invoice.checkoutUrl.includes("amount=200"));
});

test("2. queries live Zama FHEVM cUSDCMock on BSC Testnet (chainId 97)", async () => {
  const status = await getZamaBscTestnetStatus();
  assert.equal(status.chainId, 97);
  assert.ok(status.blockNumber > 1000000);
  assert.equal(status.cUSDCMock.address, ZAMA_BSC_TESTNET.cUSDCMock);
  assert.equal(status.cUSDCMock.symbol, "cUSDCMock");
  assert.equal(status.cUSDCMock.decimals, 6);
  assert.equal(status.contractsLive.aclHost, true);
  assert.equal(status.contractsLive.fhevmExecutor, true);
  assert.equal(status.contractsLive.wrapperRegistry, true);
});

test("3. queries live official BSC Mainnet USDT metadata & wallet balance (chainId 56)", async () => {
  const res = await fetch("https://bsc-dataseed.bnbchain.org/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "eth_call",
      params: [{ to: BSC_USDT_CONTRACT, data: "0x313ce567" }, "latest"],
    }),
  });
  const json = await res.json();
  assert.equal(Number.parseInt(json.result, 16), 18);

  const bal = await readBscUsdtBalance({ address: DEFAULT_PAY_TO });
  assert.equal(bal.chainId, 56);
  assert.ok(bal.blockNumber > 1000000);
  assert.equal(bal.usdtContract, BSC_USDT_CONTRACT);
  assert.match(bal.usdtBalance, /^\d+(\.\d+)?$/);
});

test("4. MCP stdio server responds to initialize, tools/list, and tools/call", async () => {
  const child = spawn(process.execPath, [mcpScript], {
    stdio: ["pipe", "pipe", "pipe"],
  });

  const lines = [];
  let buf = "";
  child.stdout.on("data", (chunk) => {
    buf += chunk.toString("utf8");
    const parts = buf.split("\n");
    buf = parts.pop() || "";
    for (const p of parts) {
      if (p.trim()) lines.push(JSON.parse(p));
    }
  });

  const send = (obj) => child.stdin.write(`${JSON.stringify(obj)}\n`);
  const waitFor = async (count) => {
    const start = Date.now();
    while (lines.length < count) {
      if (Date.now() - start > 5000) throw new Error("MCP response timeout");
      await new Promise((r) => setTimeout(r, 25));
    }
  };

  send({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} });
  send({ jsonrpc: "2.0", id: 2, method: "tools/list" });
  send({
    jsonrpc: "2.0",
    id: 3,
    method: "tools/call",
    params: { name: "veilroll_create_bep20_invoice", arguments: { amount: "200" } },
  });

  await waitFor(3);
  child.kill();

  assert.equal(lines[0].result.serverInfo.name, "veilroll-bsc-mcp");
  assert.equal(lines[1].result.tools.length, 4);
  const payload = JSON.parse(lines[2].result.content[0].text);
  assert.equal(payload.amountWei, "200000000000000000000");
  assert.equal(payload.to, DEFAULT_PAY_TO);
});

test("5. resolves USDCMock->cUSDCMock & generates real ZK inputProof via @zama-fhe/sdk on BSC Testnet", async () => {
  const provider = new JsonRpcProvider(BSC_TESTNET_RPC);
  const wallet = Wallet.createRandom(provider);
  const chain = { ...bscTestnet, network: BSC_TESTNET_RPC };
  const sdk = new ZamaSDK(
    createConfig({
      chains: [chain],
      signer: wallet,
      storage: new MemoryStorage(),
      relayers: { [chain.id]: node() },
    }),
  );

  try {
    const reg = await sdk.registry.getConfidentialToken(ZAMA_BSC_TESTNET.usdcMock);
    const resolved = typeof reg === "string" ? reg : reg?.confidentialTokenAddress;
    assert.equal(resolved?.toLowerCase(), ZAMA_BSC_TESTNET.cUSDCMock.toLowerCase());

    const enc = await sdk.encrypt({
      values: [{ value: 1_500_000_000n, type: "euint64" }],
      contractAddress: ZAMA_BSC_TESTNET.cUSDCMock,
      userAddress: wallet.address,
    });
    assert.equal(enc.encryptedValues.length, 1);
    assert.ok(enc.encryptedValues[0].endsWith("610500"));
    assert.ok(enc.inputProof.length > 200);
  } finally {
    sdk[Symbol.dispose]?.();
    provider.destroy();
  }
});
