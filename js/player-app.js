'use strict';
/* ───────── 선수 앱 관리: 계정 · 서류 사진 · 경기보고서 · 개인운동 ───────── */
const EMOJI = ['👍', '🔥', '👏', '💪'];
const RQ = [['목표', '오늘 목표로 했던 점'], ['잘한것_개인', '잘한 것 (개인)'], ['못한것_개인', '못한 것 (개인)'], ['잘한것_팀', '잘한 것 (팀)'], ['못한것_팀', '못한 것 (팀)']];
const hasGrade = (list, g) => !list || list.split(',').includes(String(g));
const meId = () => ME.id;
const waiting = () => API && !liveAt;   // 아직 서버에서 못 받음
const loading = () => liveErr ? '<div class="pg"><div class="empty">못 불러왔어요 · 인터넷을 확인해 주세요</div><button class="b" data-a="liveRetry">다시 불러오기</button></div>'
  : `<div class="pg" role="status" aria-label="불러오는 중">${'<div class="card sk"><i style="width:46%"></i><i></i><i style="width:72%"></i></div>'.repeat(4)}</div>`;
A.liveRetry = () => { liveErr = false; render(); fresh().catch(() => render()); };

/** 방금 저장한 것이 보내지는 중이면 끝날 때까지 기다린다 */
async function sent() { await flush(); for (let i = 0; i < 60 && syncing; i++) await new Promise(r => setTimeout(r, 250)); if (OUT.length) await flush(); }
/** 서버에서 새로 받아 다시 그린다. 글을 쓰는 중이면 화면은 그대로 둔다 */
async function fresh() {
  await sent(); if (OUT.length) throw new Error('보내지 못한 변경이 있어요');
  await loadLive(); if (!typing()) render();
}
const autoFresh = () => { if (!API || !ME || liveJob || Date.now() - liveAt < 20000) return; fresh().catch(() => {}); };
/** 선수 앱 관련 동작은 대기열을 거치지 않고 서버에서 바로 처리한다 */
async function act(body, done) {
  if (!API) { toast('체험 모드에서는 안 돼요'); return false; }
  if (S.busy) return false; S.busy = true;
  try { await CHAIN; await sent(); if (OUT.length) throw new Error('보내지 못한 변경이 있어요'); const j = await api({ user: ME.이름, live: 1, ...body }); if (liveJob) await liveJob.catch(() => {}); setLive(j.live); if (done) toast(done); S.busy = false; return true; }
  catch (e) { S.busy = false; toast(e.message || '실패했어요'); return false; }
}

/* 이모지·댓글: 누르는 즉시 화면에 보이고, 저장은 뒤에서 차례대로 한다 */
const WANT = new Map(), SAY = []; let CHAIN = Promise.resolve();
const mineOf = w => (T(w.tab).find(r => r[w.key] === w.id && r.스태프id === meId()) || {}).이모지 || '';
const putMine = (w, m) => { DB[w.tab] = T(w.tab).filter(r => !(r[w.key] === w.id && r.스태프id === meId())); if (m) DB[w.tab].push({ id: 'tmp' + w.id, [w.key]: w.id, 스태프id: meId(), 이모지: m }); };
/** 서버 자료를 새로 받아도 아직 저장 중인 내 것은 화면에 남긴다 */
function keepMine() { WANT.forEach(w => { w.real = mineOf(w); putMine(w, w.m); }); SAY.forEach(c => DB.보고서댓글.push(c)); }
const calm = () => { if (!typing()) render(); };
const line = f => (CHAIN = CHAIN.then(f, f));
async function send(body, off) { const j = await api({ user: ME.이름, live: 1, ...body }); if (liveJob) await liveJob.catch(() => {}); if (off) off(); setLive(j.live); }
function tapEmoji(tab, key, a, d) {
  if (!API) return toast('체험 모드에서는 안 돼요');
  const k = tab + d.id, w = WANT.get(k) || { tab, key, id: d.id, real: null };
  if (w.real === null) w.real = mineOf(w);
  w.m = mineOf(w) === d.m ? '' : d.m; putMine(w, w.m); render();
  if (WANT.has(k)) return;   // 저장 중에 또 누르면 마지막에 누른 것으로 맞춘다
  WANT.set(k, w);
  line(async () => {
    try { for (let i = 0; i < 6 && w.m !== w.real; i++) await send({ act: a, id: w.id, emoji: w.m || w.real }); WANT.delete(k); }
    catch (e) { WANT.delete(k); putMine(w, w.real); toast('저장이 안 됐어요 · 다시 눌러 주세요'); calm(); }
  });
}

/* 사진: 서버가 비밀번호를 확인하고 내려준다. 화면이 켜져 있는 동안만 기억한다 */
const IMG = new Map();
async function loadImgs(kind, rows) {
  const need = rows.filter(r => r.파일id && !IMG.has(r.파일id));
  for (let i = 0; i < need.length; i += 5) {
    const part = need.slice(i, i + 5), j = await api({ user: ME.이름, act: 'imgs', kind, ids: part.map(r => r.id) });
    part.forEach(r => { const x = j.imgs.find(y => y.id === r.id); if (x && x.img) IMG.set(r.파일id, 'data:image/jpeg;base64,' + x.img); });
    paintImgs();
  }
}
const imgBox = (f, h = 300) => `<button class="shot" data-a="shotBig" data-f="${esc(f)}" style="min-height:${IMG.has(f) ? 0 : 180}px">${IMG.has(f) ? `<img src="${IMG.get(f)}" alt="올린 사진" style="max-height:${h}px">` : `<span class="s skp" data-wait="${esc(f)}" data-h="${h}" role="status" aria-label="사진 불러오는 중"></span>`}</button>`;
const paintImgs = () => document.querySelectorAll('[data-wait]').forEach(e => { const f = e.dataset.wait; if (IMG.has(f)) { const b = e.parentElement; b.style.minHeight = 0; b.innerHTML = `<img src="${IMG.get(f)}" alt="올린 사진" style="max-height:${e.dataset.h}px">`; } });
const imgFail = e => { document.querySelectorAll('[data-wait]').forEach(x => { x.classList.remove('skp'); x.textContent = '사진을 못 불러왔어요'; }); toast(e.message); };
A.shotBig = d => { if (!IMG.has(d.f)) return; const o = document.createElement('div'); o.className = 'shotbig'; o.innerHTML = `<button>닫기 ✕</button><img src="${IMG.get(d.f)}" alt="올린 사진">`; o.onclick = e => { if (e.target.tagName === 'IMG') o.classList.toggle('big'); else o.remove(); }; document.body.appendChild(o); };
window.addEventListener('hashchange', () => document.querySelectorAll('.shotbig').forEach(x => x.remove()));

/* ── 선수 계정 ── */
const accOf = pid => T('선수계정').find(a => a.선수id === pid) || {};
R.accounts = () => {
  if (waiting()) return bar('선수 계정', '#/players', '선수단') + loading();
  init({ g: '', tc: null });
  const ps = players(S.g), on = ps.filter(p => accOf(p.id).가입 === 'Y').length, code = setting('팀코드', '');
  return bar('선수 계정', '#/players', '선수단') + `<div class="pg">
    <div class="card"><span class="h">팀 코드</span>${S.tc == null ? `<div class="row"><b class="f1" style="font-size:22px;letter-spacing:2px">${esc(code || '없음')}</b><button class="b xsm" data-a="tcEdit">바꾸기</button></div>` : `<div class="row">${inp('tc', '새 코드', 'maxlength="20" autocomplete="off"')}<button class="b on" data-a="tcSave" style="flex:none;padding:0 16px">저장</button></div>`}<span class="hint">선수가 처음 시작할 때 넣는 코드예요</span></div>
    <div class="tabs">${[['', '전체'], ['3', '3학년'], ['2', '2학년'], ['1', '1학년']].map(([v, l]) => btn(l, 'g', v, S.g, 'sm')).join('')}</div>
    <div class="sb"><span class="big">가입 ${on} / ${ps.length}명</span></div>
    ${ps.map(p => { const a = accOf(p.id), lock = a.잠김 === 'Y', j = a.가입 === 'Y'; return `<div class="li"><span class="no">${esc(p.배번)}</span><div class="f1 col" style="gap:0"><b style="font-size:15px">${esc(p.이름)} <span class="s">${p.학년}학년</span></b><span class="s">${lock ? '<b class="red">잠김</b>' : j ? `마지막 로그인 ${esc(a.마지막로그인 || '-')}` : '아직 가입 안 함'}</span></div>${lock ? `<button class="b xsm on" data-a="accUnlock" data-id="${p.id}">잠금 해제</button>` : ''}${j ? `<button class="b xsm dan" data-a="accReset" data-id="${p.id}">초기화</button>` : ''}</div>`; }).join('') || '<div class="empty">선수가 없어요</div>'}</div>`;
};
R.accounts.after = same => { if (!same) autoFresh(); };
A.tcEdit = () => { S.tc = setting('팀코드', ''); render(); };
A.tcSave = async () => { if (await act({ act: 'teamCode', code: (S.tc || '').trim() }, '코드를 바꿨어요')) { S.tc = null; render(); } };
A.accReset = async d => { if (confirm(`${pName(d.id)} 선수의 비밀번호를 초기화할까요?\n선수는 팀 코드로 다시 시작해야 해요.`) && await act({ act: 'accReset', id: d.id }, '초기화했어요')) render(); };
A.accUnlock = async d => { if (await act({ act: 'accUnlock', id: d.id }, '잠금을 풀었어요')) render(); };

/* ── 대회 서류: 창 열기·닫기, 사진 확인, 반려, PDF ── */
const winOpen = t => { const end = t.마감일 || t.종료일 || t.시작일; return t.창상태 !== '닫힘' && (!end || end >= today()); };
const winTag = t => winOpen(t) ? '<span class="tag" style="background:var(--grnbg);color:var(--grn)">선수 앱 열림</span>' : '<span class="tag" style="background:var(--line);color:var(--mut)">선수 앱 닫힘</span>';
const docFull = d => d === '학폭서약서' ? '서약서' : d;
/** 참가대회 화면 안에 들어가는 선수 앱 카드 */
const tourPanel = (t, p) => {
  const open = winOpen(t), shots = d => p.ps.filter(x => { const s = docRow(t.id, x.id, d); return s && s.제출 === 'Y' && s.파일id; }).length;
  return `<div class="card"><div class="sb" style="align-items:center"><span class="h">선수 앱 서류제출</span>${winTag(t)}</div>
    <button class="b sm ${open ? '' : 'on'}" data-a="winSet" data-id="${t.id}" data-o="${open ? '' : '1'}">${open ? '제출 창 닫기' : '제출 창 열기'}</button>
    ${p.docs.map(d => `<button class="b sm" data-a="docPdf" data-id="${t.id}" data-d="${esc(d)}" ${shots(d) ? '' : 'disabled'}>${esc(docFull(d))} PDF로 받기 · 사진 ${shots(d)}명</button>`).join('')}</div>`;
};
A.winSet = async d => {
  const t = byId('참가대회', d.id), open = !!d.o;
  if (open && t.마감일 && t.마감일 < today()) { toast('마감일이 지났어요 · 마감일을 먼저 바꿔 주세요'); return openSheet('tour', { tid: t.id, tn: null }); }
  if (await act({ act: 'tourOpen', id: t.id, open }, open ? '제출 창을 열었어요' : '제출 창을 닫았어요')) render();
};
/** 칸 모양: 사진이 있으면 눌러서 보고, 없으면 전처럼 ✓/✗ 바꾸기 */
const docCell = (tid, x, d) => {
  const s = docRow(tid, x.id, d) || {}, y = s.제출 === 'Y', rej = !y && s.상태 === '반려';
  return `<button class="b sm" data-a="${s.파일id ? 'docOpen' : 'docTog'}" data-id="${s.id || ''}" data-p="${x.id}" data-d="${esc(d)}" aria-label="${esc(x.이름 + ' ' + d + ' ' + (y ? '제출' : rej ? '반려' : '미제출'))}" style="border-width:1px;font-size:${rej ? 12 : 16}px;font-weight:900;border-color:${y ? '#cfe6d9' : '#f0c9c4'};background:${y ? 'var(--grnbg)' : 'var(--redbg)'};color:${y ? 'var(--grn)' : 'var(--red)'}">${y ? '✓' : rej ? '반려' : '✗'}${s.파일id && y ? '<span style="font-size:11px">사진</span>' : ''}</button>`;
};
A.docOpen = d => { openSheet('docShot', { sid: d.id, why: '' }); const s = byId('서류제출', d.id); if (s) loadImgs('doc', [s]).catch(imgFail); };
SH.docShot = () => {
  const s = byId('서류제출', S.sid); if (!s) return '<div class="empty">지워진 서류예요</div>'; const p = byId('선수', s.선수id) || {};
  return `<div class="sb"><span class="big">${esc(p.배번 || '')} ${esc(p.이름 || '')} · ${esc(docFull(s.서류))}</span><button class="b xsm" data-a="closeSheet">닫기 ✕</button></div>
    <span class="s">${s.제출 === 'Y' ? `${esc(s.올린시각)} 올림` : `반려 · ${esc(s.반려사유)}`}</span>${imgBox(s.파일id, 520)}
    ${s.제출 === 'Y' ? `<div class="col"><span class="q">다시 받기 (반려)</span>${inp('why', '사유 (예: 도장이 안 보여요)', 'maxlength="200"')}<div class="g2">${['글씨가 안 보여요', '종이가 잘렸어요'].map(x => `<button class="b xsm" data-a="set" data-k="why" data-v="${x}">${x}</button>`).join('')}</div><button class="b dan" data-a="docReject">반려하기</button></div>` : ''}`;
};
A.docReject = async () => { const s = byId('서류제출', S.sid), why = (S.why || '').trim(); if (!why) return toast('사유를 적어 주세요'); if (await act({ act: 'docReject', id: s.id, reason: why, at: s.올린시각 }, '반려했어요')) S.sheet = null; render(); };

/** 사진(JPEG)들을 한 쪽에 한 장씩 넣은 PDF */
async function jpegPdf(list) {
  const enc = new TextEncoder(), parts = [], off = []; let len = 0;
  const put = x => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; }, obj = (n, f) => { off[n] = len; put(`${n} 0 obj\n`); f(); put('\nendobj\n'); };
  put('%PDF-1.4\n'); obj(1, () => put('<</Type/Catalog/Pages 2 0 R>>')); obj(2, () => put(`<</Type/Pages/Count ${list.length}/Kids[${list.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>`));
  for (let i = 0; i < list.length; i++) {
    const n = 3 + i * 3, im = new Image(); await new Promise((ok, no) => { im.onload = ok; im.onerror = () => no(new Error('사진을 읽지 못했어요')); im.src = list[i]; });
    const bin = atob(list[i].split(',')[1]), b = new Uint8Array(bin.length); for (let k = 0; k < bin.length; k++) b[k] = bin.charCodeAt(k);
    const w = im.naturalWidth, h = im.naturalHeight, W = w > h ? 842 : 595, H = w > h ? 595 : 842, k = Math.min((W - 24) / w, (H - 24) / h), c = `q ${(w * k).toFixed(2)} 0 0 ${(h * k).toFixed(2)} ${((W - w * k) / 2).toFixed(2)} ${((H - h * k) / 2).toFixed(2)} cm /I Do Q`;
    obj(n, () => put(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Resources<</XObject<</I ${n + 1} 0 R>>>>/Contents ${n + 2} 0 R>>`));
    obj(n + 1, () => { put(`<</Type/XObject/Subtype/Image/Width ${w}/Height ${h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${b.length}>>\nstream\n`); put(b); put('\nendstream'); });
    obj(n + 2, () => put(`<</Length ${c.length}>>\nstream\n${c}\nendstream`));
  }
  const at = len, total = 3 + list.length * 3; put(`xref\n0 ${total}\n0000000000 65535 f \n`); for (let i = 1; i < total; i++) put(String(off[i]).padStart(10, '0') + ' 00000 n \n');
  put(`trailer\n<</Size ${total}/Root 1 0 R>>\nstartxref\n${at}\n%%EOF`); return new Blob(parts, { type: 'application/pdf' });
}
let PDF = null;
A.docPdf = async (d, el) => {
  const t = byId('참가대회', d.id), p = docProgress(t), rows = p.ps.map(x => docRow(t.id, x.id, d.d)).filter(s => s && s.제출 === 'Y'), has = rows.filter(s => s.파일id); el.disabled = true;
  try {
    toast(`사진 ${has.length}장 모으는 중…`); await loadImgs('doc', has); if (has.some(s => !IMG.has(s.파일id))) throw new Error('못 불러온 사진이 있어요. 다시 눌러 주세요');
    PDF = { blob: await jpegPdf(has.map(s => IMG.get(s.파일id))), name: `${t.대회명} ${docFull(d.d)} 전체.pdf`.replace(/[\\/:*?"<>|]/g, ' '), n: has.length, out: p.ps.length - has.length }; openSheet('pdf');
  } catch (e) { toast(e.message); }
  el.disabled = false;
};
SH.pdf = () => `<div class="sb"><span class="big">PDF가 준비됐어요</span><button class="b xsm" data-a="closeSheet">닫기 ✕</button></div><b>${esc(PDF.name)}</b><span class="s">${PDF.n}명 · 한 쪽에 한 명${PDF.out ? ` · 사진이 없는 ${PDF.out}명은 빠졌어요` : ''}</span><button class="b pri" data-a="pdfSave">저장</button><button class="b" data-a="pdfShare">공유</button>`;
A.pdfSave = () => { const a = document.createElement('a'), u = URL.createObjectURL(PDF.blob); a.href = u; a.download = PDF.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); };
A.pdfShare = async () => { const f = new File([PDF.blob], PDF.name, { type: 'application/pdf' }); if (!navigator.canShare || !navigator.canShare({ files: [f] })) return A.pdfSave(); try { await navigator.share({ files: [f] }); } catch (e) { if (e.name !== 'AbortError') toast('공유가 안 돼요 · 저장을 눌러 주세요'); } };

/* ── 경기보고서 ── */
const repOf = eid => T('경기보고서').filter(r => r.일정id === eid);
const unseen = r => !T('보고서확인').some(c => c.보고서id === r.id && c.스태프id === meId());
const newReports = () => T('경기보고서').filter(unseen);
const repEvents = () => { const from = setting('보고서시작일', '9999'), td = today(), have = new Set(T('경기보고서').map(r => r.일정id)); return T('일정').filter(e => isMatch(e) && (have.has(e.id) || e.취소 !== 'Y' && e.날짜 >= from && e.날짜 <= td)).sort((a, b) => b.날짜.localeCompare(a.날짜)); };
const repTargets = e => players().filter(p => hasGrade(e.학년, p.학년));
const NEW = '<span class="tag" style="background:var(--red);color:#fff">새 글</span>';
const evHead = e => e ? `${mdw(e.날짜)} vs ${esc(e.상대 || '미정')}` : '지워진 경기';
const filters = () => `<div class="tabs">${[['', '전체'], ['3', '3학년'], ['2', '2학년'], ['1', '1학년']].map(([v, l]) => btn(l, 'g', v, S.g, 'sm')).join('')}</div>`;
const posFilter = () => `<div class="tabs">${[['', '전체'], ['GK', 'GK'], ['DF', 'DF'], ['MF', 'MF'], ['FW', 'FW']].map(([v, l]) => btn(l, 'pos', v, S.pos, 'xsm')).join('')}</div>`;
const inFilter = p => p && (!S.g || p.학년 === S.g) && (!S.pos || p.포지션 === S.pos);
/** 이모지 줄: 선생님마다 하나, 다시 누르면 취소 */
const emojiRow = (tab, key, id, a) => { const rs = T(tab).filter(r => r[key] === id && r.이모지); return `<div class="emo">${EMOJI.map(m => { const who = rs.filter(r => r.이모지 === m), mine = who.some(r => r.스태프id === meId()); return `<button class="${mine ? 'on' : ''}" data-a="${a}" data-id="${id}" data-m="${m}" title="${esc(who.map(r => (byId('스태프', r.스태프id) || {}).이름 || '').join(', '))}" aria-pressed="${mine}">${m}${who.length ? `<b>${who.length}</b>` : ''}</button>`; }).join('')}</div>`; };
function repCard(r, head) {
  const cs = T('보고서댓글').filter(c => c.보고서id === r.id), long = RQ.reduce((n, [k]) => n + (r[k] || '').length, 0) > 220 || RQ.some(([k]) => (r[k] || '').split('\n').length > 4), open = (S.open || {})[r.id], k = 'c_' + r.id;
  return `<div class="card"><div class="sb" style="align-items:center"><b style="font-size:15px">${head}</b>${(S.news || []).includes(r.id) ? NEW : `<span class="xs">${esc(r.작성시각.slice(5))}</span>`}</div>
    <div class="rep ${long && !open ? 'fold' : ''}">${RQ.filter(([q]) => r[q]).map(([q, l]) => `<div><span class="s" style="font-weight:900">${l}</span><p>${esc(r[q].trim())}</p></div>`).join('')}</div>
    ${long ? `<button class="b xsm" data-a="repFold" data-id="${r.id}">${open ? '접기' : '더 보기'}</button>` : ''}
    ${emojiRow('보고서반응', '보고서id', r.id, 'repReact')}
    ${cs.map(c => `<div class="cmt"${c.보내는중 ? ' style="opacity:.55"' : ''}><span class="s"><b class="navy">${esc(c.이름)}</b> · ${c.보내는중 ? '저장 중' : esc(c.작성시각.slice(5))}</span><p>${esc(c.내용.trim())}</p></div>`).join('')}
    <div class="row"><input class="in" data-m="${k}" value="${esc(S[k] || '')}" placeholder="댓글" maxlength="1000"><button class="b on" data-a="repComment" data-id="${r.id}" style="flex:none;padding:0 16px">남기기</button></div></div>`;
}
A.repFold = d => { S.open = { ...(S.open || {}), [d.id]: !(S.open || {})[d.id] }; render(); };
A.repReact = d => tapEmoji('보고서반응', '보고서id', 'react', d);
A.repComment = async d => { const k = 'c_' + d.id, t = (S[k] || '').trim(); if (!t) return toast('댓글을 적어 주세요'); if (!API) return toast('체험 모드에서는 안 돼요');
  const c = { id: newId(), 보고서id: d.id, 스태프id: meId(), 이름: ME.이름, 내용: t, 작성시각: nowStr(), 보내는중: 'Y' }, out = () => { const i = SAY.indexOf(c); if (i >= 0) SAY.splice(i, 1); };
  SAY.push(c); DB.보고서댓글.push(c); S[k] = ''; render();
  line(async () => { try { await send({ act: 'comment', id: d.id, text: t }, out); calm(); } catch (e) { out(); DB.보고서댓글 = DB.보고서댓글.filter(x => x !== c); if (!S[k]) S[k] = t; toast('댓글이 저장 안 됐어요 · 다시 눌러 주세요'); render(); } });
};
/** 열어 본 보고서는 새 글 표시를 지운다. 이번 화면에서는 어떤 것이 새 글이었는지 남겨 둔다 */
function markSeen(rows) {
  const ids = rows.filter(unseen).map(r => r.id); if (!ids.length || !API) return;
  S.news = [...new Set([...(S.news || []), ...ids])]; ids.forEach(id => DB.보고서확인.push({ id: 'tmp' + id, 보고서id: id, 스태프id: meId() }));
  api({ user: ME.이름, act: 'seen', ids }).catch(() => {}); render();
}
R.reports = r => {
  if (waiting()) return bar('경기보고서', '#/', '홈') + loading();
  init({ v: r.q.v || 'g', g: '', pos: '' });
  const es = repEvents(), byP = players(S.g).filter(inFilter).map(p => ({ p, rs: T('경기보고서').filter(x => x.선수id === p.id) }));
  return bar('경기보고서', '#/', '홈') + `<div class="pg"><div class="tabs">${btn('경기별', 'v', 'g', S.v, 'sm')}${btn('선수별', 'v', 'p', S.v, 'sm')}</div>
    ${S.v === 'g' ? es.map(e => { const tg = repTargets(e), rs = repOf(e.id), wrote = new Set(rs.map(x => x.선수id)), miss = tg.filter(p => !wrote.has(p.id)), n = rs.filter(unseen).length;
      return `<a class="card" href="#/report/${e.id}"><div class="sb" style="align-items:center"><b style="font-size:15px">${evHead(e)}</b>${n ? `<span class="tag" style="background:var(--red);color:#fff">새 글 ${n}</span>` : ''}</div><span class="s">${esc(e.종류)} · ${esc(gl(e.학년) || '전 학년')}</span><div class="sb"><span>제출 <b class="grn">${rs.length}명</b> · 미제출 <b class="${miss.length ? 'red' : ''}">${miss.length}명</b></span></div>${miss.length ? `<span class="s">${miss.map(p => esc(p.이름)).join(', ')}</span>` : ''}</a>`; }).join('') || '<div class="empty">아직 보고서를 쓸 경기가 없어요</div>'
    : filters() + posFilter() + (byP.map(({ p, rs }) => { const n = rs.filter(unseen).length; return `<a class="li" href="#/report-player/${p.id}"><span class="no">${esc(p.배번)}</span><b class="f1" style="font-size:15px">${esc(p.이름)} <span class="s">${p.학년}학년 ${esc(p.포지션)}</span></b>${n ? `<span class="tag" style="background:var(--red);color:#fff">새 글 ${n}</span>` : ''}<span class="s">${rs.length}개 ›</span></a>`; }).join('') || '<div class="empty">선수가 없어요</div>')}</div>`;
};
R.reports.after = same => { if (!same) autoFresh(); };
R.report = r => {
  if (waiting()) return bar('경기보고서', '#/reports', '목록') + loading();
  const e = byId('일정', r.a[0]); if (!e) return bar('경기보고서', '#/reports', '목록') + '<div class="empty">지워진 경기예요</div>';
  init({ v: 'c', g: '', pos: '' });
  const wrote = new Set(repOf(e.id).map(x => x.선수id)), miss = repTargets(e).filter(p => !wrote.has(p.id) && inFilter(p));
  const rs = repOf(e.id).map(x => ({ x, p: byId('선수', x.선수id) })).filter(o => inFilter(o.p)).sort((a, b) => b.p.학년 - a.p.학년 || num(a.p.배번) - num(b.p.배번));
  return bar(`vs ${e.상대 || '미정'}`, '#/reports', '목록') + `<div class="pg"><div class="card"><b style="font-size:15px">${evHead(e)}</b><span class="s">${esc(e.종류)} · 제출 ${rs.length}명 · 미제출 ${miss.length}명</span>${miss.length ? `<span class="s">미제출 ${miss.map(p => esc(p.이름)).join(', ')}</span>` : ''}</div>
    <div class="tabs">${btn('선수마다', 'v', 'c', S.v, 'sm')}${btn('항목별 모아 보기', 'v', 'q', S.v, 'sm')}</div>${filters()}${posFilter()}
    ${!rs.length ? '<div class="empty">아직 낸 보고서가 없어요</div>' : S.v === 'c' ? rs.map(({ x, p }) => repCard(x, `${esc(p.배번)} ${esc(p.이름)} <span class="s">${p.학년}학년 ${esc(p.포지션)}</span>`)).join('')
      : RQ.map(([k, l]) => `<div class="card"><span class="h">${l}</span>${rs.filter(o => o.x[k]).map(({ x, p }) => `<div class="cmt"><span class="s"><b class="navy">${esc(p.배번)} ${esc(p.이름)}</b> · ${p.학년}학년 ${esc(p.포지션)}</span><p>${esc(x[k].trim())}</p></div>`).join('') || '<span class="s">적은 선수가 없어요</span>'}</div>`).join('')}</div>`;
};
R.report.after = r_ => { markSeen(repOf(parse().a[0])); if (!r_) autoFresh(); };
R['report-player'] = r => {
  if (waiting()) return bar('경기보고서', '#/reports?v=p', '목록') + loading();
  const p = byId('선수', r.a[0]); if (!p) return bar('경기보고서', '#/reports?v=p', '목록') + '<div class="empty">없는 선수예요</div>';
  init({}); const d = x => (byId('일정', x.일정id) || {}).날짜 || '', rs = T('경기보고서').filter(x => x.선수id === p.id).sort((a, b) => d(b).localeCompare(d(a)));
  return bar(p.이름, '#/reports?v=p', '목록') + `<div class="pg"><span class="s">${p.학년}학년 · ${esc(p.배번)}번 · ${esc(p.포지션)} · 보고서 ${rs.length}개</span>${rs.map(x => repCard(x, evHead(byId('일정', x.일정id)))).join('') || '<div class="empty">아직 쓴 보고서가 없어요</div>'}</div>`;
};
R['report-player'].after = same => { markSeen(T('경기보고서').filter(x => x.선수id === parse().a[0])); if (!same) autoFresh(); };

/* ── 개인운동 ── */
R.works = r => {
  if (waiting()) return bar('개인운동', '#/', '홈') + loading();
  init({ d: r.q.d || today(), g: '' });
  const ps = players(S.g), ids = new Set(ps.map(p => p.id)), ws = T('개인운동').filter(w => w.날짜 === S.d && ids.has(w.선수id)).sort((a, b) => b.작성시각.localeCompare(a.작성시각)), did = new Set(ws.map(w => w.선수id)), miss = ps.filter(p => !did.has(p.id));
  return bar('개인운동', '#/', '홈') + `<div class="pg"><div class="card"><div class="sb" style="align-items:center"><button class="b xsm" data-a="workNav" data-n="-1" aria-label="전날" style="width:44px;height:40px;font-size:20px">‹</button><b style="font-size:16px">${mdw(S.d)}${S.d === today() ? ' · 오늘' : ''}</b><button class="b xsm" data-a="workNav" data-n="1" aria-label="다음 날" ${S.d >= today() ? 'disabled' : ''} style="width:44px;height:40px;font-size:20px">›</button></div></div>${filters()}
    <div class="card"><span>올림 <b class="grn">${did.size}명</b> · 안 올림 <b>${miss.length}명</b></span>${miss.length ? `<span class="s">${miss.map(p => esc(p.이름)).join(', ')}</span>` : ''}</div>
    ${ws.map(w => { const p = byId('선수', w.선수id); return `<div class="card"><div class="sb"><b style="font-size:15px">${esc(p.배번)} ${esc(p.이름)} <span class="s">${p.학년}학년</span></b><span class="xs">${esc(w.작성시각.slice(11))}</span></div><span style="font-size:15px">${esc(w.내용.trim())}</span>${w.파일id ? imgBox(w.파일id) : ''}${emojiRow('개인운동반응', '운동id', w.id, 'workReact')}</div>`; }).join('') || '<div class="empty">올린 선수가 없어요</div>'}</div>`;
};
R.works.after = same => { const g = S.g, d = S.d, rows = T('개인운동').filter(w => w.날짜 === d && w.파일id && !IMG.has(w.파일id) && (!g || (byId('선수', w.선수id) || {}).학년 === g)), k = d + g + rows.length; if (rows.length && S.imgFor !== k) { S.imgFor = k; loadImgs('work', rows).catch(imgFail); } if (!same) autoFresh(); };
A.workNav = d => { const n = addDays(S.d, +d.n); if (n <= today()) { S.d = n; render(); } };
A.workReact = d => tapEmoji('개인운동반응', '운동id', 'workReact', d);
