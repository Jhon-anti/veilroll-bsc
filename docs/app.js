(function () {
  "use strict";

  const BSC_MAINNET = {
    chainId: 56,
    chainIdHex: "0x38",
    name: "BNB Smart Chain Mainnet",
    rpc: "https://bsc-dataseed.bnbchain.org/",
    explorer: "https://bscscan.com",
    usdtContract: "0x55d398326f99059fF775485246999027B3197955",
    usdtDecimals: 18,
  };

  const BSC_TESTNET = {
    chainId: 97,
    chainIdHex: "0x61",
    name: "BNB Smart Chain Testnet",
    rpc: "https://data-seed-prebsc-1-s1.bnbchain.org:8545",
    explorer: "https://testnet.bscscan.com",
    contracts: {
      cUSDCMock: "0xbD875FBC6048461f703691793049Da082CeF9e78",
      usdcMock: "0xF468c93b4F9c5Fc72698d0674B7C5c61ceD124DC",
      wrapperRegistry: "0x84c5B9669b1BA109D31096c64AFEF1473Ac4Db43",
      aclHost: "0x9Adac873Ae2f737AF011f0778305Cff0B220ac36",
      fhevmExecutor: "0x24f6bBCd97E2FE90E43cb9C32B89A9828d8Ece08",
    },
  };

  const DEFAULT_RECIPIENT = "0x61515a25cbb855ff66851c8699fdcaf3b5d5fc5b";
  const TRANSFER_TOPIC =
    "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";

  const TIERS = {
    solo: { amount: "29", memo: "VeilRoll Solo Commercial License" },
    team: { amount: "79", memo: "VeilRoll Team Confidential Payroll" },
    enterprise: { amount: "200", memo: "VeilRoll Enterprise DAO Treasury" },
  };

  const I18N = {
    en: {
      tagline: "Confidential FHE Payroll · Sealed-Bid RFP · BEP20 USDT Settlement",
      tabPay: "BEP20 USDT Invoice",
      tabFhe: "Zama FHEVM Studio",
      tabAgent: "x402, MCP & Video",
      liveMainnet: "BSC Mainnet Live",
      liveTestnet: "Zama BSC Testnet",
      payTitle: "Direct BEP20 USDT Checkout & Invoice Generator",
      paySubtitle:
        "Zero-intermediary settlement on BNB Smart Chain (Chain ID 56, official USDT 18 decimals). Share a 1-click invoice link or settle directly via wallet.",
      walletLabel: "Recipient Wallet (BEP20)",
      contractLabel: "Official BSC USDT (18 dec)",
      tierSolo: "Solo License",
      tierTeam: "Team Payroll",
      tierEnt: "Enterprise Suite",
      amountLabel: "Amount (USDT BEP20)",
      memoLabel: "Invoice Memo",
      toLabel: "Recipient Address",
      btnPayWallet: "Pay with MetaMask (BSC)",
      btnCopyLink: "Copy Payment Link",
      btnCopyAddr: "Copy Address",
      qrAddrMode: "Address QR",
      qrUriMode: "Checkout URI QR",
      verifyTitle: "Strict On-Chain Receipt Verifier",
      verifySub:
        "Verifies status === 0x1, exact BSC USDT contract, Transfer topic0, recipient address, and BigInt 18-decimal value via eth_getTransactionReceipt.",
      btnVerify: "Verify Transaction",
      fheTitle: "Zama FHEVM v0.14.9 Confidential Studio (BSC Testnet)",
      fheSub:
        "Live registry verification against Zama's deployed BSC Testnet contracts plus interactive simulation of VeilRollConfidential.sol (homomorphic bonus cap & sealed-bid RFP).",
      btnDeployTestnet: "Deploy VeilRollConfidential to BSC Testnet",
      simPayrollTitle: "Interactive FHE Payroll Simulator",
      simPayrollSub:
        "Exact mirror of createConfidentialPaycheck(): homomorphic bonus clamp + ERC-7984 zero-move shortfall guard + ACL decryption isolation.",
      simRfpTitle: "Sealed-Bid Contractor RFP Simulator",
      simRfpSub:
        "Exact mirror of submitSealedBid() + finalizeRFP(): homomorphic FHE.lt / FHE.select reveals ONLY the lowest winning bid.",
      btnRunSim: "Simulate Encrypted Settlement",
      btnRunRfp: "Finalize & Reveal Winner Only",
      agentTitle: "AI Agent x402 Manifest, Zero-Dep MCP Server & Demo Video",
      agentSub:
        "Plug VeilRoll directly into Claude, Cursor, or Antigravity via stdio MCP, or read the live x402 v2 payment manifest.",
      btnCopyMcp: "Copy MCP Config",
      copied: "Copied!",
    },
    es: {
      tagline: "Nómina Confidencial FHE · Licitación Sellada · Cobros USDT BEP20",
      tabPay: "Cobro USDT BEP20",
      tabFhe: "Estudio Zama FHEVM",
      tabAgent: "x402, MCP y Video",
      liveMainnet: "BSC Mainnet en Vivo",
      liveTestnet: "Zama BSC Testnet",
      payTitle: "Generador de Facturas y Checkout Directo USDT BEP20",
      paySubtitle:
        "Liquidación sin intermediarios en BNB Smart Chain (Chain ID 56, USDT oficial 18 decimales). Comparte un enlace de 1 clic o cobra directo con MetaMask.",
      walletLabel: "Wallet Receptora (BEP20)",
      contractLabel: "USDT Oficial BSC (18 dec)",
      tierSolo: "Licencia Solo",
      tierTeam: "Nómina Team",
      tierEnt: "Suite Enterprise",
      amountLabel: "Monto (USDT BEP20)",
      memoLabel: "Concepto / Memo",
      toLabel: "Dirección Receptora",
      btnPayWallet: "Pagar con MetaMask (BSC)",
      btnCopyLink: "Copiar Link de Pago",
      btnCopyAddr: "Copiar Dirección",
      qrAddrMode: "QR Dirección",
      qrUriMode: "QR Link",
      verifyTitle: "Verificador Estricto de Recibo On-Chain",
      verifySub:
        "Valida status === 0x1, contrato USDT BSC exacto, topic0 Transfer, destinatario y monto BigInt de 18 decimales mediante eth_getTransactionReceipt.",
      btnVerify: "Verificar Transacción",
      fheTitle: "Estudio Confidencial Zama FHEVM v0.14.9 (BSC Testnet)",
      fheSub:
        "Verificación en vivo de los contratos oficiales de Zama en BSC Testnet y simulador interactivo de VeilRollConfidential.sol (bono homomórfico y licitación sellada).",
      btnDeployTestnet: "Desplegar VeilRollConfidential en BSC Testnet",
      simPayrollTitle: "Simulador Interactivo de Nómina FHE",
      simPayrollSub:
        "Réplica exacta de createConfidentialPaycheck(): tope homomórfico de bono + protección ERC-7984 ante saldo insuficiente + aislamiento ACL.",
      simRfpTitle: "Simulador de Licitación Sellada (RFP)",
      simRfpSub:
        "Réplica exacta de submitSealedBid() + finalizeRFP(): FHE.lt / FHE.select revela SOLO la oferta ganadora más baja.",
      btnRunSim: "Simular Liquidación Cifrada",
      btnRunRfp: "Finalizar y Revelar Solo Ganador",
      agentTitle: "Manifiesto x402 para Agentes IA, MCP y Video Demo",
      agentSub:
        "Conecta VeilRoll a Claude, Cursor o Antigravity por stdio MCP, o consulta el manifiesto x402 v2 en vivo.",
      btnCopyMcp: "Copiar Config MCP",
      copied: "¡Copiado!",
    },
  };

  let state = {
    lang: (navigator.language || "en").toLowerCase().startsWith("es") ? "es" : "en",
    qrMode: "address",
    activeTab: "pay",
  };

  function $(id) {
    return document.getElementById(id);
  }

  function isAddress(addr) {
    return typeof addr === "string" && /^0x[a-fA-F0-9]{40}$/.test(addr);
  }

  function parseUnits(amountStr, decimals = 18) {
    const s = String(amountStr || "0").trim();
    if (!/^\d+(\.\d+)?$/.test(s)) throw new Error("Invalid amount format");
    const [whole, frac = ""] = s.split(".");
    if (frac.length > decimals) throw new Error(`Max ${decimals} decimals`);
    return BigInt(whole) * 10n ** BigInt(decimals) + BigInt(frac.padEnd(decimals, "0") || "0");
  }

  function formatUnits(value, decimals = 18, maxFrac = 6) {
    const v = BigInt(value);
    const base = 10n ** BigInt(decimals);
    const whole = v / base;
    const frac = (v % base).toString().padStart(decimals, "0").slice(0, maxFrac).replace(/0+$/, "");
    return frac ? `${whole}.${frac}` : `${whole}`;
  }

  function encodeTransfer(to, amountWei) {
    const selector = "0xa9059cbb";
    const addrWord = to.toLowerCase().slice(2).padStart(64, "0");
    const amtWord = BigInt(amountWei).toString(16).padStart(64, "0");
    return `${selector}${addrWord}${amtWord}`;
  }

  function decodeAbiString(hex) {
    if (!hex || hex === "0x" || hex.length < 130) return "";
    const clean = hex.slice(2);
    const len = Number.parseInt(clean.slice(64, 128), 16);
    const bytesHex = clean.slice(128, 128 + len * 2);
    const bytes = new Uint8Array(bytesHex.length / 2);
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Number.parseInt(bytesHex.slice(i * 2, i * 2 + 2), 16);
    }
    return new TextDecoder().decode(bytes);
  }

  async function rpc(url, method, params = []) {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    });
    const json = await res.json();
    if (json.error) throw new Error(json.error.message || "RPC error");
    return json.result;
  }

  function fnv1a(str) {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0).toString(16).toUpperCase().padStart(8, "0");
  }

  function applyI18n() {
    const dict = I18N[state.lang];
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (dict[key]) el.textContent = dict[key];
    });
    $("langToggle").textContent = state.lang === "en" ? "ES" : "EN";
    document.documentElement.lang = state.lang;
  }

  function switchTab(tab) {
    state.activeTab = tab;
    ["pay", "fhe", "agent"].forEach((t) => {
      $(`panel-${t}`).classList.toggle("hidden", t !== tab);
      const btn = $(`tab-${t}`);
      btn.setAttribute("aria-selected", t === tab ? "true" : "false");
      btn.classList.toggle("active", t === tab);
    });
  }

  function getInvoiceParams() {
    const amount = ($("invoiceAmount").value || "200").trim();
    const memo = ($("invoiceMemo").value || "VeilRoll Enterprise").trim();
    const toRaw = ($("invoiceTo").value || DEFAULT_RECIPIENT).trim();
    const to = isAddress(toRaw) ? toRaw : DEFAULT_RECIPIENT;
    return { amount, memo, to };
  }

  function updateInvoicePreview() {
    const { amount, memo, to } = getInvoiceParams();
    try {
      const wei = parseUnits(amount, 18);
      const calldata = encodeTransfer(to, wei);
      const baseUrl = window.location.origin + window.location.pathname;
      const qs = new URLSearchParams({ amount, memo });
      if (to.toLowerCase() !== DEFAULT_RECIPIENT.toLowerCase()) qs.set("to", to);
      const link = `${baseUrl}?${qs.toString()}`;

      $("shareableLink").textContent = link;
      $("calldataPreview").textContent = calldata;
      $("amountWeiPreview").textContent = `${wei.toString()} wei (0x${wei.toString(16)})`;
      $("activeBscscan").href = `${BSC_MAINNET.explorer}/token/${BSC_MAINNET.usdtContract}?a=${to}`;

      const qrPayload = state.qrMode === "address" ? to : link;
      $("qrContainer").innerHTML =
        qrPayload.length <= 106
          ? window.VeilRollQR.renderSvg(qrPayload, { size: 204, margin: 3 })
          : window.VeilRollQR.renderSvg(to, { size: 204, margin: 3 });
      $("qrCaption").textContent =
        state.qrMode === "address" || qrPayload.length > 106
          ? `${to.slice(0, 10)}…${to.slice(-8)} · BEP20 USDT`
          : `Link QR (${qrPayload.length} bytes)`;
    } catch (err) {
      $("amountWeiPreview").textContent = err.message;
    }
  }

  async function refreshMainnetBalance() {
    const { to } = getInvoiceParams();
    $("mainnetStatus").textContent = "Checking RPC…";
    try {
      const balData = "0x70a08231" + to.toLowerCase().slice(2).padStart(64, "0");
      const [blockHex, usdtHex, bnbHex] = await Promise.all([
        rpc(BSC_MAINNET.rpc, "eth_blockNumber"),
        rpc(BSC_MAINNET.rpc, "eth_call", [{ to: BSC_MAINNET.usdtContract, data: balData }, "latest"]),
        rpc(BSC_MAINNET.rpc, "eth_getBalance", [to, "latest"]),
      ]);
      const block = Number.parseInt(blockHex, 16);
      const usdt = formatUnits(usdtHex || "0x0", 18, 4);
      const bnb = formatUnits(bnbHex || "0x0", 18, 6);
      $("liveUsdtBal").textContent = `${usdt} USDT`;
      $("liveBnbBal").textContent = `${bnb} BNB`;
      $("liveMainnetBlock").textContent = `#${block.toLocaleString()}`;
      $("mainnetStatus").textContent = `● BSC #${block.toLocaleString()}`;
      $("mainnetStatus").className = "badge badge-ok";
    } catch (err) {
      $("mainnetStatus").textContent = "RPC unavailable";
      $("mainnetStatus").className = "badge badge-warn";
    }
  }

  async function refreshZamaTestnet() {
    const tbody = $("zamaContractsBody");
    try {
      const c = BSC_TESTNET.contracts;
      const [blockHex, symHex, decHex, cUsdc, cUsdcM, cReg, cAcl, cExec] = await Promise.all([
        rpc(BSC_TESTNET.rpc, "eth_blockNumber"),
        rpc(BSC_TESTNET.rpc, "eth_call", [{ to: c.cUSDCMock, data: "0x95d89b41" }, "latest"]),
        rpc(BSC_TESTNET.rpc, "eth_call", [{ to: c.cUSDCMock, data: "0x313ce567" }, "latest"]),
        rpc(BSC_TESTNET.rpc, "eth_getCode", [c.cUSDCMock, "latest"]),
        rpc(BSC_TESTNET.rpc, "eth_getCode", [c.usdcMock, "latest"]),
        rpc(BSC_TESTNET.rpc, "eth_getCode", [c.wrapperRegistry, "latest"]),
        rpc(BSC_TESTNET.rpc, "eth_getCode", [c.aclHost, "latest"]),
        rpc(BSC_TESTNET.rpc, "eth_getCode", [c.fhevmExecutor, "latest"]),
      ]);
      const block = Number.parseInt(blockHex, 16);
      const sym = decodeAbiString(symHex) || "cUSDCMock";
      const dec = Number.parseInt(decHex || "0x6", 16);
      $("liveTestnetBlock").textContent = `#${block.toLocaleString()}`;
      $("testnetStatus").textContent = `● Testnet #${block.toLocaleString()}`;
      $("testnetStatus").className = "badge badge-ok";

      const rows = [
        ["cUSDCMock (ERC-7984)", c.cUSDCMock, `${sym} (${dec} dec)`, cUsdc],
        ["USDCMock (Underlying)", c.usdcMock, "ERC-20 test wrapper", cUsdcM],
        ["BNB_TOKEN_WRAPPER_REGISTRY", c.wrapperRegistry, "Wrapper registry", cReg],
        ["BNB_ACL_HOST", c.aclHost, "FHEVM ACL host", cAcl],
        ["BNB_FHEVM_EXECUTOR", c.fhevmExecutor, "Coprocessor executor", cExec],
      ];
      tbody.innerHTML = rows
        .map(([label, addr, note, code]) => {
          const live = Boolean(code && code !== "0x");
          return `<tr>
            <td class="font-medium">${label}<div class="muted text-xs">${note}</div></td>
            <td><a class="mono link" href="${BSC_TESTNET.explorer}/address/${addr}" target="_blank" rel="noopener">${addr.slice(0, 10)}…${addr.slice(-8)}</a></td>
            <td><span class="badge ${live ? "badge-ok" : "badge-warn"}">${live ? "LIVE" : "MISSING"}</span></td>
          </tr>`;
        })
        .join("");
    } catch {
      $("testnetStatus").textContent = "Testnet RPC unavailable";
      $("testnetStatus").className = "badge badge-warn";
    }
  }

  async function payWithMetaMask() {
    const log = $("walletLog");
    if (!window.ethereum) {
      log.textContent = "No Web3 wallet detected (install MetaMask or Trust Wallet, or scan the QR code).";
      log.className = "result-box warn";
      return;
    }
    try {
      const { amount, to } = getInvoiceParams();
      const wei = parseUnits(amount, 18);
      const data = encodeTransfer(to, wei);
      const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
      const from = accounts[0];
      try {
        await window.ethereum.request({
          method: "wallet_switchEthereumChain",
          params: [{ chainId: BSC_MAINNET.chainIdHex }],
        });
      } catch (switchErr) {
        if (switchErr.code === 4902) {
          await window.ethereum.request({
            method: "wallet_addEthereumChain",
            params: [
              {
                chainId: BSC_MAINNET.chainIdHex,
                chainName: BSC_MAINNET.name,
                nativeCurrency: { name: "BNB", symbol: "BNB", decimals: 18 },
                rpcUrls: [BSC_MAINNET.rpc],
                blockExplorerUrls: [BSC_MAINNET.explorer],
              },
            ],
          });
        } else {
          throw switchErr;
        }
      }
      const txHash = await window.ethereum.request({
        method: "eth_sendTransaction",
        params: [{ from, to: BSC_MAINNET.usdtContract, data, value: "0x0" }],
      });
      $("verifyTxHash").value = txHash;
      log.innerHTML = `Transaction broadcast: <a class="link mono" target="_blank" rel="noopener" href="${BSC_MAINNET.explorer}/tx/${txHash}">${txHash}</a>`;
      log.className = "result-box ok";
    } catch (err) {
      log.textContent = `Wallet action cancelled or failed: ${err.message || err}`;
      log.className = "result-box warn";
    }
  }

  async function verifyReceipt() {
    const out = $("verifyResult");
    const txHash = ($("verifyTxHash").value || "").trim();
    if (!/^0x[a-fA-F0-9]{64}$/.test(txHash)) {
      out.textContent = "Enter a valid 0x-prefixed 66-character BSC transaction hash.";
      out.className = "result-box warn";
      return;
    }
    const { amount, to } = getInvoiceParams();
    out.textContent = "Querying BSC Mainnet eth_getTransactionReceipt…";
    out.className = "result-box";
    try {
      const requiredWei = parseUnits(amount, 18);
      const receipt = await rpc(BSC_MAINNET.rpc, "eth_getTransactionReceipt", [txHash]);
      if (!receipt) {
        out.textContent = "Receipt not found yet (pending or invalid tx hash).";
        out.className = "result-box warn";
        return;
      }
      if (receipt.status !== "0x1") {
        out.textContent = `Transaction failed/reverted (status=${receipt.status}).`;
        out.className = "result-box warn";
        return;
      }
      const targetTopic = "0x" + to.toLowerCase().slice(2).padStart(64, "0");
      const matches = (receipt.logs || []).filter(
        (l) =>
          l.address?.toLowerCase() === BSC_USDT.toLowerCase() &&
          l.topics?.[0]?.toLowerCase() === TRANSFER_TOPIC &&
          l.topics?.[2]?.toLowerCase() === targetTopic,
      );
      const totalWei = matches.reduce((sum, l) => sum + BigInt(l.data || "0x0"), 0n);
      const block = Number.parseInt(receipt.blockNumber, 16);
      if (matches.length > 0 && totalWei >= requiredWei) {
        const proof = `VR-${fnv1a(txHash + ":" + to.toLowerCase() + ":" + totalWei.toString())}`;
        out.innerHTML = `VERIFIED ON-CHAIN ✓ · Received <strong>${formatUnits(totalWei, 18, 4)} USDT</strong> at block #${block.toLocaleString()} · Proof: <code class="mono">${proof}</code>`;
        out.className = "result-box ok";
      } else if (matches.length === 0) {
        out.textContent = `No BEP20 USDT Transfer log found to ${to} in block #${block.toLocaleString()}.`;
        out.className = "result-box warn";
      } else {
        out.textContent = `Amount too low: received ${formatUnits(totalWei, 18, 4)} USDT < required ${amount} USDT.`;
        out.className = "result-box warn";
      }
    } catch (err) {
      out.textContent = `Verification error: ${err.message}`;
      out.className = "result-box warn";
    }
  }

  const BSC_USDT = BSC_MAINNET.usdtContract;

  async function deployToBscTestnet() {
    const out = $("deployResult");
    if (!window.ethereum) {
      out.textContent =
        "Install MetaMask (with tBNB from the BSC Testnet faucet) to deploy directly from your browser, or run: npm run deploy:bsc-testnet";
      out.className = "result-box warn";
      return;
    }
    try {
      out.textContent = "Loading compiled VeilRollConfidential.json bytecode…";
      out.className = "result-box";
      const artRes = await fetch("./contracts/VeilRollConfidential.json");
      const art = await artRes.json();
      const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
      try {
        await window.ethereum.request({
          method: "wallet_switchEthereumChain",
          params: [{ chainId: BSC_TESTNET.chainIdHex }],
        });
      } catch (switchErr) {
        if (switchErr.code === 4902) {
          await window.ethereum.request({
            method: "wallet_addEthereumChain",
            params: [
              {
                chainId: BSC_TESTNET.chainIdHex,
                chainName: BSC_TESTNET.name,
                nativeCurrency: { name: "tBNB", symbol: "tBNB", decimals: 18 },
                rpcUrls: [BSC_TESTNET.rpc],
                blockExplorerUrls: [BSC_TESTNET.explorer],
              },
            ],
          });
        } else {
          throw switchErr;
        }
      }
      const txHash = await window.ethereum.request({
        method: "eth_sendTransaction",
        params: [{ from: accounts[0], data: art.bytecode, value: "0x0" }],
      });
      out.innerHTML = `Deployment broadcast to BSC Testnet (chainId 97): <a class="link mono" target="_blank" rel="noopener" href="${BSC_TESTNET.explorer}/tx/${txHash}">${txHash}</a>`;
      out.className = "result-box ok";
    } catch (err) {
      out.textContent = `Deployment cancelled or failed: ${err.message || err}`;
      out.className = "result-box warn";
    }
  }

  function fakeHandle(label) {
    return "0x" + fnv1a(label) + fnv1a("fhe:" + label) + "…a9f4";
  }

  function runPayrollSim() {
    const base = Number($("simBase").value) || 0;
    const bonus = Number($("simBonus").value) || 0;
    const cap = Number($("simCap").value) || 0;
    const empBal = Number($("simEmpBal").value) || 0;
    const capped = Math.min(bonus, cap);
    const requested = base + capped;
    const actuallyMoved = requested <= empBal ? requested : 0;
    const shortfall = requested > empBal;
    const handle = fakeHandle(`${base}:${bonus}:${cap}:${actuallyMoved}`);

    $("simPayrollOut").innerHTML = `
      <div class="sim-grid">
        <div><span class="muted">On-chain Handle</span><div class="mono text-xs">${handle}</div></div>
        <div><span class="muted">Homomorphic Cap</span><div class="mono">min(${bonus}, ${cap}) = ${capped} cUSDC</div></div>
        <div><span class="muted">Requested / Actual Moved</span><div class="mono">${requested} / <strong>${actuallyMoved} cUSDC</strong></div></div>
      </div>
      <div class="mt-2 text-xs ${shortfall ? "text-amber" : "text-emerald"}">
        ${
          shortfall
            ? "ERC-7984 Shortfall Guard Triggered: balance (" + empBal + ") < requested (" + requested + "), so contract stored encrypted 0 instead of fake credit."
            : "ACL Permissions Granted: Employer ✓ (" + actuallyMoved + " cUSDC) · Employee ✓ (" + actuallyMoved + " cUSDC) · Coworker ✗ (Permission Denied)."
        }
      </div>`;
  }

  function runRfpSim() {
    const a = Number($("bidA").value) || 0;
    const b = Number($("bidB").value) || 0;
    const c = Number($("bidC").value) || 0;
    const bids = [
      { idx: 0, label: "Contractor A", val: a },
      { idx: 1, label: "Contractor B", val: b },
      { idx: 2, label: "Contractor C", val: c },
    ];
    let winner = bids[0];
    for (let i = 1; i < bids.length; i++) {
      if (bids[i].val < winner.val) winner = bids[i];
    }
    $("simRfpOut").innerHTML = `
      <div class="sim-grid">
        ${bids
          .map(
            (x) => `<div>
              <span class="muted">${x.label} (idx ${x.idx})</span>
              <div class="mono text-xs">${x.idx === winner.idx ? `<strong>REVEALED: ${x.val} cUSDC ★</strong>` : `SEALED (${fakeHandle("bid" + x.idx + x.val)})`}</div>
            </div>`,
          )
          .join("")}
      </div>
      <div class="mt-2 text-xs text-emerald">
        finalizeRFP() called FHE.makePubliclyDecryptable() ONLY on lowestBid (${winner.val} cUSDC) and winningBidIndex (${winner.idx}). Losing quotes remain permanently encrypted on-chain.
      </div>`;
  }

  async function copyText(text, btn) {
    try {
      await navigator.clipboard.writeText(text);
      const orig = btn.textContent;
      btn.textContent = I18N[state.lang].copied;
      setTimeout(() => (btn.textContent = orig), 1400);
    } catch {
      // Fallback ignored cleanly
    }
  }

  function initFromQuery() {
    const params = new URLSearchParams(window.location.search);
    const tier = params.get("tier");
    if (tier && TIERS[tier]) {
      $("invoiceAmount").value = TIERS[tier].amount;
      $("invoiceMemo").value = TIERS[tier].memo;
    }
    if (params.get("amount")) $("invoiceAmount").value = params.get("amount");
    if (params.get("memo")) $("invoiceMemo").value = params.get("memo");
    if (params.get("to") && isAddress(params.get("to"))) $("invoiceTo").value = params.get("to");
  }

  document.addEventListener("DOMContentLoaded", () => {
    initFromQuery();
    applyI18n();
    updateInvoicePreview();
    runPayrollSim();
    runRfpSim();
    refreshMainnetBalance();
    refreshZamaTestnet();

    $("langToggle").addEventListener("click", () => {
      state.lang = state.lang === "en" ? "es" : "en";
      applyI18n();
    });

    ["pay", "fhe", "agent"].forEach((t) => {
      $(`tab-${t}`).addEventListener("click", () => switchTab(t));
    });

    document.querySelectorAll("[data-tier]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tier = TIERS[btn.getAttribute("data-tier")];
        if (!tier) return;
        $("invoiceAmount").value = tier.amount;
        $("invoiceMemo").value = tier.memo;
        updateInvoicePreview();
      });
    });

    ["invoiceAmount", "invoiceMemo", "invoiceTo"].forEach((id) => {
      $(id).addEventListener("input", updateInvoicePreview);
    });
    $("invoiceTo").addEventListener("change", refreshMainnetBalance);

    $("qrAddrBtn").addEventListener("click", () => {
      state.qrMode = "address";
      updateInvoicePreview();
    });
    $("qrUriBtn").addEventListener("click", () => {
      state.qrMode = "uri";
      updateInvoicePreview();
    });

    $("payWalletBtn").addEventListener("click", payWithMetaMask);
    $("copyLinkBtn").addEventListener("click", (e) => copyText($("shareableLink").textContent, e.currentTarget));
    $("copyAddrBtn").addEventListener("click", (e) => copyText(getInvoiceParams().to, e.currentTarget));
    $("verifyBtn").addEventListener("click", verifyReceipt);
    $("refreshBalBtn").addEventListener("click", refreshMainnetBalance);
    $("deployTestnetBtn").addEventListener("click", deployToBscTestnet);
    $("runPayrollSimBtn").addEventListener("click", runPayrollSim);
    $("runRfpSimBtn").addEventListener("click", runRfpSim);
    $("copyMcpBtn").addEventListener("click", (e) => copyText($("mcpConfigPre").textContent, e.currentTarget));
  });
})();
