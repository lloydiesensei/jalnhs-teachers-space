/**
 * JalNHS Teachers' Space — Offline ISO/IEC 18004 QR Code Generator (Pure JS, Zero Dependencies)
 * Supports UTF-8 Byte Mode, Error Correction Level M, Versions 1..15 (up to ~412 bytes).
 */
(function (root) {
  'use strict';

  // GF(256) with primitive polynomial 0x11D
  const GF_EXP = new Uint8Array(512);
  const GF_LOG = new Uint8Array(256);
  (function initGaloisField() {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11D;
    }
    for (let i = 255; i < 512; i++) {
      GF_EXP[i] = GF_EXP[i - 255];
    }
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  function rsGeneratorPoly(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = GF_EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsComputeRemainder(data, ecCount) {
    const gen = rsGeneratorPoly(ecCount);
    const res = new Uint8Array(ecCount);
    for (let i = 0; i < data.length; i++) {
      const factor = data[i] ^ res[0];
      for (let j = 0; j < ecCount - 1; j++) {
        res[j] = res[j + 1] ^ gfMul(gen[j + 1], factor);
      }
      res[ecCount - 1] = gfMul(gen[ecCount], factor);
    }
    return res;
  }

  // [version]: [totalCodewords, ecPerBlock, g1Count, g1Data, g2Count, g2Data] for EC Level M
  const VERSION_TABLE_M = {
    1:  [26,  10, 1, 16, 0, 0],
    2:  [44,  16, 1, 28, 0, 0],
    3:  [70,  26, 1, 44, 0, 0],
    4:  [100, 18, 2, 32, 0, 0],
    5:  [134, 24, 2, 43, 0, 0],
    6:  [172, 16, 4, 27, 0, 0],
    7:  [196, 18, 4, 31, 0, 0],
    8:  [242, 22, 2, 38, 2, 39],
    9:  [292, 22, 3, 36, 2, 37],
    10: [346, 26, 4, 43, 1, 44],
    11: [404, 30, 1, 50, 4, 51],
    12: [466, 22, 6, 36, 2, 37],
    13: [532, 22, 8, 37, 1, 38],
    14: [581, 24, 4, 40, 5, 41],
    15: [655, 24, 5, 41, 5, 42]
  };

  const ALIGN_POSITIONS = {
    1:  [],
    2:  [6, 18],
    3:  [6, 22],
    4:  [6, 26],
    5:  [6, 30],
    6:  [6, 34],
    7:  [6, 22, 38],
    8:  [6, 24, 42],
    9:  [6, 26, 46],
    10: [6, 28, 50],
    11: [6, 30, 54],
    12: [6, 32, 58],
    13: [6, 34, 62],
    14: [6, 26, 46, 66],
    15: [6, 26, 48, 70]
  };

  function encodeUtf8(str) {
    if (typeof TextEncoder !== 'undefined') {
      return Array.from(new TextEncoder().encode(str));
    }
    const utf8 = unescape(encodeURIComponent(str));
    const bytes = [];
    for (let i = 0; i < utf8.length; i++) bytes.push(utf8.charCodeAt(i));
    return bytes;
  }

  function pickVersion(byteLength) {
    for (let v = 1; v <= 15; v++) {
      const spec = VERSION_TABLE_M[v];
      const totalData = spec[2] * spec[3] + spec[4] * spec[5];
      const countBits = v <= 9 ? 8 : 16;
      const overheadBits = 4 + countBits;
      const maxBytes = Math.floor((totalData * 8 - overheadBits) / 8);
      if (byteLength <= maxBytes) return v;
    }
    throw new Error('QR payload too long (max ~412 bytes supported).');
  }

  function buildDataBytes(bytes, version) {
    const spec = VERSION_TABLE_M[version];
    const totalDataCodewords = spec[2] * spec[3] + spec[4] * spec[5];
    const bits = [];

    function pushBits(val, len) {
      for (let i = len - 1; i >= 0; i--) {
        bits.push((val >>> i) & 1);
      }
    }

    // Mode 0100 = Byte
    pushBits(0x4, 4);
    pushBits(bytes.length, version <= 9 ? 8 : 16);
    for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);

    const maxDataBits = totalDataCodewords * 8;
    const terminatorLen = Math.min(4, maxDataBits - bits.length);
    pushBits(0, terminatorLen);

    while (bits.length % 8 !== 0) bits.push(0);

    const codewords = [];
    for (let i = 0; i < bits.length; i += 8) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
      codewords.push(b);
    }

    let padIdx = 0;
    const pads = [0xEC, 0x11];
    while (codewords.length < totalDataCodewords) {
      codewords.push(pads[padIdx % 2]);
      padIdx++;
    }
    return codewords;
  }

  function interleaveBlocks(dataCodewords, version) {
    const spec = VERSION_TABLE_M[version];
    const ecPerBlock = spec[1];
    const g1Count = spec[2];
    const g1Len = spec[3];
    const g2Count = spec[4];
    const g2Len = spec[5];

    const dataBlocks = [];
    const ecBlocks = [];
    let offset = 0;

    for (let i = 0; i < g1Count; i++) {
      const blk = dataCodewords.slice(offset, offset + g1Len);
      offset += g1Len;
      dataBlocks.push(blk);
      ecBlocks.push(rsComputeRemainder(blk, ecPerBlock));
    }
    for (let i = 0; i < g2Count; i++) {
      const blk = dataCodewords.slice(offset, offset + g2Len);
      offset += g2Len;
      dataBlocks.push(blk);
      ecBlocks.push(rsComputeRemainder(blk, ecPerBlock));
    }

    const result = [];
    const maxDataLen = Math.max(g1Len, g2Len);
    for (let i = 0; i < maxDataLen; i++) {
      for (let b = 0; b < dataBlocks.length; b++) {
        if (i < dataBlocks[b].length) result.push(dataBlocks[b][i]);
      }
    }
    for (let i = 0; i < ecPerBlock; i++) {
      for (let b = 0; b < ecBlocks.length; b++) {
        result.push(ecBlocks[b][i]);
      }
    }
    return result;
  }

  function createMatrix(size) {
    const modules = Array.from({ length: size }, () => new Uint8Array(size));
    const isFunc = Array.from({ length: size }, () => new Uint8Array(size));
    return { size, modules, isFunc };
  }

  function setFunc(grid, r, c, val) {
    if (r < 0 || c < 0 || r >= grid.size || c >= grid.size) return;
    grid.modules[r][c] = val ? 1 : 0;
    grid.isFunc[r][c] = 1;
  }

  function drawFinder(grid, top, left) {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = top + dr;
        const c = left + dc;
        if (r < 0 || c < 0 || r >= grid.size || c >= grid.size) continue;
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const dist = Math.max(Math.abs(dr - 3), Math.abs(dc - 3));
        const dark = inOuter && (dist === 3 || dist <= 1);
        setFunc(grid, r, c, dark);
      }
    }
  }

  function drawAlignment(grid, centerR, centerC) {
    for (let dr = -2; dr <= 2; dr++) {
      for (let dc = -2; dc <= 2; dc++) {
        const dist = Math.max(Math.abs(dr), Math.abs(dc));
        setFunc(grid, centerR + dr, centerC + dc, dist !== 1);
      }
    }
  }

  function computeFormatBits(maskPattern) {
    // EC Level M = 00
    const data = (0 << 3) | maskPattern;
    let rem = data << 10;
    const gen = 0x537;
    for (let bit = 14; bit >= 10; bit--) {
      if ((rem >>> bit) & 1) rem ^= gen << (bit - 10);
    }
    return ((data << 10) | rem) ^ 0x5412;
  }

  function computeVersionBits(version) {
    let rem = version << 12;
    const gen = 0x1F25;
    for (let bit = 17; bit >= 12; bit--) {
      if ((rem >>> bit) & 1) rem ^= gen << (bit - 12);
    }
    return (version << 12) | rem;
  }

  function drawFunctionPatterns(grid, version) {
    const n = grid.size;
    drawFinder(grid, 0, 0);
    drawFinder(grid, 0, n - 7);
    drawFinder(grid, n - 7, 0);

    // Timing strips
    for (let i = 8; i < n - 8; i++) {
      const dark = i % 2 === 0;
      setFunc(grid, 6, i, dark);
      setFunc(grid, i, 6, dark);
    }

    // Alignment patterns
    const pos = ALIGN_POSITIONS[version] || [];
    for (let i = 0; i < pos.length; i++) {
      for (let j = 0; j < pos.length; j++) {
        const r = pos[i];
        const c = pos[j];
        const nearTopLeft = r <= 8 && c <= 8;
        const nearTopRight = r <= 8 && c >= n - 9;
        const nearBottomLeft = r >= n - 9 && c <= 8;
        if (!nearTopLeft && !nearTopRight && !nearBottomLeft) {
          drawAlignment(grid, r, c);
        }
      }
    }

    // Format info placeholders + Dark module
    for (let i = 0; i <= 8; i++) {
      if (i !== 6) {
        setFunc(grid, 8, i, 0);
        setFunc(grid, i, 8, 0);
      }
    }
    for (let i = 0; i < 8; i++) {
      setFunc(grid, 8, n - 1 - i, 0);
      if (i < 7) setFunc(grid, n - 1 - i, 8, 0);
    }
    setFunc(grid, n - 8, 8, 1);

    // Version info for >= 7
    if (version >= 7) {
      const vBits = computeVersionBits(version);
      for (let i = 0; i < 18; i++) {
        const bit = (vBits >>> i) & 1;
        const a = Math.floor(i / 3);
        const b = n - 11 + (i % 3);
        setFunc(grid, a, b, bit);
        setFunc(grid, b, a, bit);
      }
    }
  }

  function applyFormatInfo(grid, maskPattern) {
    const n = grid.size;
    const fmt = computeFormatBits(maskPattern);
    for (let i = 0; i <= 5; i++) setFunc(grid, 8, i, (fmt >>> i) & 1);
    setFunc(grid, 8, 7, (fmt >>> 6) & 1);
    setFunc(grid, 8, 8, (fmt >>> 7) & 1);
    setFunc(grid, 7, 8, (fmt >>> 8) & 1);
    for (let i = 9; i <= 14; i++) setFunc(grid, 14 - i, 8, (fmt >>> i) & 1);

    for (let i = 0; i <= 6; i++) setFunc(grid, n - 1 - i, 8, (fmt >>> i) & 1);
    for (let i = 7; i <= 14; i++) setFunc(grid, 8, n - 15 + i, (fmt >>> i) & 1);
    setFunc(grid, n - 8, 8, 1);
  }

  function placeDataCodewords(grid, allCodewords) {
    const n = grid.size;
    let bitIdx = 0;
    const totalBits = allCodewords.length * 8;
    let dir = -1;

    for (let rightCol = n - 1; rightCol >= 1; rightCol -= 2) {
      if (rightCol === 6) rightCol = 5;
      for (let step = 0; step < n; step++) {
        const r = dir === -1 ? (n - 1 - step) : step;
        for (let offset = 0; offset < 2; offset++) {
          const c = rightCol - offset;
          if (grid.isFunc[r][c]) continue;
          let bit = 0;
          if (bitIdx < totalBits) {
            bit = (allCodewords[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1;
            bitIdx++;
          }
          grid.modules[r][c] = bit;
        }
      }
      dir = -dir;
    }
  }

  function maskBit(mask, r, c) {
    switch (mask) {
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

  function applyMask(grid, mask) {
    const n = grid.size;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (!grid.isFunc[r][c] && maskBit(mask, r, c)) {
          grid.modules[r][c] ^= 1;
        }
      }
    }
  }

  function scorePenalty(grid) {
    const n = grid.size;
    const m = grid.modules;
    let penalty = 0;

    // Rule 1: Runs of >= 5 same-color modules
    for (let r = 0; r < n; r++) {
      let runLen = 1;
      for (let c = 1; c < n; c++) {
        if (m[r][c] === m[r][c - 1]) {
          runLen++;
          if (runLen === 5) penalty += 3;
          else if (runLen > 5) penalty += 1;
        } else {
          runLen = 1;
        }
      }
    }
    for (let c = 0; c < n; c++) {
      let runLen = 1;
      for (let r = 1; r < n; r++) {
        if (m[r][c] === m[r - 1][c]) {
          runLen++;
          if (runLen === 5) penalty += 3;
          else if (runLen > 5) penalty += 1;
        } else {
          runLen = 1;
        }
      }
    }

    // Rule 2: 2x2 blocks
    for (let r = 0; r < n - 1; r++) {
      for (let c = 0; c < n - 1; c++) {
        const v = m[r][c];
        if (m[r][c + 1] === v && m[r + 1][c] === v && m[r + 1][c + 1] === v) {
          penalty += 3;
        }
      }
    }

    // Rule 3: Finder-like 1:1:3:1:1 patterns
    function checkLine(getVal) {
      for (let i = 0; i <= n - 11; i++) {
        const p1 = getVal(i) === 1 && getVal(i + 1) === 0 && getVal(i + 2) === 1 && getVal(i + 3) === 1 &&
                   getVal(i + 4) === 1 && getVal(i + 5) === 0 && getVal(i + 6) === 1 &&
                   getVal(i + 7) === 0 && getVal(i + 8) === 0 && getVal(i + 9) === 0 && getVal(i + 10) === 0;
        const p2 = getVal(i) === 0 && getVal(i + 1) === 0 && getVal(i + 2) === 0 && getVal(i + 3) === 0 &&
                   getVal(i + 4) === 1 && getVal(i + 5) === 0 && getVal(i + 6) === 1 &&
                   getVal(i + 7) === 1 && getVal(i + 8) === 1 && getVal(i + 9) === 0 && getVal(i + 10) === 1;
        if (p1 || p2) penalty += 40;
      }
    }
    for (let r = 0; r < n; r++) checkLine(c => m[r][c]);
    for (let c = 0; c < n; c++) checkLine(r => m[r][c]);

    // Rule 4: Dark balance
    let dark = 0;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) dark += m[r][c];
    }
    const percent = (dark * 100) / (n * n);
    const k = Math.floor(Math.abs(percent - 50) / 5);
    penalty += k * 10;

    return penalty;
  }

  function generateMatrix(text) {
    const bytes = encodeUtf8(String(text || ''));
    const version = pickVersion(bytes.length);
    const size = version * 4 + 17;
    const dataCw = buildDataBytes(bytes, version);
    const allCw = interleaveBlocks(dataCw, version);

    let bestGrid = null;
    let bestScore = Infinity;

    for (let mask = 0; mask < 8; mask++) {
      const grid = createMatrix(size);
      drawFunctionPatterns(grid, version);
      placeDataCodewords(grid, allCw);
      applyMask(grid, mask);
      applyFormatInfo(grid, mask);
      const score = scorePenalty(grid);
      if (score < bestScore) {
        bestScore = score;
        bestGrid = grid;
      }
    }

    return {
      version,
      size: bestGrid.size,
      modules: bestGrid.modules
    };
  }

  function toSvg(text, sizePx = 220, fg = '#111827', bg = '#FFFFFF', quietModules = 3) {
    const qr = generateMatrix(text);
    const total = qr.size + quietModules * 2;
    let pathD = '';
    for (let r = 0; r < qr.size; r++) {
      for (let c = 0; c < qr.size; c++) {
        if (qr.modules[r][c]) {
          pathD += `M${c + quietModules},${r + quietModules}h1v1h-1z`;
        }
      }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${sizePx}" height="${sizePx}" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges" role="img" aria-label="QR Code"><rect width="${total}" height="${total}" fill="${bg}"/><path d="${pathD}" fill="${fg}"/></svg>`;
  }

  function drawToCanvas(canvas, text, sizePx = 220, fg = '#111827', bg = '#FFFFFF', quietModules = 3) {
    if (!canvas) return null;
    const qr = generateMatrix(text);
    const total = qr.size + quietModules * 2;
    const scale = Math.max(2, Math.floor(sizePx / total));
    const px = total * scale;
    canvas.width = px;
    canvas.height = px;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, px, px);
    ctx.fillStyle = fg;
    for (let r = 0; r < qr.size; r++) {
      for (let c = 0; c < qr.size; c++) {
        if (qr.modules[r][c]) {
          ctx.fillRect((c + quietModules) * scale, (r + quietModules) * scale, scale, scale);
        }
      }
    }
    return qr;
  }

  const api = {
    generateMatrix,
    toSvg,
    drawToCanvas
  };

  root.JalQrGenerator = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
