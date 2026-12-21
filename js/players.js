'use strict';
/* ───────── 선수단 · 선수 상세 ───────── */
R.players = () => {
  init({ g: '', q: '' });
  return bar(`선수단 ${players().length}명`, '#/', '홈') + `<div class="pg">
    <div class="tabs">${[['', '전체'], ['3', '3학년'], ['2', '2학년'], ['1', '1학년'], ['졸업', '졸업생']].map(([v, l]) => btn(l, 'g', v, S.g, 'sm')).join('')}</div>
    <input class="in" data-m="q" data-live="players" value="${esc(S.q)}" placeholder="이름·배번 검색" type="search">
    <a class="b sm" href="#/accounts">선수 앱 계정${T('선수계정').some(a => a.잠김 === 'Y') ? ' · <b class="red">잠긴 선수 있음</b>' : ''}</a>
    <div id="live" class="col" style="gap:8px">${L.players()}</div></div><a class="fab" href="#/player-edit/new" aria-label="선수 추가">+</a>`;
};
/** 명단에서 빠진 선수: 비고 맨 앞의 [졸업 2026] · [탈퇴 2026-12] 표시로 구분 */
const leftOf = p => { if (p.활성 !== 'N') return null; const m = /^\[(졸업|탈퇴)\s*([\d-]*)\]/.exec(p.비고 || ''); return m ? { k: m[1], y: m[2] } : { k: '탈퇴', y: '' }; };
const noteOf = p => (p.비고 || '').replace(/^\[(졸업|탈퇴)[^\]]*\]\s*/, '');
const leftLabel = p => { const l = leftOf(p); return l ? (l.k === '졸업' ? `${l.y ? l.y + ' ' : ''}졸업` : `탈퇴${l.y ? ' ' + l.y : ''}`) : ''; };
L.players = () => {
  const q = (S.q || '').trim(), td = today();
  if (S.g === '졸업') {
    const out = T('선수').filter(p => p.활성 === 'N' && (!q || p.이름.includes(q) || String(p.배번) === q)), row = p => `<a class="li" href="#/player/${p.id}"><span class="no" style="background:var(--line2);color:var(--ink)">${esc(p.배번)}</span><b class="f1" style="font-size:15px">${esc(p.이름)}</b><span class="s">${esc(p.포지션)}</span><span class="s el" style="max-width:90px">${esc(p.학교)}</span></a>`;
    const grads = out.filter(p => leftOf(p).k === '졸업'), quit = out.filter(p => leftOf(p).k !== '졸업'), years = [...new Set(grads.map(p => leftOf(p).y))].sort().reverse();
    const byNo = (a, b) => num(a.배번) - num(b.배번);
    return (years.map(y => { const ps = grads.filter(p => leftOf(p).y === y).sort(byNo); return `<span class="sec">${y ? y + '년 ' : ''}졸업 · ${ps.length}명</span>` + ps.map(row).join(''); }).join('')
      + (quit.length ? `<span class="sec" style="margin-top:14px">탈퇴 · ${quit.length}명</span>` + quit.sort(byNo).map(row).join('') : '')) || '<div class="empty">졸업생이 아직 없어요</div>';
  }
  return ['3', '2', '1'].filter(g => !S.g || S.g === g).map(g => {
    const ps = players(g).filter(p => !q || p.이름.includes(q) || String(p.배번) === q);
    return ps.length ? `<span class="sec">${g}학년 · ${ps.length}명</span>` + ps.map(p => { const a = absOf(p.id, td); return `<a class="li" href="#/player/${p.id}"><span class="no">${esc(p.배번)}</span><b class="f1" style="font-size:15px">${esc(p.이름)}</b><span class="s">${esc(p.포지션)}</span><span class="s el" style="max-width:90px">${esc(p.학교)}</span>${a ? absPill(a) : ''}</a>`; }).join('') : '';
  }).join('') || '<div class="empty">찾는 선수가 없어요</div>';
};
const telBtns = n => n ? `<a class="b xsm" href="tel:${esc(n)}">📞 전화</a><a class="b xsm" href="sms:${esc(n)}">💬 문자</a>` : '';
const parentPhone = p => p.모연락처 || p.부연락처 || p.보호자연락처 || '';
const absDays = a => diffDays(a.시작일, absEnd(a) > today() ? today() : absEnd(a)) + 1;

R.player = r => {
  const p = byId('선수', r.a[0]); if (!p) return bar('선수 정보', '#/players', '선수단') + '<div class="empty">없는 선수예요</div>';
  const td = today(), yr = td.slice(0, 4), cur = absOf(p.id, td);
  const hist = T('불참').filter(a => a.선수id === p.id && a.취소 !== 'Y').sort((a, b) => b.시작일.localeCompare(a.시작일));
  const yh = hist.filter(a => a.시작일.slice(0, 4) === yr), inj = yh.filter(a => a.사유 === '부상');
  const off = events().filter(e => isOfficial(e) && hasResult(e) && e.날짜.slice(0, 4) === yr);
  let app = 0, st = 0, gl_ = 0;
  off.forEach(e => { const en = entryOf(e.id); if (en) { const a = J(en.선발).includes(p.id), b = J(en.후보).includes(p.id); if (a || b) app++; if (a) st++; } gl_ += J(e.득점자).filter(s => s.id === p.id).reduce((x, s) => x + s.n, 0); });
  const ms = T('측정').filter(m => m.선수id === p.id).sort((a, b) => a.날짜.localeCompare(b.날짜));
  const chart = (key, unit) => { const pts = ms.filter(m => m[key] !== '').slice(-6); if (!pts.length) return `<span class="s">${unit === 'cm' ? '키' : '몸무게'} 기록이 없어요</span>`; const vs = pts.map(m => num(m[key])), mn = Math.min(...vs), sp = (Math.max(...vs) - mn) || 1, d = vs[vs.length - 1] - vs[0];
    return `<span class="s" style="font-weight:700">${unit === 'cm' ? '키 (cm)' : '몸무게 (kg)'}</span><div class="bars">${pts.map((m, i) => `<div><b style="color:var(--ink);font-size:11px">${vs[i]}</b><i style="height:${12 + (vs[i] - mn) / sp * 44}px"></i>${m.날짜.slice(2, 7).replace('-', '.')}</div>`).join('')}</div>${pts.length > 1 ? `<span class="xs">${d >= 0 ? '+' : ''}${d.toFixed(1)}${unit} (첫 기록 대비)</span>` : ''}`; };
  const parents = [['아버지', p.부이름, p.부연락처], ['어머니', p.모이름, p.모연락처]].filter(x => x[1] || x[2]);
  if (!parents.length && (p.보호자이름 || p.보호자연락처)) parents.push([p.보호자관계 || '보호자', p.보호자이름, p.보호자연락처]);
  return bar('선수 정보', '#/players', '선수단', `<a class="lnk" href="#/player-edit/${p.id}">✎ 수정</a>`) + `<div class="pg">
    <div class="card" style="background:var(--bk);border-color:var(--bk);color:#fff"><div class="row" style="gap:14px"><span style="font-family:'Bebas Neue',sans-serif;font-size:56px;line-height:1;color:var(--gold)">${esc(p.배번)}</span><div class="col f1" style="gap:2px"><span style="font-size:22px;font-weight:900">${esc(p.이름)} <span class="tag" style="background:var(--gold);color:var(--bk);vertical-align:middle">${esc(p.포지션)}</span></span><span style="font-size:12px;color:#c9ced8">${p.활성 === 'N' ? `<b style="color:var(--gold)">${leftLabel(p)}</b> · 당시 ${p.학년}학년` : p.학년 + '학년'} · ${esc(p.학교)}</span></div></div>
      <div class="g3" style="font-size:11px;color:#c9ced8"><span>생년월일<br><b style="color:#fff;font-size:13px">${esc(p.생년월일 || '-')}</b></span><span>키<br><b style="color:#fff;font-size:13px">${p.신장 ? esc(p.신장) + 'cm' : '-'}</b></span><span>몸무게<br><b style="color:#fff;font-size:13px">${p.몸무게 ? esc(p.몸무게) + 'kg' : '-'}</b></span></div></div>
    ${cur ? `<div class="card" style="background:var(--redbg);border-color:#f0c9c4"><div class="row">${absPill(cur)}<b class="f1">${esc(cur.부위 || cur.사유)} · ${md(cur.시작일)}부터 ${diffDays(cur.시작일, td) + 1}일째</b></div><span class="s">연락받은 사람 ${esc(cur.연락받은사람)}${cur.메모 ? ' · 메모: ' + esc(cur.메모) : ''}${cur.종료일 ? ' · ' + md(cur.종료일) + '까지' : ''}</span><button class="b sm on" data-a="absReturn" data-id="${cur.id}">복귀 처리</button></div>` : ''}
    <div class="card"><span class="h">선수 연락처</span><div class="row"><b class="f1" style="font-size:15px">${esc(p.연락처 || '없음')}</b>${telBtns(p.연락처)}</div></div>
    <div class="card"><span class="h">부모님</span>${parents.map(([role, n, ph]) => `<div class="row"><div class="f1 col" style="gap:0"><span><b>${esc(n || '-')}</b> <span class="s">${esc(role)}</span></span><span>${esc(ph || '번호 없음')}</span></div>${telBtns(ph)}</div>`).join('') || '<span class="s">등록된 연락처가 없어요</span>'}</div>
    <div class="card"><span class="h">${yr} 공식경기 기록 (리그 · 대회만)</span><div class="row"><div class="stat"><b>${app}</b><span class="xs">명단</span></div><div class="stat"><b>${st}</b><span class="xs">선발</span></div><div class="stat"><b>${gl_}</b><span class="xs">득점</span></div><div class="stat"><b>${yh.length}</b><span class="xs">불참</span></div></div><span class="xs">리그·대회 경기 중 결과와 엔트리를 입력한 것만 집계 (연습경기 제외)</span></div>
    <div class="card"><div class="sb"><span class="h">불참·부상 이력 · 올해 부상 ${inj.length}회 · 총 ${inj.reduce((s, a) => s + absDays(a), 0)}일</span><a class="s navy" style="font-weight:900" href="#/absence?p=${p.id}">+ 불참 추가</a></div>
      ${hist.slice(0, 8).map(a => `<div class="row">${absPill(a)}<div class="f1 col" style="gap:0"><b style="font-size:13px">${esc(a.부위 || a.사유)}</b><span class="xs">${esc(a.메모)}</span></div><span class="xs nw">${md(a.시작일)} ~ ${a.종료일 ? md(a.종료일) : absEnd(a) > td ? '' : md(a.시작일)}</span><span class="s nw" style="font-weight:700">${absDays(a)}일</span><button class="b xsm dan" data-a="absDel" data-id="${a.id}" style="height:28px;padding:0 8px">✕</button></div>`).join('') || '<span class="s">기록이 없어요</span>'}</div>
    <div class="card"><div class="sb"><span class="h">키 · 몸무게 변화</span><a class="s navy" style="font-weight:900" data-a="sheet" data-s="measure">+ 측정 추가</a></div>${chart('키', 'cm')}${chart('몸무게', 'kg')}</div>
    ${noteOf(p) ? `<div class="card"><span class="h">비고</span><span>${esc(noteOf(p))}</span></div>` : ''}
    ${p.활성 === 'N' ? `<button class="b sm" data-a="pActive" data-id="${p.id}">현재 선수 명단에 다시 올리기</button>` : `<div class="g2"><button class="b sm" data-a="pLeave" data-id="${p.id}" data-k="졸업">졸업 처리</button><button class="b dan sm" data-a="pLeave" data-id="${p.id}" data-k="탈퇴">탈퇴 처리</button></div><span class="hint" style="text-align:center">졸업·탈퇴한 선수는 선수단의 "졸업생" 칸에 보관되고 기록은 그대로 남아요</span>`}</div>`;
};
A.absReturn = d => { const a = byId('불참', d.id), y = addDays(today(), -1); save('불참', { ...a, 종료일: y < a.시작일 ? a.시작일 : y }); toast('복귀 처리했어요'); render(); };
A.absDel = d => { if (confirm('이 불참 기록을 지울까요?')) { save('불참', { ...byId('불참', d.id), 취소: 'Y' }); render(); } };
A.pActive = d => { const p = byId('선수', d.id); if (!confirm(`${p.이름} 선수를 현재 선수 명단에 다시 올릴까요?`)) return; save('선수', { ...p, 활성: 'Y', 비고: noteOf(p) }); render(); };
A.pLeave = d => { const p = byId('선수', d.id), td = today(); if (!confirm(`${p.이름} 선수를 ${d.k} 처리할까요?\n졸업생 칸으로 옮겨지고 기록은 그대로 남아요.`)) return; save('선수', { ...p, 활성: 'N', 비고: `[${d.k} ${d.k === '졸업' ? td.slice(0, 4) : td.slice(0, 7)}] ${noteOf(p)}`.trim() }); toast(`${d.k} 처리했어요`); rep('#/players'); };
SH.measure = () => { if (S.md == null) { S.md = today(); S.mh = ''; S.mw = ''; } return `<div class="sb"><span class="big">측정 추가</span><button class="b xsm" data-a="closeSheet">닫기 ✕</button></div>
  <label class="col"><span class="q">측정한 날</span><input class="in" type="date" data-m="md" value="${esc(S.md)}"></label>
  <div class="g2"><label class="col"><span class="q">키 (cm)</span>${inp('mh', '168', 'inputmode="decimal"')}</label><label class="col"><span class="q">몸무게 (kg)</span>${inp('mw', '54', 'inputmode="decimal"')}</label></div>
  <button class="b pri" data-a="measureSave">저장</button><span class="hint">둘 중 하나만 적어도 돼요 · 가장 최근 값이 선수 정보에 반영돼요</span>`; };
A.measureSave = () => {
  const p = byId('선수', parse().a[0]), h = num(S.mh), w = num(S.mw);
  if (!h && !w) return toast('키나 몸무게를 적어 주세요');
  save('측정', { 선수id: p.id, 날짜: S.md, 키: h ? String(h) : '', 몸무게: w ? String(w) : '' });
  const last = T('측정').filter(m => m.선수id === p.id).sort((a, b) => b.날짜.localeCompare(a.날짜));
  const lh = last.find(m => m.키 !== ''), lw = last.find(m => m.몸무게 !== '');
  save('선수', { ...p, 신장: lh ? lh.키 : p.신장, 몸무게: lw ? lw.몸무게 : p.몸무게 });
  S.sheet = null; S.md = null; toast('저장했어요'); render();
};

const PF = [['이름', '이름', ''], ['배번', '배번', 'inputmode="numeric"'], ['생년월일', '생년월일', 'type="date"'], ['학교', '학교', ''], ['연락처', '선수 연락처', 'inputmode="tel"'], ['부이름', '아버지 이름', ''], ['부연락처', '아버지 연락처', 'inputmode="tel"'], ['모이름', '어머니 이름', ''], ['모연락처', '어머니 연락처', 'inputmode="tel"'], ['비고', '비고', '']];
R['player-edit'] = r => {
  const p = r.a[0] === 'new' ? null : byId('선수', r.a[0]);
  init(() => p ? { ...Object.fromEntries(PF.map(([k]) => ['f_' + k, p[k]])), f_학년: p.학년, f_포지션: p.포지션 } : { ...Object.fromEntries(PF.map(([k]) => ['f_' + k, ''])), f_학년: '1', f_포지션: 'MF' });
  return bar(p ? '선수 수정' : '선수 추가', p ? `#/player/${p.id}` : '#/players', '취소', `<button class="act" data-a="pSave">저장</button>`) + `<div class="pg">
    <div class="col"><span class="q">학년</span><div class="g3">${['1', '2', '3'].map(g => btn(g + '학년', 'f_학년', g, S.f_학년)).join('')}</div></div>
    <div class="col"><span class="q">포지션</span><div class="g4">${['GK', 'DF', 'MF', 'FW'].map(g => btn(g, 'f_포지션', g, S.f_포지션)).join('')}</div></div>
    ${PF.map(([k, l, x]) => `<label class="col"><span class="q">${l}</span>${inp('f_' + k, '', x)}</label>`).join('')}
    <button class="b pri" data-a="pSave">저장</button></div>`;
};
A.pSave = () => {
  const id = parse().a[0], p = id === 'new' ? null : byId('선수', id);
  if (!(S.f_이름 || '').trim()) return toast('이름을 적어 주세요');
  const row = { ...(p || { 활성: 'Y' }), 학년: S.f_학년, 포지션: S.f_포지션 };
  const tag = p && leftOf(p) ? (/^\[[^\]]*\]/.exec(p.비고 || '') || [''])[0] : '';
  PF.forEach(([k]) => { row[k] = (S['f_' + k] || '').trim(); });
  if (tag && !row.비고.startsWith('[')) row.비고 = `${tag} ${row.비고}`.trim();
  row.보호자이름 = [row.부이름 && '부 ' + row.부이름, row.모이름 && '모 ' + row.모이름].filter(Boolean).join(' · ');
  const sv = save('선수', row); toast('저장했어요'); rep(`#/player/${sv.id}`);
};
