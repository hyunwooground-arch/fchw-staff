'use strict';
/* ───────── 대회 서류 · 할 일 · 경기 다시보기 ───────── */
const BASE_DOCS = ['학교장확인서', '학폭서약서'];
R.docs = () => {
  const card = t => { const p = docProgress(t), closed = tourClosed(t), col = closed || p.pct >= 100 ? 'var(--grn)' : 'var(--gold)';
    return `<a class="card" href="#/doc/${t.id}" style="${closed ? 'opacity:.75' : ''}"><b style="font-size:15px">${esc(t.대회명)}</b>
      ${t.팀참가신청일 ? `<span class="s amb" style="font-weight:900">팀 참가신청 ${md(t.팀참가신청일)}${closed ? '' : ' · ' + ddayLabel(t.팀참가신청일)}</span>` : ''}
      <span class="s">${t.시작일 ? `${mdw(t.시작일)} ~ ${mdw(t.종료일 || t.시작일)} · ` : ''}${gl(t.학년)}${t.마감일 ? ' · 선수등록 마감 ' + mdw(t.마감일) : ''}</span>
      <div class="row"><div class="bar"><i style="width:${Math.max(p.pct, 2)}%;background:${col}"></i></div><span class="xs nw">서류 제출 ${p.done}/${p.total}건</span></div></a>`; };
  const open = T('참가대회').filter(t => !tourClosed(t)), closed = T('참가대회').filter(tourClosed);
  return bar('참가대회 서류', '#/', '홈') + `<div class="pg"><button class="b" data-a="sheet" data-s="tour" data-k="tid" data-v="">+ 참가대회 추가</button>
    <span class="sec">참가신청 중인 대회</span>${open.map(card).join('') || '<div class="empty">없어요</div>'}
    ${closed.length ? '<span class="sec">참가신청 마감된 대회</span>' + closed.map(card).join('') : ''}</div>`;
};
SH.tour = () => {
  if (S.tn == null) { const t = S.tid ? byId('참가대회', S.tid) : null; Object.assign(S, t ? { tn: t.대회명, ts: t.시작일, te: t.종료일, ta: t.팀참가신청일, tdl: t.마감일, tg: t.학년 } : { tn: '', ts: '', te: '', ta: '', tdl: '', tg: '' }); }
  const gs = (S.tg || '').split(',').filter(Boolean), d = (k) => `<input class="in" type="date" data-m="${k}" value="${esc(S[k])}">`;
  return `<div class="sb"><span class="big">${S.tid ? '참가대회 수정' : '참가대회 추가'}</span><button class="b xsm" data-a="closeSheet">닫기 ✕</button></div>
    <label class="col"><span class="q">대회명</span>${inp('tn', '예) 2027 중등 동계대회')}</label>
    <div class="g2"><label class="col"><span class="q">대회 시작일</span>${d('ts')}</label><label class="col"><span class="q">대회 종료일</span>${d('te')}</label></div>
    <div class="g2"><label class="col"><span class="q">팀 참가신청 날짜</span>${d('ta')}</label><label class="col"><span class="q">선수등록 마감 (서류 기한)</span>${d('tdl')}</label></div>
    <div class="col"><span class="q">학년</span><div class="g3">${['1', '2', '3'].map(g => `<button class="b ${gs.includes(g) ? 'on' : ''}" data-a="tgTog" data-g="${g}">${g}${gs.includes(g) ? ' ✓' : ''}</button>`).join('')}</div></div>
    <span class="hint">${S.tid ? '' : '기본 서류: 학교장확인서 · 학폭서약서 (대회 화면에서 추가 가능)<br>'}저장하면 팀 참가신청 날짜 · 선수등록 마감날짜 · 대회 기간이 달력에 표시돼요</span>
    <button class="b pri" data-a="tourSave">저장</button>`;
};
A.tgTog = d => { const s = new Set((S.tg || '').split(',').filter(Boolean)); s.has(d.g) ? s.delete(d.g) : s.add(d.g); S.tg = ['1', '2', '3'].filter(g => s.has(g)).join(','); render(); };
A.tourSave = () => {
  if (!(S.tn || '').trim()) return toast('대회명을 적어 주세요'); if (!S.tg) return toast('학년을 골라 주세요');
  if (S.ts && S.te && S.te < S.ts) return toast('종료일이 시작일보다 빨라요');
  const old = S.tid ? byId('참가대회', S.tid) : null;
  const row = { ...(old || { 서류항목: JSON.stringify(BASE_DOCS) }), 대회명: S.tn.trim(), 시작일: S.ts || '', 종료일: S.te || '', 팀참가신청일: S.ta || '', 마감일: S.tdl || '', 학년: S.tg };
  // 대회 기간은 달력의 '대회기간' 일정으로도 맞춰 둡니다(이미 같은 이름의 기간이 있으면 그걸 씁니다).
  if (row.시작일) {
    const ev = (row.일정id && byId('일정', row.일정id)) || events().find(e => e.유형 === '대회기간' && e.대회명 === (old ? old.대회명 : row.대회명));
    const sv = save('일정', { ...(ev || { 유형: '대회기간', 종류: '대회', 공문상태: '불필요', 취소: 'N' }), 날짜: row.시작일, 종료일: row.종료일 || row.시작일, 대회명: row.대회명, 학년: row.학년 });
    row.일정id = sv.id;
  }
  const t = save('참가대회', row); S.sheet = null; S.tn = null; toast('저장했어요'); old ? render() : go(`#/doc/${t.id}`);
};
const docRow = (tid, pid, doc) => T('서류제출').find(s => s.대회id === tid && s.선수id === pid && s.서류 === doc);
R.doc = r => {
  const t = byId('참가대회', r.a[0]); if (!t) return bar('참가대회', '#/docs', '대회') + '<div class="empty">지워진 대회예요</div>';
  init({ only: '', nd: '' }); const p = docProgress(t), ok = (pid, d) => { const s = docRow(t.id, pid, d); return !!s && s.제출 === 'Y'; };
  const miss = p.ps.filter(x => p.docs.some(d => !ok(x.id, d))), list = S.only ? miss : p.ps;
  const msg = `[FC현우 U15] ${t.대회명} 서류(${p.docs.join('·')})를 ${t.마감일 ? mdw(t.마감일) + '까지 ' : ''}제출 부탁드립니다. 미제출: ${miss.map(x => x.이름).join(', ')} — ${ME.이름} 코치`;
  const nums = miss.map(parentPhone).filter(Boolean).map(n => n.replace(/[^\d+]/g, '')), ios = /iPhone|iPad|Mac/.test(navigator.userAgent);
  const sms = ios ? `sms:/open?addresses=${nums.join(',')}&body=${encodeURIComponent(msg)}` : `sms:${nums.join(',')}?body=${encodeURIComponent(msg)}`;
  const cols = `minmax(0,1.5fr) ${p.docs.map(() => 'minmax(0,1fr)').join(' ')}`;
  return bar('참가대회', '#/docs', '대회', `<a class="lnk" data-a="sheet" data-s="tour" data-k="tid" data-v="${t.id}">수정</a>`) + `<div class="pg">
    <div class="card"><span class="big">${esc(t.대회명)}</span><span class="s">${t.시작일 ? `${mdw(t.시작일)} ~ ${mdw(t.종료일 || t.시작일)} · ` : ''}${gl(t.학년)}${t.팀참가신청일 ? ' · 팀 참가신청 ' + mdw(t.팀참가신청일) : ''}${t.마감일 ? ' · 선수등록 마감 ' + mdw(t.마감일) : ''}</span>
      <div class="sb"><span>제출 현황</span><b>${p.done} / ${p.total}건</b></div><div class="bar" style="height:8px"><i style="height:8px;width:${p.pct}%;background:var(--grn)"></i></div>
      <div class="tabs">${btn('전체', 'only', '', S.only, 'sm')}${btn(`미제출 ${miss.length}명`, 'only', '1', S.only, 'sm')}</div></div>
    <div class="card" style="padding:10px;gap:4px"><div style="display:grid;grid-template-columns:${cols};gap:4px;align-items:center"><span class="s" style="font-weight:900;padding-left:4px">선수</span>${p.docs.map(d => `<button class="s" data-a="docItemDel" data-d="${esc(d)}" style="border:0;background:none;font-weight:900;text-align:center;word-break:keep-all">${esc(d)}</button>`).join('')}
      ${list.map(x => `<span class="el" style="font-size:13px;padding-left:4px"><b class="navy">${esc(x.배번)}</b> ${esc(x.이름)}</span>${p.docs.map(d => { const y = ok(x.id, d); return `<button class="b sm" data-a="docTog" data-p="${x.id}" data-d="${esc(d)}" style="border-width:1px;font-size:16px;font-weight:900;border-color:${y ? '#cfe6d9' : '#f0c9c4'};background:${y ? 'var(--grnbg)' : 'var(--redbg)'};color:${y ? 'var(--grn)' : 'var(--red)'}">${y ? '✓' : '✗'}</button>`; }).join('')}`).join('')}</div>
      ${list.length ? '' : '<div class="empty">모두 제출했어요 ✓</div>'}<span class="hint">칸을 누르면 ✓/✗ 바뀜 · 서류 이름을 누르면 항목 삭제</span></div>
    ${miss.length ? `<div class="card"><span class="h">미제출 보호자에게 문자 보내기 · ${miss.length}명</span><div style="background:var(--bg);border-radius:10px;padding:10px;font-size:13px" id="smsmsg">${esc(msg)}</div>
      <div class="g2"><a class="b on" href="${esc(sms)}">💬 단체 문자 보내기</a><button class="b" data-a="copyMsg">문구 복사</button></div><span class="hint">문자 앱이 열리면서 미제출 선수 보호자 번호(${nums.length}명)가 받는 사람에 들어가요 · 문구는 고쳐서 보내도 돼요</span></div>` : ''}
    <div class="row">${inp('nd', '서류 항목 추가 (예: 건강검진서)')}<button class="b on" data-a="docItemAdd" style="flex:none;padding:0 16px">추가</button></div>
    <button class="b dan sm" data-a="tourDel" data-id="${t.id}">이 참가대회 지우기</button></div>`;
};
A.docTog = d => { const tid = parse().a[0], s = docRow(tid, d.p, d.d); save('서류제출', s ? { ...s, 제출: s.제출 === 'Y' ? 'N' : 'Y' } : { 대회id: tid, 선수id: d.p, 서류: d.d, 제출: 'Y' }); render(); };
A.docItemAdd = () => { const t = byId('참가대회', parse().a[0]), n = (S.nd || '').trim(), docs = J(t.서류항목); if (!n) return toast('서류 이름을 적어 주세요'); if (docs.includes(n)) return toast('이미 있는 항목이에요'); save('참가대회', { ...t, 서류항목: JSON.stringify([...docs, n]) }); S.nd = ''; render(); };
A.docItemDel = d => { const t = byId('참가대회', parse().a[0]); if (!confirm(`"${d.d}" 항목을 뺄까요? (체크한 기록은 남아 있어요)`)) return; save('참가대회', { ...t, 서류항목: JSON.stringify(J(t.서류항목).filter(x => x !== d.d)) }); render(); };
A.copyMsg = async () => { try { await navigator.clipboard.writeText($('#smsmsg').textContent); toast('문구를 복사했어요'); } catch (e) { toast('복사가 안 돼요 · 길게 눌러 복사해 주세요'); } };
A.tourDel = d => { if (!confirm('이 참가대회와 서류 체크를 지울까요? (달력의 대회 기간은 남아요)')) return; T('서류제출').filter(s => s.대회id === d.id).map(s => s.id).forEach(id => remove('서류제출', id)); remove('참가대회', d.id); rep('#/docs'); };

/* ── 할 일 ── */
R.todos = () => {
  init({ tab: 'me', add: false, tx: '', tw: ME.이름, tdd: '' }); const td = today();
  const all = T('할일'), list = (S.tab === 'done' ? all.filter(t => t.완료 === 'Y').sort((a, b) => (b.수정시각 || '').localeCompare(a.수정시각 || ''))
    : all.filter(t => t.완료 !== 'Y' && (S.tab === 'all' || !t.담당자 || t.담당자 === ME.이름)).sort((a, b) => (a.마감일 || '9999').localeCompare(b.마감일 || '9999')));
  return bar('할 일', '#/', '홈') + `<div class="pg"><div class="tabs">${btn(`내 할 일 ${myTodos().length}`, 'tab', 'me', S.tab, 'sm')}${btn('전체', 'tab', 'all', S.tab, 'sm')}${btn('완료', 'tab', 'done', S.tab, 'sm')}</div>
    ${S.add ? `<div class="card"><span class="q">할 일</span>${inp('tx', '예) 왕중왕전 서류 준비')}<span class="q">누가</span><div class="g4">${T('스태프').map(s => btn(esc(s.이름), 'tw', s.이름, S.tw, 'sm')).join('')}</div><span class="q">언제까지 (안 써도 돼요)</span><input class="in" type="date" data-m="tdd" value="${esc(S.tdd)}"><div class="g2"><button class="b" data-a="set" data-k="add" data-v="">취소</button><button class="b on" data-a="todoAdd">추가</button></div></div>` : `<button class="b" data-a="set" data-k="add" data-v="1">+ 할 일 추가</button>`}
    ${list.map(t => { const done = t.완료 === 'Y', late = !done && t.마감일 && t.마감일 < td; return `<div class="li" style="align-items:flex-start"><button class="chk ${done ? 'on' : ''}" data-a="todoTog" data-id="${t.id}" style="width:32px;height:32px;${done ? 'background:var(--grn);border-color:var(--grn)' : ''}">✓</button>
      <div class="f1 col" style="gap:2px"><span style="font-weight:700;${done ? 'color:var(--mut2);text-decoration:line-through' : ''}">${esc(t.내용)}</span><span class="s">${esc(t.담당자 || '누구나')}${t.마감일 ? ' · ' + mdw(t.마감일) + '까지' : ''}</span></div>${late ? '<span class="pill" style="background:var(--red)">지남</span>' : ''}<button class="b xsm dan" data-a="todoDel" data-id="${t.id}" style="height:28px;padding:0 8px">✕</button></div>`; }).join('') || '<div class="empty">할 일이 없어요</div>'}</div>`;
};
A.todoAdd = () => { if (!(S.tx || '').trim()) return toast('내용을 적어 주세요'); save('할일', { 내용: S.tx.trim(), 담당자: S.tw, 마감일: S.tdd || '', 완료: 'N' }); S.tx = ''; S.tdd = ''; S.add = false; render(); };
A.todoTog = d => { const t = byId('할일', d.id); save('할일', { ...t, 완료: t.완료 === 'Y' ? 'N' : 'Y' }); render(); };
A.todoDel = d => { if (confirm('이 할 일을 지울까요?')) { remove('할일', d.id); render(); } };

/* ── 경기 다시보기 ── */
const VKIND = ['전체', '리그', '연습경기', '대회', '진학경기'];
R.videos = () => {
  init({ k: '전체', gi: '', q: '', n: 30, form: '', del: false, nu: '', nt: '', nd: today(), nk: '풀경기', nc: '연습경기', bulk: '' });
  const gis = [...new Set(T('영상').map(v => v.기수).filter(Boolean))].sort((a, b) => b - a);
  const form = S.form === 'one' ? `<div class="card"><span class="q">링크 추가</span>${inp('nu', '유튜브 링크 붙여넣기', 'inputmode="url"')}${inp('nt', '제목 (예: vs 수원고)')}<input class="in" type="date" data-m="nd" value="${esc(S.nd)}"><div class="g3">${['전반', '후반', '풀경기'].map(v => btn(v, 'nk', v, S.nk, 'sm')).join('')}</div><div class="g4">${VKIND.slice(1).map(v => btn(v, 'nc', v, S.nc, 'sm')).join('')}</div><div class="g2"><button class="b" data-a="set" data-k="form" data-v="">취소</button><button class="b on" data-a="vidAdd">추가</button></div></div>`
    : S.form === 'bulk' ? `<div class="card"><span class="q">여러 개 붙여넣기</span><span class="hint">한 줄에 하나씩: <b>날짜 제목 링크</b> 순서 (날짜·제목은 없어도 돼요)<br>예) 2026-12-09 vs 안양FC 전반 https://youtu.be/…</span><textarea class="in" data-m="bulk" placeholder="여기에 붙여넣기">${esc(S.bulk)}</textarea><div class="g4">${VKIND.slice(1).map(v => btn(v, 'nc', v, S.nc, 'sm')).join('')}</div><div class="g2"><button class="b" data-a="set" data-k="form" data-v="">취소</button><button class="b on" data-a="vidBulk">모두 추가</button></div></div>`
      : `<div class="g2"><button class="b on" data-a="set" data-k="form" data-v="one">+ 링크 추가</button><button class="b" data-a="set" data-k="form" data-v="bulk">여러 개 붙여넣기</button></div>`;
  return bar('경기 다시보기', '#/', '홈', `<a class="lnk" data-a="tog" data-k="del">${S.del ? '완료' : '정리'}</a>`) + `<div class="pg">${form}
    <input class="in" type="search" data-m="q" data-live="videos" value="${esc(S.q)}" placeholder="상대팀 · 대회 이름으로 찾기">
    <div class="hs" style="gap:6px;padding:0">${VKIND.map(v => `<button class="b xsm ${S.k === v ? 'on' : ''}" data-a="set" data-k="k" data-v="${v}" style="flex:none">${v}</button>`).join('')}</div>
    <div class="hs" style="gap:6px;padding:0"><button class="b xsm ${S.gi === '' ? 'on' : ''}" data-a="set" data-k="gi" data-v="" style="flex:none">전 기수</button>${gis.map(g => `<button class="b xsm ${S.gi === g ? 'on' : ''}" data-a="set" data-k="gi" data-v="${esc(g)}" style="flex:none">${esc(g)}기</button>`).join('')}</div>
    <div id="live" class="col" style="gap:8px">${L.videos()}</div></div>`;
};
L.videos = () => {
  const q = (S.q || '').trim().toLowerCase();
  const vs = T('영상').filter(v => (S.k === '전체' || v.경기종류 === S.k) && (!S.gi || v.기수 === S.gi) && (!q || (v.제목 + ' ' + v.대회명).toLowerCase().includes(q)));
  const groups = new Map(); vs.forEach(v => { const key = v.일정id || (v.날짜 + '|' + v.제목.replace(/\s*(전반|후반|풀경기)\s*$/, '')); (groups.get(key) || groups.set(key, []).get(key)).push(v); });
  const arr = [...groups.values()].sort((a, b) => b[0].날짜.localeCompare(a[0].날짜)), ord = { 전반: 0, 후반: 1, 풀경기: 2 };
  return `<span class="s">경기 ${arr.length}개 · 영상 ${vs.length}개${S.del ? ' · <b class="red">지울 영상의 ✕를 누르세요</b>' : ''}</span>` + arr.slice(0, S.n).map(g => { const v0 = g[0], e = v0.일정id ? byId('일정', v0.일정id) : null, res = e && hasResult(e) ? [`${e.우리점수} : ${e.상대점수} ${+e.우리점수 > +e.상대점수 ? '승' : +e.우리점수 < +e.상대점수 ? '패' : '무'}`, +e.우리점수 > +e.상대점수 ? 'var(--grn)' : +e.우리점수 < +e.상대점수 ? 'var(--red)' : 'var(--mut)'] : null;
    return `<div class="card" style="gap:6px"><div class="sb"><span class="s">${v0.날짜.slice(0, 4)}. ${mdw(v0.날짜)}${v0.기수 ? ' · ' + esc(v0.기수) + '기' : ''}${v0.경기종류 ? ' · ' + esc(v0.경기종류) : ''}</span>${res ? `<b style="font-size:12px;color:${res[1]}">${res[0]}</b>` : ''}</div>
      <b>${esc(e ? evTitle(e) : v0.제목.replace(/\s*(전반|후반|풀경기)\s*$/, ''))}</b>${v0.대회명 ? `<span class="xs">${esc(v0.대회명)}</span>` : ''}
      <div class="row" style="flex-wrap:wrap">${g.sort((a, b) => (ord[a.구분] ?? 3) - (ord[b.구분] ?? 3)).map(v => S.del ? `<button class="b sm dan" data-a="vidDel" data-id="${v.id}" style="padding:0 12px">✕ ${esc(v.구분)}</button>` : `<a class="b sm" href="${esc(v.url)}" target="_blank" rel="noopener" style="padding:0 14px;border-color:var(--bk);background:var(--bk);color:var(--gold)">▶ ${esc(v.구분)}</a>`).join('')}</div></div>`; }).join('')
    + (arr.length > S.n ? `<button class="b sm" data-a="set" data-k="n" data-v="${S.n + 30}">더 보기 (${arr.length - S.n}경기 남음)</button>` : '') + (arr.length ? '' : '<div class="empty">영상이 없어요</div>');
};
A.vidAdd = () => { const u = (S.nu || '').trim(); if (!ytId(u)) return toast('유튜브 링크가 아니에요'); if (!(S.nt || '').trim()) return toast('제목을 적어 주세요'); if (T('영상').some(v => ytId(v.url) === ytId(u))) return toast('이미 있는 영상이에요');
  save('영상', { 일정id: '', 날짜: S.nd || today(), 제목: S.nt.trim(), 구분: S.nk, url: u, 경기종류: S.nc, 대회명: '' }); S.nu = ''; S.form = ''; toast('추가했어요'); render(); };
A.vidBulk = () => {
  const have = new Set(T('영상').map(v => ytId(v.url))); let n = 0, skip = 0;
  (S.bulk || '').split('\n').map(l => l.trim()).filter(Boolean).forEach(l => {
    const u = (l.match(/https?:\/\/\S+/) || [])[0]; if (!u || !ytId(u) || have.has(ytId(u))) { skip++; return; }
    const d = (l.match(/\d{4}-\d{2}-\d{2}/) || [])[0] || today(); let t = l.replace(u, '').replace(d, '').trim();
    const k = (t.match(/전반|후반|풀경기/) || ['풀경기'])[0]; t = t.replace(/\s*(전반|후반|풀경기)\s*$/, '').trim() || '제목 없음';
    save('영상', { 일정id: '', 날짜: d, 제목: t, 구분: k, url: u, 경기종류: S.nc, 대회명: '' }); have.add(ytId(u)); n++;
  });
  if (!n) return toast(skip ? '추가할 새 링크가 없어요 (중복이거나 유튜브 링크가 아님)' : '링크를 붙여넣어 주세요');
  S.bulk = ''; S.form = ''; toast(`${n}개 추가${skip ? ` · ${skip}줄 건너뜀` : ''}`); render();
};
