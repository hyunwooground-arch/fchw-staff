'use strict';
/* ───────── 홈 · 메뉴 ───────── */
const EMBLEM = '<img src="icon-192.png" alt="FC현우 엠블럼" style="width:44px;height:44px">';
const weekStart = d => addDays(d, -((dow(d) + 6) % 7));   // 월요일
const curMonth = () => today().slice(0, 7);

/** 그 날 보여줄 일정 조각들 (경기·변동·스태프 + 자동 훈련/휴식) */
function dayItems(d) {
  const evs = events().filter(e => onDate(e, d) && e.유형 !== '대회기간').sort((a, b) => (a.킥오프 || '99').localeCompare(b.킥오프 || '99'));
  const items = evs.map(e => {
    const k = kindKey(e);
    return { id: e.id, kind: (isMatch(e) ? e.종류 : e.유형 === '스태프일정' ? '스태프' : '변동') + (e.학년 ? ' ' + gl(e.학년).replace('학년', '') : ''), color: KCOL[k], bg: KBG[k], main: isMatch(e) ? `vs ${e.상대 || '미정'}` : (e.종류 || e.비고 || e.유형), sub: [e.킥오프, e.경기장].filter(Boolean).join(' ') };
  });
  const busy = new Set(evs.filter(e => isMatch(e) || e.유형 === '훈련변동').flatMap(e => (e.학년 || '1,2,3').split(',')));
  const rest = ['1', '2', '3'].filter(g => !busy.has(g));
  if (!isWeekend(d) && rest.length) items.push({ kind: rest.length === 3 ? '훈련' : rest.join('·') + '학년', color: '#5f6b7d', bg: '#f2f3f6', main: `${setting('훈련시간', '17:00')} T.R`, sub: '현우스타디움' });
  if (!items.length) items.push({ kind: '휴식', color: '#5f6b7d', bg: '#f2f3f6', main: '휴식', sub: '' });
  return items;
}
function docProgress(t) {
  const docs = J(t.서류항목), ps = (t.학년 || '').split(',').flatMap(g => players(g));
  const total = docs.length * ps.length, ids = new Set(ps.map(p => p.id));
  const done = T('서류제출').filter(s => s.대회id === t.id && s.제출 === 'Y' && ids.has(s.선수id) && docs.includes(s.서류)).length;
  return { docs, ps, total, done, pct: total ? Math.round(done / total * 100) : 0 };
}
const tourClosed = t => { const end = t.종료일 || t.마감일; return !!end && end < today(); };
const feeUnpaid = m => players().filter(p => !T('회비').some(f => f.선수id === p.id && f.연월 === m && f.납부 === 'Y')).length;
const myTodos = () => T('할일').filter(t => t.완료 !== 'Y' && (!t.담당자 || t.담당자 === ME.이름));

R.home = () => {
  const td = today(), ws = weekStart(td), f = fin(), m = curMonth();
  const days = [...Array(7)].map((_, i) => addDays(ws, i));
  const tours = T('참가대회').filter(t => !tourClosed(t)).slice(0, 2);
  const inj = absOn(td).filter(a => ['부상', '질병'].includes(a.사유));
  const up = events().filter(e => isMatch(e) && e.날짜 >= td && e.날짜 <= addDays(td, 14)).sort((a, b) => (a.날짜 + a.킥오프).localeCompare(b.날짜 + b.킥오프)).slice(0, 3);
  const vids = [...T('영상')].sort((a, b) => b.날짜.localeCompare(a.날짜)).slice(0, 8);
  const nTodo = myTodos().length, nFee = feeUnpaid(m);
  const C = 2 * Math.PI * 48;
  return `<div class="top hometop">${EMBLEM}<span class="brand">FC HYUNWOO U15</span>
    <a href="#/more" aria-label="메뉴" style="width:44px;height:44px;display:flex;align-items:center;justify-content:center"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg></a></div>
  <div class="pg">
    <div class="card" style="padding:12px 0 12px 12px;gap:10px">
      <div class="sb" style="padding-right:12px;align-items:center"><div class="row" style="align-items:baseline"><span class="h">주간 일정</span><span class="s">${mdw(days[0])} ~ ${mdw(days[6])}</span></div>
        <a href="#/event-new" class="b on xsm" style="height:36px;font-size:13px"><span style="color:var(--gold);font-size:17px">＋</span>경기 추가하기</a></div>
      <div class="hs" id="week">${days.map(d => `<a href="#/cal?d=${d}" class="day ${d === td ? 'today' : ''}" ${d === td ? 'id="tdcol"' : ''}>
        <div class="sb"><span style="font-size:12px;font-weight:900;color:${d === td ? 'var(--amb)' : dow(d) === 0 ? 'var(--red)' : dow(d) === 6 ? '#2d6fd6' : 'var(--ink)'}">${DOW[dow(d)]} ${+d.slice(8)}</span><span class="xs">${d === td ? '오늘' : ''}</span></div>
        ${dayItems(d).map(it => `<div class="it" style="background:${it.bg}"><span style="font-size:10px;font-weight:800;color:${it.color}">${esc(it.kind)}</span><span style="font-size:12px;font-weight:700;line-height:1.25">${esc(it.main)}</span><span class="xs">${esc(it.sub)}</span></div>`).join('')}</a>`).join('')}</div>
      <span class="xs" style="color:var(--mut2)">← 옆으로 넘겨서 7일 보기 · 날짜를 누르면 달력</span>
    </div>

    <div class="g4">
      <a class="tile" href="#/cal"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0f2a4a" stroke-width="1.8" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>월간일정</a>
      <a class="tile" href="#/players"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0f2a4a" stroke-width="1.8" stroke-linecap="round"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.5 3-6 6.5-6s6.5 2.5 6.5 6"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.5c3 0 5.5 2 5.5 5"/></svg>선수단</a>
      <a class="tile" href="#/todos"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0f2a4a" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 12.5l3 3 5.5-6.5"/></svg>할 일${nTodo ? `<span class="badge" style="background:#d93b30">${nTodo}</span>` : ''}</a>
      <a class="tile" href="#/fees"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0f2a4a" stroke-width="1.8" stroke-linecap="round"><rect x="2.5" y="6" width="19" height="13" rx="3"/><path d="M2.5 10h19M6 15h4"/></svg>회비·수금${nFee ? `<span class="badge" style="background:var(--amb)">${nFee}</span>` : ''}</a>
    </div>

    <a class="card" href="#/docs"><div class="sb"><span class="h">대회 서류</span><span class="s">참가대회 ${T('참가대회').length}개 ›</span></div>
      ${tours.length ? tours.map(t => { const p = docProgress(t); const col = p.pct >= 100 ? 'var(--grn)' : p.done ? 'var(--navy)' : 'var(--amb)'; return `<div class="col" style="gap:5px;padding:9px 10px;border-radius:10px;background:var(--bg)"><div class="sb"><span class="f1" style="font-size:12px;font-weight:800">${esc(t.대회명)}</span><span class="nw" style="font-size:11px;font-weight:900;color:${col}">${p.done} / ${p.total}건</span></div><div class="row"><div class="bar"><i style="width:${Math.max(p.pct, 3)}%;background:${col}"></i></div><span class="xs nw">${gl(t.학년)}${t.마감일 ? ' · ' + md(t.마감일) + ' 마감' : ''}</span></div></div>`; }).join('') : '<span class="s">신청 중인 대회가 없어요</span>'}
    </a>

    <div class="g2" style="gap:10px;align-items:stretch">
      <a class="card" href="#/futsal" style="align-items:center;border-color:#cfe6d9;padding:12px 10px 14px">
        <div class="sb" style="align-self:stretch"><span style="font-size:13px;font-weight:900" class="grn">풋살장 수입현황</span><span class="xs">정산 ›</span></div>
        <div style="position:relative;width:120px;height:120px"><svg width="120" height="120" viewBox="0 0 120 120" style="transform:rotate(-90deg)"><circle cx="60" cy="60" r="48" fill="none" stroke="#e3efe8" stroke-width="14"/><circle cx="60" cy="60" r="48" fill="none" stroke="#1f8a5b" stroke-width="14" stroke-linecap="round" stroke-dasharray="${(C * Math.min(Math.max(f.pct, 0), 100) / 100).toFixed(1)} ${C.toFixed(1)}"/></svg>
          <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center"><span style="font-size:26px;font-weight:900;line-height:1">${f.pct}%</span><span style="font-size:9px" class="mut">월세 목표</span></div></div>
        <div class="col" style="align-items:center;gap:1px"><span class="xs">현재 수익</span><span class="big grn">${won(f.bal)}원</span></div>
        <div class="col" style="width:100%;align-items:center;gap:0;border-radius:10px;background:var(--ambbg);border:1px solid var(--gold);padding:7px 8px"><span class="xs">월세 ${won(f.rent / 10000)}만까지</span><span style="font-size:14px;font-weight:900" class="amb">${f.need > 0 ? won(f.need) + '원 더' : '달성 ✓'}</span></div>
      </a>
      <div class="col" style="gap:10px">
        <a class="card" href="#/players" style="background:var(--redbg);border-color:#f0c9c4;padding:12px 11px;gap:7px"><div class="sb"><span style="font-size:13px;font-weight:900" class="red">현재 부상자</span><span class="xs">스태프만</span></div>
          ${inj.length ? inj.slice(0, 4).map(a => absLine(a)).join('') : '<span class="s">없어요 👍</span>'}</a>
        <a class="card f1" href="#/cal" style="padding:12px 11px;gap:6px"><div class="sb"><span style="font-size:13px;font-weight:900">다가오는 경기</span><span class="xs">2주</span></div>
          ${up.length ? up.map(e => { const n = diffDays(td, e.날짜); return `<div class="row" style="padding:5px 0;border-top:1px solid #eef0f4"><span class="pill" style="background:${n <= 1 ? 'var(--red)' : n <= 7 ? 'var(--amb)' : 'var(--navy)'}">${ddayLabel(e.날짜)}</span><div class="f1 col" style="gap:0"><span class="el" style="font-size:12px;font-weight:700">${esc(evTitle(e))}</span><span class="el" style="font-size:9px;color:var(--mut)">${mdw(e.날짜)} ${esc(e.킥오프)} · ${gl(e.학년)}</span></div></div>`; }).join('') : '<span class="s">2주 안에 경기가 없어요</span>'}</a>
      </div>
    </div>

    <div class="card" style="padding:12px 0 12px 12px"><div class="sb" style="padding-right:12px"><span class="h">경기 다시보기</span><a href="#/videos" class="s">전체 ${T('영상').length}개 ›</a></div>
      <div class="hs" style="gap:10px">${vids.map(v => vidCard(v)).join('') || '<span class="s">영상이 없어요</span>'}</div></div>
  </div>`;
};
const vidCard = v => { const id = ytId(v.url); return `<a href="${esc(v.url)}" target="_blank" rel="noopener" style="flex:0 0 190px;display:flex;flex-direction:column;gap:4px"><div class="thumb" ${id ? `style="background-image:url(https://i.ytimg.com/vi/${id}/mqdefault.jpg)"` : ''}><div class="play"><svg width="18" height="18" viewBox="0 0 24 24" fill="#fff"><path d="M8 5v14l11-7z"/></svg></div><span style="position:absolute;left:7px;bottom:6px;font-size:10px;font-weight:900;color:var(--gold);background:rgba(0,0,0,.7);border-radius:5px;padding:1px 6px">${esc(v.구분)}</span></div><span class="xs">${mdw(v.날짜)} · ${esc(v.경기종류 || '')}</span><span class="el" style="font-size:12px;font-weight:800">${esc(v.제목)}</span></a>`; };

R.more = () => {
  const td = today(), ws = weekStart(td), f = fin(), m = curMonth(), ps = players();
  const wk = events().filter(e => e.날짜 <= addDays(ws, 6) && (e.종료일 || e.날짜) >= ws).length;
  const inj = absOn(td).filter(a => a.사유 === '부상').length;
  const menu = [
    ['📅 월간일정', `이번 주 일정 ${wk}개`, '#/cal'], ['👥 선수단', `${ps.length}명${inj ? ' · 부상 ' + inj : ''}`, '#/players'],
    ['▶ 경기 다시보기', `영상 ${T('영상').length}개`, '#/videos'], ['🏆 참가대회 서류', `신청 중 ${T('참가대회').filter(t => !tourClosed(t)).length}개`, '#/docs'],
    ['💰 회비 · 수금', `${+m.slice(5)}월 ${ps.length - feeUnpaid(m)}/${ps.length}`, '#/fees'], ['🏟 풋살장 정산', `${f.pct}%${f.need > 0 ? ' · ' + won(f.need) + '원 더 필요' : ''}`, '#/futsal'],
    ['☑ 할 일', `내 할 일 ${myTodos().length}개`, '#/todos'], ['📍 경기장 주소록', `${T('경기장').length}곳`, '#/venues']
  ];
  return bar('메뉴', '#/', '홈') + `<div class="pg">
    ${menu.map(([t, s, h]) => `<a class="li" href="${h}" style="padding:15px 14px"><span class="f1" style="font-size:15px;font-weight:800">${t}</span><span class="s">${esc(s)} ›</span></a>`).join('')}
    <div class="card" style="margin-top:6px"><span class="h">내 정보</span><span style="font-size:15px;font-weight:800">${esc(ME.이름)} 선생님 · ${esc(ME.역할)}</span>
      <span class="s">마지막 동기화 ${esc(lastLoad || '-')}${OUT.length ? ` · 저장 대기 ${OUT.length}건` : ''}${pushState() === 'on' ? ' · 알림 켜짐' : ''}</span>
      ${pushState() === 'off' ? '<button class="b gold" data-a="pushOn">🔔 이 폰으로 알림 받기</button><span class="hint">알림은 한 사람당 기기 한 대만 받아요. 여기서 켜면 전에 쓰던 앱 쪽 알림은 꺼져요.</span>' : ''}
      <div class="g2">${API ? '<button class="b sm" data-a="refresh">↻ 새로고침</button>' : '<button class="b sm" data-a="resetDemo">↺ 처음 자료로</button>'}<button class="b sm dan" data-a="logout">로그아웃</button></div></div>
    <span class="hint" style="text-align:center">FC현우 스태프 v3.0 · ${API ? '데이터는 구글 시트에 저장돼요' : '체험 모드 · 이 기기에만 저장돼요'}</span>
  </div>`;
};

R.venues = () => bar('경기장 주소록', '#/more', '메뉴') + `<div class="pg">
  <div class="card"><span class="q">경기장 추가</span>${inp('vn', '이름 (예: 수원고등학교 운동장)')}${inp('va', '주소')}<button class="b on sm" data-a="venueAdd">추가</button></div>
  ${T('경기장').map(v => `<div class="li"><div class="f1 col" style="gap:0"><b>${esc(v.이름)}</b><span class="s">${esc(v.주소)}</span></div><a class="b xsm" href="https://map.naver.com/p/search/${encodeURIComponent(v.주소 || v.이름)}" target="_blank" rel="noopener">지도</a><button class="b xsm dan" data-a="venueDel" data-id="${v.id}">삭제</button></div>`).join('')}</div>`;
A.venueAdd = () => { if (!(S.vn || '').trim()) return toast('이름을 적어 주세요'); save('경기장', { 이름: S.vn.trim(), 주소: (S.va || '').trim() }); S.vn = S.va = ''; render(); };
A.venueDel = d => { if (confirm('이 경기장을 주소록에서 지울까요?')) { remove('경기장', d.id); render(); } };
