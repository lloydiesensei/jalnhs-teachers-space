/**
 * JalNHS Teachers' Space — Offline-Resilient Laptop <-> Phone Sync Engine
 * Supports:
 *   1. Local Wi-Fi LAN Direct Sync (via server.js /api/sync/*)
 *   2. Encrypted Cloud Sync Room (via CORS HTTPS ntfy.sh relay — works on Netlify/static hosting & across Wi-Fi/Mobile Data)
 *   3. Pure-JS SHA-256 + Keystream Encryption + HMAC (works on BOTH HTTP LAN IP and HTTPS origins)
 *   4. Smart 2-Way Data Merge (sections, learners, scores, attendance, lessonLogs, behaviorLogs, Yes-Assess exams & scans)
 */
(function (root) {
  'use strict';

  const PAIR_STORAGE_KEY = 'jalnhs_sync_pair_v1';
  const SHEET_SYNC_CONFIG_KEY = 'jalnhs_gsheet_sync_v1';
  const SHEET_PENDING_SYNC_KEY = 'jalnhs_gsheet_pending_v1';
  // Paste your deployed Google Apps Script Web App URL (/exec) below once ready,
  // so every teacher automatically connects to your Google Sheet with zero manual URL setup!
  const DEFAULT_GOOGLE_SHEET_API_URL = 'https://script.google.com/macros/s/AKfycbwXou7F5A5fxzQGCcIo0XiQ-LfcFKgvMNdv792BMpIYjs5BvWXQWHQv66OTV7LM8pq6gw/exec';
  const RELAY_BASE_URL = 'https://ntfy.sh';
  const CHUNK_CHAR_LIMIT = 2100;

  // ==================== PURE-JS SHA-256 & CRYPTO ====================
  const K256 = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ]);

  function toUtf8Bytes(str) {
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(str);
    const bin = unescape(encodeURIComponent(str));
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return arr;
  }

  function rotr(val, bits) {
    return (val >>> bits) | (val << (32 - bits));
  }

  function sha256Bytes(input) {
    const data = input instanceof Uint8Array ? input : toUtf8Bytes(String(input));
    const bitLen = data.length * 8;
    const paddedLen = Math.ceil((data.length + 9) / 64) * 64;
    const buf = new Uint8Array(paddedLen);
    buf.set(data);
    buf[data.length] = 0x80;
    const view = new DataView(buf.buffer);
    view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
    view.setUint32(paddedLen - 4, bitLen >>> 0, false);

    let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
    let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
    const w = new Uint32Array(64);

    for (let offset = 0; offset < paddedLen; offset += 64) {
      for (let i = 0; i < 16; i++) w[i] = view.getUint32(offset + i * 4, false);
      for (let i = 16; i < 64; i++) {
        const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }

      let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (let i = 0; i < 64; i++) {
        const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        const ch = (e & f) ^ ((~e) & g);
        const temp1 = (h + S1 + ch + K256[i] + w[i]) >>> 0;
        const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const temp2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e;
        e = (d + temp1) >>> 0;
        d = c; c = b; b = a;
        a = (temp1 + temp2) >>> 0;
      }

      h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
      h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
    }

    const out = new Uint8Array(32);
    const outView = new DataView(out.buffer);
    [h0, h1, h2, h3, h4, h5, h6, h7].forEach((val, idx) => outView.setUint32(idx * 4, val, false));
    return out;
  }

  function bytesToHex(bytes) {
    let s = '';
    for (let i = 0; i < bytes.length; i++) {
      s += bytes[i].toString(16).padStart(2, '0');
    }
    return s;
  }

  function hmacSha256(keyBytes, messageBytes) {
    const k = keyBytes.length > 64 ? sha256Bytes(keyBytes) : keyBytes;
    const oPad = new Uint8Array(64);
    const iPad = new Uint8Array(64);
    for (let i = 0; i < 64; i++) {
      const kb = i < k.length ? k[i] : 0;
      oPad[i] = 0x5c ^ kb;
      iPad[i] = 0x36 ^ kb;
    }
    const inner = new Uint8Array(64 + messageBytes.length);
    inner.set(iPad, 0);
    inner.set(messageBytes, 64);
    const innerHash = sha256Bytes(inner);

    const outer = new Uint8Array(64 + 32);
    outer.set(oPad, 0);
    outer.set(innerHash, 64);
    return sha256Bytes(outer);
  }

  function randomBytes(len) {
    const out = new Uint8Array(len);
    const cryptoObj = root.crypto || (typeof globalThis !== 'undefined' ? globalThis.crypto : null);
    if (cryptoObj && typeof cryptoObj.getRandomValues === 'function') {
      cryptoObj.getRandomValues(out);
    } else {
      for (let i = 0; i < len; i++) out[i] = Math.floor(Math.random() * 256);
    }
    return out;
  }

  function bytesToBase64(bytes) {
    if (typeof Buffer !== 'undefined' && typeof btoa === 'undefined') {
      return Buffer.from(bytes).toString('base64');
    }
    let binary = '';
    const step = 0x8000;
    for (let i = 0; i < bytes.length; i += step) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + step));
    }
    return btoa(binary);
  }

  function base64ToBytes(b64) {
    if (typeof Buffer !== 'undefined' && typeof atob === 'undefined') {
      return new Uint8Array(Buffer.from(b64, 'base64'));
    }
    const binary = atob(b64);
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
    return out;
  }

  function deriveKeys(secretString) {
    const encKey = sha256Bytes('jalnhs-enc-v1:' + secretString);
    const macKey = sha256Bytes('jalnhs-mac-v1:' + secretString);
    return { encKey, macKey };
  }

  function encryptBytes(plainBytes, secretString) {
    const { encKey, macKey } = deriveKeys(secretString);
    const nonce = randomBytes(12);
    const cipher = new Uint8Array(plainBytes.length);
    const blockInput = new Uint8Array(32 + 12 + 4);
    blockInput.set(encKey, 0);
    blockInput.set(nonce, 32);

    let counter = 0;
    for (let offset = 0; offset < plainBytes.length; offset += 32) {
      blockInput[44] = (counter >>> 24) & 0xff;
      blockInput[45] = (counter >>> 16) & 0xff;
      blockInput[46] = (counter >>> 8) & 0xff;
      blockInput[47] = counter & 0xff;
      const stream = sha256Bytes(blockInput);
      const end = Math.min(32, plainBytes.length - offset);
      for (let i = 0; i < end; i++) {
        cipher[offset + i] = plainBytes[offset + i] ^ stream[i];
      }
      counter++;
    }

    const macInput = new Uint8Array(nonce.length + cipher.length);
    macInput.set(nonce, 0);
    macInput.set(cipher, nonce.length);
    const mac = hmacSha256(macKey, macInput);

    return {
      iv: bytesToBase64(nonce),
      mac: bytesToHex(mac),
      payloadB64: bytesToBase64(cipher)
    };
  }

  function decryptBytes(ivB64, macHex, payloadB64, secretString) {
    const { encKey, macKey } = deriveKeys(secretString);
    const nonce = base64ToBytes(ivB64);
    const cipher = base64ToBytes(payloadB64);

    const macInput = new Uint8Array(nonce.length + cipher.length);
    macInput.set(nonce, 0);
    macInput.set(cipher, nonce.length);
    const expectedMac = bytesToHex(hmacSha256(macKey, macInput));
    if (expectedMac !== macHex) {
      throw new Error('Wrong Sync Code or corrupted sync package.');
    }

    const plain = new Uint8Array(cipher.length);
    const blockInput = new Uint8Array(32 + 12 + 4);
    blockInput.set(encKey, 0);
    blockInput.set(nonce, 32);

    let counter = 0;
    for (let offset = 0; offset < cipher.length; offset += 32) {
      blockInput[44] = (counter >>> 24) & 0xff;
      blockInput[45] = (counter >>> 16) & 0xff;
      blockInput[46] = (counter >>> 8) & 0xff;
      blockInput[47] = counter & 0xff;
      const stream = sha256Bytes(blockInput);
      const end = Math.min(32, cipher.length - offset);
      for (let i = 0; i < end; i++) {
        plain[offset + i] = cipher[offset + i] ^ stream[i];
      }
      counter++;
    }
    return plain;
  }

  function getSubtleCrypto() {
    const c = root.crypto || (typeof globalThis !== 'undefined' ? globalThis.crypto : null);
    return c && c.subtle ? c.subtle : null;
  }

  async function deriveAesGcmKeyWebCrypto(secretString, saltBytes, usages) {
    const subtle = getSubtleCrypto();
    const baseKey = await subtle.importKey(
      'raw',
      toUtf8Bytes(secretString),
      'PBKDF2',
      false,
      ['deriveKey']
    );
    return subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: saltBytes,
        iterations: 100000,
        hash: 'SHA-256'
      },
      baseKey,
      { name: 'AES-GCM', length: 256 },
      false,
      usages
    );
  }

  async function encryptPackageBytes(plainBytes, secretString) {
    const subtle = getSubtleCrypto();
    if (subtle) {
      const salt = randomBytes(16);
      const iv = randomBytes(12);
      const key = await deriveAesGcmKeyWebCrypto(secretString, salt, ['encrypt']);
      const cipherBuf = await subtle.encrypt({ name: 'AES-GCM', iv }, key, plainBytes);
      return {
        v: 2,
        salt: bytesToBase64(salt),
        iv: bytesToBase64(iv),
        payloadB64: bytesToBase64(new Uint8Array(cipherBuf))
      };
    }
    const legacy = encryptBytes(plainBytes, secretString);
    return {
      v: 1,
      iv: legacy.iv,
      mac: legacy.mac,
      payloadB64: legacy.payloadB64
    };
  }

  async function decryptPackageBytes(frame, joinedPayloadB64, secretString) {
    const b64 = joinedPayloadB64 || frame.p;
    if (frame.v === 2 && frame.salt) {
      const subtle = getSubtleCrypto();
      if (!subtle) {
        throw new Error('This encrypted package requires HTTPS / Web Crypto API to decrypt.');
      }
      const salt = base64ToBytes(frame.salt);
      const iv = base64ToBytes(frame.iv);
      const cipher = base64ToBytes(b64);
      const key = await deriveAesGcmKeyWebCrypto(secretString, salt, ['decrypt']);
      try {
        const plainBuf = await subtle.decrypt({ name: 'AES-GCM', iv }, key, cipher);
        return new Uint8Array(plainBuf);
      } catch (e) {
        throw new Error('Wrong Sync Code or corrupted sync package.');
      }
    }
    return decryptBytes(frame.iv, frame.mac, b64, secretString);
  }

  // ==================== ROOM CODE HELPERS ====================
  const CLOUD_CODE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

  function generateSixDigitCode() {
    const rnd = randomBytes(4);
    const num = ((rnd[0] << 24) | (rnd[1] << 16) | (rnd[2] << 8) | rnd[3]) >>> 0;
    return String(100000 + (num % 900000));
  }

  function formatCloudCode(raw) {
    const clean = normalizeCloudCode(raw);
    if (clean.length === 12) {
      return `${clean.slice(0, 4)}-${clean.slice(4, 8)}-${clean.slice(8, 12)}`;
    }
    return clean;
  }

  function generateCloudConnectCode() {
    const rnd = randomBytes(12);
    let raw = '';
    for (let i = 0; i < 12; i++) {
      raw += CLOUD_CODE_ALPHABET[rnd[i] % CLOUD_CODE_ALPHABET.length];
    }
    return formatCloudCode(raw);
  }

  function normalizeCode6(raw) {
    return String(raw || '').replace(/\D+/g, '').slice(0, 6);
  }

  function normalizeCloudCode(raw) {
    return String(raw || '').toUpperCase().replace(/[^A-Z0-9]+/g, '');
  }

  function deriveCloudRoomFromCode(codeOrToken) {
    const clean = normalizeCloudCode(codeOrToken);
    if (!clean || clean.length < 6) throw new Error('Valid Connect Code is required.');
    const topicHash = bytesToHex(sha256Bytes('JalNHS-Teachers-Space-Topic-v2:' + clean)).slice(0, 28);
    const secret = bytesToHex(sha256Bytes('JalNHS-Teachers-Space-Secret-v2:' + clean));
    return {
      code: formatCloudCode(clean),
      rawCode: clean,
      topic: 'jalnhs-s2-' + topicHash,
      secret
    };
  }

  function getSavedPair() {
    try {
      if (typeof localStorage === 'undefined') return null;
      const raw = localStorage.getItem(PAIR_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function savePair(pairObj) {
    try {
      if (typeof localStorage === 'undefined') return pairObj;
      const existing = getSavedPair() || {};
      const merged = Object.assign({}, existing, pairObj, {
        updatedAt: new Date().toISOString()
      });
      localStorage.setItem(PAIR_STORAGE_KEY, JSON.stringify(merged));
      return merged;
    } catch (e) {
      return pairObj;
    }
  }

  function clearSavedPair() {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(PAIR_STORAGE_KEY);
      }
    } catch (e) {}
  }

  // ==================== ZIP COMPRESSION & SUMMARY ====================
  function cloneCompactData(teacherData, includeScanImages = false) {
    const clone = JSON.parse(JSON.stringify(teacherData || {}));
    let strippedImagesCount = 0;

    if (!includeScanImages && Array.isArray(clone.exams)) {
      clone.exams.forEach(exam => {
        if (Array.isArray(exam.scans)) {
          exam.scans.forEach(scan => {
            if (scan && scan.annotatedDataUrl) {
              scan._imageOmittedInSync = true;
              delete scan.annotatedDataUrl;
              strippedImagesCount++;
            }
          });
        }
      });
    }
    return { compactData: clone, strippedImagesCount };
  }

  function summarizeTeacherData(data) {
    const sections = Array.isArray(data && data.sections) ? data.sections.length : 0;
    const learners = Array.isArray(data && data.sections)
      ? data.sections.reduce((sum, s) => sum + (Array.isArray(s.learners) ? s.learners.length : 0), 0)
      : 0;
    const classrooms = Array.isArray(data && data.classrooms) ? data.classrooms.length : 0;
    const exams = Array.isArray(data && data.exams) ? data.exams.length : 0;
    const lessonLogs = Array.isArray(data && data.classrooms)
      ? data.classrooms.reduce((sum, c) => sum + (Array.isArray(c.lessonLogs) ? c.lessonLogs.length : 0), 0)
      : 0;
    return {
      sections,
      learners,
      classrooms,
      exams,
      lessonLogs,
      lastUpdated: (data && data.lastUpdated) || null,
      teacherName: (data && data.teacherProfile && data.teacherProfile.name) || 'Teacher'
    };
  }

  function getJSZipConstructor() {
    if (root.JSZip) return root.JSZip;
    if (typeof require === 'function') {
      try { return require('jszip'); } catch (e) {}
    }
    throw new Error('JSZip library not available for sync compression.');
  }

  async function compressAndEncrypt(teacherData, secretString, options = {}) {
    const includeImages = !!options.includeImages;
    const { compactData, strippedImagesCount } = cloneCompactData(teacherData, includeImages);
    const summary = summarizeTeacherData(teacherData);
    const envelope = {
      from: options.deviceName || 'Device',
      ts: new Date().toISOString(),
      summary,
      data: compactData
    };
    const jsonStr = JSON.stringify(envelope);
    const ZipCtor = getJSZipConstructor();
    const zip = new ZipCtor();
    zip.file('teacher_db.json', jsonStr);
    const zippedBytes = await zip.generateAsync({
      type: 'uint8array',
      compression: 'DEFLATE',
      compressionOptions: { level: 9 }
    });
    const encrypted = await encryptPackageBytes(zippedBytes, secretString);
    return {
      encrypted,
      rawBytes: jsonStr.length,
      compressedBytes: zippedBytes.length,
      strippedImagesCount,
      summary
    };
  }

  async function decryptAndDecompress(frameOrIv, mac, payloadB64, secretString) {
    const frame =
      frameOrIv && typeof frameOrIv === 'object'
        ? frameOrIv
        : { v: 1, iv: frameOrIv, mac, p: payloadB64 };
    const plainBytes = await decryptPackageBytes(frame, payloadB64, secretString);
    const ZipCtor = getJSZipConstructor();
    const zip = await ZipCtor.loadAsync(plainBytes);
    const file = zip.file('teacher_db.json');
    if (!file) throw new Error('Sync package missing teacher database.');
    const jsonStr = await file.async('string');
    const parsed = JSON.parse(jsonStr);
    if (parsed && typeof parsed === 'object' && parsed.data && typeof parsed.data === 'object') {
      return {
        data: parsed.data,
        from: parsed.from || 'Other Device',
        ts: parsed.ts || null,
        summary: parsed.summary || summarizeTeacherData(parsed.data)
      };
    }
    return {
      data: parsed,
      from: 'Other Device',
      ts: (parsed && parsed.lastUpdated) || null,
      summary: summarizeTeacherData(parsed)
    };
  }

  // ==================== CLOUD SYNC ROOM (NTFY.SH) ====================
  function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async function publishRelayMessage(topic, messageObj) {
    const maxAttempts = 3;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const res = await fetch(RELAY_BASE_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic,
          title: 'Sync Frame',
          message: JSON.stringify(messageObj)
        })
      });
      if (res.ok) {
        return res.json().catch(() => ({ ok: true }));
      }
      if ((res.status === 429 || res.status >= 500) && attempt < maxAttempts - 1) {
        await delay(650 * Math.pow(2, attempt));
        continue;
      }
      throw new Error(`Cloud relay error (HTTP ${res.status}). Try again in a moment.`);
    }
  }

  async function pushToCloudRoom(codeOrToken, teacherData, options = {}) {
    const { topic, secret, code } = deriveCloudRoomFromCode(codeOrToken);
    const packed = await compressAndEncrypt(teacherData, secret, options);
    const syncId = 'sync_' + Date.now().toString(36) + '_' + bytesToHex(randomBytes(2));
    const b64 = packed.encrypted.payloadB64;

    if (b64.length <= CHUNK_CHAR_LIMIT) {
      await publishRelayMessage(topic, {
        v: packed.encrypted.v,
        t: 'single',
        s: syncId,
        salt: packed.encrypted.salt,
        iv: packed.encrypted.iv,
        mac: packed.encrypted.mac,
        p: b64
      });
    } else {
      const totalChunks = Math.ceil(b64.length / CHUNK_CHAR_LIMIT);
      for (let i = 0; i < totalChunks; i++) {
        const slice = b64.slice(i * CHUNK_CHAR_LIMIT, (i + 1) * CHUNK_CHAR_LIMIT);
        await publishRelayMessage(topic, {
          v: packed.encrypted.v,
          t: 'chunk',
          s: syncId,
          i,
          n: totalChunks,
          d: slice
        });
        if (i < totalChunks - 1) await delay(280);
      }
      await publishRelayMessage(topic, {
        v: packed.encrypted.v,
        t: 'manifest',
        s: syncId,
        n: totalChunks,
        salt: packed.encrypted.salt,
        iv: packed.encrypted.iv,
        mac: packed.encrypted.mac
      });
    }

    return {
      ok: true,
      mode: 'cloud',
      code,
      syncId,
      ts: new Date().toISOString(),
      compressedKB: Math.max(1, Math.round(packed.compressedBytes / 1024)),
      strippedImagesCount: packed.strippedImagesCount,
      summary: packed.summary
    };
  }

  async function pullFromCloudRoom(codeOrToken) {
    const { topic, secret, code } = deriveCloudRoomFromCode(codeOrToken);
    const url = `${RELAY_BASE_URL}/${encodeURIComponent(topic)}/json?poll=1&since=all`;

    for (let attempt = 0; attempt < 3; attempt++) {
      if (attempt > 0) await delay(450);

      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) {
        throw new Error(`Unable to reach Cloud Sync (HTTP ${res.status}).`);
      }
      const text = await res.text();
      const lines = text.split('\n').map(l => l.trim()).filter(Boolean);

      const singles = [];
      const manifests = [];
      const chunksBySync = {};

      for (const line of lines) {
        let evt;
        try { evt = JSON.parse(line); } catch (e) { continue; }
        if (!evt || evt.event !== 'message' || typeof evt.message !== 'string') continue;
        let frame;
        try { frame = JSON.parse(evt.message); } catch (e) { continue; }
        if (!frame || (frame.v !== 1 && frame.v !== 2) || !frame.s) continue;

        if (frame.t === 'single') {
          singles.push({ frame, time: evt.time || 0 });
        } else if (frame.t === 'manifest') {
          manifests.push({ frame, time: evt.time || 0 });
        } else if (frame.t === 'chunk') {
          if (!chunksBySync[frame.s]) chunksBySync[frame.s] = [];
          chunksBySync[frame.s][frame.i] = frame.d;
        }
      }

      const candidates = [];
      singles.forEach(item => candidates.push({ kind: 'single', time: item.time, frame: item.frame }));
      manifests.forEach(item => candidates.push({ kind: 'manifest', time: item.time, frame: item.frame }));
      candidates.sort((a, b) => b.time - a.time);

      for (const cand of candidates) {
        const f = cand.frame;
        if (cand.kind === 'single') {
          const unpacked = await decryptAndDecompress(f, f.mac, f.p, secret);
          return {
            ok: true,
            mode: 'cloud',
            code,
            syncId: f.s,
            ts: f.ts || unpacked.ts,
            from: f.from || unpacked.from || 'Other Device',
            summary: f.summary || unpacked.summary,
            data: unpacked.data
          };
        }
        if (cand.kind === 'manifest') {
          const arr = chunksBySync[f.s] || [];
          let complete = arr.length === f.n;
          if (complete) {
            for (let i = 0; i < f.n; i++) {
              if (typeof arr[i] !== 'string') { complete = false; break; }
            }
          }
          if (complete) {
            const joined = arr.join('');
            const unpacked = await decryptAndDecompress(f, f.mac, joined, secret);
            return {
              ok: true,
              mode: 'cloud',
              code,
              syncId: f.s,
              ts: f.ts || unpacked.ts,
              from: f.from || unpacked.from || 'Other Device',
              summary: f.summary || unpacked.summary,
              data: unpacked.data
            };
          }
        }
      }
    }

    throw new Error('No synced snapshot found for this Connect Code yet. Tap "Send Progress Now" on the other device first.');
  }

  // ==================== LOCAL WI-FI LAN SYNC HELPERS ====================
  function resolveLanBase(baseUrl) {
    if (baseUrl) return String(baseUrl).replace(/\/+$/, '');
    if (typeof window !== 'undefined' && window.location && window.location.origin) {
      return window.location.origin;
    }
    return '';
  }

  async function fetchLanInfo(baseUrl) {
    const base = resolveLanBase(baseUrl);
    const res = await fetch(`${base}/api/sync/info`, { cache: 'no-store' });
    if (!res.ok) throw new Error('Local Wi-Fi server not reachable on this origin.');
    return res.json();
  }

  async function verifyLanPairCode(baseUrl, code) {
    const base = resolveLanBase(baseUrl);
    const res = await fetch(`${base}/api/sync/pair`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: normalizeCode6(code) })
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.ok) {
      throw new Error(json.error || 'Could not pair with laptop.');
    }
    return json;
  }

  async function rotateLanPairCode(baseUrl) {
    const base = resolveLanBase(baseUrl);
    const res = await fetch(`${base}/api/sync/pair`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rotate: true })
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.ok) {
      throw new Error(json.error || 'Unable to generate new Wi-Fi code.');
    }
    return json;
  }

  async function pullFromLan(baseUrl, pairCode) {
    const base = resolveLanBase(baseUrl);
    const headers = {};
    if (pairCode) headers['X-Pair-Code'] = normalizeCode6(pairCode);
    const res = await fetch(`${base}/api/sync/pull`, { cache: 'no-store', headers });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.ok) {
      throw new Error(json.error || 'No synced data on laptop server yet.');
    }
    return {
      ok: true,
      mode: 'lan',
      ts: json.lastUpdated || (json.data && json.data.lastUpdated) || new Date().toISOString(),
      from: 'Laptop (Wi-Fi)',
      summary: summarizeTeacherData(json.data),
      data: json.data
    };
  }

  async function pushToLan(baseUrl, teacherData, pairCode) {
    const base = resolveLanBase(baseUrl);
    const headers = { 'Content-Type': 'application/json' };
    if (pairCode) headers['X-Pair-Code'] = normalizeCode6(pairCode);
    const res = await fetch(`${base}/api/sync/push`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ data: teacherData })
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.ok) {
      throw new Error(json.error || 'Failed to push data to laptop.');
    }
    return json;
  }

  // ==================== SMART 2-WAY DATA MERGE ====================
  function parseTimestampMs(ts) {
    if (!ts) return 0;
    const ms = Date.parse(ts);
    return Number.isFinite(ms) ? ms : 0;
  }

  const TOMBSTONE_MAX_AGE_MS = 180 * 24 * 60 * 60 * 1000; // Prune tombstones older than 180 days

  function mergeDeletedIds(localDel, incDel) {
    const out = {};
    const cutoff = Date.now() - TOMBSTONE_MAX_AGE_MS;
    const cats = new Set([
      ...Object.keys(localDel && typeof localDel === 'object' ? localDel : {}),
      ...Object.keys(incDel && typeof incDel === 'object' ? incDel : {})
    ]);
    cats.forEach(cat => {
      const a = (localDel && localDel[cat] && typeof localDel[cat] === 'object') ? localDel[cat] : {};
      const b = (incDel && incDel[cat] && typeof incDel[cat] === 'object') ? incDel[cat] : {};
      const mergedCat = {};
      const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
      keys.forEach(id => {
        const ta = parseTimestampMs(a[id]);
        const tb = parseTimestampMs(b[id]);
        const newestMs = Math.max(ta, tb);
        if (newestMs > 0 && newestMs < cutoff) return;
        mergedCat[id] = tb >= ta ? (b[id] || a[id]) : (a[id] || b[id]);
      });
      if (Object.keys(mergedCat).length) out[cat] = mergedCat;
    });
    return out;
  }

  function mergeArrayById(localArr, incomingArr, customItemMerge, deletedMap) {
    const del = (deletedMap && typeof deletedMap === 'object') ? deletedMap : null;
    const isDeleted = id => !!(del && Object.prototype.hasOwnProperty.call(del, String(id)));
    const map = new Map();
    (Array.isArray(localArr) ? localArr : []).forEach(item => {
      if (item && item.id != null && !isDeleted(item.id)) {
        map.set(String(item.id), JSON.parse(JSON.stringify(item)));
      }
    });
    (Array.isArray(incomingArr) ? incomingArr : []).forEach(inc => {
      if (!inc || inc.id == null || isDeleted(inc.id)) return;
      const key = String(inc.id);
      if (!map.has(key)) {
        map.set(key, JSON.parse(JSON.stringify(inc)));
      } else if (typeof customItemMerge === 'function') {
        map.set(key, customItemMerge(map.get(key), inc));
      } else {
        const cur = map.get(key);
        const curTime = parseTimestampMs(cur.updatedAt || cur.createdAt);
        const incTime = parseTimestampMs(inc.updatedAt || inc.createdAt);
        map.set(key, incTime >= curTime ? Object.assign({}, cur, inc) : Object.assign({}, inc, cur));
      }
    });
    return Array.from(map.values());
  }

  function mergeSectionRecord(localSec, incSec, incomingIsNewer, deletedIds) {
    const base = incomingIsNewer
      ? Object.assign({}, localSec, incSec)
      : Object.assign({}, incSec, localSec);

    base.learners = mergeArrayById(localSec.learners, incSec.learners, (curL, incL) => {
      const mergedL = incomingIsNewer
        ? Object.assign({}, curL, incL)
        : Object.assign({}, incL, curL);
      const curScores = (curL && curL.scores && typeof curL.scores === 'object') ? curL.scores : {};
      const incScores = (incL && incL.scores && typeof incL.scores === 'object') ? incL.scores : {};
      const scoreKeys = new Set([...Object.keys(curScores), ...Object.keys(incScores)]);
      const mergedScores = {};
      scoreKeys.forEach(k => {
        const cv = curScores[k];
        const iv = incScores[k];
        const hasCur = cv !== undefined && cv !== null && cv !== '';
        const hasInc = iv !== undefined && iv !== null && iv !== '';
        if (hasCur && hasInc) mergedScores[k] = incomingIsNewer ? iv : cv;
        else mergedScores[k] = hasInc ? iv : cv;
      });
      mergedL.scores = mergedScores;
      if (!mergedL.photo && (curL.photo || incL.photo)) {
        mergedL.photo = curL.photo || incL.photo;
      }
      return mergedL;
    }, deletedIds && deletedIds.learners);

    if (localSec.sf2Attendance || incSec.sf2Attendance) {
      const attLocal = localSec.sf2Attendance || {};
      const attInc = incSec.sf2Attendance || {};
      base.sf2Attendance = incomingIsNewer
        ? Object.assign({}, attLocal, attInc)
        : Object.assign({}, attInc, attLocal);
    }

    if (localSec.externalSubjects || incSec.externalSubjects) {
      base.externalSubjects = mergeArrayById(localSec.externalSubjects, incSec.externalSubjects, (curExt, incExt) => {
        const curT = parseTimestampMs(curExt.updatedAt || curExt.createdAt);
        const incT = parseTimestampMs(incExt.updatedAt || incExt.createdAt);
        const primary = (incT > curT || (incT === curT && incomingIsNewer)) ? incExt : curExt;
        const secondary = primary === incExt ? curExt : incExt;
        const mergedExt = Object.assign({}, secondary, primary);
        const mergedGrades = Object.assign({}, secondary.grades || {});
        Object.entries(primary.grades || {}).forEach(([lid, pRec]) => {
          mergedGrades[lid] = Object.assign({}, mergedGrades[lid] || {}, pRec || {});
        });
        mergedExt.grades = mergedGrades;
        return mergedExt;
      }, deletedIds && deletedIds.externalSubjects);
    }

    if (localSec.coreValues || incSec.coreValues) {
      base.coreValues = incomingIsNewer
        ? Object.assign({}, localSec.coreValues || {}, incSec.coreValues || {})
        : Object.assign({}, incSec.coreValues || {}, localSec.coreValues || {});
    }

    if (localSec.certificateConfig || incSec.certificateConfig) {
      base.certificateConfig = incomingIsNewer
        ? Object.assign({}, localSec.certificateConfig || {}, incSec.certificateConfig || {})
        : Object.assign({}, incSec.certificateConfig || {}, localSec.certificateConfig || {});
    }

    return base;
  }

  function mergeExamRecord(localExam, incExam, incomingIsNewer, deletedIds) {
    const locT = parseTimestampMs(localExam.updatedAt || localExam.createdAt);
    const incT = parseTimestampMs(incExam.updatedAt || incExam.createdAt);
    const pickInc = (incT > locT) || (incT === locT && incomingIsNewer);
    const base = pickInc
      ? Object.assign({}, localExam, incExam)
      : Object.assign({}, incExam, localExam);
    base.answerKey = pickInc
      ? Object.assign({}, localExam.answerKey || {}, incExam.answerKey || {})
      : Object.assign({}, incExam.answerKey || {}, localExam.answerKey || {});

    base.scans = mergeArrayById(localExam.scans, incExam.scans, (curScan, incScan) => {
      const curT = parseTimestampMs(curScan.scannedAt || curScan.updatedAt);
      const incT = parseTimestampMs(incScan.scannedAt || incScan.updatedAt);
      const primary = (incT > curT || (incT === curT && incomingIsNewer)) ? incScan : curScan;
      const secondary = primary === incScan ? curScan : incScan;
      const merged = Object.assign({}, secondary, primary);
      if (!merged.annotatedDataUrl && secondary.annotatedDataUrl) {
        merged.annotatedDataUrl = secondary.annotatedDataUrl;
        delete merged._imageOmittedInSync;
      }
      return merged;
    }, deletedIds && deletedIds.scans);
    if (localExam.tosCompetencies || incExam.tosCompetencies) {
      base.tosCompetencies = mergeArrayById(localExam.tosCompetencies, incExam.tosCompetencies, null, deletedIds && deletedIds.tosCompetencies);
    }
    if (localExam.questionBank || incExam.questionBank) {
      base.questionBank = mergeArrayById(localExam.questionBank, incExam.questionBank, null, deletedIds && deletedIds.questionBank);
    }
    return base;
  }

  function mergeClassroomRecord(localRoom, incRoom, incomingIsNewer, deletedIds) {
    const base = incomingIsNewer
      ? Object.assign({}, localRoom, incRoom)
      : Object.assign({}, incRoom, localRoom);
    base.lessonLogs = mergeArrayById(localRoom.lessonLogs, incRoom.lessonLogs, (curLog, incLog) => {
      const curT = parseTimestampMs(curLog.updatedAt || curLog.createdAt);
      const incT = parseTimestampMs(incLog.updatedAt || incLog.createdAt);
      return (incT > curT || (incT === curT && incomingIsNewer))
        ? Object.assign({}, curLog, incLog)
        : Object.assign({}, incLog, curLog);
    }, deletedIds && deletedIds.lessonLogs);
    if (localRoom.rubrics || incRoom.rubrics) {
      base.rubrics = incomingIsNewer
        ? Object.assign({}, localRoom.rubrics || {}, incRoom.rubrics || {})
        : Object.assign({}, incRoom.rubrics || {}, localRoom.rubrics || {});
    }
    return base;
  }

  function mergeTeacherData(localData, incomingData) {
    const local = localData ? JSON.parse(JSON.stringify(localData)) : {};
    const inc = incomingData ? JSON.parse(JSON.stringify(incomingData)) : {};
    const localTime = parseTimestampMs(local.lastUpdated);
    const incTime = parseTimestampMs(inc.lastUpdated);
    const incomingIsNewer = incTime >= localTime;

    const deletedIds = mergeDeletedIds(local.deletedIds, inc.deletedIds);
    const deletedSecMap = deletedIds.sections || {};

    const merged = incomingIsNewer
      ? Object.assign({}, local, inc)
      : Object.assign({}, inc, local);

    merged.deletedIds = deletedIds;

    merged.teacherProfile = incomingIsNewer
      ? Object.assign({}, local.teacherProfile || {}, inc.teacherProfile || {})
      : Object.assign({}, inc.teacherProfile || {}, local.teacherProfile || {});

    merged.sections = mergeArrayById(local.sections, inc.sections, (l, i) => mergeSectionRecord(l, i, incomingIsNewer, deletedIds), deletedIds.sections);
    // Filter out any learners inside surviving sections that were tombstoned on one side only
    if (deletedIds.learners) {
      merged.sections.forEach(s => {
        if (Array.isArray(s.learners)) {
          s.learners = s.learners.filter(l => l && !Object.prototype.hasOwnProperty.call(deletedIds.learners, String(l.id)));
        }
      });
    }
    merged.classrooms = mergeArrayById(local.classrooms, inc.classrooms, (l, i) => mergeClassroomRecord(l, i, incomingIsNewer, deletedIds), deletedIds.classrooms)
      .filter(c => c && !Object.prototype.hasOwnProperty.call(deletedSecMap, String(c.sectionId || '')));
    merged.behaviorLogs = mergeArrayById(local.behaviorLogs, inc.behaviorLogs, null, deletedIds.behaviorLogs)
      .filter(b => b && !Object.prototype.hasOwnProperty.call(deletedSecMap, String(b.sectionId || '')));
    merged.exams = mergeArrayById(local.exams, inc.exams, (l, i) => mergeExamRecord(l, i, incomingIsNewer, deletedIds), deletedIds.exams);
    if (deletedIds.scans) {
      merged.exams.forEach(ex => {
        if (Array.isArray(ex.scans)) {
          ex.scans = ex.scans.filter(sc => sc && !Object.prototype.hasOwnProperty.call(deletedIds.scans, String(sc.id)));
        }
      });
    }
    if (local.weeklySchedule || inc.weeklySchedule) {
      merged.weeklySchedule = mergeArrayById(local.weeklySchedule, inc.weeklySchedule, null, deletedIds.weeklySchedule);
    }
    if (local.interventions || inc.interventions) {
      merged.interventions = mergeArrayById(local.interventions, inc.interventions, null, deletedIds.interventions);
    }
    if (local.wheelOfFortuneLists || inc.wheelOfFortuneLists) {
      merged.wheelOfFortuneLists = mergeArrayById(local.wheelOfFortuneLists, inc.wheelOfFortuneLists, null, deletedIds.wheelOfFortuneLists);
    }
    if (local.smeaReports || inc.smeaReports) {
      merged.smeaReports = incomingIsNewer
        ? Object.assign({}, local.smeaReports || {}, inc.smeaReports || {})
        : Object.assign({}, inc.smeaReports || {}, local.smeaReports || {});
    }

    // Merge attendance map by section_date keys (excluding deleted sections)
    const mergedAtt = Object.assign({}, local.attendance || {});
    Object.entries(inc.attendance || {}).forEach(([k, val]) => {
      if (!mergedAtt[k]) {
        mergedAtt[k] = val;
      } else if (typeof val === 'object' && typeof mergedAtt[k] === 'object') {
        mergedAtt[k] = incomingIsNewer
          ? Object.assign({}, mergedAtt[k], val)
          : Object.assign({}, val, mergedAtt[k]);
      } else if (incomingIsNewer) {
        mergedAtt[k] = val;
      }
    });
    Object.keys(deletedSecMap).forEach(secId => {
      delete mergedAtt[secId];
      Object.keys(mergedAtt).forEach(k => {
        if (k.startsWith(secId + '_')) delete mergedAtt[k];
      });
    });
    merged.attendance = mergedAtt;

    // Merge seatPlans (excluding deleted sections)
    const mergedSeats = Object.assign({}, local.seatPlans || {});
    Object.entries(inc.seatPlans || {}).forEach(([k, val]) => {
      if (!mergedSeats[k] || incomingIsNewer) mergedSeats[k] = val;
    });
    Object.keys(deletedSecMap).forEach(secId => { delete mergedSeats[secId]; });
    merged.seatPlans = mergedSeats;

    // Union dismissedAutoNotes
    const disSet = new Set([
      ...(Array.isArray(local.dismissedAutoNotes) ? local.dismissedAutoNotes : []),
      ...(Array.isArray(inc.dismissedAutoNotes) ? inc.dismissedAutoNotes : [])
    ]);
    merged.dismissedAutoNotes = Array.from(disSet);

    merged.lastUpdated = new Date().toISOString();
    return merged;
  }

  // ==================== GOOGLE SHEETS DATABASE SYNC ENGINE ====================
  let _memSheetConfig = null;
  let _memSheetPending = false;

  function isGoogleAppsScriptRuntime() {
    return typeof window !== 'undefined' && !!(window.google && window.google.script && window.google.script.run);
  }

  function getDefaultGoogleSheetApiUrl() {
    if (typeof window !== 'undefined' && typeof window.__JAL_GAS_EXEC_URL__ === 'string' && window.__JAL_GAS_EXEC_URL__.trim()) {
      return window.__JAL_GAS_EXEC_URL__.trim();
    }
    return String(DEFAULT_GOOGLE_SHEET_API_URL || '').trim();
  }

  function normalizeTeacherAccessCode(raw) {
    return String(raw || '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9._-]/g, '');
  }

  function getSheetSyncConfig() {
    let saved = _memSheetConfig ? Object.assign({}, _memSheetConfig) : {};
    try {
      const raw = localStorage.getItem(SHEET_SYNC_CONFIG_KEY);
      if (raw) saved = Object.assign(saved, JSON.parse(raw) || {});
    } catch (_) {}
    const nativeGas = isGoogleAppsScriptRuntime();
    const defaultUrl = getDefaultGoogleSheetApiUrl();
    const rawSavedUrl = String(saved.apiUrl || '').trim();
    const execUrl = /^https:\/\/script\.google\.com\/macros\/s\/.+\/exec/i.test(rawSavedUrl)
      ? rawSavedUrl
      : (/^https:\/\/script\.google\.com\/macros\/s\/.+\/exec/i.test(defaultUrl) ? defaultUrl : '');
    const apiUrl = execUrl || (nativeGas ? 'gas://native' : rawSavedUrl || defaultUrl);
    const defaultCode = (typeof window !== 'undefined' && typeof window.__JAL_PREFILL_TEACHER_CODE__ === 'string')
      ? window.__JAL_PREFILL_TEACHER_CODE__
      : '';
    return {
      apiUrl,
      execUrl,
      isNativeGas: nativeGas,
      code: normalizeTeacherAccessCode(saved.code || defaultCode || ''),
      sessionToken: String(saved.sessionToken || '').trim(),
      teacherName: String(saved.teacherName || ''),
      school: String(saved.school || ''),
      lastSyncedAt: String(saved.lastSyncedAt || ''),
      pendingSync: (() => {
        try { return localStorage.getItem(SHEET_PENDING_SYNC_KEY) === '1' || _memSheetPending; } catch (_) { return _memSheetPending; }
      })()
    };
  }

  function saveSheetSyncConfig(patch) {
    const cur = getSheetSyncConfig();
    const next = Object.assign({}, cur, patch || {});
    const candidateUrl = String(next.apiUrl || getDefaultGoogleSheetApiUrl() || '').trim();
    next.apiUrl = candidateUrl || (isGoogleAppsScriptRuntime() ? 'gas://native' : '');
    next.code = normalizeTeacherAccessCode(next.code || '');
    next.sessionToken = String(next.sessionToken || '').trim();
    delete next.pendingSync;
    delete next.isNativeGas;
    delete next.execUrl;
    _memSheetConfig = Object.assign({}, next);
    try {
      localStorage.setItem(SHEET_SYNC_CONFIG_KEY, JSON.stringify(next));
    } catch (_) {}
    return getSheetSyncConfig();
  }

  function setSheetPendingSync(isPending) {
    _memSheetPending = !!isPending;
    try {
      if (isPending) localStorage.setItem(SHEET_PENDING_SYNC_KEY, '1');
      else localStorage.removeItem(SHEET_PENDING_SYNC_KEY);
    } catch (_) {}
  }

  function clearSheetTeacherCode() {
    const cur = getSheetSyncConfig();
    const cleared = {
      apiUrl: cur.execUrl || getDefaultGoogleSheetApiUrl() || (isGoogleAppsScriptRuntime() ? 'gas://native' : ''),
      code: '',
      sessionToken: '',
      teacherName: '',
      school: '',
      lastSyncedAt: ''
    };
    _memSheetConfig = Object.assign({}, cleared);
    _memSheetPending = false;
    try {
      localStorage.setItem(SHEET_SYNC_CONFIG_KEY, JSON.stringify(cleared));
      localStorage.removeItem(SHEET_PENDING_SYNC_KEY);
    } catch (_) {}
  }

  function callNativeAppsScript(methodName, arg, timeoutMs = 20000) {
    return new Promise((resolve, reject) => {
      if (!isGoogleAppsScriptRuntime()) {
        reject(new Error('Google Apps Script runtime not available.'));
        return;
      }
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        reject(new Error('Google Sheet connection timed out. Changes are saved offline and will auto-sync when connection improves.'));
      }, timeoutMs);
      try {
        window.google.script.run
          .withSuccessHandler(res => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            resolve(res);
          })
          .withFailureHandler(err => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            reject(new Error((err && err.message) ? err.message : String(err || 'Google Sheet call failed.')));
          })[methodName](arg);
      } catch (err) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        reject(err);
      }
    });
  }

  async function postToGoogleSheetOnce(apiUrl, payload, timeoutMs = 18000) {
    // 1. Native Google Apps Script bridge (zero CORS, zero manual URL setup inside Google Sites / Apps Script!)
    if (isGoogleAppsScriptRuntime()) {
      const raw = await callNativeAppsScript('handleApiRequest', JSON.stringify(payload), timeoutMs);
      const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
      if (!parsed || !parsed.ok) {
        const e = new Error((parsed && parsed.error) || 'Google Sheet sync failed.');
        if (parsed && parsed.errorCode) e.errorCode = parsed.errorCode;
        throw e;
      }
      return parsed;
    }

    // 2. Direct HTTPS POST to Apps Script Web App (/exec) — used by GitHub Pages PWA & Downloaded Offline App!
    const targetUrl = String(apiUrl || getDefaultGoogleSheetApiUrl() || '').trim();
    if (!targetUrl || !/^https:\/\/script\.google\.com\/macros\/s\/.+\/exec/i.test(targetUrl)) {
      throw new Error('Please enter a valid Google Apps Script Web App URL (https://script.google.com/macros/s/.../exec).');
    }
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
    try {
      // Use text/plain to bypass CORS preflight on Google Apps Script Web Apps (works on GitHub Pages, file:// & mobile!)
      const res = await fetch(targetUrl, {
        method: 'POST',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload),
        signal: ctrl ? ctrl.signal : undefined
      });
      if (timer) clearTimeout(timer);
      if (res.status === 429 || res.status === 503 || res.status === 502) {
        const busyErr = new Error('Server is briefly busy, retrying...');
        busyErr.errorCode = 'SERVER_BUSY';
        throw busyErr;
      }
      const text = await res.text();
      let parsed = null;
      try {
        parsed = JSON.parse(text);
      } catch (_) {
        const parseErr = new Error('Google Sheet returned non-JSON response. Make sure Apps Script is deployed with "Who has access: Anyone".');
        if (res.status >= 500) parseErr.errorCode = 'SERVER_BUSY';
        throw parseErr;
      }
      if (!parsed || !parsed.ok) {
        const e = new Error((parsed && parsed.error) || 'Google Sheet sync failed.');
        if (parsed && parsed.errorCode) e.errorCode = parsed.errorCode;
        throw e;
      }
      return parsed;
    } catch (err) {
      if (timer) clearTimeout(timer);
      if (err && err.name === 'AbortError') {
        const toErr = new Error('Google Sheet connection timed out. Changes are saved offline and will auto-sync when connection improves.');
        toErr.errorCode = 'TIMEOUT';
        throw toErr;
      }
      throw err;
    }
  }

  async function postToGoogleSheet(apiUrl, payload, timeoutMs = 18000) {
    const maxAttempts = (payload && payload.action === 'ping') ? 1 : 3;
    let lastErr = null;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await postToGoogleSheetOnce(apiUrl, payload, timeoutMs);
      } catch (err) {
        lastErr = err;
        const code = err && err.errorCode;
        // Never retry invalid credentials / revoked sessions — fail immediately
        if (code === 'SESSION_INVALID' || code === 'INVALID_LOGIN' || code === 'INVALID_ADMIN' || code === 'ACCOUNT_DISABLED' || code === 'ADMIN_INVALID') {
          throw err;
        }
        const retryable = code === 'SERVER_BUSY' || code === 'TIMEOUT' || (err && /busy|failed to fetch|network/i.test(String(err.message || '')));
        if (!retryable || attempt >= maxAttempts || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
          throw err;
        }
        // Exponential backoff + random jitter so 30+ simultaneous teachers smoothly stagger!
        const delayMs = attempt * 650 + Math.floor(Math.random() * 750);
        await new Promise(r => setTimeout(r, delayMs));
      }
    }
    throw lastErr;
  }

  async function gsGetOfflineAppHtml(teacherCode = '') {
    if (!isGoogleAppsScriptRuntime()) return null;
    const res = await callNativeAppsScript('getOfflineAppHtml', normalizeTeacherAccessCode(teacherCode || ''), 30000);
    return typeof res === 'string' ? res : (res && res.html ? res.html : null);
  }

  function resolveSessionToken(overrideToken) {
    return String(overrideToken || getSheetSyncConfig().sessionToken || '').trim();
  }

  async function gsPing(apiUrl) {
    return postToGoogleSheet(apiUrl, { action: 'ping' }, 10000);
  }

  async function gsAuth(apiUrl, code, passcode = '') {
    const norm = normalizeTeacherAccessCode(code);
    return postToGoogleSheet(apiUrl, {
      action: 'auth',
      username: norm,
      code: norm,
      passcode: String(passcode || '').trim()
    });
  }

  async function gsLogout(apiUrl, code, sessionToken) {
    const norm = normalizeTeacherAccessCode(code);
    return postToGoogleSheet(apiUrl, {
      action: 'logout',
      username: norm,
      code: norm,
      sessionToken: resolveSessionToken(sessionToken)
    }, 8000);
  }

  async function gsPull(apiUrl, code, sessionToken) {
    const norm = normalizeTeacherAccessCode(code);
    return postToGoogleSheet(apiUrl, {
      action: 'pull',
      username: norm,
      code: norm,
      sessionToken: resolveSessionToken(sessionToken)
    });
  }

  async function gsPush(apiUrl, code, teacherData, sessionToken) {
    const { compactData } = cloneCompactData(teacherData, false);
    const updatedAt = (compactData && compactData.lastUpdated) || new Date().toISOString();
    const norm = normalizeTeacherAccessCode(code);
    return postToGoogleSheet(apiUrl, {
      action: 'push',
      username: norm,
      code: norm,
      sessionToken: resolveSessionToken(sessionToken),
      updatedAt,
      data: compactData
    }, 25000);
  }

  async function gsAdminLogin(apiUrl, adminUsername, adminPasscode) {
    return postToGoogleSheet(apiUrl, {
      action: 'admin_login',
      adminUsername: String(adminUsername || '').trim(),
      adminPasscode: String(adminPasscode || '').trim()
    });
  }

  async function gsAdminLogout(apiUrl, adminToken) {
    return postToGoogleSheet(apiUrl, {
      action: 'admin_logout',
      adminToken: String(adminToken || '').trim()
    }, 8000);
  }

  function buildAdminAuthFields(tokenOrPin) {
    const v = String(tokenOrPin || '').trim();
    return { adminToken: v, adminPin: v };
  }

  async function gsAdminListCodes(apiUrl, adminTokenOrPin) {
    return postToGoogleSheet(apiUrl, Object.assign({ action: 'admin_list_codes' }, buildAdminAuthFields(adminTokenOrPin)));
  }

  async function gsAdminUpsertCode(apiUrl, adminTokenOrPin, code, teacherName, school, status = 'ACTIVE', passcode = '') {
    return postToGoogleSheet(apiUrl, Object.assign({
      action: 'admin_upsert_code',
      code: normalizeTeacherAccessCode(code),
      username: normalizeTeacherAccessCode(code),
      teacherName: String(teacherName || '').trim(),
      school: String(school || '').trim(),
      status,
      passcode: String(passcode || '').trim()
    }, buildAdminAuthFields(adminTokenOrPin)));
  }

  async function gsAdminToggleCode(apiUrl, adminTokenOrPin, code) {
    return postToGoogleSheet(apiUrl, Object.assign({
      action: 'admin_toggle_code',
      code: normalizeTeacherAccessCode(code)
    }, buildAdminAuthFields(adminTokenOrPin)));
  }

  async function gsAdminRevokeSessions(apiUrl, adminTokenOrPin, code) {
    return postToGoogleSheet(apiUrl, Object.assign({
      action: 'admin_revoke_sessions',
      code: normalizeTeacherAccessCode(code)
    }, buildAdminAuthFields(adminTokenOrPin)));
  }

  async function gsUploadFile(apiUrl, code, filePayload, sessionToken) {
    const norm = normalizeTeacherAccessCode(code);
    return postToGoogleSheet(apiUrl, {
      action: 'upload_file',
      username: norm,
      code: norm,
      sessionToken: resolveSessionToken(sessionToken),
      category: String((filePayload && filePayload.category) || 'Uploads'),
      subfolder: String((filePayload && filePayload.subfolder) || ''),
      fileName: String((filePayload && filePayload.fileName) || 'file'),
      mimeType: String((filePayload && filePayload.mimeType) || 'application/octet-stream'),
      base64Data: String((filePayload && filePayload.base64Data) || '')
    }, 45000);
  }

  async function gsGetDriveFile(apiUrl, code, fileId, sessionToken) {
    const norm = normalizeTeacherAccessCode(code);
    return postToGoogleSheet(apiUrl, {
      action: 'get_drive_file',
      username: norm,
      code: norm,
      sessionToken: resolveSessionToken(sessionToken),
      fileId: String(fileId || '').trim()
    }, 30000);
  }

  async function gsListFiles(apiUrl, code, sessionToken) {
    const norm = normalizeTeacherAccessCode(code);
    return postToGoogleSheet(apiUrl, {
      action: 'list_files',
      username: norm,
      code: norm,
      sessionToken: resolveSessionToken(sessionToken)
    }, 20000);
  }

  const api = {
    PAIR_STORAGE_KEY,
    SHEET_SYNC_CONFIG_KEY,
    DEFAULT_GOOGLE_SHEET_API_URL,
    RELAY_BASE_URL,
    sha256Hex: input => bytesToHex(sha256Bytes(input)),
    generateSixDigitCode,
    generateCloudConnectCode,
    formatCloudCode,
    normalizeCode6,
    normalizeCloudCode,
    normalizeTeacherAccessCode,
    deriveCloudRoomFromCode,
    getSavedPair,
    savePair,
    clearSavedPair,
    getSheetSyncConfig,
    saveSheetSyncConfig,
    setSheetPendingSync,
    clearSheetTeacherCode,
    isGoogleAppsScriptRuntime,
    getDefaultGoogleSheetApiUrl,
    gsGetOfflineAppHtml,
    gsPing,
    gsAuth,
    gsLogout,
    gsPull,
    gsPush,
    gsAdminLogin,
    gsAdminLogout,
    gsAdminListCodes,
    gsAdminUpsertCode,
    gsAdminToggleCode,
    gsAdminRevokeSessions,
    gsUploadFile,
    gsGetDriveFile,
    gsListFiles,
    summarizeTeacherData,
    compressAndEncrypt,
    decryptAndDecompress,
    pushToCloudRoom,
    pullFromCloudRoom,
    fetchLanInfo,
    verifyLanPairCode,
    rotateLanPairCode,
    pullFromLan,
    pushToLan,
    mergeTeacherData
  };

  root.JalSyncEngine = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
