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

/* 홈 — 캐릭터 무대 + 5일 일정 + 그날 할 일 + 공간 */
const HI = {
  home: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z"/>', cal: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  check: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 12.2l2.4 2.4 4.6-5"/>', menu: '<path d="M5 7h14M5 12h14M5 17h14"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  pitch: '<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M12 5v14"/><circle cx="12" cy="12" r="2.3"/>',
  team: '<circle cx="9" cy="9" r="3"/><path d="M3.5 19c.6-3 2.7-4.5 5.5-4.5s4.9 1.5 5.5 4.5"/><circle cx="17" cy="8" r="2.3"/><path d="M16.5 13.5c2.2.2 3.6 1.5 4 4"/>',
  doc: '<path d="M7 3.5h7l4 4V19a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 19V5a1.5 1.5 0 0 1 1-1.5z"/><path d="M14 3.5V8h4M9 12.5h6M9 16h4"/>',
  goal: '<path d="M4 19V7h16v12"/><path d="M4 11h16M9.3 7v12M14.7 7v12M4 15h16"/>', play: '<rect x="3.5" y="5.5" width="17" height="13" rx="3"/><path d="M10.5 9.5l4 2.5-4 2.5z"/>',
  pen: '<path d="M5 19.500l1-4L16.500 5a1.800 1.800 0 0 1 2.500 2.500L8.500 18z"/><path d="M14.500 7l2.500 2.500"/>', run: '<circle cx="15" cy="5" r="2"/><path d="M6 10l4-2 4 2-2 5 4 2v4M12 15l-3 2-3 .5M14 10l2 2h3"/>',
  pin: '<path d="M12 21s-6.5-5.6-6.5-10.5a6.5 6.5 0 0 1 13 0C18.5 15.4 12 21 12 21z"/><circle cx="12" cy="10.5" r="2.3"/>',
  won: '<circle cx="12" cy="12" r="8.5"/><path d="M7.5 9.5l1.8 5.5 2.7-5 2.7 5 1.8-5.5M7 12h10"/>'
};
const hi = k => `<svg class="hi" viewBox="0 0 24 24">${HI[k]}</svg>`;
const CO = { bk: '#17181c', sk: '#e9bf9a', gd: '#d9b548' };
const coachBody = `<ellipse cx="50" cy="151" rx="27" ry="4.5" fill="#000" opacity=".13"/>
<path d="M42 118v24M58 118v24" stroke="#2b2d34" stroke-width="11" stroke-linecap="round"/>
<path d="M32 148q1-7 9-7t8 7z" fill="#fff" stroke="${CO.bk}" stroke-width="1.2"/><path d="M52 148q0-7 8-7t9 7z" fill="#fff" stroke="${CO.bk}" stroke-width="1.2"/>`;
const coachCoat = `<path d="M28 53q22-10 44 0l4 73q-26 6-52 0z" fill="${CO.bk}"/><path d="M50 50v78" stroke="#33353c" stroke-width="1.5"/><path d="M26.5 78h47M25.5 102h49" stroke="#2a2c33" stroke-width="1.5"/>
<path d="M42 50q8 7 16 0" fill="none" stroke="#3a3c44" stroke-width="5" stroke-linecap="round"/>`;
const coachHead = `<rect x="44.5" y="38" width="11" height="12" rx="4" fill="#d9a981"/><circle cx="50" cy="27" r="15.5" fill="${CO.sk}"/>
<path d="M34 24q1-15 16-15t16 15z" fill="${CO.bk}"/><path d="M33 24h36q8 1 9 5H34z" fill="${CO.bk}"/><path d="M44 12.5q6-3 12 0" stroke="${CO.gd}" stroke-width="2" fill="none"/>`;
/** 막내 코치. sign 이 있으면 두 손으로 판을 들고 있음 ('dark' = 공식경기용 검정 판) */
const coach = sign => `<svg viewBox="0 0 102 158" aria-hidden="true">${coachBody}` + (sign
  ? `${coachCoat}<path d="M31 59l-9 20" stroke="${CO.bk}" stroke-width="13" stroke-linecap="round"/><path d="M71 59l9 20" stroke="${CO.bk}" stroke-width="13" stroke-linecap="round"/>
<rect x="13" y="66" width="76" height="40" rx="5" fill="${sign === 'dark' ? CO.bk : '#fff'}" stroke="${sign === 'dark' ? CO.gd : CO.bk}" stroke-width="1.8"/>
<text x="51" y="83" text-anchor="middle" font-size="15" font-weight="900" fill="${sign === 'dark' ? CO.gd : CO.bk}" letter-spacing="-.5">경기</text>
<text x="51" y="98" text-anchor="middle" font-size="11.5" font-weight="900" fill="${sign === 'dark' ? '#fff' : '#c23a2f'}" letter-spacing="-.3">있어요!</text>
<circle cx="15" cy="84" r="5.5" fill="${CO.sk}"/><circle cx="87" cy="84" r="5.5" fill="${CO.sk}"/>`
  : `<path d="M30 60l-8 30" stroke="${CO.bk}" stroke-width="13" stroke-linecap="round"/><circle cx="22" cy="95" r="5" fill="${CO.sk}"/>${coachCoat}
<circle cx="61" cy="66" r="5.5" fill="none" stroke="${CO.gd}" stroke-width="1.5"/><text x="61" y="68.3" text-anchor="middle" font-family="Bebas Neue" font-size="6" fill="${CO.gd}">HW</text>
<g transform="rotate(-10 78 96)"><rect x="66" y="80" width="25" height="32" rx="3" fill="#fff" stroke="${CO.bk}" stroke-width="1.4"/><rect x="73" y="77.5" width="11" height="5" rx="2" fill="${CO.gd}"/><path d="M70 91h17M70 97h17" stroke="#c9ccd3" stroke-width="1.5"/><circle cx="73" cy="104" r="1.8" fill="#e5484d"/><circle cx="84" cy="103" r="1.8" fill="${CO.bk}"/><path d="M75 104l7-1" stroke="${CO.bk}" stroke-width="1" stroke-dasharray="2 1.5"/></g>
<path d="M71 60l8 24" stroke="${CO.bk}" stroke-width="13" stroke-linecap="round"/><circle cx="80" cy="90" r="5" fill="${CO.sk}"/>`) + `${coachHead}</svg>`;
/** 일정 없는 날: 침대에서 자는 막내 코치 */
const COACH_SLEEP = `<svg viewBox="0 0 132 112" aria-hidden="true"><ellipse cx="66" cy="105" rx="60" ry="4.5" fill="#000" opacity=".12"/>
<rect x="14" y="94" width="7" height="11" rx="2" fill="#2b2d34"/><rect x="112" y="94" width="7" height="11" rx="2" fill="#2b2d34"/>
<rect x="6" y="36" width="9" height="62" rx="4" fill="${CO.bk}"/><rect x="118" y="60" width="8" height="38" rx="4" fill="${CO.bk}"/>
<rect x="10" y="84" width="112" height="12" rx="4" fill="#2b2d34"/>
<rect x="13" y="70" width="106" height="17" rx="6" fill="#fff" stroke="#d9d7d0" stroke-width="1.2"/>
<rect x="17" y="58" width="34" height="16" rx="8" fill="#fff" stroke="#d9d7d0" stroke-width="1.2"/>
<circle cx="36" cy="54" r="12.5" fill="${CO.sk}"/><path d="M23.5 55C22 44 29 40.5 36 40.5c5 0 9 2 11 5.5-8-1-16 2-23.5 9z" fill="${CO.bk}"/>
<path d="M36 57.5q3 2 6 0" fill="none" stroke="#8a6a4c" stroke-width="1.4" stroke-linecap="round"/>
<path d="M46 66c10-13 30-16 44-10 12 5 22 6 28 12v12H46z" fill="${CO.bk}"/><path d="M46 70c12-3 50-3 72 0" fill="none" stroke="${CO.gd}" stroke-width="2.5"/>
<path d="M46 66c2-5 6-8 11-9l-3 12z" fill="#fff" stroke="#d9d7d0" stroke-width="1"/>
<path d="M2 34q1-9 8.5-9t8.5 9z" fill="${CO.bk}"/><path d="M2 34h17q5 .500 6 3H3z" fill="${CO.bk}"/><path d="M7 27.5q3.5-1.5 7 0" stroke="${CO.gd}" stroke-width="1.3" fill="none"/>
<g fill="#c23a2f" font-weight="900" font-family="Bebas Neue,sans-serif"><text x="56" y="40" font-size="13" opacity=".9">Z</text><text x="68" y="27" font-size="17" opacity=".7">Z</text><text x="83" y="13" font-size="22" opacity=".5">Z</text></g></svg>`;
const HOME_DAYS = 5;
const dayTag = d => d === today() ? '오늘' : `${+d.slice(8)}일 ${DOW[dow(d)]}`;

/** 그날 무대 카드에 올릴 대표 일정 하나 */
function stageOf(d) {
  const evs = events().filter(e => onDate(e, d) && e.유형 !== '대회기간').sort((a, b) => (isMatch(b) - isMatch(a)) || (a.킥오프 || '99').localeCompare(b.킥오프 || '99'));
  const more = evs.length > 1 ? `외 ${evs.length - 1}건` : '';
  const ms = evs.filter(isMatch);
  if (ms.length > 1) return { type: ms.some(isOfficial) ? 'league' : 'match', multi: ms, tag: `경기 ${ms.length}개`, rest: evs.length - ms.length };
  if (evs.length) {
    const e = evs[0];
    if (isMatch(e)) return { type: isOfficial(e) ? 'league' : 'match', sign: hasResult(e) ? '' : isOfficial(e) ? 'dark' : 'light', tag: e.종류 + (e.학년 ? ' ' + gl(e.학년) : ''), time: hasResult(e) ? `${e.우리점수} : ${e.상대점수}` : (e.킥오프 || '시간 미정'), title: `vs ${e.상대 || '미정'}`,
      sub: [e.집합 ? '집합 ' + e.집합 : '', e.경기장, more].filter(Boolean).join(' · '), go: hasResult(e) ? '결과 보기 ›' : '경기 보기 ›', href: `#/event/${e.id}` };
    return { type: 'train', tag: e.유형 === '스태프일정' ? '스태프 일정' : '훈련 변동', time: e.킥오프 || '', title: e.종류 || e.비고 || e.유형, sub: [e.경기장, e.학년 ? gl(e.학년) : '', more].filter(Boolean).join(' · '), go: '자세히 ›', href: `#/event/${e.id}` };
  }
  if (!isWeekend(d)) { const n = absOn(d).length; return { type: 'train', tag: '훈련', time: setting('훈련시간', '17:00'), title: '팀 훈련 (T.R)', sub: '현우스타디움' + (n ? ` · 불참 ${n}명` : ''), go: '달력 보기 ›', href: `#/cal?d=${d}` }; }
  const nx = events().filter(e => isMatch(e) && e.날짜 > d).sort((a, b) => a.날짜.localeCompare(b.날짜))[0];
  return { type: 'off', tag: '쉬는 날', time: '', title: '일정 없음', sub: nx ? `다음 경기 ${mdw(nx.날짜)} · ${diffDays(d, nx.날짜)}일 뒤` : '예정된 경기가 없어요', go: '일정 추가 +', ghost: 1, href: `#/event-new?d=${d}` };
}
/** 그날 체크리스트: 내 할 일 + 공문·엔트리·서류가 됐는지 */
function dayTasks(d) {
  const td = today(), isT = d === td, out = [];
  T('할일').filter(t => !t.담당자 || t.담당자 === ME.이름).forEach(t => {
    const done = t.완료 === 'Y';
    if (done ? (isT && (t.수정시각 || '').slice(0, 10) === td) : (isT ? (!t.마감일 || t.마감일 <= td) : t.마감일 === d))
      out.push({ todo: t.id, done, text: t.내용, tail: done ? '완료' : !t.마감일 ? '' : t.마감일 < td ? '지남' : isT ? '오늘' : '마감', hot: !done && t.마감일 && t.마감일 < td });
  });
  events().filter(e => isMatch(e) && !hasResult(e)).forEach(e => {
    const n = diffDays(td, e.날짜), vs = `vs ${e.상대 || '미정'}`;
    if (e.공문상태 && e.공문상태 !== '불필요' && (isT ? n >= 0 && n <= 7 : e.날짜 === d)) {
      const done = e.공문상태 === '완료';
      out.push({ href: `#/event/${e.id}`, done, text: `공문 처리 · ${vs}`, tail: done ? '완료' : `${e.공문상태} · ${ddayLabel(e.날짜)}`, hot: !done && n <= 3 });
    }
    if (e.날짜 === d) {
      const done = T('엔트리').some(x => x.일정id === e.id);
      out.push({ href: `#/entry/${e.id}`, done, text: `${isOfficial(e) ? '엔트리' : '데려갈 선수'} · ${vs}`, tail: done ? '완료' : '미정', hot: !done && n <= 1 });
    }
  });
  T('참가대회').filter(t => t.마감일 && !tourClosed(t)).forEach(t => {
    const n = diffDays(td, t.마감일), p = docProgress(t), done = p.pct >= 100;
    if (isT ? n >= 0 && n <= 3 && !done : t.마감일 === d) out.push({ href: `#/doc/${t.id}`, done, text: `서류 · ${t.대회명}`, tail: `${p.done}/${p.total} · ${ddayLabel(t.마감일)}`, hot: !done && n <= 1 });
  });
  return out.sort((a, b) => (a.done ? 1 : 0) - (b.done ? 1 : 0));
}
const homeTasks = d => {
  const ts = dayTasks(d), done = ts.filter(t => t.done).length;
  return `<div class="hh"><b>${d === today() ? '오늘 체크리스트' : `${+d.slice(8)}일(${DOW[dow(d)]}) 체크리스트`}</b><a href="#/todos">${ts.length ? `${ts.length}건 중 ${done}건 완료 · ` : ''}할 일 전체 ›</a></div>
  <div class="hlist">${ts.map(t => t.todo
    ? `<div class="hq ${t.done ? 'done' : ''}"><button class="ck" data-a="todoTog" data-id="${t.todo}" aria-label="완료 표시">${t.done ? '✓' : ''}</button><span class="f1">${esc(t.text)}</span><em class="${t.hot ? 'hot' : ''}">${t.tail}</em></div>`
    : `<a class="hq ${t.done ? 'done' : ''}" href="${t.href}"><span class="ck">${t.done ? '✓' : ''}</span><span class="f1">${esc(t.text)}</span><em class="${t.hot ? 'hot' : ''}">${esc(t.tail)} ›</em></a>`).join('') || '<div class="hempty">이 날은 챙길 일이 없어요</div>'}</div>`;
};

R.home = () => {
  init({ hd: 0 });
  const td = today(), f = fin(), m = curMonth(), days = [...Array(HOME_DAYS)].map((_, i) => addDays(td, i));
  const inj = absOn(td).filter(a => ['부상', '질병'].includes(a.사유)).length, nFee = feeUnpaid(m);
  const nDoc = T('참가대회').filter(t => !tourClosed(t) && docProgress(t).pct < 100).length;
  const nUp = events().filter(e => isMatch(e) && e.날짜 >= td && e.날짜 <= addDays(td, 14)).length;
  const tiles = [['pitch', '경기장', '#1f8a4c', '#/cal', '', nUp ? `2주 안 ${nUp}경기` : '월간 일정'], ['team', '선수단', '#2f6fde', '#/players', inj, inj ? `부상·질병 ${inj}명` : `${players().length}명`],
    ['doc', '서류', '#c77a12', '#/docs', nDoc, nDoc ? `준비 중 ${nDoc}개` : '대회 서류'], ['won', '회비', '#0e8f9c', '#/fees', nFee, nFee ? `${+m.slice(5)}월 미납 ${nFee}명` : `${+m.slice(5)}월 완납`],
    ['goal', '풋살장', '#7a45c9', '#/futsal', '', `월세 목표 ${f.pct}%`], ['play', '영상실', '#d1445a', '#/videos', '', `영상 ${T('영상').length}개`],
    ['pen', '경기보고서', '#3f5bd9', '#/reports', newReports().length || '', newReports().length ? `새 글 ${newReports().length}개` : '선수 보고서'], ['run', '개인운동', '#2b8a6e', '#/works', '', waiting() ? '선수 운동' : `오늘 ${new Set(T('개인운동').filter(w => w.날짜 === td).map(w => w.선수id)).size}명`]];
  return `<div class="home">
    <div class="htop"><div><small>${+td.slice(5, 7)}월 ${+td.slice(8)}일 ${DOW[dow(td)]}요일</small><b>안녕하세요, ${esc(ME.이름)} 선생님</b></div><a class="hem" href="#/more" aria-label="메뉴"><img src="icon-192.png" alt=""></a></div>
    <div class="hdays">${days.map((d, i) => { const st = stageOf(d); return `<button class="${i === S.hd ? 'on' : ''} ${dow(d) === 0 ? 'sun' : ''} ${st.type === 'off' ? 'off' : ''}" data-a="homeDay" data-i="${i}">${i ? DOW[dow(d)] : '오늘'}<b>${+d.slice(8)}</b>${st.type !== 'off' ? `<u class="${st.type}"></u>` : ''}</button>`; }).join('')}</div>
    <div class="hstages" id="hstages">${days.map(d => { const x = stageOf(d);
      if (x.multi) return `<div class="hstage t-${x.type} multi n${Math.min(3, x.multi.length)}"><div class="msg"><span class="tag">${dayTag(d)} · ${esc(x.tag)}${x.rest ? ` · 외 ${x.rest}건` : ''}</span>
        <div class="hms">${x.multi.map(e => `<a class="hm" href="#/event/${e.id}"><span class="t">${esc(hasResult(e) ? `${e.우리점수}:${e.상대점수}` : (e.킥오프 || '미정'))}</span><span class="f1 col" style="gap:1px;min-width:0"><b>vs ${esc(e.상대 || '미정')}</b><small>${esc([e.학년 ? gl(e.학년) : '', e.집합 ? '집합 ' + e.집합 : '', e.경기장].filter(Boolean).join(' · '))}</small></span><span class="ar">›</span></a>`).join('')}</div></div>
        <div class="deco" aria-hidden="true"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="62"/><circle cx="100" cy="100" r="4" class="f"/><path d="M100 -40v280M198 -40v280M198 40h-60v120h60"/></svg></div></div>`;
      return `<a class="hstage t-${x.type}" href="${x.href}">
      <div class="msg"><span class="tag">${dayTag(d)} · ${esc(x.tag)}</span><div class="inf">${x.time ? `<div class="t ${/^\d/.test(x.time) ? '' : 'txt'}">${esc(x.time)}</div>` : ''}<b class="${x.time ? '' : 'lg'}">${esc(x.title)}</b><small>${esc(x.sub)}</small></div><span class="go ${x.ghost ? 'ghost' : ''}">${x.go}</span></div>
      <div class="deco" aria-hidden="true"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="62"/><circle cx="100" cy="100" r="4" class="f"/><path d="M100 -40v280M198 -40v280M198 40h-60v120h60"/></svg><span>${{ match: 'MATCH DAY', league: 'MATCH DAY', train: 'TRAINING', off: 'REST DAY' }[x.type] || ''}</span></div></a>`; }).join('')}</div>
    <div id="htasks">${homeTasks(days[S.hd])}</div>
    <div class="hh" style="margin-top:18px"><b>공간</b></div>
    <div class="hworld">${tiles.map(t => `<a class="hw" href="${t[3]}" style="--c:${t[2]}"><div class="ic">${hi(t[0])}</div><div><b>${t[1]}</b><small>${esc(t[5])}</small></div>${t[4] ? `<u>${t[4]}</u>` : ''}</a>`).join('')}</div>
    <div class="hdock"><a class="on" href="#/">${hi('home')}홈</a><a href="#/cal" aria-label="달력">${hi('cal')}</a><a class="add" href="#/event-new" aria-label="경기 추가">${hi('plus')}</a><a href="#/todos" aria-label="할 일">${hi('check')}</a><a href="#/more" aria-label="메뉴">${hi('menu')}</a></div>
  </div>`;
};
/* 날짜 고르기: 화면 전체를 다시 그리지 않고 날짜 줄·할 일만 바꿈 */
function homePick(i, scroll) {
  S.hd = i; const td = today();
  document.querySelectorAll('.hdays button').forEach((b, j) => b.classList.toggle('on', j === i));
  const box = $('#htasks'); if (box) box.innerHTML = homeTasks(addDays(td, i));
  const s = $('#hstages'), c = s && s.children[i];
  if (c && scroll) s.scrollTo({ left: c.offsetLeft - s.offsetLeft - (s.clientWidth - c.clientWidth) / 2, behavior: scroll === 'now' ? 'auto' : 'smooth' });
}
A.homeDay = d => homePick(+d.i, true);
R.home.after = () => {
  const s = $('#hstages'); if (!s) return;
  if (S.hd) homePick(S.hd, 'now');
  let tm; s.addEventListener('scroll', () => { clearTimeout(tm); tm = setTimeout(() => {
    const mid = s.scrollLeft + s.clientWidth / 2; let best = 0, bd = 1e9;
    [...s.children].forEach((c, i) => { const x = Math.abs(c.offsetLeft - s.offsetLeft + c.clientWidth / 2 - mid); if (x < bd) { bd = x; best = i; } });
    if (best !== S.hd) homePick(best, false);
  }, 70); }, { passive: true });
};
const vidCard = v => { const id = ytId(v.url); return `<a href="${esc(v.url)}" target="_blank" rel="noopener" style="flex:0 0 190px;display:flex;flex-direction:column;gap:4px"><div class="thumb" ${id ? `style="background-image:url(https://i.ytimg.com/vi/${id}/mqdefault.jpg)"` : ''}><div class="play"><svg width="18" height="18" viewBox="0 0 24 24" fill="#fff"><path d="M8 5v14l11-7z"/></svg></div><span style="position:absolute;left:7px;bottom:6px;font-size:10px;font-weight:900;color:var(--gold);background:rgba(0,0,0,.7);border-radius:5px;padding:1px 6px">${esc(v.구분)}</span></div><span class="xs">${mdw(v.날짜)} · ${esc(v.경기종류 || '')}</span><span class="el" style="font-size:12px;font-weight:800">${esc(v.제목)}</span></a>`; };

R.more = () => {
  const td = today(), ws = weekStart(td), f = fin(), m = curMonth(), ps = players();
  const wk = events().filter(e => e.날짜 <= addDays(ws, 6) && (e.종료일 || e.날짜) >= ws).length;
  const inj = absOn(td).filter(a => a.사유 === '부상').length;
  const menu = [
    ['cal', '월간일정', `이번 주 일정 ${wk}개`, '#/cal', '#1f8a4c'], ['doc', '스케줄표 만들기', '주간 · 월간 → 밴드', '#/sched', '#1c2a4d'], ['doc', '공문 만들기', '학교 협조 공문 → 밴드', '#/gm', '#a4680f'], ['team', '선수단', `${ps.length}명${inj ? ' · 부상 ' + inj : ''}`, '#/players', '#2f6fde'],
    ['play', '경기 다시보기', `영상 ${T('영상').length}개`, '#/videos', '#d1445a'], ['pen', '경기보고서', `새 글 ${newReports().length}개`, '#/reports', '#3f5bd9'], ['run', '개인운동', '날짜별 보기', '#/works', '#2b8a6e'], ['doc', '참가대회 서류', `신청 중 ${T('참가대회').filter(t => !tourClosed(t)).length}개`, '#/docs', '#c77a12'],
    ['won', '회비 · 수금', `${+m.slice(5)}월 ${ps.length - feeUnpaid(m)}/${ps.length}`, '#/fees', '#0e8f9c'], ['goal', '풋살장 정산', `${f.pct}%${f.need > 0 ? ' · ' + won(f.need) + '원 더 필요' : ''}`, '#/futsal', '#7a45c9'],
    ['check', '할 일', `내 할 일 ${myTodos().length}개`, '#/todos', '#15171c'], ['pin', '경기장 주소록', `${T('경기장').length}곳`, '#/venues', '#6f727b']
  ];
  return bar('메뉴', '#/', '홈') + `<div class="pg">
    ${menu.map(([k, t, s, h, c]) => `<a class="li" href="${h}"><span class="mic" style="--c:${c}">${hi(k)}</span><span class="f1" style="font-size:15px;font-weight:700">${t}</span><span class="s">${esc(s)} ›</span></a>`).join('')}
    <div class="card" style="margin-top:6px"><span class="h">내 정보</span><span style="font-size:15px;font-weight:800">${esc(ME.이름)} 선생님 · ${esc(ME.역할)}</span>
      <span class="s">마지막 동기화 ${esc(lastLoad || '-')}${OUT.length ? ` · 저장 대기 ${OUT.length}건` : ''}${pushState() === 'on' ? ' · 알림 켜짐' : ''}</span>
      ${pushState() === 'off' ? '<button class="b gold" data-a="pushOn">이 폰으로 알림 받기</button><span class="hint">알림은 한 사람당 기기 한 대만 받아요. 여기서 켜면 전에 쓰던 앱 쪽 알림은 꺼져요.</span>' : ''}
      <div class="g2">${API ? '<button class="b sm" data-a="refresh">↻ 새로고침</button>' : '<button class="b sm" data-a="resetDemo">↺ 처음 자료로</button>'}<button class="b sm dan" data-a="logout">로그아웃</button></div></div>
    <span class="hint" style="text-align:center">FC현우 스태프 v3.0 · ${API ? '데이터는 구글 시트에 저장돼요' : '체험 모드 · 이 기기에만 저장돼요'}</span>
  </div>`;
};

R.venues = () => bar('경기장 주소록', '#/more', '메뉴') + `<div class="pg">
  <div class="card"><span class="q">경기장 추가</span>${inp('vn', '이름 (예: 수원고등학교 운동장)')}${inp('va', '주소')}<button class="b on sm" data-a="venueAdd">추가</button></div>
  ${T('경기장').map(v => `<div class="li"><div class="f1 col" style="gap:0"><b>${esc(v.이름)}</b><span class="s">${esc(v.주소)}</span></div><a class="b xsm" href="https://map.naver.com/p/search/${encodeURIComponent(v.주소 || v.이름)}" target="_blank" rel="noopener">지도</a><button class="b xsm dan" data-a="venueDel" data-id="${v.id}">삭제</button></div>`).join('')}</div>`;
A.venueAdd = () => { if (!(S.vn || '').trim()) return toast('이름을 적어 주세요'); save('경기장', { 이름: S.vn.trim(), 주소: (S.va || '').trim() }); S.vn = S.va = ''; render(); };
A.venueDel = d => { if (confirm('이 경기장을 주소록에서 지울까요?')) { remove('경기장', d.id); render(); } };
