import { BrowserProvider, Contract, JsonRpcProvider, Wallet, formatUnits } from "ethers";
import { MemoryStorage, ZamaSDK, type Address, type EncryptedValue } from "@zama-fhe/sdk";
import { bscTestnet } from "@zama-fhe/sdk/chains";
import { createConfig } from "@zama-fhe/sdk/ethers";
import { web } from "@zama-fhe/sdk/web";

const BSC_TESTNET_RPC = "https://data-seed-prebsc-1-s1.bnbchain.org:8545";
const USDCMOCK_ADDR = "0xF468c93b4F9c5Fc72698d0674B7C5c61ceD124DC" as Address;
const CUSDCMOCK_ADDR = "0xbD875FBC6048461f703691793049Da082CeF9e78" as Address;

const BSC_TESTNET_CHAIN = {
  ...bscTestnet,
  network: BSC_TESTNET_RPC,
};

const WEB_RELAYER = web({
  offloadEncrypt: false,
  wasmAssetLoadMode: "embedded-base64",
  singleThread: true,
});

const VEILROLL_ABI = [
  "function paycheckCount() view returns (uint256)",
  "function rfpCount() view returns (uint256)",
  "function createRFP(string titleHash, uint48 deadline) returns (uint256)",
  "function submitSealedBid(uint256 rfpId, bytes32 encBid, bytes bidProof) returns (uint32)",
  "function createConfidentialPaycheck(address employee, address token, uint48 unlockTime, bytes32 encBaseSalary, bytes salaryProof, bytes32 encBonus, bytes bonusProof, uint64 publicBonusCap) returns (uint256)",
  "function getPaycheck(uint256 paycheckId) view returns (address employer, address employee, address token, uint48 unlockTime, uint64 publicBonusCap, bool claimed, bytes32 escrowedAmount)",
] as const;

const ERC20_MINT_ABI = [
  "function mint(address to, uint256 amount)",
  "function balanceOf(address account) view returns (uint256)",
] as const;

const ERC7984_OP_ABI = [
  "function setOperator(address operator, uint48 until)",
  "function isOperator(address holder, address spender) view returns (bool)",
] as const;

async function ensureBscTestnet(ethereum: {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
}) {
  await ethereum.request({ method: "eth_requestAccounts" });
  try {
    await ethereum.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: "0x61" }],
    });
  } catch (err: unknown) {
    const code = (err as { code?: number })?.code;
    if (code === 4902) {
      await ethereum.request({
        method: "wallet_addEthereumChain",
        params: [
          {
            chainId: "0x61",
            chainName: "BNB Smart Chain Testnet",
            nativeCurrency: { name: "tBNB", symbol: "tBNB", decimals: 18 },
            rpcUrls: [BSC_TESTNET_RPC],
            blockExplorerUrls: ["https://testnet.bscscan.com"],
          },
        ],
      });
    } else {
      throw err;
    }
  }
}

/**
 * 1-click no-wallet live FHE encryption test against Zama's BSC Testnet relayer.
 */
export async function encryptDemoNoWallet(params: {
  values: Array<bigint | number | string>;
  contractAddress?: string;
  userAddress?: string;
}) {
  const t0 = performance.now();
  const provider = new JsonRpcProvider(BSC_TESTNET_RPC);
  const ephemeral = Wallet.createRandom(provider);
  const targetContract = (params.contractAddress || CUSDCMOCK_ADDR) as Address;
  const targetUser = (params.userAddress || ephemeral.address) as Address;

  const sdk = new ZamaSDK(
    createConfig({
      chains: [BSC_TESTNET_CHAIN],
      signer: ephemeral,
      storage: new MemoryStorage(),
      relayers: { [BSC_TESTNET_CHAIN.id]: WEB_RELAYER },
    }),
  );

  try {
    const res = await sdk.encrypt({
      values: params.values.map((v) => ({ value: BigInt(v), type: "euint64" as const })),
      contractAddress: targetContract,
      userAddress: targetUser,
    });
    return {
      chainId: 97,
      relayerUrl: BSC_TESTNET_CHAIN.relayerUrl,
      contractAddress: targetContract,
      userAddress: targetUser,
      encryptedValues: res.encryptedValues,
      inputProof: res.inputProof,
      proofBytes: (res.inputProof.length - 2) / 2,
      elapsedMs: Math.round(performance.now() - t0),
    };
  } finally {
    try {
      (sdk as unknown as { terminate?: () => void }).terminate?.();
    } catch {}
    provider.destroy();
  }
}

/**
 * Executes 2 real on-chain transactions on a deployed VeilRollConfidential contract
 * on BSC Testnet using ONLY tBNB gas:
 *   Tx 1: createRFP(...)
 *   Tx 2: FHE encrypt contractor quote via @zama-fhe/sdk -> submitSealedBid(...)
 */
export async function runOnChainRfpFlow(params: {
  ethereum: { request: (args: { method: string; params?: unknown[] }) => Promise<unknown> };
  contractAddress: string;
  bidMicroUnits?: string | number | bigint;
  onStep?: (msg: string) => void;
}) {
  const log = params.onStep || (() => {});
  await ensureBscTestnet(params.ethereum);

  const browserProvider = new BrowserProvider(params.ethereum as never);
  const signer = await browserProvider.getSigner();
  const userAddress = (await signer.getAddress()) as Address;
  const veilAddr = params.contractAddress as Address;
  const contract = new Contract(veilAddr, VEILROLL_ABI, signer);

  const rfpId = await contract.rfpCount();
  const deadline = Math.floor(Date.now() / 1000) + 3600;
  log(`1/3 Broadcasting createRFP(#${rfpId}) on BSC Testnet…`);
  const tx1 = await contract.createRFP(`ipfs://veilroll-zama-s6-rfp-${Date.now()}`, deadline);
  await tx1.wait();

  log("2/3 Generating TFHE ciphertext + ZK inputProof via Zama BSC Testnet Relayer (~20s)…");
  const sdk = new ZamaSDK(
    createConfig({
      chains: [BSC_TESTNET_CHAIN],
      signer,
      storage: new MemoryStorage(),
      relayers: { [BSC_TESTNET_CHAIN.id]: WEB_RELAYER },
    }),
  );

  try {
    const bidVal = BigInt(params.bidMicroUnits ?? 1_850_000_000n);
    const enc = await sdk.encrypt({
      values: [{ value: bidVal, type: "euint64" }],
      contractAddress: veilAddr,
      userAddress,
    });

    log(`3/3 Broadcasting submitSealedBid(rfpId=${rfpId}) with encrypted handle ${enc.encryptedValues[0].slice(0, 14)}…`);
    const tx2 = await contract.submitSealedBid(rfpId, enc.encryptedValues[0], enc.inputProof);
    await tx2.wait();

    return {
      contractAddress: veilAddr,
      userAddress,
      rfpId: rfpId.toString(),
      encryptedBidHandle: enc.encryptedValues[0],
      createRfpTxHash: tx1.hash as string,
      submitBidTxHash: tx2.hash as string,
    };
  } finally {
    try {
      (sdk as unknown as { terminate?: () => void }).terminate?.();
    } catch {}
  }
}

/**
 * Executes a full end-to-end confidential ERC-7984 payroll run on BSC Testnet
 * using Zama's official USDCMock + cUSDCMock contracts:
 *   1. Mint 1,000 USDCMock (if balance < 600)
 *   2. Shield 600 USDCMock -> cUSDCMock via @zama-fhe/sdk WrappedToken
 *   3. Grant ERC-7984 operator permission to VeilRollConfidential
 *   4. Encrypt base=300 + bonus=250 (public cap=150 -> 450 cUSDCMock) & escrow paycheck
 *   5. Sign scoped EIP-712 permit & decrypt escrowedAmount handle on-chain
 */
export async function runOnChainPayrollFlow(params: {
  ethereum: { request: (args: { method: string; params?: unknown[] }) => Promise<unknown> };
  contractAddress: string;
  employeeAddress?: string;
  onStep?: (msg: string) => void;
}) {
  const log = params.onStep || (() => {});
  await ensureBscTestnet(params.ethereum);

  const browserProvider = new BrowserProvider(params.ethereum as never);
  const signer = await browserProvider.getSigner();
  const userAddress = (await signer.getAddress()) as Address;
  const employee = ((params.employeeAddress || userAddress) as Address);
  const veilAddr = params.contractAddress as Address;

  const sdk = new ZamaSDK(
    createConfig({
      chains: [BSC_TESTNET_CHAIN],
      signer,
      storage: new MemoryStorage(),
      relayers: { [BSC_TESTNET_CHAIN.id]: WEB_RELAYER },
    }),
  );

  const txHashes: string[] = [];

  try {
    const usdc = new Contract(USDCMOCK_ADDR, ERC20_MINT_ABI, signer);
    const bal: bigint = await usdc.balanceOf(userAddress);
    if (bal < 600_000_000n) {
      log("1/5 Minting 1,000 USDCMock on BSC Testnet…");
      const mintTx = await usdc.mint(userAddress, 1_000_000_000n);
      txHashes.push(mintTx.hash);
      await mintTx.wait();
    }

    log("2/5 Shielding 600 USDCMock → official Zama cUSDCMock (ERC-7984)…");
    const wrapped = sdk.createWrappedToken(CUSDCMOCK_ADDR);
    await wrapped.shield(600_000_000n, {
      onApprovalSubmitted: (tx) => txHashes.push(tx),
      onShieldSubmitted: (tx) => txHashes.push(tx),
    });

    const cToken = new Contract(CUSDCMOCK_ADDR, ERC7984_OP_ABI, signer);
    const isOp: boolean = await cToken.isOperator(userAddress, veilAddr);
    if (!isOp) {
      log("3/5 Granting ERC-7984 setOperator approval to VeilRollConfidential…");
      const until = Math.floor(Date.now() / 1000) + 86400 * 30;
      const opTx = await cToken.setOperator(veilAddr, until);
      txHashes.push(opTx.hash);
      await opTx.wait();
    }

    log("4/5 Encrypting baseSalary (300) + bonus (250) with publicCap (150) via Zama Relayer (~20s)…");
    const enc = await sdk.encrypt({
      values: [
        { value: 300_000_000n, type: "euint64" },
        { value: 250_000_000n, type: "euint64" },
      ],
      contractAddress: veilAddr,
      userAddress,
    });

    const veil = new Contract(veilAddr, VEILROLL_ABI, signer);
    const paycheckId = await veil.paycheckCount();
    const unlockTime = Math.floor(Date.now() / 1000);
    const payTx = await veil.createConfidentialPaycheck(
      employee,
      CUSDCMOCK_ADDR,
      unlockTime,
      enc.encryptedValues[0],
      enc.inputProof,
      enc.encryptedValues[1],
      enc.inputProof,
      150_000_000n,
    );
    txHashes.push(payTx.hash);
    await payTx.wait();

    const pc = await veil.getPaycheck(paycheckId);
    const escrowedHandle = pc.escrowedAmount as EncryptedValue;

    log("5/5 Signing scoped EIP-712 decryption permit & decrypting on-chain capped handle…");
    await sdk.permits.grantPermit([veilAddr]);
    const clearMap = await sdk.decryption.decryptValues(
      [{ encryptedValue: escrowedHandle, contractAddress: veilAddr }],
      { type: "euint64" },
    );
    const clearRaw = BigInt(clearMap[escrowedHandle] ?? 0n);

    return {
      contractAddress: veilAddr,
      paycheckId: paycheckId.toString(),
      escrowedHandle,
      decryptedAmount: `${formatUnits(clearRaw, 6)} cUSDCMock`,
      createPaycheckTxHash: payTx.hash as string,
      allTxHashes: txHashes,
    };
  } finally {
    try {
      (sdk as unknown as { terminate?: () => void }).terminate?.();
    } catch {}
  }
}

if (typeof globalThis !== "undefined") {
  (globalThis as Record<string, unknown>).VeilRollZama = {
    encryptDemoNoWallet,
    runOnChainRfpFlow,
    runOnChainPayrollFlow,
  };
}
