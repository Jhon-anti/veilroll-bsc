/**
 * Pure-JS zero-dependency ISO/IEC 18004 QR Code SVG generator (Byte mode, EC Level M, Versions 1-6).
 * Sufficient for Ethereum/BSC addresses (42 bytes -> V3-M) and short payment URIs (up to 106 bytes -> V6-M).
 */
(function (global) {
  "use strict";

  // GF(256) with primitive polynomial x^8 + x^4 + x^3 + x^2 + 1 (0x11d)
  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return EXP[LOG[a] + LOG[b]];
  }

  function rsGeneratorPoly(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsEncode(data, ecCount) {
    const gen = rsGeneratorPoly(ecCount);
    const rem = new Uint8Array(ecCount);
    for (let i = 0; i < data.length; i++) {
      const factor = data[i] ^ rem[0];
      for (let j = 0; j < ecCount - 1; j++) rem[j] = rem[j + 1];
      rem[ecCount - 1] = 0;
      if (factor !== 0) {
        for (let j = 0; j < ecCount; j++) {
          rem[j] ^= gfMul(gen[j + 1], factor);
        }
      }
    }
    return rem;
  }

  // Version configs for EC Level M (00)
  // [version, dataCodewords, ecPerBlock, blocksGroup1, alignCoords]
  const VERSIONS_M = [
    null,
    { ver: 1, size: 21, totalData: 16, ecPerBlock: 10, g1: 1, g1Data: 16, g2: 0, g2Data: 0, align: [] },
    { ver: 2, size: 25, totalData: 28, ecPerBlock: 16, g1: 1, g1Data: 28, g2: 0, g2Data: 0, align: [6, 18] },
    { ver: 3, size: 29, totalData: 44, ecPerBlock: 26, g1: 1, g1Data: 44, g2: 0, g2Data: 0, align: [6, 22] },
    { ver: 4, size: 33, totalData: 64, ecPerBlock: 18, g1: 2, g1Data: 32, g2: 0, g2Data: 0, align: [6, 26] },
    { ver: 5, size: 37, totalData: 86, ecPerBlock: 24, g1: 2, g1Data: 43, g2: 0, g2Data: 0, align: [6, 30] },
    { ver: 6, size: 41, totalData: 108, ecPerBlock: 16, g1: 4, g1Data: 27, g2: 0, g2Data: 0, align: [6, 34] },
  ];

  // BCH(15,5) format bits for EC Level M (00) and mask 0..7, masked with 0x5412
  const FORMAT_BITS_M = [
    0x5412, 0x5125, 0x5e7c, 0x5b4b, 0x45f9, 0x40ce, 0x4f97, 0x4aa0,
  ];

  function pickVersion(byteLen) {
    for (let v = 1; v <= 6; v++) {
      // 4 bits mode + 8 bits len + 8*byteLen + up to 4 bits terminator
      if (Math.ceil((12 + byteLen * 8) / 8) <= VERSIONS_M[v].totalData) {
        return VERSIONS_M[v];
      }
    }
    throw new Error("QR payload too long (max 106 bytes for Version 6-M)");
  }

  function encodeData(bytes, cfg) {
    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
    };
    pushBits(0b0100, 4); // Byte mode
    pushBits(bytes.length, 8);
    for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);
    const maxBits = cfg.totalData * 8;
    const term = Math.min(4, maxBits - bits.length);
    pushBits(0, term);
    while (bits.length % 8 !== 0) bits.push(0);

    const codewords = [];
    for (let i = 0; i < bits.length; i += 8) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
      codewords.push(b);
    }
    const pads = [0xec, 0x11];
    let p = 0;
    while (codewords.length < cfg.totalData) {
      codewords.push(pads[p++ & 1]);
    }
    return new Uint8Array(codewords);
  }

  function interleave(data, cfg) {
    const dataBlocks = [];
    const ecBlocks = [];
    let offset = 0;
    for (let b = 0; b < cfg.g1; b++) {
      const slice = data.slice(offset, offset + cfg.g1Data);
      offset += cfg.g1Data;
      dataBlocks.push(slice);
      ecBlocks.push(rsEncode(slice, cfg.ecPerBlock));
    }
    const out = [];
    const maxDataLen = cfg.g1Data;
    for (let i = 0; i < maxDataLen; i++) {
      for (let b = 0; b < dataBlocks.length; b++) {
        if (i < dataBlocks[b].length) out.push(dataBlocks[b][i]);
      }
    }
    for (let i = 0; i < cfg.ecPerBlock; i++) {
      for (let b = 0; b < ecBlocks.length; b++) {
        out.push(ecBlocks[b][i]);
      }
    }
    return out;
  }

  function buildMatrix(cfg, codewords, maskId) {
    const n = cfg.size;
    const grid = Array.from({ length: n }, () => new Int8Array(n).fill(-1));
    const isFunc = Array.from({ length: n }, () => new Uint8Array(n));

    function setFunc(r, c, val) {
      if (r >= 0 && r < n && c >= 0 && c < n) {
        grid[r][c] = val ? 1 : 0;
        isFunc[r][c] = 1;
      }
    }

    function drawFinder(top, left) {
      for (let r = -1; r <= 7; r++) {
        for (let c = -1; c <= 7; c++) {
          const inSquare = r >= 0 && r <= 6 && c >= 0 && c <= 6;
          let dark = false;
          if (inSquare) {
            dark =
              r === 0 ||
              r === 6 ||
              c === 0 ||
              c === 6 ||
              (r >= 2 && r <= 4 && c >= 2 && c <= 4);
          }
          setFunc(top + r, left + c, dark);
        }
      }
    }

    drawFinder(0, 0);
    drawFinder(0, n - 7);
    drawFinder(n - 7, 0);

    // Timing patterns
    for (let i = 8; i < n - 8; i++) {
      setFunc(6, i, i % 2 === 0);
      setFunc(i, 6, i % 2 === 0);
    }

    // Alignment patterns
    if (cfg.align.length >= 2) {
      const coords = cfg.align;
      for (const r0 of coords) {
        for (const c0 of coords) {
          if (
            (r0 === 6 && c0 === 6) ||
            (r0 === 6 && c0 === n - 7) ||
            (r0 === n - 7 && c0 === 6)
          ) {
            continue;
          }
          for (let dr = -2; dr <= 2; dr++) {
            for (let dc = -2; dc <= 2; dc++) {
              const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
              setFunc(r0 + dr, c0 + dc, dark);
            }
          }
        }
      }
    }

    // Dark module
    setFunc(4 * cfg.ver + 9, 8, true);

    // Reserve format info cells
    for (let i = 0; i < 9; i++) {
      if (i !== 6) {
        setFunc(8, i, false);
        setFunc(i, 8, false);
      }
    }
    for (let i = 0; i < 8; i++) {
      setFunc(8, n - 1 - i, false);
      setFunc(n - 1 - i, 8, false);
    }

    // Place data bits in zig-zag order
    const allBits = [];
    for (let i = 0; i < codewords.length; i++) {
      for (let b = 7; b >= 0; b--) allBits.push((codewords[i] >>> b) & 1);
    }

    let bitIdx = 0;
    let upward = true;
    for (let col = n - 1; col > 0; col -= 2) {
      if (col === 6) col--;
      for (let step = 0; step < n; step++) {
        const r = upward ? n - 1 - step : step;
        for (let dx = 0; dx < 2; dx++) {
          const c = col - dx;
          if (isFunc[r][c]) continue;
          let bit = bitIdx < allBits.length ? allBits[bitIdx++] : 0;
          if (maskFn(maskId, r, c)) bit ^= 1;
          grid[r][c] = bit;
        }
      }
      upward = !upward;
    }

    // Draw format bits
    const fmt = FORMAT_BITS_M[maskId];
    for (let i = 0; i < 15; i++) {
      const bit = (fmt >>> i) & 1;
      if (i < 6) setFunc(i, 8, bit);
      else if (i < 8) setFunc(i + 1, 8, bit);
      else setFunc(8, 14 - i, bit);

      if (i < 8) setFunc(8, n - 1 - i, bit);
      else setFunc(n - 15 + i, 8, bit);
    }
    return grid;
  }

  function maskFn(maskId, r, c) {
    switch (maskId) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
      default: return false;
    }
  }

  function penalty(grid) {
    const n = grid.length;
    let score = 0;
    for (let r = 0; r < n; r++) {
      let run = 1;
      for (let c = 1; c < n; c++) {
        if (grid[r][c] === grid[r][c - 1]) {
          run++;
          if (run === 5) score += 3;
          else if (run > 5) score += 1;
        } else {
          run = 1;
        }
      }
    }
    for (let c = 0; c < n; c++) {
      let run = 1;
      for (let r = 1; r < n; r++) {
        if (grid[r][c] === grid[r - 1][c]) {
          run++;
          if (run === 5) score += 3;
          else if (run > 5) score += 1;
        } else {
          run = 1;
        }
      }
    }
    return score;
  }

  function encodeTextToUtf8(text) {
    if (typeof TextEncoder !== "undefined") {
      return new TextEncoder().encode(text);
    }
    return Uint8Array.from(Buffer.from(text, "utf8"));
  }

  function makeMatrix(text) {
    const bytes = encodeTextToUtf8(text);
    const cfg = pickVersion(bytes.length);
    const data = encodeData(bytes, cfg);
    const codewords = interleave(data, cfg);
    let bestGrid = null;
    let bestScore = Infinity;
    for (let m = 0; m < 8; m++) {
      const g = buildMatrix(cfg, codewords, m);
      const s = penalty(g);
      if (s < bestScore) {
        bestScore = s;
        bestGrid = g;
      }
    }
    return { matrix: bestGrid, version: cfg.ver, size: cfg.size };
  }

  function renderSvg(text, options = {}) {
    const { size = 220, margin = 3, dark = "#0f172a", light = "#ffffff" } = options;
    const { matrix, size: n } = makeMatrix(text);
    const total = n + margin * 2;
    let paths = "";
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (matrix[r][c]) {
          paths += `M${c + margin},${r + margin}h1v1h-1z`;
        }
      }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="${size}" height="${size}" role="img" aria-label="QR Code for ${escapeXml(text)}" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="${light}"/><path d="${paths}" fill="${dark}"/></svg>`;
  }

  function escapeXml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  const api = { makeMatrix, renderSvg, rsEncode, gfMul };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.VeilRollQR = api;
})(typeof window !== "undefined" ? window : globalThis);
