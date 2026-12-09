/**
 * ============================================================================
 * GERADOR DE QR CODE OFFLINE (Byte Mode, Error Correction L, Versões 1–6)
 * ============================================================================
 * Gera um QR Code real e escaneável em Canvas sem depender de internet ou APIs.
 */
window.OETR = window.OETR || {};

window.OETR.QR = (function () {
  // Tabelas GF(256) com polinômio 0x11d
  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  let v = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = v;
    LOG[v] = i;
    v <<= 1;
    if (v & 0x100) v ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];

  function gfMul(a, b) {
    return a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]];
  }

  function rsGenerator(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], EXP[i]);
      }
      poly = next;
    }
    return poly;
  }

  function rsCompute(data, ecCount) {
    const gen = rsGenerator(ecCount);
    const rem = new Uint8Array(ecCount);
    for (let i = 0; i < data.length; i++) {
      const factor = data[i] ^ rem[0];
      for (let j = 0; j < ecCount - 1; j++) rem[j] = rem[j + 1];
      rem[ecCount - 1] = 0;
      for (let j = 0; j < ecCount; j++) rem[j] ^= gfMul(gen[j + 1], factor);
    }
    return rem;
  }

  // Versões 1..6 (EC Level L — 1 bloco para v1..v5, 2 blocos para v6)
  // [version, size, totalDataBytes, ecBytesPerBlock, numBlocks, alignPositions]
  const VERSIONS = [
    [1, 21, 19,  7, 1, []],
    [2, 25, 34, 10, 1, [6, 18]],
    [3, 29, 55, 15, 1, [6, 22]],
    [4, 33, 80, 20, 1, [6, 26]],
    [5, 37, 108, 26, 1, [6, 30]],
    [6, 41, 136, 18, 2, [6, 34]],
  ];

  function encodeMatrix(text) {
    const bytes = Array.from(new TextEncoder().encode(text));
    // Precisa de espaço para 4 bits modo + 8 bits len + dados + 4 bits terminador
    let ver = VERSIONS.find(info => bytes.length + 2 <= info[2]);
    if (!ver) {
      // Trunca se URL for gigantesca
      ver = VERSIONS[VERSIONS.length - 1];
      bytes.length = ver[2] - 2;
    }
    const [version, size, totalData, ecPerBlock, numBlocks, align] = ver;

    // Monta bitstream
    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
    };
    pushBits(0b0100, 4); // Byte mode
    pushBits(bytes.length, 8);
    bytes.forEach(b => pushBits(b, 8));
    pushBits(0, Math.min(4, totalData * 8 - bits.length));
    while (bits.length % 8 !== 0) bits.push(0);

    const codewords = [];
    for (let i = 0; i < bits.length; i += 8) {
      let byte = 0;
      for (let b = 0; b < 8; b++) byte = (byte << 1) | bits[i + b];
      codewords.push(byte);
    }
    const pads = [0xec, 0x11];
    let p = 0;
    while (codewords.length < totalData) codewords.push(pads[p++ % 2]);

    // Blocos + Reed-Solomon
    const blockSize = Math.floor(totalData / numBlocks);
    const dataBlocks = [];
    const ecBlocks = [];
    for (let b = 0; b < numBlocks; b++) {
      const slice = codewords.slice(b * blockSize, (b + 1) * blockSize);
      dataBlocks.push(slice);
      ecBlocks.push(rsCompute(slice, ecPerBlock));
    }

    const finalBytes = [];
    for (let i = 0; i < blockSize; i++) {
      for (let b = 0; b < numBlocks; b++) finalBytes.push(dataBlocks[b][i]);
    }
    for (let i = 0; i < ecPerBlock; i++) {
      for (let b = 0; b < numBlocks; b++) finalBytes.push(ecBlocks[b][i]);
    }

    // Cria matriz (-1 livre, 0 branco, 1 preto) e mapa de reserva
    const mat = Array.from({ length: size }, () => new Int8Array(size).fill(-1));
    const reserved = Array.from({ length: size }, () => new Uint8Array(size));

    const setMod = (r, c, dark, isFunc = true) => {
      if (r < 0 || r >= size || c < 0 || c >= size) return;
      mat[r][c] = dark ? 1 : 0;
      if (isFunc) reserved[r][c] = 1;
    };

    // Finder patterns + separadores
    const drawFinder = (r0, c0) => {
      for (let r = -1; r <= 7; r++) {
        for (let c = -1; c <= 7; c++) {
          const inBox = r >= 0 && r <= 6 && c >= 0 && c <= 6;
          const dark = inBox && (
            r === 0 || r === 6 || c === 0 || c === 6 ||
            (r >= 2 && r <= 4 && c >= 2 && c <= 4)
          );
          setMod(r0 + r, c0 + c, dark, true);
        }
      }
    };
    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    // Alignment patterns
    for (let i = 0; i < align.length; i++) {
      for (let j = 0; j < align.length; j++) {
        const ar = align[i], ac = align[j];
        if (reserved[ar][ac]) continue;
        for (let r = -2; r <= 2; r++) {
          for (let c = -2; c <= 2; c++) {
            const dark = Math.max(Math.abs(r), Math.abs(c)) !== 1;
            setMod(ar + r, ac + c, dark, true);
          }
        }
      }
    }

    // Timing patterns
    for (let i = 8; i < size - 8; i++) {
      if (!reserved[6][i]) setMod(6, i, i % 2 === 0, true);
      if (!reserved[i][6]) setMod(i, 6, i % 2 === 0, true);
    }

    // Dark module + reserva de formato
    setMod(4 * version + 9, 8, true, true);
    for (let i = 0; i < 9; i++) {
      if (i !== 6) { reserved[8][i] = 1; reserved[i][8] = 1; }
    }
    for (let i = 0; i < 8; i++) {
      reserved[8][size - 1 - i] = 1;
      reserved[size - 1 - i][8] = 1;
    }

    // Preenche bits em zigue-zague com máscara 0 ((r + c) % 2 === 0)
    const dataBits = [];
    finalBytes.forEach(byte => {
      for (let b = 7; b >= 0; b--) dataBits.push((byte >> b) & 1);
    });

    let bi = 0;
    let up = true;
    for (let col = size - 1; col >= 1; col -= 2) {
      if (col === 6) col--;
      for (let rowStep = 0; rowStep < size; rowStep++) {
        const r = up ? size - 1 - rowStep : rowStep;
        for (let dx = 0; dx < 2; dx++) {
          const c = col - dx;
          if (!reserved[r][c]) {
            const bit = bi < dataBits.length ? dataBits[bi++] : 0;
            const mask = (r + c) % 2 === 0 ? 1 : 0;
            mat[r][c] = bit ^ mask;
          }
        }
      }
      up = !up;
    }

    // Bits de formato para EC=L (01) + Mask=0 (000) -> padrão fixo 0x77C4 (111011111000100)
    const fmt = 0x77c4;
    const fmtBit = i => (fmt >> i) & 1;
    for (let i = 0; i < 6; i++) setMod(8, i, fmtBit(14 - i), true);
    setMod(8, 7, fmtBit(8), true);
    setMod(8, 8, fmtBit(7), true);
    setMod(7, 8, fmtBit(6), true);
    for (let i = 0; i < 6; i++) setMod(5 - i, 8, fmtBit(5 - i), true);
    for (let i = 0; i < 8; i++) setMod(8, size - 1 - i, fmtBit(i), true);
    for (let i = 0; i < 7; i++) setMod(size - 1 - i, 8, fmtBit(14 - i), true);

    return mat;
  }

  function renderToCanvas(canvas, text) {
    if (!canvas) return;
    const mat = encodeMatrix(text || 'https://embasa.ba.gov.br');
    const size = mat.length;
    const quiet = 3;
    const total = size + quiet * 2;
    const ctx = canvas.getContext('2d');
    const scale = Math.max(2, Math.floor(canvas.width / total));
    const drawSize = total * scale;
    const ox = Math.floor((canvas.width - drawSize) / 2);
    const oy = Math.floor((canvas.height - drawSize) / 2);

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#0f172a';
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (mat[r][c] === 1) {
          ctx.fillRect(ox + (c + quiet) * scale, oy + (r + quiet) * scale, scale, scale);
        }
      }
    }
  }

  return { renderToCanvas };
})();
