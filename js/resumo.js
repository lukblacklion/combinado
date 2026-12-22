/* PBKDF2 com SHA-256 escrito aqui, para quando o navegador não oferece o
   crypto.subtle (pode acontecer ao abrir o arquivo solto em alguns celulares).
   O resultado é idêntico ao do navegador, então a senha vale nos dois casos. */
(function () {
  'use strict';

  // Números fixos do padrão SHA-256 (FIPS 180-4).
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];
  const INICIO = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const w = new Int32Array(64);

  // Mistura um bloco de 16 números no estado h.
  function comprimir(h, bloco) {
    for (let i = 0; i < 16; i++) w[i] = bloco[i];
    for (let i = 16; i < 64; i++) {
      const x = w[i - 15];
      const y = w[i - 2];
      const s0 = ((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3);
      const s1 = ((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }
    let a = h[0], b = h[1], c = h[2], d = h[3], e = h[4], f = h[5], g = h[6], j = h[7];
    for (let i = 0; i < 64; i++) {
      const s1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const t1 = (j + s1 + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
      const s0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const t2 = (s0 + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      j = g; g = f; f = e; e = (d + t1) | 0;
      d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    h[0] = (h[0] + a) | 0; h[1] = (h[1] + b) | 0; h[2] = (h[2] + c) | 0; h[3] = (h[3] + d) | 0;
    h[4] = (h[4] + e) | 0; h[5] = (h[5] + f) | 0; h[6] = (h[6] + g) | 0; h[7] = (h[7] + j) | 0;
  }

  // Termina o SHA-256 de `bytes`, quando `antes` bytes já entraram em h.
  function terminar(h, bytes, antes) {
    const total = antes + bytes.length;
    const tamanho = Math.ceil((bytes.length + 9) / 64) * 64;
    const buffer = new Uint8Array(tamanho);
    buffer.set(bytes);
    buffer[bytes.length] = 0x80;
    const visao = new DataView(buffer.buffer);
    visao.setUint32(tamanho - 8, Math.floor(total / 0x20000000));
    visao.setUint32(tamanho - 4, (total * 8) >>> 0);
    const bloco = new Int32Array(16);
    for (let inicio = 0; inicio < tamanho; inicio += 64) {
      for (let i = 0; i < 16; i++) bloco[i] = visao.getInt32(inicio + i * 4);
      comprimir(h, bloco);
    }
    return h;
  }

  function emBytes(h) {
    const bytes = new Uint8Array(32);
    const visao = new DataView(bytes.buffer);
    for (let i = 0; i < 8; i++) visao.setInt32(i * 4, h[i]);
    return bytes;
  }

  // Devolve 32 bytes, como o deriveBits do navegador.
  function pbkdf2(senha, sal, iteracoes) {
    const chave = new Uint8Array(64);
    chave.set(senha.length > 64 ? emBytes(terminar(Int32Array.from(INICIO), senha, 0)) : senha);

    // HMAC: o começo de cada rodada é sempre igual, então é calculado uma vez.
    const visao = new DataView(chave.buffer);
    const blocoDentro = new Int32Array(16);
    const blocoFora = new Int32Array(16);
    for (let i = 0; i < 16; i++) {
      const p = visao.getInt32(i * 4);
      blocoDentro[i] = p ^ 0x36363636;
      blocoFora[i] = p ^ 0x5c5c5c5c;
    }
    const dentro = Int32Array.from(INICIO);
    const fora = Int32Array.from(INICIO);
    comprimir(dentro, blocoDentro);
    comprimir(fora, blocoFora);

    const salNumerado = new Uint8Array(sal.length + 4);
    salNumerado.set(sal);
    salNumerado[sal.length + 3] = 1;
    const primeiro = terminar(Int32Array.from(dentro), salNumerado, 64);

    const bloco = new Int32Array(16); // 32 bytes de dados e o fecho do SHA-256
    bloco[8] = 0x80000000 | 0;
    bloco[15] = (64 + 32) * 8;
    const u = Int32Array.from(fora);
    bloco.set(primeiro);
    comprimir(u, bloco);

    const saida = Int32Array.from(u);
    const meio = new Int32Array(8);
    for (let n = 1; n < iteracoes; n++) {
      bloco.set(u);
      meio.set(dentro);
      comprimir(meio, bloco);
      bloco.set(meio);
      u.set(fora);
      comprimir(u, bloco);
      for (let i = 0; i < 8; i++) saida[i] ^= u[i];
    }
    return emBytes(saida);
  }

  window.Resumo = { pbkdf2: pbkdf2 };
})();
