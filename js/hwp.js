'use strict';
/* ───────── 한글(.hwp 5.x) 파일 ─────────
   틀 파일(기존 공문)을 읽어 글자만 바꾼 뒤 같은 구조로 다시 씁니다.
   로고 · 표 · 직인 · 글꼴은 틀 파일 것을 그대로 둡니다. */
const HWP = (() => {
  const u16 = (b, o) => b[o] | b[o + 1] << 8, u32 = (b, o) => (b[o] | b[o + 1] << 8 | b[o + 2] << 16 | b[o + 3] << 24) >>> 0;
  const w32 = (b, o, v) => { b[o] = v & 255; b[o + 1] = v >>> 8 & 255; b[o + 2] = v >>> 16 & 255; b[o + 3] = v >>> 24 & 255; };
  const END = 0xFFFFFFFE, FREE = 0xFFFFFFFF, LAST = 0xFFFFFFFC, SS = 512, CUT = 4096;
  const cat = ps => { const out = new Uint8Array(ps.reduce((n, p) => n + p.length, 0)); let o = 0; ps.forEach(p => { out.set(p, o); o += p.length; }); return out; };
  /* 압축 풀기(raw deflate) — 한글 파일은 끝에 여분 바이트가 붙어 있어 브라우저 기본 기능으로는 오류가 나서 직접 풉니다 */
  const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LE = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
  const DB_ = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], DE = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
  function inflate(src) {
    let pos = 0, bit = 0, buf = 0, o = new Uint8Array(src.length * 4 + 1024), n = 0, last;
    const bad = () => new Error('파일 압축이 깨져 있어요');
    const need = k => { if (n + k > o.length) { const t = new Uint8Array(Math.max(o.length * 2, n + k)); t.set(o); o = t; } };
    const bits = k => { while (bit < k) { if (pos >= src.length) throw bad(); buf |= src[pos++] << bit; bit += 8; } const v = buf & ((1 << k) - 1); buf >>>= k; bit -= k; return v; };
    const build = lens => { const count = new Uint16Array(16), sym = new Uint16Array(lens.length), offs = new Uint16Array(16); for (let i = 0; i < lens.length; i++) count[lens[i]]++; count[0] = 0; for (let i = 1; i < 16; i++) offs[i] = offs[i - 1] + count[i - 1]; for (let i = 0; i < lens.length; i++) if (lens[i]) sym[offs[lens[i]]++] = i; return { count, sym }; };
    const decode = h => { let code = 0, first = 0, index = 0; for (let len = 1; len < 16; len++) { code |= bits(1); const c = h.count[len]; if (code - c < first) return h.sym[index + (code - first)]; index += c; first += c; first <<= 1; code <<= 1; } throw bad(); };
    do {
      last = bits(1); const type = bits(2);
      if (type === 0) { buf = 0; bit = 0; const len = src[pos] | src[pos + 1] << 8; pos += 4; if (pos + len > src.length) throw bad(); need(len); o.set(src.subarray(pos, pos + len), n); n += len; pos += len; continue; }
      let lh, dh;
      if (type === 1) { const l = new Uint8Array(288); l.fill(8, 0, 144); l.fill(9, 144, 256); l.fill(7, 256, 280); l.fill(8, 280, 288); lh = build(l); dh = build(new Uint8Array(30).fill(5)); }
      else if (type === 2) {
        const nl = bits(5) + 257, nd = bits(5) + 1, nc = bits(4) + 4, ord = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15], cl = new Uint8Array(19);
        for (let i = 0; i < nc; i++) cl[ord[i]] = bits(3);
        const ch = build(cl), l = new Uint8Array(nl + nd); let i = 0;
        while (i < nl + nd) { const s = decode(ch); if (s < 16) l[i++] = s; else { let prev = 0, rep; if (s === 16) { if (!i) throw bad(); prev = l[i - 1]; rep = 3 + bits(2); } else if (s === 17) rep = 3 + bits(3); else rep = 11 + bits(7); if (i + rep > nl + nd) throw bad(); while (rep--) l[i++] = prev; } }
        lh = build(l.subarray(0, nl)); dh = build(l.subarray(nl));
      } else throw bad();
      for (;;) {
        const s = decode(lh);
        if (s < 256) { need(1); o[n++] = s; } else if (s === 256) break;
        else { if (s > 285) throw bad(); const len = LB[s - 257] + bits(LE[s - 257]), ds = decode(dh); if (ds > 29) throw bad(); const dist = DB_[ds] + bits(DE[ds]); if (dist > n) throw bad(); need(len); for (let k = 0; k < len; k++) { o[n] = o[n - dist]; n++; } }
      }
    } while (!last);
    return o.slice(0, n);
  }
  const store = u8 => { const ps = []; let p = 0; do { const n = Math.min(65535, u8.length - p), h = new Uint8Array(5); h[0] = p + n >= u8.length ? 1 : 0; h[1] = n & 255; h[2] = n >> 8; h[3] = ~n & 255; h[4] = ~n >> 8 & 255; ps.push(h, u8.subarray(p, p + n)); p += n; } while (p < u8.length); return cat(ps); };
  const deflate = async u8 => { try { if (typeof CompressionStream === 'function') return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); } catch (e) { /* 아래로 */ } return store(u8); };
  const ok = () => true;
  const dec = u8 => { let s = ''; for (let i = 0; i + 1 < u8.length; i += 2) s += String.fromCharCode(u16(u8, i)); return s; };
  const enc = s => { const a = new Uint8Array(s.length * 2); for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a[i * 2] = c & 255; a[i * 2 + 1] = c >> 8; } return a; };

  /* 복합 파일(OLE) 읽기 */
  function readCfb(b) {
    if (b.length < 1536 || u32(b, 0) !== 0xE011CFD0 || u16(b, 30) !== 9) throw new Error('한글(.hwp) 파일이 아니에요');
    const sec = i => b.subarray(512 + i * SS, 512 + (i + 1) * SS);
    const dir0 = u32(b, 48), cutoff = u32(b, 56), mf0 = u32(b, 60), nmf = u32(b, 64); let dif = u32(b, 68), ndif = u32(b, 72);
    const difat = []; for (let i = 0; i < 109; i++) difat.push(u32(b, 76 + i * 4));
    while (dif < LAST && ndif-- > 0) { const s = sec(dif); for (let i = 0; i < 127; i++) difat.push(u32(s, i * 4)); dif = u32(s, 508); }
    const fat = []; difat.forEach(i => { if (i < LAST) { const s = sec(i); for (let k = 0; k < 128; k++) fat.push(u32(s, k * 4)); } });
    const chain = s => { const ps = []; let n = 0; while (s < LAST) { if (++n > 2e5) throw new Error('파일이 손상됐어요'); ps.push(sec(s)); s = fat[s]; } return cat(ps); };
    const d = chain(dir0), ents = [];
    for (let o = 0; o + 128 <= d.length; o += 128) { const raw = d.slice(o, o + 128), nl = u16(raw, 64); ents.push({ raw, type: raw[66], name: nl > 2 ? dec(raw.subarray(0, nl - 2)) : '', left: u32(raw, 68), right: u32(raw, 72), child: u32(raw, 76), start: u32(raw, 116), size: u32(raw, 120) }); }
    const mini = chain(ents[0].start), mfb = nmf ? chain(mf0) : new Uint8Array(0);
    ents.forEach(e => {
      if (e.type !== 2) return;
      if (e.size < cutoff) { const ps = []; let s = e.start, n = 0; while (s < LAST && n++ < 2e5) { ps.push(mini.subarray(s * 64, s * 64 + 64)); s = u32(mfb, s * 4); } e.data = cat(ps).slice(0, e.size); }
      else e.data = chain(e.start).slice(0, e.size);
    });
    const walk = (i, pre) => { const e = ents[i]; if (!e || e.path != null) return; e.path = pre + e.name; walk(e.left, pre); walk(e.right, pre); if (e.type === 1) walk(e.child, e.path + '/'); };
    ents[0].path = ''; walk(ents[0].child, '');
    return { head: b.slice(0, 512), ents };
  }
  /* 복합 파일 쓰기 — 폴더 구조(이름·순서)는 그대로 두고 내용 위치만 새로 잡습니다 */
  function writeCfb(f) {
    const ents = f.ents, streams = ents.filter(e => e.type === 2 && e.data.length);
    const mfat = [], mparts = [];
    streams.filter(e => e.data.length < CUT).forEach(e => { const n = Math.ceil(e.data.length / 64); e._s = mfat.length; for (let i = 0; i < n; i++) mfat.push(i === n - 1 ? END : mfat.length + 1); const p = new Uint8Array(n * 64); p.set(e.data); mparts.push(p); });
    const mini = cat(mparts), mfB = new Uint8Array(Math.ceil(mfat.length * 4 / SS) * SS).fill(255); mfat.forEach((v, i) => w32(mfB, i * 4, v));
    const fat = [], blocks = [];
    const put = bytes => { if (!bytes.length) return { s: END }; const n = Math.ceil(bytes.length / SS), s = fat.length; for (let i = 0; i < n; i++) fat.push(i === n - 1 ? END : s + i + 1); const p = new Uint8Array(n * SS); p.set(bytes); blocks.push(p); return { s, p }; };
    const dir = put(new Uint8Array(Math.ceil(ents.length * 128 / SS) * SS)), mf = put(mfB), ms = put(mini);
    streams.filter(e => e.data.length >= CUT).forEach(e => { e._s = put(e.data).s; });
    const D = fat.length; let F = 1; while (F * 128 < D + F) F++;
    if (F > 109) throw new Error('파일이 너무 커요');
    for (let i = 0; i < F; i++) fat.push(0xFFFFFFFD);
    const fatB = new Uint8Array(F * SS).fill(255); fat.forEach((v, i) => w32(fatB, i * 4, v));
    ents.forEach((e, i) => {
      const r = e.raw.slice();
      if (e.type === 2) { w32(r, 116, e.data.length ? e._s : END); w32(r, 120, e.data.length); w32(r, 124, 0); }
      else if (e.type === 5) { w32(r, 116, ms.s); w32(r, 120, mini.length); w32(r, 124, 0); }
      dir.p.set(r, i * 128);
    });
    const h = f.head.slice(); w32(h, 40, 0); w32(h, 44, F); w32(h, 48, dir.s); w32(h, 56, CUT); w32(h, 60, mf.s); w32(h, 64, mfB.length / SS); w32(h, 68, END); w32(h, 72, 0);
    for (let i = 0; i < 109; i++) w32(h, 76 + i * 4, i < F ? D + i : FREE);
    return cat([h, ...blocks, fatB]);
  }

  /* 본문 기록 */
  function recs(d) { const out = []; let p = 0; while (p + 4 <= d.length) { const h = u32(d, p); p += 4; let sz = h >>> 20; if (sz === 0xFFF) { sz = u32(d, p); p += 4; } out.push({ tag: h & 0x3FF, lvl: h >>> 10 & 0x3FF, data: d.slice(p, p + sz) }); p += sz; } return out; }
  function unrecs(rs) {
    const ps = [];
    rs.forEach(r => { if (r.del) return; const n = r.data.length, big = n >= 0xFFF, h = new Uint8Array(big ? 8 : 4); w32(h, 0, (r.tag | r.lvl << 10 | (big ? 0xFFF : n) << 20) >>> 0); if (big) w32(h, 4, n); ps.push(h, r.data); });
    return cat(ps);
  }
  /** 문단 목록. cell: 표 칸 번호(표 밖은 -1), plain: 글자만 있는 문단(그림·표가 박힌 문단은 건드리지 않음) */
  function paras(rs) {
    const ps = []; let cell = -1, ncell = 0;
    rs.forEach((r, i) => {
      if (r.tag === 72) { cell = ncell++; return; }
      if (r.tag !== 66) return;
      if (r.lvl === 0) cell = -1;
      const t = rs[i + 1] && rs[i + 1].tag === 67 ? rs[i + 1] : null; let text = '', plain = true;
      if (t) { text = dec(t.data); for (let k = 0; k < text.length; k++) { const c = text.charCodeAt(k); if (c < 32 && ![10, 13, 24, 30, 31].includes(c)) plain = false; } text = text.replace(/\r$/, ''); }
      let cs = null; for (let k = i + 1; k < rs.length && rs[k].lvl > r.lvl; k++) if (rs[k].tag === 68 && rs[k].lvl === r.lvl + 1) { cs = rs[k]; break; }
      ps.push({ h: r, i, t, cs, text, plain, cell });
    });
    return ps;
  }
  function setText(rs, p, s) {
    const old = p.text, n = s.length + 1, hd = p.h.data, flag = u32(hd, 0) & 0x80000000;
    w32(hd, 0, (flag | n) >>> 0);
    if (hd.length >= 18) { hd[16] = 0; hd[17] = 0; }                       // 줄 배치 정보 수 → 0 (한글이 열 때 다시 계산)
    for (let k = p.i + 1; k < rs.length && rs[k].lvl > p.h.lvl; k++) if (rs[k].tag === 69 && rs[k].lvl === p.h.lvl + 1) rs[k].del = true;
    if (s) { const a = enc(s + '\r'); if (p.t) { p.t.data = a; p.t.del = false; } else { p.t = { tag: 67, lvl: p.h.lvl + 1, data: a }; p.h.add = p.t; } }
    else if (p.t) p.t.del = true;
    if (p.cs) {   // 글자 모양이 바뀌는 자리: 바뀐 곳 뒤쪽은 길이 차이만큼 밀기
      let pre = 0; while (pre < old.length && pre < s.length && old[pre] === s[pre]) pre++;
      const d = p.cs.data, dl = s.length - old.length;
      for (let o = 8; o + 8 <= d.length; o += 8) { let pos = u32(d, o); if (pos > pre) pos = Math.max(pre, pos + dl); w32(d, o, Math.max(0, Math.min(pos, n - 1))); }
    }
    p.text = s;
  }
  const flat = rs => rs.flatMap(r => r.add ? [r, r.add] : [r]);

  async function open(bytes) {
    const f = readCfb(bytes), get = p => f.ents.find(e => e.path === p);
    const fh = get('FileHeader'), sec = get('BodyText/Section0');
    if (!fh || !sec || String.fromCharCode(...fh.data.subarray(0, 17)) !== 'HWP Document File') throw new Error('한글(.hwp) 5.0 파일이 아니에요');
    if (fh.data[36] & 2) throw new Error('암호가 걸린 파일은 쓸 수 없어요');
    if (fh.data[36] & 4) throw new Error('배포용 문서는 쓸 수 없어요');
    const comp = !!(fh.data[36] & 1), rs = recs(comp ? await inflate(sec.data) : sec.data), ps = paras(rs);
    const cells = []; ps.forEach(p => { if (p.cell >= 0) (cells[p.cell] = cells[p.cell] || []).push(p); });
    return { f, get, sec, comp, rs, ps, cells };
  }
  const key = s => String(s || '').replace(/\s/g, '');
  const ctext = c => (c || []).map(p => p.text).join('');
  const after = (d, label) => { const i = d.cells.findIndex(c => c && key(ctext(c)) === label); return i < 0 ? null : d.cells[i + 1]; };

  /** 틀 파일에서 연락처·주소와 그림들을 꺼냅니다 */
  async function info(bytes) {
    const d = await open(bytes), who = ctext(after(d, '담당자')), em = d.ps.find(p => /\S+@\S+/.test(p.text));
    const imgs = [];
    for (const e of d.f.ents) if (e.type === 2 && /^BinData\//.test(e.path)) { try { imgs.push(d.comp ? await inflate(e.data) : e.data); } catch (err) { /* 건너뜀 */ } }
    return { whoName: (who.match(/^\s*([^\s(\[]+)/) || [])[1] || '', tel: (who.match(/\[\s*([^\]]+?)\s*\]/) || [])[1] || '', main: ctext(after(d, '전화')).trim(), addr: ctext(after(d, '우')).trim(),
      email: em ? em.text.match(/([^\s\/]+@\S+)/)[1] : '', hasTable: d.cells.some(c => c && key(ctext(c)) === '조퇴시간'), imgs };
  }

  /** 틀 파일에 새 내용을 채워 .hwp 바이트를 돌려줍니다 */
  async function fill(bytes, v) {
    const d = await open(bytes), ch = [];
    const set = (p, s) => { if (!p || !p.plain || p.text === s) return; ch.push([p.text, s]); setText(d.rs, p, s); };
    const setLast = (c, s) => { if (c && c.length) set(c[c.length - 1], s); };
    const setCell = (c, vals) => { if (!c) return; if (vals.length > c.length) vals = [...vals.slice(0, c.length - 1), vals.slice(c.length - 1).filter(Boolean).join(' ')]; c.forEach((p, i) => set(p, vals[i] || '')); };
    const whoOld = ctext(after(d, '담당자')), keepWho = !v.tel && whoOld.includes(v.who);
    setLast(after(d, '수신자'), v.to); setLast(after(d, '제목'), v.title);
    if (!keepWho) setLast(after(d, '담당자'), `${v.who}(${v.role})${v.tel ? ` [${v.tel}]` : ''}`);
    if (v.dir) setLast(after(d, '감독'), v.dir);
    if (v.main) setLast(after(d, '전화'), v.main);
    if (v.addr) setLast(after(d, '우'), v.addr);
    const si = after(d, '시행');
    if (si) { const o = ctext(si), dt = `(${v.issued.replace(/-/g, '.')}.)`; let s = o.replace(/\d{4}\s*-\s*\d+/, v.no).replace(/\(\s*\d{4}\.\s*\d{1,2}\.\s*\d{1,2}\.?\s*\)/, dt); if (s === o && !o.includes(v.no)) s = `㈜에프씨현우   ${v.no}  ${dt}`; setLast(si, s); }
    const ti = d.cells.findIndex(c => c && key(ctext(c)) === '조퇴시간');
    if (ti < 0) throw new Error('이 파일에는 경기일정 표가 없어요. 기존 공문 파일을 골라 주세요');
    setCell(d.cells[ti + 1], [v.date.replace(/-/g, '.'), `(${v.dow})`]);
    setCell(d.cells[ti + 2], [v.ko, v.tnote ? `(${v.tnote})` : '']);
    setCell(d.cells[ti + 3], [v.place]); setCell(d.cells[ti + 4], [v.opp]); setCell(d.cells[ti + 5], [v.leave]);
    d.ps.forEach(p => {
      if (p.cell >= 0) { if (v.email && /\S+@\S+/.test(p.text)) set(p, p.text.replace(/\/?\s*\S+@\S+/, '/' + v.email)); return; }
      if (/^\s*2\.\s*FC현우/.test(p.text)) set(p, '2. ' + v.body);
      else if (/^\s*참가학생/.test(p.text)) set(p, '참가학생 : ' + v.stu);
      else if (/주최\s*\/\s*주관/.test(p.text)) set(p, p.text.replace(/:.*$/, ': FC현우U15 , ' + v.host));
      else if (/담\s*당\s*자\s*:/.test(p.text) && !(!v.tel && p.text.includes(v.who))) set(p, p.text.replace(/:.*$/, `: ${v.who} ${v.role}${v.tel ? ` ( ${v.tel} )` : ''}`));
    });
    const body = unrecs(flat(d.rs)); d.sec.data = d.comp ? await deflate(body) : body;
    const pt = d.get('PrvText');
    if (pt) { let s = dec(pt.data); ch.forEach(([a, b]) => { if (a) s = s.replace(a, () => b); }); pt.data = enc(s); }
    const pi = d.get('PrvImage'); if (pi && v.prv && v.prv.length) pi.data = v.prv;
    return writeCfb(d.f);
  }
  return { ok, info, fill, _read: readCfb, _recs: recs, _inflate: inflate, _deflate: deflate, _store: store, _dec: dec };
})();
