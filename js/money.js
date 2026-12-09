'use strict';
/* ───────── 회비 · 수금 · 풋살장 정산 ───────── */
const feeRow = (pid, m) => T('회비').find(f => f.선수id === pid && f.연월 === m);
const feePaid = (pid, m) => { const f = feeRow(pid, m); return !!f && f.납부 === 'Y'; };
const colTargets = it => { const ids = it.대상선수 ? (J(it.대상선수, null) || String(it.대상선수).split(',')).map(x => String(x).trim()).filter(Boolean) : null; return ids && ids.length ? ids.map(i => byId('선수', i)).filter(p => p && p.활성 !== 'N') : (it.대상학년 || '1,2,3').split(',').flatMap(g => players(g)); };
const colRow = (iid, pid) => T('수금납부').find(c => c.항목id === iid && c.선수id === pid);
const colPaid = (iid, pid) => { const c = colRow(iid, pid); return !!c && c.납부 === 'Y'; };
const colStat = it => { const ps = colTargets(it), paid = ps.filter(p => colPaid(it.id, p.id)).length; return { ps, paid, unpaid: ps.length - paid, total: paid * num(it.금액), done: ps.length > 0 && paid === ps.length }; };
const payBtn = (label, paid, act, data) => `<button class="b" data-a="${act}" ${data} style="justify-content:space-between;padding:0 12px;border-color:${paid ? '#cfe6d9' : '#f0c9c4'};background:${paid ? 'var(--grnbg)' : 'var(--redbg)'};color:${paid ? 'var(--grn)' : 'var(--red)'}"><span class="el">${label}</span><b class="nw">${paid ? '✓ 납부' : '미납'}</b></button>`;

R.fees = () => {
  init({ tab: 'fee', m: curMonth(), only: '', q: '' });
  const open = T('수금항목').filter(it => !colStat(it).done);
  const tabs = `<div class="tabs">${btn('월 회비', 'tab', 'fee', S.tab, 'sm')}${btn(`수금 항목${open.length ? ' ' + open.length : ''}`, 'tab', 'col', S.tab, 'sm')}</div>`;
  let body;
  if (S.tab === 'fee') {
    const ps = players(), paid = ps.filter(p => feePaid(p.id, S.m)).length;
    body = `<div class="card"><div class="sb" style="align-items:center"><button class="b xsm" data-a="feeNav" data-n="-1" style="width:44px;height:40px;font-size:20px">‹</button><span class="big">${S.m.slice(0, 4)}년 ${+S.m.slice(5)}월 회비</span><button class="b xsm" data-a="feeNav" data-n="1" style="width:44px;height:40px;font-size:20px">›</button></div>
      <div class="row"><div class="stat" style="background:var(--grnbg)"><span class="xs">납부</span><b class="grn">${paid}</b></div><div class="stat" style="background:var(--redbg)"><span class="xs">미납</span><b class="red">${ps.length - paid}</b></div></div>
      <div class="tabs">${btn('미납만 보기', 'only', '1', S.only, 'sm')}${btn('전체 보기', 'only', '', S.only, 'sm')}</div><span class="hint">이름을 누르면 납부 ↔ 미납이 바뀌어요 (잘못 눌렀으면 다시 누르면 돼요)</span></div>
      ${['3', '2', '1'].map(g => { const all = players(g), list = all.filter(p => !S.only || !feePaid(p.id, S.m)); return `<div class="sb"><span class="sec">${g}학년</span><span class="s">납부 ${all.filter(p => feePaid(p.id, S.m)).length} / ${all.length}</span></div><div class="g2">${list.map(p => payBtn(`<span style="font-weight:900">${esc(p.배번)}</span> ${esc(p.이름)}`, feePaid(p.id, S.m), 'feeTog', `data-id="${p.id}" data-m="${S.m}"`)).join('') || '<span class="s">모두 냈어요 ✓</span>'}</div>`; }).join('')}`;
  } else {
    const card = (it, st) => `<a class="card" href="#/collect/${it.id}" style="${st.done ? 'opacity:.7' : ''}"><div class="sb"><b style="font-size:15px">${esc(it.이름)}</b><span class="s">1인 ${won(it.금액)}원</span></div><span class="s">${it.대상선수 ? '지정 선수' : gl(it.대상학년)} ${st.ps.length}명${it.마감일 ? ' · ' + md(it.마감일) + '까지' : ''}</span>
      <div class="row"><div class="bar"><i style="width:${st.ps.length ? st.paid / st.ps.length * 100 : 0}%;background:var(--grn)"></i></div><span class="xs nw grn" style="font-weight:900">납부 ${st.paid}</span><span class="xs nw red" style="font-weight:900">미납 ${st.unpaid}</span></div><span class="s">걷은 금액 <b>${won(st.total)}원</b> · 누르면 선수별 납부 체크</span></a>`;
    const its = T('수금항목').map(it => [it, colStat(it)]);
    body = `<button class="b" data-a="sheet" data-s="colNew">＋ 수금 항목 만들기 (대회비 · 피복비 …)</button>${its.filter(x => !x[1].done).map(x => card(...x)).join('') || '<div class="empty">걷는 중인 항목이 없어요</div>'}
      ${its.some(x => x[1].done) ? '<span class="sec">끝난 항목</span>' + its.filter(x => x[1].done).map(x => card(...x)).join('') : ''}`;
  }
  return bar('회비 · 수금', '#/', '홈') + `<div class="pg"><input class="in" type="search" data-m="q" data-live="fees" value="${esc(S.q)}" placeholder="입금자 이름 (선수 · 아버지 · 어머니)">
    <div id="live" class="col" style="gap:8px">${L.fees()}</div>${tabs}${body}</div>`;
};
L.fees = () => {
  const q = (S.q || '').trim();
  if (!q) return '<span class="hint">통장에 찍힌 이름을 그대로 치면 누구 부모님인지 찾아서 회비·수금 미납이 한 번에 떠요</span>';
  const hit = players().map(p => { const f = [['선수', p.이름], ['아버지', p.부이름], ['어머니', p.모이름], ['보호자', p.보호자이름]].find(([, n]) => n && n.includes(q)); return f && [p, f]; }).filter(Boolean).slice(0, 6);
  if (!hit.length) return `<div class="card"><span class="s">"${esc(q)}" 으로 찾은 사람이 없어요</span></div>`;
  const m = S.m || curMonth();
  return `<span class="s">"${esc(q)}" 으로 찾은 사람 ${hit.length}명</span>` + hit.map(([p, [role, n]]) => `<div class="card"><b>${esc(p.이름)} <span class="s">${p.학년}학년 ${esc(p.배번)}번${role !== '선수' ? ` · ${role} ${esc(n)}` : ''}</span></b>
    ${payBtn(`${+m.slice(5)}월 회비`, feePaid(p.id, m), 'feeTog', `data-id="${p.id}" data-m="${m}" data-lv="1"`)}
    ${T('수금항목').filter(it => colTargets(it).some(x => x.id === p.id)).map(it => payBtn(`${esc(it.이름)} ${won(it.금액)}원`, colPaid(it.id, p.id), 'colTog', `data-i="${it.id}" data-id="${p.id}" data-lv="1"`)).join('')}</div>`).join('');
};
A.feeNav = d => { S.m = addMonth(S.m, +d.n); render(); };
A.feeTog = d => { const f = feeRow(d.id, d.m); save('회비', f ? { ...f, 납부: f.납부 === 'Y' ? 'N' : 'Y' } : { 선수id: d.id, 연월: d.m, 납부: 'Y' }); render(); };
A.colTog = d => { const c = colRow(d.i, d.id); save('수금납부', c ? { ...c, 납부: c.납부 === 'Y' ? 'N' : 'Y' } : { 항목id: d.i, 선수id: d.id, 납부: 'Y' }); render(); };
SH.colNew = () => { if (S.cg == null) Object.assign(S, { cn: '', ca: '', cg: '1,2,3', cd: '' }); const gs = S.cg.split(',').filter(Boolean);
  return `<div class="sb"><span class="big">수금 항목 만들기</span><button class="b xsm" data-a="closeSheet">닫기 ✕</button></div>
  <label class="col"><span class="q">이름</span>${inp('cn', '예) 동계 피복비')}</label><label class="col"><span class="q">1인 금액 (원)</span>${inp('ca', '150000', 'inputmode="numeric"')}</label>
  <div class="col"><span class="q">대상 학년</span><div class="g3">${['1', '2', '3'].map(g => `<button class="b ${gs.includes(g) ? 'on' : ''}" data-a="cgTog" data-g="${g}">${g}학년${gs.includes(g) ? ' ✓' : ''}</button>`).join('')}</div></div>
  <label class="col"><span class="q">마감일 (안 써도 돼요)</span><input class="in" type="date" data-m="cd" value="${esc(S.cd)}"></label><button class="b pri" data-a="colSave">만들기</button>`; };
A.cgTog = d => { const s = new Set(S.cg.split(',').filter(Boolean)); s.has(d.g) ? s.delete(d.g) : s.add(d.g); S.cg = ['1', '2', '3'].filter(g => s.has(g)).join(','); render(); };
A.colSave = () => { if (!(S.cn || '').trim()) return toast('이름을 적어 주세요'); if (!num(S.ca)) return toast('금액을 적어 주세요'); if (!S.cg) return toast('학년을 골라 주세요');
  const it = save('수금항목', { 이름: S.cn.trim(), 금액: String(num(S.ca)), 대상학년: S.cg, 대상선수: '', 마감일: S.cd || '' }); toast('만들었어요'); go(`#/collect/${it.id}`); };
R.collect = r => {
  const it = byId('수금항목', r.a[0]); if (!it) return bar('수금', '#/fees', '수금') + '<div class="empty">지워진 항목이에요</div>';
  init({ only: '' }); const st = colStat(it);
  return bar('수금 항목', '#/fees', '수금') + `<div class="pg"><div class="card"><div class="sb"><span class="big">${esc(it.이름)}</span><span>1인 <b>${won(it.금액)}원</b></span></div><span class="s">${gl(it.대상학년)} ${st.ps.length}명${it.마감일 ? ' · ' + mdw(it.마감일) + '까지' : ''} · 만든 사람 ${esc(it.작성자)}</span>
    <div class="row"><div class="stat" style="background:var(--grnbg)"><span class="xs">납부</span><b class="grn">${st.paid}</b></div><div class="stat" style="background:var(--redbg)"><span class="xs">미납</span><b class="red">${st.unpaid}</b></div><div class="stat"><span class="xs">걷은 금액</span><b style="font-size:15px">${won(st.total)}</b></div></div>
    <div class="tabs">${btn('미납만 보기', 'only', '1', S.only, 'sm')}${btn('전체 보기', 'only', '', S.only, 'sm')}</div></div>
    ${['3', '2', '1'].map(g => { const all = st.ps.filter(p => p.학년 === g); if (!all.length) return ''; const list = all.filter(p => !S.only || !colPaid(it.id, p.id)); return `<span class="sec">${g}학년 · 납부 ${all.filter(p => colPaid(it.id, p.id)).length} / ${all.length}</span><div class="g2">${list.map(p => payBtn(`<span style="font-weight:900">${esc(p.배번)}</span> ${esc(p.이름)}`, colPaid(it.id, p.id), 'colTog', `data-i="${it.id}" data-id="${p.id}"`)).join('') || '<span class="s">모두 냈어요 ✓</span>'}</div>`; }).join('')}
    <button class="b dan sm" data-a="colDel" data-id="${it.id}">이 수금 항목 지우기</button></div>`;
};
A.colDel = d => { if (!confirm('이 수금 항목과 납부 체크를 지울까요?')) return; T('수금납부').filter(c => c.항목id === d.id).map(c => c.id).forEach(id => remove('수금납부', id)); remove('수금항목', d.id); rep('#/fees'); };

/* ── 풋살장 ── */
const TXCOL = { 아이엠그라운드: '#2e7d4f', 플랩풋볼: '#2d5bb8', 네이버예약: '#1f8a5b', 주차: '#7a6a3a', '네이버/주차/장기': '#7a6a3a', 장기대관: '#5b4a8a', 세종: '#8a5a9a', 물품대여: '#6b7280', 기타입금: '#6b7280', 'FC현우 대관료': '#0f2a4a', 월세: '#0b0b0c', 전기료: '#b4651f', 세무비용: '#8a4a4a', CCTV: '#7a5a3a', 인건비: '#a4680f', 세금: '#c23a2f', 기타지출: '#6b7280' };
const CAT_IN = ['아이엠그라운드', '플랩풋볼', '네이버예약', '주차', '장기대관', '세종', '물품대여', '기타입금', 'FC현우 대관료'];
const CAT_OUT = ['월세', '전기료', '세무비용', 'CCTV', '인건비', '세금', '기타지출'];
const FILL = 'FC현우 대관료';
const txs = m => T('수익거래').filter(t => !m || t.날짜.slice(0, 7) === m).sort((a, b) => b.날짜.localeCompare(a.날짜) || (b.작성시각 || '').localeCompare(a.작성시각 || ''));
const sumTx = (list, f) => list.filter(f).reduce((s, t) => s + num(t.금액), 0);
const isInc = t => t.구분 === '입금' && t.분류 !== FILL, isExp = t => t.구분 === '출금' && t.분류 !== '월세';
/** 현재 수익 = 마지막으로 입력한 기준 잔액 + 그 뒤 거래 */
function fin() {
  const base = [...T('수익잔액')].sort((a, b) => b.날짜.localeCompare(a.날짜))[0], from = base ? base.날짜 : '';
  const after = T('수익거래').filter(t => t.날짜 > from);
  const bal = (base ? num(base.잔액) : 0) + after.reduce((s, t) => s + (t.구분 === '입금' ? 1 : -1) * num(t.금액), 0);
  const rent = num(setting('월세', 19800000)), m = curMonth();
  return { base, after: after.length, bal, rent, pct: rent ? Math.round(bal / rent * 100) : 0, need: rent - bal, rentPaid: txs(m).some(t => t.구분 === '출금' && t.분류 === '월세') };
}
const txRow = t => `<button class="li" data-a="txDel" data-id="${t.id}" style="text-align:left;padding:9px 12px"><span class="tag" style="background:${TXCOL[t.분류] || '#6b7280'};color:#fff">${esc(t.분류)}</span><div class="f1 col" style="gap:0"><span class="el" style="font-size:13px;font-weight:700">${esc(t.메모 || '—')}</span><span class="xs">${mdw(t.날짜)} · ${esc((t.작성자 || '').replace(/\(.*\)/, ''))}</span></div><b class="nw ${t.구분 === '입금' ? 'grn' : 'red'}">${t.구분 === '입금' ? '+' : '−'}${won(t.금액)}원</b></button>`;
A.txDel = d => { const t = byId('수익거래', d.id); if (confirm(`${mdw(t.날짜)} ${t.분류} ${won(t.금액)}원 — 이 거래를 지울까요?`)) { remove('수익거래', d.id); toast('지웠어요'); render(); } };

R.futsal = () => {
  init({ n: 15 }); const f = fin(), m = curMonth(), mt = txs(m), all = txs(), C = 2 * Math.PI * 48, mo = +m.slice(5);
  const inc = mt.filter(isInc), exp = mt.filter(isExp), top1 = l => { const by = {}; l.forEach(t => by[t.분류] = (by[t.분류] || 0) + num(t.금액)); const e = Object.entries(by).sort((a, b) => b[1] - a[1])[0]; return e ? ` · ${e[0]} ${won(e[1])}` : ''; };
  return bar('풋살장 정산', '#/', '홈', `<a class="lnk" href="#/futsal-months">월별 보기 ›</a>`) + `<div class="pg">
    <div class="card" style="align-items:center;border-color:#cfe6d9"><div style="position:relative;width:150px;height:150px"><svg width="150" height="150" viewBox="0 0 120 120" style="transform:rotate(-90deg)"><circle cx="60" cy="60" r="48" fill="none" stroke="#e3efe8" stroke-width="14"/><circle cx="60" cy="60" r="48" fill="none" stroke="#1f8a5b" stroke-width="14" stroke-linecap="round" stroke-dasharray="${(C * Math.min(Math.max(f.pct, 0), 100) / 100).toFixed(1)} ${C.toFixed(1)}"/></svg><div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center"><span style="font-size:34px;font-weight:900;line-height:1">${f.pct}%</span><span class="xs">월세 목표 달성</span></div></div>
      <span class="s">현재 현우스타디움 수익</span><span class="grn" style="font-size:26px;font-weight:900;line-height:1">${won(f.bal)}원</span>
      <div class="col" style="width:100%;align-items:center;gap:1px;border-radius:12px;background:var(--ambbg);border:1px solid var(--gold);padding:10px"><span class="s">월세 <b>${won(f.rent)}원</b>까지</span><b class="amb" style="font-size:18px">${f.need > 0 ? won(f.need) + '원 더 필요해요' : won(-f.need) + '원 남아요 ✓'}</b></div>
      <span class="xs" style="text-align:center">부족한 만큼 FC현우 대관료로 채워요 (${esc(setting('월세내역', ''))}) · ${mo}월 월세 ${f.rentPaid ? '냄 ✓' : '아직 안 냄'}<br>${f.base ? `${md(f.base.날짜)} 기준 잔액 ${won(f.base.잔액)}원 + 이후 거래 ${f.after}건` : '기준 잔액 없음 · 거래 합계'}</span></div>
    <div class="g2"><button class="b on" data-a="sheet" data-s="txAdd">＋ 거래 추가하기</button><a class="b" href="https://admin.iamground.kr/" target="_blank" rel="noopener">대관 예약현황 ↗</a></div>
    <div class="g2" style="gap:10px"><a class="card" href="#/futsal-detail?m=${m}&t=in" style="gap:3px"><span class="s">${mo}월 수입</span><b class="grn" style="font-size:17px">+${won(sumTx(inc, () => 1))}원</b><span class="xs">입금 ${inc.length}건${top1(inc)}</span><span class="xs navy" style="font-weight:900">자세히 보기 ›</span></a>
      <a class="card" href="#/futsal-detail?m=${m}&t=out" style="gap:3px"><span class="s">${mo}월 지출</span><b class="red" style="font-size:17px">−${won(sumTx(exp, () => 1))}원</b><span class="xs">출금 ${exp.length}건${top1(exp)}</span><span class="xs navy" style="font-weight:900">자세히 보기 ›</span></a></div>
    <div class="sb"><span class="h">전체 거래 내역</span><span class="xs">최신순 · 누르면 지우기</span></div>
    ${all.slice(0, S.n).map(txRow).join('') || '<div class="empty">거래가 없어요</div>'}
    ${all.length > S.n ? `<button class="b sm" data-a="set" data-k="n" data-v="${S.n + 30}">더 보기 (${all.length - S.n}건 남음)</button>` : ''}</div>`;
};
SH.txAdd = () => {
  if (S.xt == null) Object.assign(S, { xt: '입금', xc: '아이엠그라운드', xa: '', xd: today(), xm: '' });
  const td = today(), yd = addDays(td, -1), cats = S.xt === '입금' ? CAT_IN : CAT_OUT, amt = num(S.xa), inn = S.xt === '입금';
  return `<div class="sb"><span class="big">거래 추가하기</span><button class="b xsm" data-a="closeSheet">닫기 ✕</button></div>
    <div class="col"><span class="q">① 들어온 돈인가요, 나간 돈인가요?</span><div class="g2"><button class="b ${inn ? 'on' : ''}" data-a="txType" data-v="입금">입금 (들어옴)</button><button class="b ${inn ? '' : 'redon'}" data-a="txType" data-v="출금">출금 (나감)</button></div></div>
    <div class="col"><span class="q">② 어디${inn ? '서 들어온' : '에 나간'} 돈인가요?</span><div class="g3">${cats.map(c => `<button class="b sm ${S.xc === c ? 'pick' : ''}" data-a="set" data-k="xc" data-v="${c}" style="font-size:12px">${c}</button>`).join('')}</div></div>
    <div class="col"><span class="q">③ 얼마인가요?</span><div class="row"><input class="in f1" id="xa" data-m="xa" value="${amt ? won(amt) : ''}" inputmode="numeric" placeholder="0" style="height:54px;font-size:22px;font-weight:900;text-align:right"><b>원</b></div>
      <div class="g4">${[[10000, '+1만'], [100000, '+10만'], [1000000, '+100만']].map(([n, l]) => `<button class="b sm" data-a="txPlus" data-n="${n}">${l}</button>`).join('')}<button class="b sm dan" data-a="set" data-k="xa" data-v="">지우기</button></div></div>
    <div class="col"><span class="q">④ 언제 ${inn ? '들어왔나요' : '나갔나요'}?</span><div class="g3">${btn('오늘 ' + md(td), 'xd', td, S.xd)}${btn('어제 ' + md(yd), 'xd', yd, S.xd)}<span class="b ${[td, yd].includes(S.xd) ? '' : 'on'}" style="position:relative;overflow:hidden">${[td, yd].includes(S.xd) ? '날짜 고르기' : mdw(S.xd)}<input type="date" data-m="xd" data-c="rerender" value="${esc(S.xd)}" style="position:absolute;inset:0;opacity:0;width:100%;height:100%"></span></div></div>
    <label class="col"><span class="q">⑤ 메모 (안 써도 돼요)</span>${inp('xm', '예) 9월 4주차 정산')}</label>
    <button class="b pri" data-a="txSave">${S.xt} ${won(amt)}원 저장하기</button><span class="hint" style="text-align:center">입금한 사람 이름은 적지 않아요 · 저장하면 바로 수익에 반영돼요</span>`;
};
A.txType = d => { S.xt = d.v; S.xc = (d.v === '입금' ? CAT_IN : CAT_OUT)[0]; render(); };
A.txPlus = d => { S.xa = String(num(S.xa) + +d.n); render(); };
A.txSave = () => { const amt = num(S.xa); if (amt <= 0) return toast('금액을 적어 주세요'); if (!S.xd) return toast('날짜를 골라 주세요');
  save('수익거래', { 날짜: S.xd, 구분: S.xt, 분류: S.xc, 금액: String(amt), 메모: (S.xm || '').trim() }); S.sheet = null; S.xt = null; toast('저장했어요'); render(); };

R['futsal-detail'] = r => {
  const m = r.q.m || curMonth(); init({ t: r.q.t || 'in' }); const inn = S.t === 'in', mo = +m.slice(5);
  const list = txs(m).filter(inn ? isInc : isExp), total = sumTx(list, () => 1), by = {}; list.forEach(t => by[t.분류] = (by[t.분류] || 0) + num(t.금액));
  const cats = Object.entries(by).sort((a, b) => b[1] - a[1]), mx = cats.length ? cats[0][1] : 1;
  const special = txs(m).filter(t => inn ? (t.구분 === '입금' && t.분류 === FILL) : (t.구분 === '출금' && t.분류 === '월세'));
  const pm = addMonth(m, -1), day = m === curMonth() ? today().slice(8) : '31', prev = sumTx(txs(pm).filter(inn ? isInc : isExp), t => t.날짜.slice(8) <= day), diff = total - prev;
  return bar(`${mo}월 ${inn ? '수입' : '지출'}`, '#/futsal', '정산') + `<div class="pg"><div class="tabs">${btn('수입', 't', 'in', S.t, 'sm')}${btn('지출', 't', 'out', S.t, 'sm')}</div>
    <div class="card"><span class="s">${mo}월 풋살장 ${inn ? '수입' : '지출'} 합계 · ${inn ? '입금' : '출금'} ${list.length}건</span><b class="${inn ? 'grn' : 'red'}" style="font-size:26px;line-height:1.1">${won(total)}원</b>
      <span class="xs">${inn ? 'FC현우 대관료 입금은 수입에 안 넣고 따로 표시해요' : '월세는 지출에 안 넣고 따로 표시해요'}${special.length ? ` · ${inn ? FILL : '월세'} <b>${won(sumTx(special, () => 1))}원</b>` : ''}</span></div>
    ${cats.length ? `<div class="card"><span class="h">항목별</span>${cats.map(([n, a]) => `<div class="col" style="gap:3px"><div class="sb"><span style="font-size:13px;font-weight:700">${esc(n)}</span><b>${won(a)}원</b></div><div class="bar" style="height:8px"><i style="height:8px;width:${Math.max(a / mx * 100, 2)}%;background:${TXCOL[n] || '#6b7280'}"></i></div></div>`).join('')}</div>` : ''}
    <div class="sb"><span class="h">${inn ? '입금' : '출금'} 내역</span><span class="xs">최신순 · 누르면 지우기</span></div>${list.map(txRow).join('') || '<div class="empty">내역이 없어요</div>'}
    ${special.length ? `<span class="sec">${inn ? FILL : '월세'} (합계 제외)</span>${special.map(txRow).join('')}` : ''}
    <div class="note"><b>지난달과 비교</b><br>${+pm.slice(5)}월 ${m === curMonth() ? `같은 날(${+day}일)까지` : '전체'} ${inn ? '수입' : '지출'} <b>${won(prev)}원</b> → ${mo}월은 <b>${won(Math.abs(diff))}원 ${diff >= 0 ? '많아요' : '적어요'}</b></div></div>`;
};
R['futsal-months'] = () => {
  const rent = num(setting('월세', 19800000)), cm = curMonth();
  const months = [...new Set([cm, ...T('수익거래').map(t => t.날짜.slice(0, 7)), ...T('수익월').map(x => x.월)])].sort().reverse();
  return bar('월별 보기', '#/futsal', '정산') + `<div class="pg">${months.map(m => { const l = txs(m), inc = sumTx(l, isInc), exp = sumTx(l, isExp), fill = sumTx(l, t => t.구분 === '입금' && t.분류 === FILL), s = T('수익월').find(x => x.월 === m), paid = l.some(t => t.구분 === '출금' && t.분류 === '월세');
    const cur = m === cm, st = s ? ['정산 완료', 'var(--grn)'] : cur ? [`진행 중 · 월세 ${paid ? '냄' : '미납'}`, 'var(--amb)'] : ['정산 전', 'var(--mut)'];
    const pct = s && s.월말잔액 ? num(s.월말잔액) / rent * 100 : inc / rent * 100;
    return `<div class="card"><div class="sb"><span class="big">${m.slice(0, 4)}년 ${+m.slice(5)}월</span><span style="font-size:12px;font-weight:900;color:${st[1]}">${st[0]}</span></div><div class="bar" style="height:8px"><i style="height:8px;width:${Math.min(Math.max(pct, 2), 100)}%;background:${st[1]}"></i></div>
      <div class="sb"><span class="s">수입</span><b>${l.length ? won(inc) + '원' : '—'}</b></div><div class="sb"><span class="s">지출 (월세 제외)</span><b>${l.length ? won(exp) + '원' : '—'}</b></div><div class="sb"><span class="s">FC현우 대관료</span><b>${fill ? won(fill) + '원' : '—'}</b></div>
      ${s ? `<span class="xs">정산표: 월말 잔액 ${won(s.월말잔액)}원 · 부족분 ${won(s.부족분)}원${s.비고 ? ' (' + esc(s.비고) + ')' : ''}</span>` : l.length ? '' : '<span class="xs">거래는 앱에 안 넣음</span>'}
      ${l.length ? `<div class="g2"><a class="b sm" href="#/futsal-detail?m=${m}&t=in">수입 보기</a><a class="b sm" href="#/futsal-detail?m=${m}&t=out">지출 보기</a></div>` : ''}</div>`; }).join('')}
    <span class="hint">막대 = 정산 끝난 달은 월말 잔액 ÷ 월세 ${won(rent)}, 그 외에는 그 달 수입 ÷ 월세</span></div>`;
};
