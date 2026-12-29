# VeilRoll — HackQuest BNB Privacy Hackathon Submission Kit (Option 1)

> **Official Hackathon Page**: https://www.hackquest.io/hackathons/BNB-Privacy-Hackathon
> **Selected Track**: **Zama — Confidential Onchain Finance (`10,000 cUSDT`: `3,500 / 2,500 / 2,000 / 1,000 / 1,000 cUSDT`)**
> **Deadline**: **January 15, 2027 at 23:59 UTC** (Judging ends January 22, 2027 at 23:59 UTC)

---

## Step-by-Step 5-Minute Execution Checklist (Do in This Exact Order)

### Step 1 — Claim Free `tBNB` on BSC Testnet (`chainId 97`)
Your wallet `0x61515a25cbb855ff66851c8699fdcaf3b5d5fc5b` currently has `0 tBNB` on BSC Testnet. Claim ~`0.3 tBNB` free from any of these official faucets:
1. **BNB Chain Official Faucet**: https://www.bnbchain.org/en/testnet-faucet
2. **HackQuest Faucet**: https://www.hackquest.io/faucet
3. **QuickNode BSC Testnet Faucet**: https://faucet.quicknode.com/binance-smart-chain/bnb-testnet

### Step 2 — 1-Click Deploy & 2 Encrypted Transactions on BSC Testnet
1. Open the live **Zama FHEVM Studio & Launchpad** directly:
   **https://jhon-anti.github.io/veilroll-bsc/?tab=fhe**
2. Click **"2. Deploy VeilRollConfidential (BSC Testnet)"** and confirm in MetaMask/Rabby. Wait ~5 seconds: the page automatically captures your deployed `0x...` contract address.
3. Click **"3A. Run Encrypted RFP On-Chain (2 Real Tx · tBNB Only)"** (and optionally **3B** for full `USDCMock → cUSDCMock` ERC-7984 payroll + EIP-712 permit decryption).
4. Click **"Copy On-Chain Evidence"** in Step 4 (this copies your deployed BSC Testnet contract address + real BscScan Testnet `txHash` links!).
5. *(Optional Bonus)* Paste your deployed `0x...` contract address back in our Antigravity chat and I will immediately verify its source code on **Sourcify** (`npm run verify:sourcify -- 0x...`).

### Step 3 — Publish Your X Launch Post (Mandatory Zama & HackQuest Link #3)
Post the thread below on X (tagging `@zama` and `@BNBCHAIN` with `#ZamaDeveloperProgram` `#BNBHack`) and copy your X post URL:

```text
Introducing VeilRoll — confidential payroll, sealed-bid contractor RFPs, and BEP20 USDT settlement built for @BNBCHAIN using @zama FHEVM v0.14.9 & ERC-7984.

Why public payroll breaks on-chain: every coworker reads every salary.
With VeilRoll, salaries, bonus caps & losing RFP bids stay encrypted end-to-end. #ZamaDeveloperProgram #BNBHack

Try real browser TFHE encryption (no wallet needed) + live BSC Testnet studio:
https://jhon-anti.github.io/veilroll-bsc/?tab=fhe

Open-source code (MIT, 15/15 tests passing):
https://github.com/Jhon-anti/veilroll-bsc
Video demo:
https://jhon-anti.github.io/veilroll-bsc/demo/veilroll-pitch-demo.mp4
```

### Step 4 — Submit on HackQuest (`https://www.hackquest.io/hackathons/BNB-Privacy-Hackathon`)
Click **Register / Submit Project** on HackQuest, choose track **`Zama — Confidential Onchain Finance`**, and paste the exact fields below:

- **Project Name**: `VeilRoll`
- **One-Line Intro**: `Confidential ERC-7984 payroll with homomorphic bonus caps, sealed-bid contractor RFPs (Zama FHEVM v0.14.9), in-browser TFHE proof desk & MCP server on BNB Chain.`
- **Prize Track**: `Zama — Confidential Onchain Finance`
- **Sector / Tags**: `DeFi`, `Payments`, `DAO`, `AI`
- **Tech Stack**: `Solidity`, `Zama FHEVM`, `ERC-7984`, `TypeScript`, `Ethers`, `Node.js`
- **Project Codebase (Link 1)**: `https://github.com/Jhon-anti/veilroll-bsc`
- **App Website (Link 2)**: `https://jhon-anti.github.io/veilroll-bsc/?tab=fhe`
- **X Post Introducing the Product (Link 3)**: `<PASTE_YOUR_X_POST_URL_FROM_STEP_3>`
- **Video Pitch (Link 4 / Upload MP4)**: `https://jhon-anti.github.io/veilroll-bsc/demo/veilroll-pitch-demo.mp4` *(you can also download this 1.8 MB 1080p MP4 directly if HackQuest prompts for a file upload)*
- **Payout Wallet (BNB Chain)**: `0x61515a25cbb855ff66851c8699fdcaf3b5d5fc5b`

#### Field: `Description` (Copy & Paste + Append Step 4 Evidence)
```text
Problem:
Public stablecoin rails leak sensitive business data forever. Companies cannot run payroll on BNB Chain without exposing every employee's salary and bonus to coworkers and competitors, and DAOs cannot run contractor procurement (RFPs) without competing bidders reading prior quotes on-chain and undercutting by $1.

Solution — Why Confidentiality Is Essential:
VeilRoll is a confidential payroll and sealed-bid contractor procurement suite built from scratch on Zama FHEVM v0.14.9 (`@fhevm/solidity@0.14.9` + `@zama-fhe/sdk@4.0.0-alpha.25`) and ERC-7984 confidential tokens on BNB Smart Chain Testnet (chainId 97), paired with non-custodial BEP20 USDT commercial settlement and an AI-agent stdio MCP server.

1. Confidential Payroll with Homomorphic Bonus Caps (`VeilRollConfidential.sol`):
   - Employers encrypt `baseSalary` and `bonus` client-side as `euint64` handles via `@zama-fhe/sdk`.
   - The contract enforces a public policy cap homomorphically (`FHE.select(FHE.le(bonus, capHandle), bonus, capHandle)`) and overflow-safe addition (`FHE.select(FHE.ge(sum, baseSalary), sum, baseSalary)`) without decrypting either number.
   - ERC-7984 Shortfall Invariant: pulls tokens strictly from `msg.sender` via `confidentialTransferFrom` and stores ONLY the returned `actuallyMoved` handle (since ERC-7984 moves encrypted `0` on insufficient balance rather than reverting — preventing fake balance inflation).
   - Partitioned State & Strict ACL (`Who Can Decrypt What`): each paycheck has its own independent encrypted handle (no shared global encrypted pool linking coworkers). Only the employer and the employee receive `FHE.allow` permissions and can decrypt via a narrowly scoped EIP-712 permit (`sdk.permits.grantPermit([contractAddress])`); coworkers and public observers are cryptographically denied.

2. Sealed-Bid Contractor RFPs (Minimal Disclosure):
   - Contractors submit FHE-encrypted quotes updated homomorphically via `FHE.lt` and `FHE.select` (deterministic strict `<` tie-breaking preserves the earliest lowest bidder).
   - After the deadline, `finalizeRFP()` calls `FHE.makePubliclyDecryptable` ONLY on `lowestBid` and `winningBidIndex`. All losing contractor quotes remain permanently encrypted on-chain.

3. Judge-Friendly UX (No Wallet Needed + Live BSC Testnet Launchpad + Mainnet Readiness):
   - Judges can open `https://jhon-anti.github.io/veilroll-bsc/?tab=fhe` with zero wallet or API keys and click "Encrypt Live via Zama BSC Testnet Relayer" to run real `@zama-fhe/sdk` WASM TFHE encryption + 262-byte ZK inputProof generation in the browser against `https://relayer.testnet.zama.org` (chainId 97).
   - Inherits `ZamaMultiChainConfig` with zero hard-coded coprocessor addresses, so the exact same verified Solidity contract transitions seamlessly to BNB Smart Chain Mainnet (chainId 56) when Zama Mainnet launches on BNB Chain in 2027.

On-Chain BSC Testnet Evidence:
<PASTE_YOUR_COPIED_STEP_4_EVIDENCE_HERE>
```

#### Field: `Progress During Hackathon`
```text
100% newly built from scratch during the BNB Chain Privacy Hackathon (December 27–29, 2026 — zero reused project code):
- Engineered `VeilRollConfidential.sol` and `MockERC7984Token.sol` on `@fhevm/solidity@0.14.9` (`ZamaMultiChainConfig`, `solc 0.8.27`, `cancun`, `viaIR`, 7,527 bytes) enforcing homomorphic bonus caps, overflow guards, ERC-7984 zero-move shortfall safety, time-locked claims, and minimal-disclosure sealed-bid RFPs.
- Built and verified 10/10 Hardhat 3 FHEVM security & invariant tests (`npx hardhat test`: ACL isolation, bonus cap above/below threshold, uint64 overflow protection, ERC-7984 insufficient-balance zero-move, early-claim lock, unauthorized-claimer revert, double-claim replay guard, sealed-bid winner reveal, tie-break determinism, and RFP lifecycle guards).
- Bundled official `@zama-fhe/sdk@4.0.0-alpha.25` (`bscTestnet`, embedded-base64 TFHE WASM) into the static GitHub Pages frontend (`https://jhon-anti.github.io/veilroll-bsc/?tab=fhe`) so anyone can generate real BSC Testnet FHE ciphertexts + ZK input proofs in the browser without a wallet, or deploy and run end-to-end encrypted RFP and `USDCMock -> cUSDCMock` payroll flows with MetaMask/Rabby.
- Shipped a zero-dependency Node 22 stdio MCP server (`mcp/veilroll-mcp.mjs`), `x402 v2` manifest, pure-JS ISO/IEC 18004 QR generator (Reed-Solomon syndrome = 0), 5/5 live BSC Mainnet/Testnet RPC + Zama Relayer integration tests (`npm run test:bep20`), and an 80-second 1080p MP4 demo pitch video.
```

#### Field: `Fundraising Status`
```text
Bootstrapped solo indie builder ($0 external funding, grants, or token sales). Built 100% open-source (MIT) for the BNB Chain Privacy Hackathon (Zama Season 6 Confidential Onchain Finance track).
```
