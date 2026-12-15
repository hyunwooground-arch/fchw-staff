'use strict';
/* ───────── 월간일정 · 경기 · 결과 · 엔트리 · 불참 ───────── */
const init = o => { if (!S._i) { Object.assign(S, typeof o === 'function' ? o() : o); S._i = 1; } };
const entryOf = eid => T('엔트리').find(x => x.일정id === eid);
const tourMarks = d => T('참가대회').flatMap(t => [t.팀참가신청일 === d ? `팀 참가신청 · ${t.대회명}` : '', t.마감일 === d ? `선수등록·서류 마감 · ${t.대회명}` : '']).filter(Boolean);

R.cal = r => {
  init({ m: (r.q.d || today()).slice(0, 7), d: r.q.d || today() });
  const td = today(), first = S.m + '-01', start = addDays(first, -dow(first)), evs = events();
  const cells = [...Array(42)].map((_, i) => addDays(start, i));
  const rows = cells[35].slice(0, 7) === S.m ? cells : cells.slice(0, 35);
  const d = S.d, list = evs.filter(e => onDate(e, d)).sort((a, b) => (a.킥오프 || '99').localeCompare(b.킥오프 || '99')), abs = absOn(d), marks = tourMarks(d);
  const train = dayItems(d).filter(x => !x.id && x.kind !== '휴식');
  return bar('월간일정', '#/', '홈', `<a class="lnk" data-a="calToday">오늘</a>`) + `<div class="pg">
    <div class="card"><div class="sb" style="align-items:center"><button class="b xsm" data-a="calNav" data-n="-1" style="width:44px;height:40px;font-size:20px">‹</button><span class="big">${S.m.slice(0, 4)}년 ${+S.m.slice(5)}월</span><button class="b xsm" data-a="calNav" data-n="1" style="width:44px;height:40px;font-size:20px">›</button></div>
      <div class="cal">${[...DOW].map((w, i) => `<span class="dw" style="${i === 0 ? 'color:var(--red)' : i === 6 ? 'color:#2d6fd6' : ''}">${w}</span>`).join('')}
      ${rows.map(c => { const es = evs.filter(e => onDate(e, c)), n = absOn(c).length, cup = es.some(e => e.유형 === '대회기간'), tm = tourMarks(c).length;
        return `<button class="cell ${c.slice(0, 7) !== S.m ? 'off' : ''} ${c === td ? 'today' : ''} ${c === d ? 'sel' : ''}" data-a="calSel" data-d="${c}" style="color:${dow(c) === 0 ? 'var(--red)' : dow(c) === 6 ? '#2d6fd6' : 'var(--ink)'}">${+c.slice(8)}${n ? `<span class="ab">${n}</span>` : ''}<span class="dots">${es.filter(e => e.유형 !== '대회기간').slice(0, 4).map(e => `<i style="background:${KCOL[kindKey(e)]}"></i>`).join('')}${tm ? '<i style="background:var(--bk);border-radius:1px"></i>' : ''}</span>${cup ? '<span class="cup"></span>' : ''}</button>`; }).join('')}</div>
      <div class="row" style="flex-wrap:wrap;gap:4px 10px">${Object.keys(KCOL).map(k => `<span class="xs row" style="gap:3px"><i style="width:7px;height:7px;border-radius:4px;background:${KCOL[k]};display:inline-block"></i>${k}</span>`).join('')}<span class="xs">▬ 대회 기간 · ■ 신청/마감 · <b class="red">빨간 숫자</b> = 불참 인원</span></div></div>
    <div class="g2"><a class="b on" href="#/event-new?d=${d}">＋ ${md(d)} 경기 추가</a><a class="b" href="#/absence?d=${d}">${md(d)} 불참 올리기</a></div>
    <a class="b sm" href="#/event-new?d=${d}&t=etc" style="font-size:13px">그 외 추가 (스태프 일정 · 훈련 변동 · 대회 기간)</a>
    <a class="b sm gold" href="#/sched?d=${d}" style="font-size:13px">스케줄표 만들기 (주간 · 월간 → 밴드에 올리기)</a>
    <div class="sb"><span class="big">${mdw(d)}${d === td ? ' · 오늘' : ''}</span><span class="s">일정 ${list.length}개 · 불참 ${abs.length}명</span></div>
    ${marks.map(m => `<div class="note"><b>${esc(m)}</b></div>`).join('')}
    ${list.map(e => evCard(e, d)).join('')}
    ${train.map(t => `<div class="li"><span class="nw" style="font-weight:900">${esc(t.main.split(' ')[0])}</span><div class="f1 col" style="gap:0"><span class="tag" style="background:#f2f3f6;color:var(--mut);align-self:flex-start">훈련</span><b>정규 훈련</b><span class="s">현우스타디움 · ${esc(t.kind === '훈련' ? '전 학년' : t.kind)}</span></div></div>`).join('')}
    ${!list.length && !train.length ? '<div class="empty">일정이 없어요 (휴식)</div>' : ''}
    ${abs.length ? `<div class="card" style="background:var(--redbg);border-color:#f0c9c4"><div class="sb"><span class="h red">불참 ${abs.length}명</span><span class="xs">스태프만 보여요</span></div>${abs.map(a => `<a href="#/player/${a.선수id}">${absLine(a, d)}</a>`).join('')}</div>` : ''}
  </div>`;
};
const evCard = (e, d) => { const k = kindKey(e); return `<a class="li" href="#/event/${e.id}" style="border-left:5px solid ${KCOL[k]}"><div class="f1 col" style="gap:1px">
  <span class="s">${e.킥오프 ? esc(e.킥오프) + (isMatch(e) ? ' 킥오프' : '') : ''}${e.집합 ? ' · 집합 ' + esc(e.집합) : ''}${e.종료일 ? `${mdw(e.날짜)} ~ ${mdw(e.종료일)}` : ''}</span>
  <span class="row" style="gap:5px"><span class="tag" style="background:${KBG[k]};color:${KCOL[k]}">${esc(isMatch(e) ? e.종류 : e.유형)}</span>${hasResult(e) ? `<span class="tag" style="background:var(--bk);color:var(--gold)">${e.우리점수} : ${e.상대점수}</span>` : ''}</span>
  <b style="font-size:15px">${esc(isMatch(e) ? 'vs ' + (e.상대 || '미정') : evTitle(e))}</b>
  <span class="s">${esc([e.경기장, gl(e.학년)].filter(Boolean).join(' · '))}</span></div>
  ${isMatch(e) && e.공문상태 && e.공문상태 !== '불필요' ? `<span class="tag" style="background:${e.공문상태 === '완료' ? 'var(--grnbg)' : 'var(--ambbg)'};color:${e.공문상태 === '완료' ? 'var(--grn)' : 'var(--amb)'}">공문 ${e.공문상태 === '완료' ? '✓ ' + esc((e.공문번호 || '').replace(/^\d{4}-/, '')) : '미처리'}</span>` : ''}</a>`; };
A.calNav = d => { S.m = addMonth(S.m, +d.n); render(); };
A.calSel = d => { S.d = d.d; if (d.d.slice(0, 7) !== S.m) S.m = d.d.slice(0, 7); render(); };
A.calToday = () => { S.d = today(); S.m = S.d.slice(0, 7); render(); };

/* ── 경기 상세 ── */
R.event = r => {
  const e = byId('일정', r.a[0]); if (!e) return bar('일정', '#/cal', '일정') + '<div class="empty">지워진 일정이에요</div>';
  const k = kindKey(e), back = `#/cal?d=${e.날짜}`, abs = absOn(e.날짜), en = entryOf(e.id), done = hasResult(e), vids = T('영상').filter(v => v.일정id === e.id);
  const map = e.주소 || e.경기장 ? `<a class="li" href="https://map.naver.com/p/search/${encodeURIComponent(e.주소 || e.경기장)}" target="_blank" rel="noopener"><div class="f1 col" style="gap:0"><b>${esc(e.경기장 || '장소')}</b><span class="s">${esc(e.주소)}</span></div><span class="b xsm">지도</span></a>` : '';
  const edit = `<a class="lnk" href="#/event-edit/${e.id}">수정</a>`;
  if (!isMatch(e)) return bar(e.유형, back, '일정', edit) + `<div class="pg">
    <div class="card"><span class="tag" style="background:${KBG[k]};color:${KCOL[k]};align-self:flex-start">${esc(e.유형)}</span><span style="font-size:19px;font-weight:900">${esc(evTitle(e))}</span>
      <span>${mdw(e.날짜)}${e.종료일 ? ' ~ ' + mdw(e.종료일) : ''}${e.킥오프 ? ' · ' + esc(e.킥오프) : ''}</span>${e.학년 ? `<span class="s">${gl(e.학년)}</span>` : ''}${e.대회명 && e.대회명 !== evTitle(e) ? `<span class="s">${esc(e.대회명)}</span>` : ''}</div>
    ${map}${e.비고 ? `<div class="card"><span class="q">비고</span><span>${esc(e.비고)}</span></div>` : ''}
    <button class="b dan" data-a="evCancel" data-id="${e.id}">이 일정 지우기</button></div>`;
  const res = done ? (+e.우리점수 > +e.상대점수 ? ['승리', 'var(--grn)'] : +e.우리점수 < +e.상대점수 ? ['패배', 'var(--red)'] : ['무승부', 'var(--mut)']) : null;
  const scorers = J(e.득점자).map(s => pName(s.id) + (s.n > 1 ? ` ×${s.n}` : '')).join(' · ');
  const head = done ? `<div class="card" style="align-items:center"><div class="row"><span class="tag" style="background:${KBG[k]};color:${KCOL[k]}">${esc(e.종류)}</span><span class="s">${gl(e.학년)} · ${mdw(e.날짜)} ${esc(e.킥오프)}</span></div>
      <div class="row" style="gap:16px;width:100%;justify-content:center"><b class="f1" style="text-align:right;font-size:16px">FC현우</b><span class="score">${e.우리점수}</span><span class="score mut">:</span><span class="score">${e.상대점수}</span><b class="f1" style="font-size:16px">${esc(e.상대)}</b></div>
      <span class="pill" style="background:${res[1]};font-size:13px;padding:4px 12px">${res[0]}</span>${scorers ? `<span class="s">득점 ${esc(scorers)}</span>` : ''}</div>`
    : `<div class="card"><div class="row"><span class="tag" style="background:${KBG[k]};color:${KCOL[k]}">${esc(e.종류)}</span><span class="s">${gl(e.학년)}</span><span class="tag" style="background:var(--ambbg);color:var(--amb)">${ddayLabel(e.날짜)}</span></div>
      <span style="font-size:20px;font-weight:900">FC현우 vs ${esc(e.상대 || '미정')}</span><span>${+e.날짜.slice(5, 7)}월 ${+e.날짜.slice(8)}일 (${DOW[dow(e.날짜)]})${e.대회명 ? ' · ' + esc(e.대회명) : ''}${e.라운드 ? ' ' + esc(e.라운드) : ''}</span>
      <div class="g2"><div class="stat"><span class="xs">킥오프</span><b>${esc(e.킥오프 || '-')}</b></div><div class="stat"><span class="xs">집합${e.집합장소 ? ' · ' + esc(e.집합장소) : ''}</span><b>${esc(e.집합 || '-')}</b></div></div></div>`;
  const vidBox = vids.length ? `<div class="card"><div class="sb"><span class="h">경기 영상 ${vids.length}개</span><span class="xs">${esc(vids[0].작성자)} 올림</span></div><div class="row" style="flex-wrap:wrap">${vids.map(v => `<a class="b sm gold" href="${esc(v.url)}" target="_blank" rel="noopener">▶ ${esc(v.구분)}</a>`).join('')}</div></div>` : '';
  const off = isOfficial(e), go = en ? J(en.데려갈선수) : [], st = en ? J(en.선발).filter(Boolean) : [], sb = en ? J(en.후보) : [];
  const gk = st.map(id => byId('선수', id)).find(p => p && p.포지션 === 'GK');
  const entryBox = `<a class="card" href="#/entry/${e.id}"><div class="sb"><span class="h">${done ? '출전 명단' : off ? '엔트리' : '데려갈 선수'}</span><span class="s navy" style="font-weight:900">${en ? (done ? '보기' : '고치기') : '짜기'} ›</span></div>
    ${en ? (off ? `<div class="g3"><div class="stat"><span class="xs">포메이션</span><b style="font-size:15px">${esc(en.포메이션)}</b></div><div class="stat"><span class="xs">선발 / 후보</span><b style="font-size:15px">${st.length} / ${sb.length}</b></div><div class="stat"><span class="xs">합계</span><b style="font-size:15px">${st.length + sb.length}명</b></div></div>` : `<div class="stat"><span class="xs">데려갈 선수</span><b>${go.length}명</b></div>`) + `<span class="xs">${gk ? 'GK ' + esc(gk.이름) + ' · ' : ''}수정 ${esc(en.수정자)} ${esc(en.수정시각.slice(5))}</span>` : `<span class="s">아직 ${off ? '엔트리를' : '명단을'} 안 짰어요</span>`}</a>`;
  const gm = e.공문상태 === '불필요' ? `<div class="li"><span class="s f1">공문 불필요</span><button class="b xsm" data-a="sheet" data-s="gm">바꾸기</button></div>`
    : `<div class="li" style="${e.공문상태 === '완료' ? 'background:var(--grnbg);border-color:#cfe6d9' : 'background:var(--ambbg);border-color:var(--gold)'}"><b class="${e.공문상태 === '완료' ? 'grn' : 'amb'}" style="font-size:18px">${e.공문상태 === '완료' ? '✓' : '!'}</b><div class="f1 col" style="gap:0"><b>공문 ${esc(e.공문상태 || '미처리')}${e.공문번호 ? ' · ' + esc(e.공문번호) : ''}</b><span class="s">밴드 업로드 ${e.밴드업로드 === 'Y' ? '완료' : '전'}</span></div><a class="b xsm on" href="#/gm/${e.id}">공문 만들기</a><button class="b xsm" data-a="sheet" data-s="gm">바꾸기</button></div>`;
  const absBox = abs.length ? `<div class="card" style="background:var(--redbg);border-color:#f0c9c4"><div class="sb"><span class="h red">이 날 불참 ${abs.length}명</span><span class="xs">스태프만 보여요</span></div>${abs.map(a => absLine(a, e.날짜)).join('')}</div>` : '';
  const memo = e.비고 ? `<div class="card"><span class="q">비고</span><span>${esc(e.비고)}</span></div>` : '';
  return bar('경기 상세', back, '일정', edit) + `<div class="pg">${head}${done ? vidBox + map + entryBox + gm + memo
    + `<a class="b pri" href="#/result/${e.id}">결과 · 득점자 · 영상 수정</a>`
    : map + gm + entryBox + absBox + memo + vidBox + `<a class="b pri" href="#/result/${e.id}">결과 입력 (점수 · 득점자 · 경기 영상)</a><button class="b dan" data-a="evCancel" data-id="${e.id}">이 경기 취소하기</button>`}</div>`;
};
SH.gm = r => { const e = byId('일정', r.a[0]); return `<div class="sb"><span class="big">공문 상태</span><button class="b xsm" data-a="closeSheet">닫기 ✕</button></div>
  <div class="g3">${['미처리', '완료', '불필요'].map(v => `<button class="b ${e.공문상태 === v ? 'on' : ''}" data-a="gmSet" data-v="${v}">${v}</button>`).join('')}</div>
  <label class="col"><span class="q">공문 번호</span><input class="in" id="gmno" value="${esc(e.공문번호)}" placeholder="예) 2026-062"></label>
  <button class="b ${e.밴드업로드 === 'Y' ? 'on' : ''}" data-a="gmBand">밴드 업로드 ${e.밴드업로드 === 'Y' ? '완료 ✓' : '전 (누르면 완료)'}</button>
  <button class="b pri" data-a="gmSet" data-v="${esc(e.공문상태)}">저장</button><span class="hint">매일 저녁 예약 작업이 이 상태를 보고 공문을 만들어요</span>`; };
A.gmSet = d => { const e = byId('일정', parse().a[0]); save('일정', { ...e, 공문상태: d.v, 공문번호: $('#gmno').value.trim() }); S.sheet = null; render(); };
A.gmBand = () => { const e = byId('일정', parse().a[0]); save('일정', { ...e, 밴드업로드: e.밴드업로드 === 'Y' ? '' : 'Y', 공문번호: $('#gmno').value.trim() }); render(); };
A.evCancel = d => { const e = byId('일정', d.id); if (!confirm(`${mdw(e.날짜)} ${evTitle(e)} — 취소(삭제)할까요?`)) return; save('일정', { ...e, 취소: 'Y' }); toast('취소했어요'); rep(`#/cal?d=${e.날짜}`); };

/* ── 경기 추가 / 수정 ── */
const VENUE_PRESET = k => k === '연습경기' ? ['현우스타디움'] : ['송도LNG축구장 주경기장', '송도LNG축구장 보조구장'];
function eventForm(r, e) {
  init(() => e ? { type: e.유형, kind: e.종류, opp: e.상대, date: e.날짜, end: e.종료일, ko: e.킥오프, meet: e.집합, meetManual: true, meetAt: e.집합장소, venue: e.경기장, addr: e.주소, gr: e.학년, gm: e.공문상태 === '불필요' ? 'N' : 'Y', memo: e.비고, tour: e.대회명, round: e.라운드 }
    : { type: r.q.t === 'etc' ? '스태프일정' : '경기', kind: r.q.t === 'etc' ? '' : '연습경기', opp: '', date: r.q.d || today(), end: '', ko: r.q.t === 'etc' ? '' : '17:00', meet: '', meetAt: '', venue: '', addr: '', gr: '', gm: 'Y', memo: '', tour: '', round: '' });
  const m = S.type === '경기', td = today(), meet = S.meetManual ? S.meet : minusMin(S.ko, 70), grs = (S.gr || '').split(',').filter(Boolean);
  const wk = !isWeekend(S.date || td), tours = [...new Set(T('참가대회').map(t => t.대회명).concat(events().map(x => x.대회명)).filter(Boolean))];
  const body = m ? `
    <div class="col"><span class="q">① 어떤 경기예요?</span><div class="g2">${['저학년리그', '고학년리그', '연습경기', '대회'].map(k => `<button class="b ${S.kind === k ? 'pick' : ''}" data-a="set" data-k="kind" data-v="${k}">${k}</button>`).join('')}</div>
      ${S.kind === '대회' ? `<input class="in" data-m="tour" list="tours" value="${esc(S.tour)}" placeholder="대회 이름"><datalist id="tours">${tours.map(t => `<option value="${esc(t)}">`).join('')}</datalist><input class="in" data-m="round" value="${esc(S.round)}" placeholder="라운드 (예: 16강, 조별 1차전)">` : ''}</div>
    <label class="col"><span class="q">② 상대팀</span>${inp('opp', '상대팀 이름 적기')}</label>
    <div class="col"><span class="q">③ 날짜</span><div class="g3">${btn('오늘 ' + md(td), 'date', td, S.date)}${btn('내일 ' + md(addDays(td, 1)), 'date', addDays(td, 1), S.date)}<span class="b ${![td, addDays(td, 1)].includes(S.date) ? 'on' : ''}" style="padding:0;overflow:hidden;position:relative">${![td, addDays(td, 1)].includes(S.date) ? mdw(S.date) : '날짜 고르기'}<input type="date" data-m="date" data-c="rerender" value="${esc(S.date)}" style="position:absolute;inset:0;opacity:0;width:100%;height:100%"></span></div></div>
    <div class="col"><span class="q">④ 킥오프 시간</span><div class="row"><input class="in f1" type="time" data-m="ko" data-c="rerender" value="${esc(S.ko)}" style="height:54px;font-size:22px;font-weight:900">
      </div><div class="li" style="padding:8px 12px"><span class="f1">집합 <b>${esc(meet || '-')}</b> <span class="s">${S.meetManual ? '(직접 입력)' : '(킥오프 1시간 10분 전, 자동)'}</span></span>${S.meetManual ? `<input class="in" type="time" data-m="meet" data-c="rerender" value="${esc(S.meet)}" style="width:120px;height:38px"><button class="b xsm" data-a="set" data-k="meetManual" data-v="">자동</button>` : `<button class="b xsm" data-a="meetManual">바꾸기</button>`}</div>
      ${inp('meetAt', '집합 장소 (비우면 경기장 · 예: 현우스타디움)')}</div>
    <div class="col"><span class="q">⑤ 경기장</span><div class="g2">${VENUE_PRESET(S.kind).map(v => `<button class="b ${S.venue === v ? 'pick' : ''}" data-a="venuePick" data-v="${esc(v)}">${esc(v.replace('축구장', ''))}</button>`).join('')}</div>
      <select class="in" data-c="venueSel"><option value="">주소록에서 고르기 (${T('경기장').length}곳)</option>${T('경기장').map(v => `<option ${S.venue === v.이름 ? 'selected' : ''}>${esc(v.이름)}</option>`).join('')}</select>
      ${inp('venue', '다른 곳이면 여기에 적기')}${inp('addr', '주소 (공문·지도에 쓰여요)')}${addrBox()}</div>`
    : `<div class="col"><span class="q">① 어떤 일정이에요?</span><div class="g3">${['스태프일정', '훈련변동', '대회기간'].map(k => `<button class="b ${S.type === k ? 'pick' : ''}" data-a="set" data-k="type" data-v="${k}" style="font-size:13px">${k.replace('일정', ' 일정').replace('변동', ' 변동').replace('기간', ' 기간')}</button>`).join('')}</div>
      <span class="hint">${S.type === '스태프일정' ? '코치진만 보는 일정 (회의·행정·출장)' : S.type === '훈련변동' ? '평소 17:00 훈련과 다른 날 (휴식·이동·자체경기·행사)' : '대회가 열리는 기간 — 달력에 노란 띠로 표시'}</span></div>
    <label class="col"><span class="q">② 제목</span>${S.type === '대회기간' ? inp('tour', '대회 이름') : inp('kind', S.type === '훈련변동' ? '예) 3학년 휴식 / 자체경기' : '예) 코치 회의')}</label>
    <div class="col"><span class="q">③ 날짜</span>${dateInp('date')}${S.type === '대회기간' ? `<span class="s">끝나는 날</span>${dateInp('end')}` : ''}</div>
    ${S.type !== '대회기간' ? `<div class="col"><span class="q">④ 시간 · 장소 (안 써도 돼요)</span><input class="in" type="time" data-m="ko" value="${esc(S.ko)}">${inp('venue', '장소')}</div>` : `<div class="col"><span class="q">④ 장소</span>${inp('venue', '경기장')}${inp('addr', '주소')}</div>`}`;
  const label = m ? `${md(S.date)} ${S.kind} vs ${S.opp || '상대 미정'}` : `${md(S.date)} ${S.type === '대회기간' ? S.tour || '대회' : S.kind || S.type}`;
  return bar(e ? '일정 수정' : m ? '경기 추가' : '일정 추가', e ? `#/event/${e.id}` : `#/cal?d=${S.date}`, '취소') + `<div class="pg" style="gap:14px">${body}
    <div class="col"><span class="q">${m ? '⑥' : '⑤'} 참가 학년</span><div class="g3">${['1', '2', '3'].map(g => `<button class="b ${grs.includes(g) ? 'on' : ''}" data-a="grTog" data-g="${g}" style="font-size:16px">${g}학년${grs.includes(g) ? ' ✓' : ''}</button>`).join('')}</div>
      ${grs.includes('신입생') ? `<button class="b sm on" data-a="grTog" data-g="신입생">신입생 ✓ (예전 표시 · 이제는 1학년으로 골라 주세요)</button>` : ''}</div>
    ${m ? (wk ? `<div class="note row"><div class="f1 col" style="gap:2px"><b>${S.gm === 'Y' ? '평일 경기라 학교 공문이 필요해요' : '공문 없이 저장해요'}</b><span class="s">${S.gm === 'Y' ? '저장하면 저녁 예약 작업이 공문을 준비해요. 필요 없는 경기는 옆을 눌러주세요.' : '공문이 필요하면 옆을 다시 눌러주세요.'}</span></div><button class="b sm ${S.gm === 'N' ? 'on' : ''}" data-a="set" data-k="gm" data-v="${S.gm === 'Y' ? 'N' : 'Y'}" style="font-size:12px">공문 불필요${S.gm === 'N' ? ' ✓' : ''}</button></div>` : '<span class="hint">주말 경기라 공문은 불필요로 저장돼요</span>') : ''}
    <label class="col"><span class="q">메모 (안 써도 돼요)</span>${inp('memo', '예) 학교 버스 15:20 출발')}</label>
    <button class="b pri" data-a="evSave" data-id="${e ? e.id : ''}">${esc(label)} 저장하기</button></div>`;
}
/* ── 경기 추가: 한 화면에 한 가지씩 순서대로 ── */
const WZ = ['어떤 경기예요?', '어느 학년이 뛰나요?', '상대팀은 어디예요?', '언제 하나요?', '몇 시에 시작해요?', '어디서 하나요?', '이대로 저장할까요?'];
const topN = (arr, n) => { const c = {}; arr.filter(Boolean).forEach(v => { c[v] = (c[v] || 0) + 1; }); return Object.keys(c).sort((a, b) => c[b] - c[a]).slice(0, n); };
function matchWizard(r) {
  init({ step: 1, ampm: '', hh: '', mm: '', type: '경기', kind: '', opp: '', date: r.q.d || '', end: '', ko: '', meet: '', meetManual: false, meetAt: '', venue: '', addr: '', gr: '', gm: 'Y', memo: '', tour: '', round: '' });
  const st = S.step, td = today(), grs = (S.gr || '').split(',').filter(Boolean), past = T('일정').filter(e => isMatch(e));
  const meet = S.meetManual ? S.meet : minusMin(S.ko, 70);
  const opt = (label, k, v, sub = '') => `<button class="b wzo ${String(S[k]) === String(v) ? 'pick' : ''}" data-a="wzPick" data-k="${k}" data-v="${esc(v)}">${esc(label)}${sub ? `<small>${esc(sub)}</small>` : ''}</button>`;
  const next = (label = '다음') => `<button class="b pri" data-a="wzNext">${label}</button>`;
  const sum = [[1, S.kind === '대회' ? (S.tour || '대회') : S.kind], [2, S.gr ? gl(S.gr) : ''], [3, S.opp ? 'vs ' + S.opp : ''], [4, S.date ? mdw(S.date) : ''], [5, S.ko ? `${S.ampm} ${+S.ko.slice(0, 2) % 12 || 12}:${S.ko.slice(3)}` : ''], [6, S.venue]].filter(x => x[0] < st && x[1]);
  let body = '';
  if (st === 1) body = `<div class="g2">${[['저학년리그', '1·2학년 리그'], ['고학년리그', '3학년 리그'], ['연습경기', '친선 · 자체'], ['대회', '토너먼트 · 컵']].map(([k, d]) => opt(k, 'kind', k, d)).join('')}</div>
    ${S.kind === '대회' ? `<div class="col" style="margin-top:6px"><span class="q">대회 이름</span><input class="in" data-m="tour" list="tours" value="${esc(S.tour)}" placeholder="예) 왕중왕전"><datalist id="tours">${topN(T('참가대회').map(t => t.대회명).concat(past.map(x => x.대회명)), 30).map(t => `<option value="${esc(t)}">`).join('')}</datalist>
      <span class="q">라운드 (안 써도 돼요)</span>${inp('round', '예) 16강, 조별 1차전')}</div>${next()}` : ''}`;
  else if (st === 2) body = `<div class="col" style="gap:8px">${['3', '2', '1'].map(g => `<button class="b wzo ${grs.includes(g) ? 'on' : ''}" data-a="grTog" data-g="${g}">${g}학년${grs.includes(g) ? ' ✓' : ''}<small>${g === '1' ? '신입생 · ' : ''}${players(g).length}명</small></button>`).join('')}</div><span class="hint">여러 학년이면 모두 눌러 주세요 · 신입생은 1학년이에요</span>${next()}`;
  else if (st === 3) body = `${inp('opp', '상대팀 이름', 'style="height:58px;font-size:20px;font-weight:700" id="wzin" autocomplete="off"')}${next()}`;
  else if (st === 4) body = `<input class="in" type="date" id="wzin" data-m="date" data-c="rerender" value="${esc(S.date)}" style="height:68px;font-size:24px;font-weight:900;text-align:center">
    ${S.date ? `<div class="li"><span class="f1"><b style="font-size:17px">${+S.date.slice(5, 7)}월 ${+S.date.slice(8)}일 ${DOW[dow(S.date)]}요일</b> <span class="s">${S.date < td ? '· 지난 날짜예요' : S.date === td ? '· 오늘' : `· ${diffDays(td, S.date)}일 뒤`}${isWeekend(S.date) ? ' · 주말' : ''}</span></span></div>` : '<span class="hint">칸을 눌러 날짜를 넣어 주세요</span>'}${next()}`;
  else if (st === 5) body = `<div class="g2">${['오전', '오후'].map(v => `<button class="b wzo ${S.ampm === v ? 'on' : ''}" data-a="wzAmpm" data-v="${v}">${v}${S.ampm === v ? ' ✓' : ''}</button>`).join('')}</div>
    ${S.ampm ? `<span class="q" style="margin-top:6px">${S.ampm} 몇 시 몇 분인가요?</span><div class="row wzt"><input class="in" id="wzin" data-m="hh" value="${esc(S.hh)}" inputmode="numeric" maxlength="2" placeholder="0" autocomplete="off"><b>시</b><input class="in" data-m="mm" value="${esc(S.mm)}" inputmode="numeric" maxlength="2" placeholder="00" autocomplete="off"><b>분</b></div>
      <span class="hint">분을 비우면 정각으로 들어가요 · 집합 시간은 다음 확인 화면에서 볼 수 있어요</span>${next()}` : '<span class="hint">먼저 오전인지 오후인지 골라 주세요</span>'}`;
  else if (st === 6) body = `<label class="col"><span class="q">경기장 이름</span><input class="in" id="wzin" data-m="venue" data-live="wzVenue" value="${esc(S.venue)}" placeholder="예) 현우스타디움" autocomplete="off" style="height:54px;font-size:18px;font-weight:700"></label><div id="live">${L.wzVenue()}</div>
    <label class="col"><span class="q">주소 (공문·지도에 쓰여요)</span>${inp('addr', '예) 인천 서구 …', 'autocomplete="off"')}</label>${addrBox()}${next()}`;
  else { const wk = S.date && !isWeekend(S.date), rows = [[1, '경기', S.kind === '대회' ? `대회 · ${S.tour}${S.round ? ' ' + S.round : ''}` : S.kind], [2, '학년', gl(S.gr)], [3, '상대', S.opp], [4, '날짜', mdw(S.date)], [5, '시간', `${S.ampm} ${+S.ko.slice(0, 2) % 12 || 12}시${+S.ko.slice(3) ? ' ' + +S.ko.slice(3) + '분' : ''} 킥오프`], [6, '경기장', S.venue || '미정']];
    body = `<div class="card" style="gap:0;padding:4px 16px">${rows.map(([n, k, v]) => `<button class="wzr" data-a="wzGo" data-s="${n}"><span class="s">${k}</span><b class="f1">${esc(v)}</b><span class="s">고치기 ›</span></button>`).join('')}</div>
      <div class="li"><span class="f1">집합 <b style="font-size:17px">${esc(meet || '-')}</b> <span class="s">${S.meetManual ? '(직접 입력)' : '(킥오프 1시간 10분 전, 자동)'}</span></span>${S.meetManual ? `<input class="in" type="time" data-m="meet" data-c="rerender" value="${esc(S.meet)}" style="width:120px;height:40px"><button class="b xsm" data-a="set" data-k="meetManual" data-v="">자동</button>` : `<button class="b xsm" data-a="meetManual">바꾸기</button>`}</div>
      ${wk ? `<div class="note row"><div class="f1 col" style="gap:2px"><b>${S.gm === 'Y' ? '평일 경기라 학교 공문이 필요해요' : '공문 없이 저장해요'}</b><span class="s">${S.gm === 'Y' ? '저장하면 저녁 예약 작업이 공문을 준비해요.' : '공문이 필요하면 옆을 다시 눌러주세요.'}</span></div><button class="b sm ${S.gm === 'N' ? 'on' : ''}" data-a="set" data-k="gm" data-v="${S.gm === 'Y' ? 'N' : 'Y'}" style="font-size:12px">공문 불필요${S.gm === 'N' ? ' ✓' : ''}</button></div>` : '<span class="hint">주말 경기라 공문은 불필요로 저장돼요</span>'}
      <label class="col"><span class="q">집합 장소 (안 써도 돼요 · 비우면 경기장)</span>${inp('meetAt', '예) 현우스타디움')}</label>
      <label class="col"><span class="q">메모 (안 써도 돼요)</span>${inp('memo', '예) 학교 버스 15:20 출발')}</label>
      <button class="b pri" data-a="evSave" data-id="">저장하기</button>`; }
  return `<div class="top"><a class="back" data-a="wzBack">${ICON_BACK}<span>${st === 1 ? '취소' : '이전'}</span></a><span class="ttl">경기 추가</span><span class="rt"><span class="s" style="padding-right:8px;font-weight:700">${st} / ${WZ.length}</span></span></div>
  <div class="pg wz"><div class="wzbar">${WZ.map((_, i) => `<i class="${i < st ? 'on' : ''}"></i>`).join('')}</div>
    ${sum.length ? `<div class="row" style="flex-wrap:wrap;gap:5px">${sum.map(([n, v]) => `<button class="wzc" data-a="wzGo" data-s="${n}">${esc(v)}</button>`).join('')}</div>` : ''}
    <h2 class="wzq">${WZ[st - 1]}</h2>${body}
    ${st === 1 ? `<a class="hint" href="#/event-new?t=etc${r.q.d ? '&d=' + r.q.d : ''}" style="text-align:center;padding:14px 0">경기가 아닌 일정(스태프 일정 · 훈련 변동 · 대회 기간) 추가 ›</a>` : ''}</div>`;
}
const wzStep = n => { S.step = n; render(); window.scrollTo(0, 0); if (n === 3 || n === 6) { const el = $('#wzin'); if (el && !el.value) el.focus(); } };
/** 지금 단계에서 빠진 것이 있으면 알려 주고 false */
function wzCheck() {
  const st = S.step;
  if (st === 1 && !S.kind) return toast('경기 종류를 골라 주세요'), false;
  if (st === 1 && S.kind === '대회' && !(S.tour || '').trim()) return toast('대회 이름을 적어 주세요'), false;
  if (st === 2 && !S.gr) return toast('학년을 하나 이상 골라 주세요'), false;
  if (st === 3 && !(S.opp || '').trim()) return toast('상대팀을 적어 주세요'), false;
  if (st === 4 && !S.date) return toast('날짜를 골라 주세요'), false;
  if (st === 5) {
    if (!S.ampm) return toast('오전인지 오후인지 골라 주세요'), false;
    const h = Number(S.hh), mi = S.mm === '' ? 0 : Number(S.mm);
    if (!/^\d{1,2}$/.test(S.hh) || h < 1 || h > 12) return toast('시는 1~12 사이 숫자로 적어 주세요'), false;
    if (!/^\d{0,2}$/.test(S.mm) || mi > 59) return toast('분은 0~59 사이 숫자로 적어 주세요'), false;
    S.ko = `${pad((h % 12) + (S.ampm === '오후' ? 12 : 0))}:${pad(mi)}`;
  }
  if (st === 6 && !(S.venue || '').trim()) return toast('경기장 이름을 적어 주세요'), false;
  if (st === 6 && !(S.addr || '').trim()) { const v = usedVenues().find(x => x.이름 === S.venue.trim()); if (v) S.addr = v.주소; }   // 주소록에 있는 이름이면 주소만 채워 줌
  return true;
}
A.wzNext = async () => {
  if (!wzCheck()) return;
  // 경기장 단계에서 주소가 비어 있으면 한 번 자동으로 찾아 봅니다
  if (S.step === 6 && !(S.addr || '').trim() && S.addrTried !== S.venue.trim()) { await A.addrFind({ quiet: 1 }); if (!(S.addr || '').trim() && (S.addrHits || []).length) return toast('주소 후보가 나왔어요. 맞는 것을 눌러 주세요'); if (S.step !== 6) return; }
  wzStep(S.step + 1);
};
/* 경기장 주소 찾기: config.js 에 카카오 키(FCHW_KAKAO)가 있으면 카카오 장소 검색, 없으면 무료 지도(오픈스트리트맵) */
let kakaoP = null;
const kakaoReady = () => kakaoP || (kakaoP = new Promise((res, rej) => { const el = document.createElement('script'); el.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(self.FCHW_KAKAO)}&libraries=services&autoload=false`; el.onload = () => kakao.maps.load(res); el.onerror = () => { kakaoP = null; rej(new Error('kakao')); }; document.head.appendChild(el); }));
async function addrSearch(q) {
  const SUF = /\s*(보조\s*\d*\s*구장|보조\s*경기장|인조잔디\s*구장|운동장|축구장|구장)\s*$/, nz = t => String(t || '').replace(/\s/g, '');
  if (self.FCHW_KAKAO) {
    try {
      await kakaoReady();
      const base = q.replace(SUF, '').trim() || q, core = nz(base);
      const kw = t => new Promise(res => new kakao.maps.services.Places().keywordSearch(t, (d, st) => res(st === kakao.maps.services.Status.OK ? d : []), { size: 10 }));
      // 이름이 실제로 겹치는 곳만 남기고(엉뚱한 운동장 제외), 이름이 같은 말로 시작하는 곳 → 인천에서 가까운 곳 순으로
      const pick = r => r.filter(x => { const n = nz(x.place_name); return (x.road_address_name || x.address_name) && (n.includes(core) || core.includes(n.replace(SUF, ''))); })
        .map(x => ({ name: x.place_name, addr: x.road_address_name || x.address_name, k: (nz(x.place_name) === core ? 0 : nz(x.place_name).startsWith(core) ? 1e5 + x.place_name.length * 100 : 1e7) + Math.hypot((+x.x - 126.68) * 88, (+x.y - 37.47) * 111) }))
        .sort((m, n) => m.k - n.k).filter((x, i, a) => a.findIndex(y => y.addr === x.addr) === i).slice(0, 5).map(({ name, addr }) => ({ name, addr }));
      let out = pick(await kw(q));
      if (!out.length && base !== q) out = pick(await kw(base));
      if (out.length) return out;
    } catch (e) { /* 아래 무료 지도로 */ }
  }
  const osm = async t => { const j = await (await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&countrycodes=kr&accept-language=ko&limit=5&q=${encodeURIComponent(t)}`)).json();
    return j.map(x => { const a = x.address || {}, tail = a.road ? [a.road, a.house_number] : [a.quarter || a.suburb || a.city_district || a.village];
      return { name: x.name || t, addr: [...new Set([a.province || a.state, a.city || a.county || a.town, a.borough, ...tail].filter(Boolean))].join(' '), ok: !!(a.road || tail[0]) }; }).filter(x => x.ok && x.addr); };
  let out = await osm(q);
  if (!out.length) { const base = q.replace(SUF, '').trim(); if (base && base !== q && base.length >= 3) out = await osm(base); }
  const seen = new Set(); return out.filter(x => !seen.has(x.addr) && seen.add(x.addr));
}
A.addrFind = async d => {
  const q = (S.venue || '').trim(), key = curKey; if (!q) return toast('경기장 이름을 먼저 적어 주세요');
  S.addrTried = q; if (!(d && d.quiet)) toast('주소를 찾는 중…');
  let hits = []; try { hits = await addrSearch(q); } catch (e) { if (!(d && d.quiet)) toast('주소 검색에 연결하지 못했어요'); return; }
  if (key !== curKey || (S.venue || '').trim() !== q) return;
  S.addrHits = hits;
  if (hits.length === 1 && (self.FCHW_KAKAO || hits[0].name.replace(/\s/g, '').includes(q.replace(/\s/g, '')))) { S.addr = hits[0].addr; S.addrHits = []; toast('주소를 찾아 넣었어요. 맞는지 한 번 봐 주세요'); }
  else if (!hits.length && !(d && d.quiet)) toast('주소를 못 찾았어요. 직접 적어 주세요');
  render();
};
A.addrPick = d => { S.addr = d.v; S.addrHits = []; render(); };
const addrBox = () => `<button type="button" class="b sm" data-a="addrFind">주소 자동으로 찾기</button>${(S.addrHits || []).length ? `<div class="col" style="gap:6px"><span class="hint">찾은 주소 — 맞는 것을 누르면 들어가요</span>${S.addrHits.map(h => `<button type="button" class="b wzo row2" data-a="addrPick" data-v="${esc(h.addr)}">${esc(h.name)}<small>${esc(h.addr)}</small></button>`).join('')}</div>` : ''}`;
A.wzBack = () => { if (S.step > 1) wzStep(S.step - 1); else history.back(); };
/** 전에 쓴 경기장(주소록 + 지난 일정) 가운데 적은 글자가 들어간 것 */
function usedVenues() {
  const m = new Map(); T('경기장').forEach(v => m.set(v.이름, v.주소 || ''));
  T('일정').forEach(e => { if (e.경기장 && !m.get(e.경기장)) m.set(e.경기장, e.주소 || ''); });
  return [...m].map(([이름, 주소]) => ({ 이름, 주소 }));
}
L.wzVenue = () => {
  const q = (S.venue || '').trim().replace(/\s/g, ''); if (!q) return '';
  const hit = usedVenues().filter(v => v.이름.replace(/\s/g, '').includes(q) && v.이름 !== S.venue.trim()).slice(0, 5);
  return hit.length ? `<div class="col" style="gap:6px"><span class="hint">전에 쓴 경기장 — 누르면 이름과 주소가 들어가요</span>${hit.map(v => `<button class="b wzo row2" data-a="wzVenue" data-v="${esc(v.이름)}">${esc(v.이름)}${v.주소 ? `<small>${esc(v.주소)}</small>` : ''}</button>`).join('')}</div>` : '';
};
A.wzVenue = d => { const v = usedVenues().find(x => x.이름 === d.v); S.venue = d.v; S.addr = v ? v.주소 : ''; S.addrHits = []; S.addrTried = ''; render(); };
A.wzGo = d => wzStep(+d.s);
A.wzAmpm = d => { S.ampm = d.v; render(); const el = $('#wzin'); if (el && !el.value) el.focus(); };
A.wzPick = d => {
  S[d.k] = d.v;
  if (d.k === 'kind') { if (d.v === '저학년리그' && !S.gr) S.gr = '1,2'; if (d.v === '고학년리그' && !S.gr) S.gr = '3'; if (d.v === '대회') return render(); }
  wzStep(S.step + 1);
};
R['event-new'] = r => r.q.t === 'etc' ? eventForm(r, null) : matchWizard(r);
R['event-edit'] = r => eventForm(r, byId('일정', r.a[0]));
A.meetManual = () => { S.meet = minusMin(S.ko, 70); S.meetManual = true; render(); };
A.venuePick = d => { S.venue = d.v; const v = T('경기장').find(x => x.이름 === d.v); S.addr = v ? v.주소 : S.addr; render(); };
A.venueSel = (d, el) => { if (el.value) A.venuePick({ v: el.value }); };
A.grTog = d => { const s = new Set((S.gr || '').split(',').filter(Boolean)); s.has(d.g) ? s.delete(d.g) : s.add(d.g); S.gr = ['1', '2', '3', '신입생'].filter(g => s.has(g)).join(','); render(); };
A.evSave = d => {
  const old = d.id ? byId('일정', d.id) : null, m = S.type === '경기';
  if (!S.date) return toast('날짜를 골라 주세요');
  if (m && !(S.opp || '').trim()) return toast('상대팀을 적어 주세요');
  if (m && !S.gr) return toast('참가 학년을 골라 주세요');
  if (S.type === '대회기간' && !(S.tour || '').trim()) return toast('대회 이름을 적어 주세요');
  if (S.type === '대회기간' && S.end && S.end < S.date) return toast('끝나는 날이 시작보다 빨라요');
  const need = m && S.gm === 'Y' && !isWeekend(S.date);
  const row = { ...(old || {}), 유형: S.type, 날짜: S.date, 종료일: S.type === '대회기간' ? S.end || '' : '', 종류: S.type === '대회기간' ? '대회' : (S.kind || '').trim(), 대회명: (m && S.kind !== '대회') ? '' : (S.tour || '').trim(), 라운드: m ? (S.round || '').trim() : '',
    상대: m ? S.opp.trim() : '', 경기장: (S.venue || '').trim(), 주소: (S.addr || '').trim(), 킥오프: S.ko || '', 집합: m ? (S.meetManual ? S.meet : minusMin(S.ko, 70)) : '', 집합장소: m ? (S.meetAt || '').trim() : '', 학년: S.gr || '', 비고: (S.memo || '').trim(),
    공문상태: need ? (old && old.공문상태 && old.공문상태 !== '불필요' ? old.공문상태 : '미처리') : '불필요', 취소: 'N' };
  if (row.경기장 && row.주소 && !T('경기장').some(v => v.이름 === row.경기장)) save('경기장', { 이름: row.경기장, 주소: row.주소 });
  const sv = save('일정', row); toast('저장했어요'); rep(`#/event/${sv.id}`);
};

/* ── 결과 입력 ── */
const lineup = e => { const en = entryOf(e.id); if (!en) return null; return isOfficial(e) ? { st: J(en.선발).filter(Boolean), sub: J(en.후보) } : { st: J(en.데려갈선수), sub: [] }; };
R.result = r => {
  const e = byId('일정', r.a[0]); if (!e) return R.home();
  init(() => ({ us: hasResult(e) ? +e.우리점수 : 0, them: hasResult(e) ? +e.상대점수 : 0, sc: Object.fromEntries(J(e.득점자).map(s => [s.id, s.n])), vk: '풀경기', vurl: '', nv: [] }));
  const goals = Object.values(S.sc).reduce((a, b) => a + b, 0), old = T('영상').filter(v => v.일정id === e.id), k = kindKey(e);
  const res = S.us > S.them ? '승리' : S.us < S.them ? '패배' : '무승부';
  const stp = (key) => `<div class="col" style="align-items:center;gap:8px"><span class="score">${S[key]}</span><div class="row"><button class="stp" data-a="score" data-k="${key}" data-n="-1">−</button><button class="stp" data-a="score" data-k="${key}" data-n="1">+</button></div></div>`;
  return bar('결과 입력', `#/event/${e.id}`, '취소') + `<div class="pg" style="gap:14px">
    <div class="row"><span class="tag" style="background:${KBG[k]};color:${KCOL[k]}">${esc(e.종류)}</span><b>${mdw(e.날짜)} vs ${esc(e.상대)}</b><span class="s">· ${gl(e.학년)}</span></div>
    <div class="card"><span class="q">① 점수</span><div class="row" style="justify-content:space-around;align-items:flex-start"><div class="col" style="align-items:center"><b>FC현우</b>${stp('us')}</div><span class="score mut" style="margin-top:26px">:</span><div class="col" style="align-items:center"><b>${esc(e.상대)}</b>${stp('them')}</div></div></div>
    <div class="card"><span class="q">② 득점한 선수</span><button class="li" data-a="sheet" data-s="scorer" style="text-align:left;background:var(--bg)"><div class="f1 col" style="gap:2px"><span class="s">선택된 득점 선수 ${Object.keys(S.sc).length}명 · ${goals}골</span><b>${Object.entries(S.sc).map(([id, n]) => `${esc(pName(id))} ×${n}`).join(' · ') || '아직 없음'}</b></div><span class="b xsm on">득점 선수 선택</span></button>
      <span class="s ${goals === S.us ? 'grn' : 'amb'}" style="font-weight:700">${goals === S.us ? `점수 ${S.us}골과 맞아요 ✓` : goals < S.us ? `${S.us - goals}골이 아직 비어 있어요 (자책골이면 그대로 둬도 돼요)` : `득점자가 점수보다 ${goals - S.us}골 많아요`}</span></div>
    <div class="card"><span class="q">③ 경기 영상 (유튜브 링크)</span><div class="row">${inp('vurl', '유튜브 링크 붙여넣기', 'inputmode="url"')}<button class="b on" data-a="resVidAdd" style="flex:none;padding:0 16px">추가</button></div>
      <div class="g3">${['전반', '후반', '풀경기'].map(v => btn(v, 'vk', v, S.vk, 'sm')).join('')}</div>
      ${old.map(v => `<div class="row"><span class="pill" style="background:var(--bk);color:var(--gold)">${esc(v.구분)}</span><span class="f1 el s">${esc(v.url.replace(/^https?:\/\/(www\.)?/, ''))}</span><button class="b xsm dan" data-a="vidDel" data-id="${v.id}">빼기</button></div>`).join('')}
      ${S.nv.map((v, i) => `<div class="row"><span class="pill" style="background:var(--navy)">${esc(v.구분)} · 새로</span><span class="f1 el s">${esc(v.url.replace(/^https?:\/\/(www\.)?/, ''))}</span><button class="b xsm dan" data-a="resVidRm" data-i="${i}">빼기</button></div>`).join('')}
      <span class="hint">유튜브 앱에서 "공유 → 링크 복사" 한 뒤 여기 붙여넣으면 돼요</span></div>
    <button class="b pri" data-a="resSave">${S.us} : ${S.them} ${res}${S.nv.length ? ` · 영상 ${S.nv.length}개` : ''} 저장하기</button>
    <span class="hint" style="text-align:center">점수만 넣고 득점자·영상은 나중에 넣어도 돼요</span>
    ${hasResult(e) ? '<button class="b dan sm" data-a="resClear">입력한 결과 지우기</button>' : ''}</div>`;
};
A.score = d => { S[d.k] = Math.max(0, S[d.k] + +d.n); render(); };
SH.scorer = r => {
  const e = byId('일정', r.a[0]), lu = lineup(e), goals = Object.values(S.sc).reduce((a, b) => a + b, 0);
  const row = id => { const p = byId('선수', id); if (!p) return ''; const n = S.sc[id] || 0; return `<div class="li" style="${n ? 'background:var(--blubg);border-color:var(--navy)' : ''};padding:8px 10px"><span class="no">${esc(p.배번)}</span><div class="f1 col" style="gap:0"><b>${esc(p.이름)}</b><span class="xs">${esc(p.포지션)} · ${p.학년}학년</span></div><b style="font-size:20px;min-width:20px;text-align:center;color:${n ? 'var(--navy)' : 'var(--line2)'}">${n || ''}</b><button class="stp" data-a="goal" data-id="${id}" data-n="-1" style="width:40px;height:40px">−</button><button class="stp" data-a="goal" data-id="${id}" data-n="1" style="width:40px;height:40px">+</button></div>`; };
  const groups = lu ? (isOfficial(e) ? [[`선발 ${lu.st.length}`, lu.st], [`후보 ${lu.sub.length}`, lu.sub]] : [[`데려간 선수 ${lu.st.length}`, lu.st]]) : (e.학년 || '1,2,3').split(',').map(g => [`${g}학년`, players(g).map(p => p.id)]);
  return `<div class="sb"><span class="big">득점 선수 선택</span><button class="b xsm" data-a="closeSheet">닫기 ✕</button></div>
    <div class="note">vs ${esc(e.상대)} · 우리 득점 <b>${S.us}</b>골 · 고른 골 <b>${goals} / ${S.us}</b>${goals === S.us ? ' ✓' : ''}<br><span class="s">${lu ? '이 경기 엔트리에 있는 선수만 보여요.' : '엔트리를 안 짜서 참가 학년 전체가 보여요.'} 오른쪽 <b>+</b> 를 누르면 골이 올라가요.</span></div>
    ${groups.map(([t, ids]) => `<span class="sec">${t}</span>${ids.map(row).join('')}`).join('')}
    <button class="b pri" data-a="closeSheet">선택 완료${goals ? ' — ' + Object.entries(S.sc).map(([id, n]) => `${esc(pName(id))} ${n}`).join(' · ') : ''}</button>`;
};
A.goal = d => { const n = Math.max(0, (S.sc[d.id] || 0) + +d.n); if (n) S.sc[d.id] = n; else delete S.sc[d.id]; render(); };
A.resVidAdd = () => { const u = (S.vurl || '').trim(); if (!ytId(u)) return toast('유튜브 링크가 아니에요'); S.nv.push({ 구분: S.vk, url: u }); S.vurl = ''; S.vk = S.vk === '전반' ? '후반' : S.vk; render(); };
A.resVidRm = d => { S.nv.splice(+d.i, 1); render(); };
A.vidDel = d => { if (confirm('이 영상 링크를 지울까요?')) { remove('영상', d.id); render(); } };
const vidKind = e => /리그/.test(e.종류) ? '리그' : e.종류;
A.resSave = () => {
  const e = byId('일정', parse().a[0]);
  save('일정', { ...e, 우리점수: String(S.us), 상대점수: String(S.them), 득점자: JSON.stringify(Object.entries(S.sc).map(([id, n]) => ({ id, n }))), 결과입력자: ME.이름 });
  S.nv.forEach(v => save('영상', { 일정id: e.id, 날짜: e.날짜, 제목: `vs ${e.상대}`, 구분: v.구분, url: v.url, 경기종류: vidKind(e), 대회명: e.대회명 || '' }));
  toast('결과를 저장했어요'); rep(`#/event/${e.id}`);
};
A.resClear = () => { const e = byId('일정', parse().a[0]); if (!confirm('점수와 득점자를 지울까요? (영상은 남아요)')) return; save('일정', { ...e, 우리점수: '', 상대점수: '', 득점자: '', 결과입력자: '' }); rep(`#/event/${e.id}`); };

/* ── 엔트리 ── */
const FM = {
  '4-4-2': [[.5, .92], [.2, .74], [.4, .74], [.6, .74], [.8, .74], [.2, .45], [.4, .45], [.6, .45], [.8, .45], [.36, .15], [.64, .15]],
  '4-3-3': [[.5, .92], [.2, .74], [.4, .74], [.6, .74], [.8, .74], [.25, .5], [.5, .5], [.75, .5], [.2, .2], [.5, .13], [.8, .2]],
  '4-2-3-1': [[.5, .92], [.2, .74], [.4, .74], [.6, .74], [.8, .74], [.36, .56], [.64, .56], [.2, .34], [.5, .34], [.8, .34], [.5, .12]],
  '4-1-4-1': [[.5, .92], [.2, .74], [.4, .74], [.6, .74], [.8, .74], [.5, .533], [.2, .327], [.4, .327], [.6, .327], [.8, .327], [.5, .12]]
};
/* 엔트리: 한 화면에 한 가지씩 순서대로 */
const enGr = e => { const a = (e.학년 || '1,2,3').split(','), g = ['3', '2', '1'].filter(x => a.includes(x)); return g.length ? g : ['3', '2', '1']; };
const enSteps = e => { const egr = enGr(e); return isOfficial(e) ? ['fm', 'st', 'sub', 'ok'] : [...egr.map(g => 'g' + g), ...(egr.length < 3 ? ['etc'] : []), 'ok']; };
const lineOf = y => y > .85 ? '골키퍼' : y > .65 ? '수비수' : y < .25 ? '공격수' : '미드필더';
const enNextEmpty = from => { const n = S.st.length; for (let k = 1; k <= n; k++) { const i = (from + k) % n; if (!S.st[i]) return i; } return -1; };
R.entry = r => {
  const e = byId('일정', r.a[0]); if (!e) return R.home();
  const en = entryOf(e.id), off = isOfficial(e), NS = +setting('엔트리_선발', 11), NB = +setting('엔트리_후보', 12), egr = enGr(e), steps = enSteps(e);
  init(() => { const st = en ? [...J(en.선발), ...Array(NS).fill('')].slice(0, NS) : Array(NS).fill(''); return { step: en ? steps.length : 1, fm: en ? (FM[en.포메이션] ? en.포메이션 : '4-1-4-1') : '', st, cur: Math.max(0, st.findIndex(x => !x)), sub: en ? J(en.후보) : [], go: en ? J(en.데려갈선수) : [], g: egr[0] }; });
  const k = steps[S.step - 1], title = off ? '출전 명단' : '데려갈 선수', next = (label = '다음') => `<button class="b pri" data-a="enNext">${label}</button>`;
  const absent = absOn(e.날짜), picked = off ? [...S.st.filter(Boolean), ...S.sub] : S.go, bad = absent.filter(a => picked.includes(a.선수id));
  const gtabs = gs => `<div class="tabs">${gs.map(g => `<button class="b sm ${S.g === g ? 'on' : ''}" data-a="set" data-k="g" data-v="${g}">${g}학년${egr.includes(g) ? '' : ' ↑'}</button>`).join('')}</div>`;
  const gOrder = [...egr, ...['3', '2', '1'].filter(g => !egr.includes(g))];
  const cell = (p, a, on, sub = '') => { const ab = absOf(p.id, e.날짜); return `<button class="b enp ${on ? 'on' : ''}" data-a="${a}" data-id="${p.id}" style="${ab ? 'opacity:.55' : ''}"><span><b>${esc(p.배번)}</b> ${esc(p.이름)}</span><small class="${ab ? 'red' : ''}">${ab ? esc(ab.사유) : esc(sub || p.포지션)}</small></button>`; };
  const pitch = ro => `<div class="pitch pw">${FM[S.fm].map(([x, y], i) => { const p = byId('선수', S.st[i]); return `<button class="slot ${i === 0 ? 'gk' : ''} ${p ? '' : 'emp'} ${!ro && S.cur === i ? 'cur' : ''}" style="left:${x * 100}%;top:${y * 100}%" data-a="enCur" data-i="${i}"><span class="c">${p ? esc(p.배번 || p.이름.slice(0, 1)) : '+'}</span><span class="n">${p ? esc(p.이름) : i === 0 ? 'GK' : ''}</span></button>`; }).join('')}</div>`;
  const checks = g => players(g).map(p => { const on = S.go.includes(p.id), a = absOf(p.id, e.날짜); return `<button class="li" data-a="goTog" data-id="${p.id}" style="text-align:left;${a ? 'opacity:.6' : ''}"><span class="chk ${on ? 'on' : ''}">✓</span><span class="no">${esc(p.배번)}</span><b class="f1">${esc(p.이름)}</b><span class="s">${esc(p.포지션)}</span>${a ? absPill(a) : ''}</button>`; }).join('');
  const badNote = bad.length ? `<div class="note" style="background:var(--redbg);border-color:#f0c9c4"><b class="red">이날 불참으로 올라온 선수가 명단에 있어요</b><br>${bad.map(a => `${esc(pName(a.선수id))}(${esc(a.사유)})`).join(' · ')}</div>` : '';
  let q = '', body = '';
  if (k === 'fm') { q = '포메이션은 뭐예요?'; body = `<div class="g2">${Object.keys(FM).map(f => `<button class="b wzo ${S.fm === f ? 'pick' : ''}" data-a="enFm" data-v="${f}">${f}</button>`).join('')}</div>`; }
  else if (k === 'st') {
    const n = S.st.filter(Boolean).length, i = S.cur, cp = i >= 0 ? byId('선수', S.st[i]) : null, pts = FM[S.fm];
    let list = i >= 0 ? players(S.g).filter(p => !S.st.includes(p.id)) : []; if (i === 0) list = list.sort((a, b) => (b.포지션 === 'GK') - (a.포지션 === 'GK'));
    q = `선발 ${NS}명을 골라 주세요`;
    body = `${pitch(false)}<div class="sb" style="align-items:center"><b style="font-size:17px">${i < 0 ? `선발 ${n}명 다 넣었어요 ✓` : `${lineOf(pts[i][1])} 자리${cp ? ` · 지금 ${esc(cp.이름)}` : '에 누구를 넣을까요?'}`}</b><span class="s">선발 <b>${n}/${NS}</b></span></div>
      ${i < 0 ? '<span class="hint">바꾸고 싶은 자리가 있으면 운동장에서 그 동그라미를 눌러 주세요</span>' : `${cp ? `<button class="b dan sm" data-a="enPut" data-id="">${esc(cp.이름)} 빼고 비우기</button>` : ''}${gtabs(gOrder)}<div class="g3">${list.map(p => cell(p, 'enPut', false, p.포지션 + (S.sub.includes(p.id) ? ' · 후보' : ''))).join('') || '<span class="s">이 학년은 모두 선발이에요</span>'}</div>
      <span class="hint">노랗게 빛나는 자리에 들어가요 · 선수를 누르면 다음 빈 자리로 넘어가요</span>`}${next()}`;
  } else if (k === 'sub') {
    const list = players(S.g).filter(p => !S.st.includes(p.id));
    q = '후보는 누구예요?';
    body = `<div class="sb" style="align-items:center"><span>고른 후보 <b style="font-size:18px">${S.sub.length}</b> / ${NB}명</span><span class="xs">선발 선수는 안 보여요</span></div>${gtabs(gOrder)}
      <div class="g3">${list.map(p => cell(p, 'subTog', S.sub.includes(p.id))).join('') || '<span class="s">이 학년은 모두 선발이에요</span>'}</div>${next(S.sub.length ? '다음' : '후보 없이 다음')}`;
  } else if (k[0] === 'g') {
    const g = k[1], list = players(g), cnt = list.filter(p => S.go.includes(p.id)).length, all = list.length && cnt === list.length;
    q = `${g}학년은 누가 가나요?`;
    body = `<div class="sb" style="align-items:center"><span>${g}학년 <b style="font-size:18px">${cnt}</b> / ${list.length}명</span><button class="b xsm ${all ? 'on' : ''}" data-a="goAll" data-g="${g}">${g}학년 전체 ${all ? '해제' : '선택'}</button></div>
      ${checks(g) || '<span class="s">이 학년 선수가 없어요</span>'}${next()}`;
  } else if (k === 'etc') {
    const others = ['3', '2', '1'].filter(g => !egr.includes(g)), cnt = others.reduce((n, g) => n + players(g).filter(p => S.go.includes(p.id)).length, 0);
    q = '다른 학년에서 같이 가는 선수가 있나요?';
    body = `<span class="hint">올려 뛰거나 내려 뛰는 선수만 체크해 주세요 · 없으면 그냥 넘어가면 돼요</span>${others.map(g => `<span class="sec">${g}학년</span>${checks(g)}`).join('')}${next(cnt ? `${cnt}명 더 · 다음` : '없어요 · 다음')}`;
  } else {
    q = '이대로 저장할까요?';
    const names = ids => ids.map(pName).map(esc).join(' · ');
    if (off) { const n = S.st.filter(Boolean).length;
      body = `<div class="card" style="gap:0;padding:4px 16px"><button class="wzr" data-a="enGo" data-s="1"><span class="s">포메이션</span><b class="f1">${S.fm}</b><span class="s">고치기 ›</span></button>
        <button class="wzr" data-a="enGo" data-s="2"><span class="s">선발</span><b class="f1 ${n < NS ? 'red' : ''}">${n} / ${NS}명${n < NS ? ' · 빈 자리 있음' : ''}</b><span class="s">고치기 ›</span></button>
        <button class="wzr" data-a="enGo" data-s="3"><span class="s">후보</span><span class="f1 col" style="gap:2px"><b>${S.sub.length}명</b>${S.sub.length ? `<span class="s" style="width:auto">${names(S.sub)}</span>` : ''}</span><span class="s">고치기 ›</span></button></div>
        ${pitch(true)}<span class="hint">운동장의 동그라미를 눌러도 그 자리를 고칠 수 있어요</span>`;
    } else {
      const rows = ['3', '2', '1'].map(g => [g, players(g).filter(p => S.go.includes(p.id)).map(p => p.id)]).filter(([g, ids]) => egr.includes(g) || ids.length);
      body = `<div class="li"><span class="f1">데려갈 선수 <b style="font-size:20px">${S.go.length}</b>명</span></div>
        <div class="card" style="gap:0;padding:4px 16px">${rows.map(([g, ids]) => `<button class="wzr" data-a="enGo" data-s="${steps.indexOf(egr.includes(g) ? 'g' + g : 'etc') + 1}"><span class="s">${g}학년</span><span class="f1 col" style="gap:2px"><b>${ids.length}명${egr.includes(g) ? '' : ' (다른 학년)'}</b>${ids.length ? `<span class="s" style="width:auto">${names(ids)}</span>` : ''}</span><span class="s">고치기 ›</span></button>`).join('')}</div>`;
    }
    body += `${badNote}<button class="b pri" data-a="entrySave">저장하기</button>`;
  }
  return `<div class="top"><a class="back" data-a="enBack">${ICON_BACK}<span>${S.step === 1 ? '취소' : '이전'}</span></a><span class="ttl">${title}</span><span class="rt"><span class="s" style="padding-right:8px;font-weight:700">${S.step} / ${steps.length}</span></span></div>
    <div class="pg wz"><div class="wzbar">${steps.map((_, i) => `<i class="${i < S.step ? 'on' : ''}"></i>`).join('')}</div>
    <span class="s" style="font-weight:700">${mdw(e.날짜)} ${esc(evTitle(e))} · ${gl(e.학년)}</span><h2 class="wzq" style="margin-top:0">${q}</h2>${body}</div>`;
};
const enStep = n => { S.step = n; render(); window.scrollTo(0, 0); };
A.enGo = d => { const e = byId('일정', parse().a[0]), k = enSteps(e)[+d.s - 1]; if (k && k[0] === 'g') S.g = k[1]; if (k === 'st' || k === 'sub') S.g = enGr(e)[0]; if (k === 'st' && !S.st[S.cur]) S.cur = Math.max(0, S.st.findIndex(x => !x)); enStep(+d.s); };
A.enNext = () => {
  const e = byId('일정', parse().a[0]), steps = enSteps(e), k = steps[S.step - 1], NS = S.st.length, n = S.st.filter(Boolean).length;
  if (k === 'fm' && !S.fm) return toast('포메이션을 골라 주세요');
  if (k === 'st' && n < NS && !confirm(`선발이 ${n}/${NS}명이에요. 빈 자리를 두고 넘어갈까요?`)) return;
  if (k[0] === 'g' && !players(k[1]).some(p => S.go.includes(p.id)) && !confirm(`${k[1]}학년에서 고른 선수가 없어요. 그대로 넘어갈까요?`)) return;
  A.enGo({ s: S.step + 1 });
};
A.enBack = () => { const e = byId('일정', parse().a[0]); if (S.step > 1) A.enGo({ s: S.step - 1 }); else location.hash = `#/event/${e.id}`; };
A.enFm = d => { S.fm = d.v; A.enGo({ s: 2 }); };
A.enCur = d => { const e = byId('일정', parse().a[0]); S.cur = +d.i; if (enSteps(e)[S.step - 1] !== 'st') return A.enGo({ s: 2 }); render(); };
A.enPut = d => { if (S.cur < 0) return; S.st[S.cur] = d.id; S.sub = S.sub.filter(x => x !== d.id); if (d.id) S.cur = enNextEmpty(S.cur); render(); };
A.subTog = d => { const NB = +setting('엔트리_후보', 12); if (S.sub.includes(d.id)) S.sub = S.sub.filter(x => x !== d.id); else if (S.sub.length >= NB) return toast(`후보는 ${NB}명까지예요`); else S.sub.push(d.id); render(); };
A.goTog = d => { S.go = S.go.includes(d.id) ? S.go.filter(x => x !== d.id) : [...S.go, d.id]; render(); };
A.goAll = d => { const ids = players(d.g).map(p => p.id), all = ids.every(i => S.go.includes(i)); S.go = all ? S.go.filter(i => !ids.includes(i)) : [...new Set([...S.go, ...ids])]; render(); };
A.entrySave = () => {
  const e = byId('일정', parse().a[0]), en = entryOf(e.id), off = isOfficial(e);
  if (off && !S.fm) return toast('포메이션을 골라 주세요');
  if (!off && !S.go.length) return toast('데려갈 선수를 한 명 이상 골라 주세요');
  save('엔트리', { ...(en || {}), 일정id: e.id, 포메이션: S.fm || '4-1-4-1', 선발: JSON.stringify(off ? S.st : (en ? J(en.선발) : [])), 후보: JSON.stringify(off ? S.sub : []), 데려갈선수: JSON.stringify(off ? [] : S.go) });
  toast('명단을 저장했어요'); rep(`#/event/${e.id}`);
};

/* ── 불참 올리기 ── */
const PARTS = ['발목', '무릎', '햄스트링', '허벅지', '종아리', '발', '허리', '어깨', '손목', '머리', '기타'];
R.absence = r => {
  const td = today();
  init(() => { const p = r.q.p ? byId('선수', r.q.p) : null; return { from: r.q.d || td, to: '', ps: p ? [p.id] : [], g: p ? p.학년 : '3', why: '부상', part: '', memo: '', who: ME.이름 }; });
  const inj = S.why === '부상', quick = [td, addDays(td, 1)];
  return bar('불참 올리기', 'javascript:history.back()', '취소', `<button class="act" data-a="absSave">저장</button>`) + `<div class="pg" style="gap:14px">
    <div class="col"><span class="q">① 언제부터 못 나와요?</span><div class="g3">${btn('오늘 ' + md(td), 'from', td, S.from)}${btn('내일 ' + md(quick[1]), 'from', quick[1], S.from)}<span class="b ${quick.includes(S.from) ? '' : 'on'}" style="position:relative;overflow:hidden">${quick.includes(S.from) ? '날짜 고르기' : mdw(S.from)}<input type="date" data-m="from" data-c="rerender" value="${esc(S.from)}" style="position:absolute;inset:0;opacity:0;width:100%;height:100%"></span></div>
      <div class="li" style="padding:8px 12px"><span class="f1">언제까지 <b>${S.to ? mdw(S.to) : ['부상', '질병'].includes(S.why) ? '복귀 처리할 때까지' : '하루'}</b></span><input class="in" type="date" data-m="to" data-c="rerender" value="${esc(S.to)}" min="${esc(S.from)}" style="width:150px;height:38px">${S.to ? '<button class="b xsm" data-a="set" data-k="to" data-v="">비우기</button>' : ''}</div>
      <span class="hint">비워두면 부상·질병은 "복귀 처리" 전까지 계속, 그 외에는 하루로 올라가요</span></div>
    <div class="col"><div class="sb"><span class="q">② 누가요? (여러 명 가능)</span><span class="s navy" style="font-weight:900">${S.ps.length}명 선택</span></div><div class="tabs">${['3', '2', '1'].map(g => btn(g + '학년', 'g', g, S.g, 'sm')).join('')}</div>
      <div class="g3">${players(S.g).map(p => { const on = S.ps.includes(p.id); return `<button class="b ${on ? 'on' : ''}" data-a="absP" data-id="${p.id}" style="font-size:13px"><span style="color:${on ? 'var(--gold)' : 'var(--navy)'};font-weight:900">${esc(p.배번)}</span>${esc(p.이름)}</button>`; }).join('')}</div>
      ${S.ps.length ? `<span class="s">${S.ps.map(pName).map(esc).join(', ')}</span>` : ''}</div>
    <div class="col"><span class="q">③ 왜요?</span><div class="g3">${['부상', '질병', '학교행사', '가족행사', '기타'].map(w => btn(w, 'why', w, S.why)).join('')}</div>
      ${inj ? `<span class="s red" style="font-weight:700">부상 부위</span><div class="row" style="flex-wrap:wrap;gap:6px">${PARTS.map(p => `<button class="b sm ${S.part === p ? 'redon' : 'redoff'}" data-a="set" data-k="part" data-v="${p}" style="padding:0 14px">${p}</button>`).join('')}</div>` : ''}</div>
    <label class="col"><span class="q">④ 메모 (안 적어도 돼요)</span>${inp('memo', '예) 염좌, 1주 휴식 / 수련회')}</label>
    <div class="li" style="padding:8px 12px"><span class="f1">연락받은 선생님 <b>${esc(S.who)}</b></span><select class="in" data-m="who" data-c="rerender" style="width:130px;height:38px">${T('스태프').map(s => `<option ${s.이름 === S.who ? 'selected' : ''}>${esc(s.이름)}</option>`).join('')}</select></div>
    <span class="hint">스태프 앱에서만 보이고 밴드·학부모 공지에는 나가지 않아요</span>
    <button class="b pri" data-a="absSave">저장</button></div>`;
};
A.absP = d => { S.ps = S.ps.includes(d.id) ? S.ps.filter(x => x !== d.id) : [...S.ps, d.id]; render(); };
A.absSave = () => {
  if (!S.ps.length) return toast('선수를 골라 주세요');
  if (S.to && S.to < S.from) return toast('끝나는 날이 시작보다 빨라요');
  S.ps.forEach(id => save('불참', { 선수id: id, 시작일: S.from, 종료일: S.to || '', 사유: S.why, 부위: S.why === '부상' ? S.part : '', 메모: (S.memo || '').trim(), 연락받은사람: S.who, 취소: 'N' }));
  toast(`불참 ${S.ps.length}명 올렸어요`); history.back();
};
