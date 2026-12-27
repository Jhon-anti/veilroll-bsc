# VeilRoll — Ready-to-Submit Hackathon & Launch Kit

> Everything below is ready to copy/paste in under 2 minutes. No extra coding required.

---

## 1. HackQuest — BNB Chain Privacy Hackathon (`$65,000` Pool)

- **Deadline**: **January 15, 2027 at 23:59 UTC** (Judging ends January 22, 2027 at 23:59 UTC)
- **Primary Track**: **Zama Developer Program Season 6 — Confidential Onchain Finance (`10,000 cUSDT`: `3,500 / 2,500 / 2,000 / 1,000 / 1,000 cUSDT`)**
- **Secondary Alignment**: **Privacy Pools / Hinkal — Private Payroll & Agent Payments (`$2,500` each)**

### Form Fields
- **Project Name**: `VeilRoll — Confidential FHE Payroll & Sealed-Bid RFP on BNB Chain`
- **One-liner**: `Confidential ERC-7984 payroll with homomorphic bonus caps, sealed-bid contractor RFPs (Zama FHEVM v0.14.9), and zero-dep BEP20 USDT settlement + MCP server.`
- **GitHub Repository**: `https://github.com/Jhon-anti/veilroll-bsc`
- **Live Demo Website**: `https://jhon-anti.github.io/veilroll-bsc/`
- **Demo Video (MP4)**: `https://jhon-anti.github.io/veilroll-bsc/demo/veilroll-pitch-demo.mp4`
- **x402 Manifest**: `https://jhon-anti.github.io/veilroll-bsc/.well-known/x402.json`
- **Payout Wallet (BNB Chain)**: `0x61515a25cbb855ff66851c8699fdcaf3b5d5fc5b`

### Full Project Description (Paste into HackQuest)
> **Problem**: Public stablecoin rails expose sensitive financial data on-chain. Companies cannot run transparent payroll without leaking every salary to coworkers, and DAOs cannot run contractor RFPs without competitors reading and undercutting prior bids.
>
> **Solution**: VeilRoll combines **Zama FHEVM v0.14.9 + ERC-7984** confidential finance with **BNB Smart Chain BEP20 USDT** commercial settlement in one open-source app:
> 1. **Confidential Payroll (`VeilRollConfidential.sol`)**: Employers escrow base salary + bonus as encrypted `euint64` handles. Bonus caps are enforced homomorphically (`FHE.select(FHE.le(bonus, cap), bonus, cap)`) without revealing the bonus amount. Strict ERC-7984 shortfall safety stores ONLY the returned `actuallyMoved` handle (encrypted `0` if insufficient funds — never fake credit). ACL grants decryption exclusively to employer and employee.
> 2. **Sealed-Bid Contractor RFP**: Contractors submit encrypted quotes updated homomorphically via `FHE.lt` / `FHE.select`. After deadline, `finalizeRFP()` marks ONLY `lowestBid` and `winningBidIndex` publicly decryptable — losing bids stay permanently encrypted on-chain.
> 3. **Direct BEP20 USDT Settlement + x402 + MCP**: Zero-dependency browser checkout (`chainId 56`, official USDT `0x55d398326f99059fF775485246999027B3197955`, 18 decimals), pure-JS ISO/IEC 18004 QR SVG generator, strict `eth_getTransactionReceipt` verifier, and a 4-tool stdio MCP server for AI agents.
>
> **Verification**: `npx hardhat test` (4/4 FHEVM + ERC-7984 tests passing), `npm run test:bep20` (4/4 passing including live BSC Testnet `cUSDCMock` & BSC Mainnet USDT RPC queries). Compiled with `solc 0.8.27` (`cancun`, `viaIR`, `7,527` bytes) inheriting `ZamaMultiChainConfig` (BSC Testnet `97` / Mainnet `56` / Local `31337`).

### Important Note Before Submitting to Zama Track
Zama's checklist asks for a deployed contract address on **BSC Testnet (`chainId 97`)** with transactions. Open the **Zama FHEVM Studio** tab at `https://jhon-anti.github.io/veilroll-bsc/`, switch MetaMask to BSC Testnet (free tBNB faucet at `https://www.bnbchain.org/en/testnet-faucet`), click **"Deploy VeilRollConfidential to BSC Testnet"**, and paste the resulting BscScan Testnet contract address into the HackQuest form. (Or run `DEPLOYER_PRIVATE_KEY=0x... npm run deploy:bsc-testnet`.)

---

## 2. BNB Hackathon: Online Edition (Rolling Bi-Weekly)

- **URL**: `https://www.bnbchain.org/en/hackathons/bnb-ai-hack`
- **Main Track Prizes**: `10,000 USDT` (1st) · `7,000 USDT` (2nd) · `3,000 USDT` (3rd)
- **Track Fit**: **AI Track** (zero-dependency MCP server + `x402 v2` BSC USDT autonomous agent settlement) + **DeSoc/Payments** (confidential payroll & sealed-bid RFP).
- **Same Repo / Demo / Video links as above**. Ensure at least 2 successful BSC Testnet transactions on the deployed contract address.

---

## 3. X / Twitter Launch Thread (Ready to Post)

**Tweet 1**:
Introducing VeilRoll — confidential payroll, sealed-bid contractor RFPs, and zero-dependency BEP20 USDT settlement built for @BNBCHAIN using @zama FHEVM v0.14.9 & ERC-7984.

Why public payroll breaks on-chain: every coworker can read every salary.
With VeilRoll, amounts stay encrypted end-to-end. #ZamaDeveloperProgram #BNBHack

Live app: https://jhon-anti.github.io/veilroll-bsc/

**Tweet 2**:
How `VeilRollConfidential.sol` works:
- Homomorphic bonus cap: `min(bonus, publicCap)` computed on encrypted `euint64`
- ERC-7984 shortfall guard: stores ONLY `actuallyMoved` (never fake credit)
- Strict ACL: employer & employee can decrypt, coworkers get denied
- Sealed-bid RFP: `FHE.lt` / `FHE.select` reveals ONLY the lowest winning bid

**Tweet 3**:
Also ships:
- Live BSC Testnet verifier for Zama's `cUSDCMock`, `ACL`, `Executor` & `WrapperRegistry`
- 1-click MetaMask BSC Testnet deploy (inherits `ZamaMultiChainConfig`)
- Direct BEP20 USDT (18 dec) invoice generator + strict `eth_getTransactionReceipt` verifier
- Zero-dep stdio MCP server + `x402 v2` manifest for AI agents

Code (MIT): https://github.com/Jhon-anti/veilroll-bsc
Video demo: https://jhon-anti.github.io/veilroll-bsc/demo/veilroll-pitch-demo.mp4

---

## 4. Direct Commercial BEP20 USDT Links (`0x61515a25cbb855ff66851c8699fdcaf3b5d5fc5b`)

- **Enterprise DAO Treasury (`200 USDT BEP20`)**: https://jhon-anti.github.io/veilroll-bsc/?amount=200&tier=enterprise
- **Team Payroll (`79 USDT BEP20`)**: https://jhon-anti.github.io/veilroll-bsc/?amount=79&tier=team
- **Solo License (`29 USDT BEP20`)**: https://jhon-anti.github.io/veilroll-bsc/?amount=29&tier=solo
