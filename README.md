# VeilRoll

**Confidential FHE Payroll, Sealed-Bid Contractor RFPs & Zero-Dependency BEP20 USDT Settlement on BNB Chain.**

- **Live App (GitHub Pages)**: https://jhon-anti.github.io/veilroll-bsc/
- **Direct 200 USDT (BEP20) Invoice Link**: https://jhon-anti.github.io/veilroll-bsc/?amount=200&tier=enterprise
- **x402 v2 Manifest**: https://jhon-anti.github.io/veilroll-bsc/.well-known/x402.json
- **Demo Video**: https://jhon-anti.github.io/veilroll-bsc/demo/veilroll-pitch-demo.mp4
- **License**: MIT

## Why VeilRoll Exists

Public stablecoin rails leak sensitive financial data:

1. **Company Payroll**: Publishing salaries on a public explorer exposes every employee's compensation to coworkers and competitors.
2. **Contractor RFPs**: Open-bid procurement lets competitors undercut each other by reading prior quotes on-chain.
3. **Commercial BEP20 Checkout**: Freelancers and DAOs need instant, zero-intermediary BEP20 USDT payment links with strict on-chain receipt verification (`18` decimals on BSC, never `6`).

VeilRoll solves all three on **BNB Chain** in one standalone open-source package:

| Layer | Network | Technology | What Stays Private / Verified |
| --- | --- | --- | --- |
| **Confidential Payroll** | BSC Testnet (`97`) / Mainnet (`56`) | Zama FHEVM `v0.14.9` + `ERC-7984` | Base salary, bonus, capped escrow handle (ACL: employer + employee only) |
| **Sealed-Bid Contractor RFP** | BSC Testnet (`97`) / Mainnet (`56`) | `FHE.lt` / `FHE.select` / `makePubliclyDecryptable` | All losing bids stay encrypted forever; only lowest winning bid & index reveal |
| **Direct USDT Settlement** | BSC Mainnet (`56`) | Official BEP20 USDT (`0x55d3...7955`, 18 dec) | Non-custodial `transfer(address,uint256)` + strict `eth_getTransactionReceipt` verifier |
| **AI Agent Integration** | Stdio MCP + `x402 v2` | Zero-dep Node 22 (`mcp/veilroll-mcp.mjs`) | 4 structured tools for invoices, receipt checks, balances & Zama contract health |

## Smart Contract Architecture (`contracts/VeilRollConfidential.sol`)

Inherits `ZamaMultiChainConfig` from `@fhevm/solidity@0.14.9`, so coprocessor/ACL/KMS addresses resolve automatically from `block.chainid` (BSC Testnet `97`, BSC Mainnet `56`, local Hardhat `31337`) with **zero hard-coded protocol addresses**.

Key security & FHEVM invariants enforced:

- **Partitioned per-paycheck state**: No shared global encrypted balance linking coworkers.
- **Homomorphic bonus cap**: `FHE.select(FHE.le(bonus, capHandle), bonus, capHandle)` clamps bonus without decrypting it.
- **Overflow-safe encrypted addition**: `FHE.select(FHE.ge(sum, baseSalary), sum, baseSalary)`.
- **ERC-7984 shortfall safety**: Calls `confidentialTransferFrom(msg.sender, address(this), requested)` and stores **only the returned `actuallyMoved` handle** (never the requested amount, because ERC-7984 moves encrypted `0` on insufficient balance instead of reverting).
- **Checks-effects-interactions + `ReentrancyGuard`**: Marks `p.claimed = true` before `confidentialTransfer` on claim.
- **Minimal disclosure RFP**: `finalizeRFP()` marks only `lowestBid` and `winningBidIndex` publicly decryptable after deadline.

### Live Zama BSC Testnet Dependencies (Verified via RPC)

From `zama-ai/protocol-registry`:

- `cUSDCMock` (ERC-7984, 6 dec): `0xbD875FBC6048461f703691793049Da082CeF9e78`
- `USDCMock` (underlying): `0xF468c93b4F9c5Fc72698d0674B7C5c61ceD124DC`
- `BNB_TOKEN_WRAPPER_REGISTRY`: `0x84c5B9669b1BA109D31096c64AFEF1473Ac4Db43`
- `BNB_ACL_HOST`: `0x9Adac873Ae2f737AF011f0778305Cff0B220ac36`
- `BNB_FHEVM_EXECUTOR`: `0x24f6bBCd97E2FE90E43cb9C32B89A9828d8Ece08`

## Quickstart & Verification

```bash
npm install
npx hardhat test      # Zama FHEVM + ERC-7984 security & invariant suite (10/10 passing)
npm run test:bep20    # 18-dec BEP20 calldata, live BSC RPCs, live Zama Relayer FHE encrypt, MCP stdio (5/5 passing)
npm run verify:sourcify -- <DEPLOYED_BSC_TESTNET_ADDRESS>
```

### Deploy `VeilRollConfidential` to BSC Testnet (`chainId 97`)

Either use the **1-click browser deploy** button inside the [Zama FHEVM Studio tab](https://jhon-anti.github.io/veilroll-bsc/) with MetaMask on BSC Testnet, or run:

```bash
DEPLOYER_PRIVATE_KEY=0x... npm run deploy:bsc-testnet
```

### Run the Zero-Dependency MCP Server

```json
{
  "mcpServers": {
    "veilroll-bsc": {
      "command": "node",
      "args": ["mcp/veilroll-mcp.mjs"]
    }
  }
}
```

Tools exposed:
- `veilroll_create_bep20_invoice`
- `veilroll_verify_bsc_usdt_receipt`
- `veilroll_read_bsc_usdt_balance`
- `veilroll_zama_bsc_testnet_status`

## Commercial Licensing (BEP20 USDT)

- **Solo License** (`29 USDT BEP20`): https://jhon-anti.github.io/veilroll-bsc/?amount=29&tier=solo
- **Team Payroll** (`79 USDT BEP20`): https://jhon-anti.github.io/veilroll-bsc/?amount=79&tier=team
- **Enterprise DAO Treasury** (`200 USDT BEP20`): https://jhon-anti.github.io/veilroll-bsc/?amount=200&tier=enterprise

Direct recipient (BNB Smart Chain, official USDT `0x55d398326f99059fF775485246999027B3197955`, 18 decimals): `0x61515a25cbb855ff66851c8699fdcaf3b5d5fc5b`
