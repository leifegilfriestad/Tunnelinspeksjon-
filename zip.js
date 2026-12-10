// Minimal zip-skriver (uten komprimering – bildene er allerede JPEG) og -leser.
const Zip = (() => {
  const T = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; T[n] = c >>> 0; }
  const crc32 = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = T[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  const enc = new TextEncoder();

  function dosTid(d) {
    return [((d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1)) & 0xFFFF,
            (((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()) & 0xFFFF];
  }

  // filer: [{navn, data: Uint8Array}]
  function lag(filer) {
    const deler = [], sentral = [];
    let pos = 0;
    const [tid, dato] = dosTid(new Date());
    for (const f of filer) {
      const navn = enc.encode(f.navn), crc = crc32(f.data), n = f.data.length;
      const h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true);
      h.setUint16(8, 0, true); h.setUint16(10, tid, true); h.setUint16(12, dato, true);
      h.setUint32(14, crc, true); h.setUint32(18, n, true); h.setUint32(22, n, true);
      h.setUint16(26, navn.length, true); h.setUint16(28, 0, true);
      deler.push(new Uint8Array(h.buffer), navn, f.data);
      const c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true);
      c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true); c.setUint16(12, tid, true); c.setUint16(14, dato, true);
      c.setUint32(16, crc, true); c.setUint32(20, n, true); c.setUint32(24, n, true);
      c.setUint16(28, navn.length, true); c.setUint32(42, pos, true);
      sentral.push(new Uint8Array(c.buffer), navn);
      pos += 30 + navn.length + n;
    }
    const sLen = sentral.reduce((a, b) => a + b.length, 0);
    const e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, filer.length, true); e.setUint16(10, filer.length, true);
    e.setUint32(12, sLen, true); e.setUint32(16, pos, true);
    return new Blob([...deler, ...sentral, new Uint8Array(e.buffer)], { type: 'application/zip' });
  }

  // Leser zip (lagret eller deflate). Returnerer {navn: Uint8Array}
  async function les(blob) {
    const b = new Uint8Array(await blob.arrayBuffer()), v = new DataView(b.buffer);
    let e = b.length - 22;
    while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error('Ikke en gyldig zip-fil');
    const antall = v.getUint16(e + 10, true);
    let p = v.getUint32(e + 16, true);
    const ut = {}, dec = new TextDecoder();
    for (let i = 0; i < antall; i++) {
      const metode = v.getUint16(p + 10, true), str = v.getUint32(p + 20, true);
      const nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), kl = v.getUint16(p + 32, true);
      const lok = v.getUint32(p + 42, true);
      const navn = dec.decode(b.subarray(p + 46, p + 46 + nl));
      const start = lok + 30 + v.getUint16(lok + 26, true) + v.getUint16(lok + 28, true);
      const data = b.subarray(start, start + str);
      if (!navn.endsWith('/')) {
        if (metode === 0) ut[navn] = data.slice();
        else if (metode === 8) {
          const s = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
          ut[navn] = new Uint8Array(await new Response(s).arrayBuffer());
        }
      }
      p += 46 + nl + xl + kl;
    }
    return ut;
  }
  return { lag, les };
})();
