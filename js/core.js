'use strict';
/* ───────── 공통 도구 ───────── */
const $ = (s, e = document) => e.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => ymd(new Date());
const D = s => { const [a, b, c] = s.split('-').map(Number); return new Date(a, b - 1, c || 1); };
const addDays = (s, n) => { const d = D(s); d.setDate(d.getDate() + n); return ymd(d); };
const addMonth = (m, n) => { const d = D(m + '-01'); d.setMonth(d.getMonth() + n); return ymd(d).slice(0, 7); };
const DOW = '일월화수목금토';
const dow = s => D(s).getDay();
const md = s => s ? `${+s.slice(5, 7)}/${+s.slice(8, 10)}` : '';
const mdw = s => s ? `${md(s)}(${DOW[dow(s)]})` : '';
const diffDays = (a, b) => Math.round((D(b) - D(a)) / 864e5);
const won = n => Number(n || 0).toLocaleString('ko-KR');
const nowStr = () => { const d = new Date(); return `${ymd(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const newId = () => [...crypto.getRandomValues(new Uint8Array(5))].map(b => b.toString(16).padStart(2, '0')).join('');
const J = (s, d = []) => { try { return s ? JSON.parse(s) : d; } catch (e) { return d; } };
const num = s => Number(String(s ?? '').replace(/[^\d.-]/g, '')) || 0;
const isWeekend = s => [0, 6].includes(dow(s));
const minusMin = (t, m) => { if (!/^\d{1,2}:\d{2}$/.test(t || '')) return ''; const [h, mi] = t.split(':').map(Number); const x = ((h * 60 + mi - m) % 1440 + 1440) % 1440; return `${pad(Math.floor(x / 60))}:${pad(x % 60)}`; };
const gradeLabel = g => (g || '').split(',').filter(Boolean).map(x => /^\d$/.test(x) ? x : x).join('·') + ((g || '') && /\d$/.test(g) ? '학년' : '');
const ytId = u => { const m = String(u || '').match(/(?:v=|youtu\.be\/|shorts\/|live\/|embed\/)([\w-]{11})/); return m ? m[1] : ''; };

/* ───────── 데이터 ───────── */
const COLS = {
  스태프: ['id', '이름', '역할', '푸시토큰', '활성'],
  선수: ['id', '학년', '배번', '이름', '포지션', '생년월일', '신장', '몸무게', '학교', '연락처', '보호자이름', '보호자관계', '보호자연락처', '비고', '활성', '수정자', '수정시각', '부이름', '부연락처', '모이름', '모연락처'],
  일정: ['id', '유형', '날짜', '종료일', '종류', '대회명', '라운드', '상대', '경기장', '주소', '킥오프', '집합', '집합장소', '학년', '비고', '공문상태', '공문번호', '밴드업로드', '조퇴', '취소', '작성자', '수정자', '수정시각', '우리점수', '상대점수', '득점자', '결과입력자'],
  불참: ['id', '선수id', '시작일', '종료일', '사유', '부위', '메모', '연락받은사람', '취소', '작성시각'],
  측정: ['id', '선수id', '날짜', '키', '몸무게', '입력자'],
  엔트리: ['id', '일정id', '포메이션', '선발', '후보', '데려갈선수', '수정자', '수정시각'],
  참가대회: ['id', '대회명', '시작일', '종료일', '학년', '서류항목', '마감일', '일정id', '수정자', '팀참가신청일', '창상태'],
  서류제출: ['id', '대회id', '선수id', '서류', '제출', '수정자', '수정시각', '상태', '반려사유', '파일id', '올린시각'],
  회비: ['id', '선수id', '연월', '납부', '수정자', '수정시각'],
  수금항목: ['id', '이름', '금액', '대상학년', '대상선수', '마감일', '작성자'],
  수금납부: ['id', '항목id', '선수id', '납부', '수정자', '수정시각'],
  할일: ['id', '내용', '담당자', '마감일', '완료', '작성자', '수정시각'],
  영상: ['id', '일정id', '날짜', '제목', '구분', 'url', '작성자', '기수', '경기종류', '대회명'],
  경기장: ['id', '이름', '주소'],
  설정: ['키', '값'],
  수익거래: ['id', '날짜', '구분', '분류', '금액', '메모', '작성자', '작성시각', '수정자', '수정시각'],
  수익잔액: ['id', '날짜', '잔액', '메모', '작성자', '작성시각'],
  수익월: ['id', '월', '월말잔액', '입금', '출금', '부족분', '비고', '수정자', '수정시각'],
  선수계정: ['id', '선수id', '가입', '잠김', '틀린횟수', '가입시각', '마지막로그인'],
  경기보고서: ['id', '일정id', '선수id', '목표', '잘한것_개인', '못한것_개인', '잘한것_팀', '못한것_팀', '작성시각'],
  보고서댓글: ['id', '보고서id', '스태프id', '이름', '내용', '작성시각'],
  보고서반응: ['id', '보고서id', '스태프id', '이모지', '수정시각'],
  보고서확인: ['id', '보고서id', '스태프id', '확인시각'],
  개인운동: ['id', '선수id', '날짜', '내용', '파일id', '삭제예정일', '작성시각'],
  개인운동반응: ['id', '운동id', '스태프id', '이모지', '수정시각']
};
// 선수가 쓴 글은 이 기기에 저장해 두지 않고, 열 때마다 서버에서 받는다
const NOSAVE = ['선수계정', '경기보고서', '보고서댓글', '보고서반응', '보고서확인', '개인운동', '개인운동반응'];
const TABS = Object.keys(COLS);
const API = (self.FCHW_API || '').trim();
const FB = self.FCHW_FIREBASE || null, FB_VER = '10.14.1';
const LS = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { toast('기기 저장 공간이 부족해요'); } },
  del(k) { localStorage.removeItem(k); }
};
let DB = LS.get('fchw.db', null);
let ME = LS.get('fchw.me', null);
let OUT = LS.get('fchw.out', []);
let syncing = false, lastLoad = LS.get('fchw.loaded', '');

const T = t => (DB && DB[t]) || [];
const byId = (t, id) => T(t).find(r => r.id === id);
const setting = (k, d = '') => { const r = T('설정').find(x => x.키 === k); return r && r.값 !== '' ? r.값 : d; };
function persist() { const o = { ...DB }; NOSAVE.forEach(t => { delete o[t]; }); LS.set('fchw.db', o); }

/** 한 행 저장(추가·수정). id가 없으면 새로 만듭니다. */
function save(tab, row) {
  const cols = COLS[tab], isNew = !row.id || !byId(tab, row.id);
  if (!row.id) row.id = newId();
  cols.forEach(c => { if (row[c] == null) row[c] = ''; });
  const who = ME ? ME.이름 : '', t = nowStr();
  if (cols.includes('수정자')) row.수정자 = who;
  if (cols.includes('수정시각')) row.수정시각 = t;
  if (isNew) {
    if (cols.includes('작성자') && !row.작성자) row.작성자 = who;
    if (cols.includes('작성시각') && !row.작성시각) row.작성시각 = t;
    if (cols.includes('입력자') && !row.입력자) row.입력자 = who;
    DB[tab].push(row);
  } else Object.assign(byId(tab, row.id), row);
  queue({ op: 'upsert', table: tab, row: { ...byId(tab, row.id) } });
  return byId(tab, row.id);
}
function remove(tab, id) {
  DB[tab] = T(tab).filter(r => r.id !== id);
  queue({ op: 'delete', table: tab, row: { id } });
}
function queue(op) {
  persist();
  if (!API) return;
  OUT.push(op); LS.set('fchw.out', OUT); flush();
}
/* 기존 스태프앱 서버(Apps Script)와 같은 약속을 씁니다.
   읽기: GET  ?pin=…            → { ok, tables, serverTime }
   쓰기: POST { pin, user, ops:[{ op:'upsert'|'delete', table, row }] }  (text/plain 이라 사전 요청 없음)
   변경기록·푸시 알림·구글 문서 내보내기는 서버가 그대로 처리합니다. */
async function api(body) {
  const pin = LS.get('fchw.pw', '');
  const r = body
    ? await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ pin, dev: LS.get('fchw.dev', ''), ...body }), redirect: 'follow' })
    : await fetch(`${API}?pin=${encodeURIComponent(pin)}&dev=${encodeURIComponent(LS.get('fchw.dev', ''))}&lite=1&t=${Date.now()}`, { redirect: 'follow' });
  const j = await r.json();
  if (!j.ok) throw new Error(j.error || '서버 오류');
  if (j.dev) LS.set('fchw.dev', j.dev);   // 이 폰은 확인된 기기라는 표(다른 사람이 비밀번호를 여러 번 틀려도 안 막힘)
  return j;
}
async function flush() {
  if (!API || syncing || !OUT.length || !navigator.onLine) return;
  syncing = true;
  try {
    while (OUT.length) {
      const batch = OUT.slice(0, 50);
      await api({ user: ME ? ME.이름 : '', ops: batch });
      OUT = OUT.slice(batch.length); LS.set('fchw.out', OUT);
    }
  } catch (e) { console.warn('동기화 대기', e); }
  syncing = false; paintSync();
}
const rowsOf = l => l.map(r => { const o = {}; for (const k in r) o[k] = r[k] == null ? '' : String(r[k]); return o; });
const typing = () => /^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName || '');
/** 선수 앱 자료(서류·보고서·개인운동·계정)만 받는다 */
let liveAt = 0, liveJob = null, liveErr = false;
function setLive(l) { for (const t in l) DB[t] = rowsOf(l[t]); DB.설정 = DB.설정.filter(r => r.키 !== '팀비밀번호'); liveAt = Date.now(); keepMine(); persist(); }
function loadLive() { return liveJob = liveJob || api({ act: 'live' }).then(j => { liveErr = false; setLive(j.live); }).catch(e => { liveErr = true; throw e; }).finally(() => { liveJob = null; }); }
async function loadAll(pw) {
  if (API) {
    if (pw != null) LS.set('fchw.pw', pw);
    // 선수 앱 자료는 따로 받아 먼저 보여 준다. 처음 로그인할 때는 비밀번호부터 확인한다.
    const liveGo = () => loadLive().catch(() => {}).then(() => { if (!typing()) render(); });
    const first = pw != null || !DB; if (!first) liveGo();
    const j = await api();
    // 시트에서 숫자로 내려온 값도 글자로 맞춰 둡니다(비교·검색이 글자 기준).
    const old = DB || {}; DB = {}; TABS.forEach(t => { DB[t] = j.tables[t] ? rowsOf(j.tables[t]) : old[t] || []; });
    DB.설정 = DB.설정.filter(r => r.키 !== '팀비밀번호');   // 비밀번호는 기기에 캐시하지 않음
    DB.스태프.forEach(s => { s.푸시토큰 = ''; });             // 푸시 토큰도 기기에 남기지 않음(앱은 스태프 탭을 쓰지 않음)
    if (first) liveGo();
  } else {
    DB = {};
    await Promise.all(TABS.map(async t => {
      const r = await fetch(`../준비/데이터/${encodeURIComponent(t)}.json`);
      DB[t] = r.ok ? await r.json() : [];
    }));
  }
  lastLoad = nowStr(); LS.set('fchw.loaded', lastLoad); persist();
}
async function refresh(silent) {
  if (!API) { if (!silent) toast('체험 모드예요 · 이 기기에만 저장돼요'); return; }
  try { await flush(); if (OUT.length) throw new Error('보내지 못한 변경이 있어요'); await loadAll(); if (!silent) toast('새로고침 완료'); render(); }
  catch (e) { if (!silent) toast('새로고침 실패 · ' + e.message); }
}
function paintSync() {
  let el = $('.sync');
  if (OUT.length) { if (!el) { el = document.createElement('div'); el.className = 'sync'; document.body.appendChild(el); } el.textContent = `저장 대기 ${OUT.length}건`; }
  else if (el) el.remove();
}

/* ───────── 도메인 도우미 ───────── */
const players = (grade) => T('선수').filter(p => p.활성 !== 'N' && (!grade || p.학년 === String(grade))).sort((a, b) => (b.학년 - a.학년) || (num(a.배번) - num(b.배번)));
const pName = id => { const p = byId('선수', id); return p ? p.이름 : '(삭제된 선수)'; };
const events = () => T('일정').filter(e => e.취소 !== 'Y');
const onDate = (e, d) => e.날짜 <= d && d <= (e.종료일 || e.날짜);
const isMatch = e => e.유형 === '경기';
const isOfficial = e => isMatch(e) && e.종류 !== '연습경기';
const hasResult = e => e.우리점수 !== '' && e.우리점수 != null && e.상대점수 !== '';
const KCOL = { 저학년리그: '#2d5bb8', 고학년리그: '#1f8a5b', 연습경기: '#d9a82a', 대회: '#c23a2f', 스태프: '#7a5ad1', 훈련변동: '#d97b1f' };
const KBG = { 저학년리그: '#e8f0fb', 고학년리그: '#e3efe8', 연습경기: '#fff6e3', 대회: '#fde8e5', 스태프: '#efeafb', 훈련변동: '#fdeedd' };
const kindKey = e => e.유형 === '스태프일정' ? '스태프' : e.유형 === '훈련변동' ? '훈련변동' : e.유형 === '대회기간' ? '대회' : (KCOL[e.종류] ? e.종류 : '연습경기');
const evTitle = e => isMatch(e) ? `${e.종류} vs ${e.상대 || '미정'}` : (e.종류 || e.대회명 || e.비고 || e.유형);
const gl = g => { const a = (g || '').split(',').filter(Boolean); if (!a.length) return ''; const n = a.filter(x => /^\d$/.test(x)), o = a.filter(x => !/^\d$/.test(x)); return [n.length ? n.join('·') + '학년' : '', ...o].filter(Boolean).join('·'); };
/** 불참: 부상·질병은 종료일이 비면 "복귀 처리" 전까지 계속, 나머지는 하루 */
const absEnd = a => a.종료일 || (['부상', '질병'].includes(a.사유) ? '9999-12-31' : a.시작일);
const absOn = d => T('불참').filter(a => a.취소 !== 'Y' && a.시작일 <= d && d <= absEnd(a) && byId('선수', a.선수id));
const absOf = (pid, d) => absOn(d).find(a => a.선수id === pid);
const ABSCOL = { 부상: '#c23a2f', 질병: '#a4680f', 학교행사: '#2d5bb8', 가족행사: '#7a5ad1', 기타: '#5f6b7d' };
const ddayLabel = d => { const n = diffDays(today(), d); return n === 0 ? '오늘' : n === 1 ? '내일' : n > 0 ? `D-${n}` : `${-n}일 전`; };

/* ───────── 화면 틀 ───────── */
const R = {}, A = {}, L = {}, SH = {};
let S = {}, curKey = null;
const app = () => $('#app');
function parse() {
  const h = location.hash.replace(/^#\/?/, ''); const [p, qs] = h.split('?');
  const seg = p.split('/').filter(Boolean).map(decodeURIComponent);
  return { name: seg[0] || 'home', a: seg.slice(1), q: Object.fromEntries(new URLSearchParams(qs || '')) };
}
function render() {
  if (!ME || !DB) { app().innerHTML = R.login(); return; }
  const r = parse(), same = location.hash === curKey;
  if (!same) { S = {}; curKey = location.hash; }
  const y = window.scrollY, sy = $('.sheet') ? $('.sheet').scrollTop : 0;
  const fn = R[r.name] || R.home;
  app().innerHTML = fn(r) + (S.sheet && SH[S.sheet] ? `<div class="ov" data-a="closeSheet"><div class="sheet">${SH[S.sheet](r)}</div></div>` : '');
  window.scrollTo(0, same ? y : 0);
  const tc = $('#tdcol'); if (tc && !same) tc.parentNode.scrollLeft = tc.offsetLeft - tc.parentNode.offsetLeft - 8;   // 주간 일정은 오늘부터 보이게
  if (same && $('.sheet')) $('.sheet').scrollTop = sy;
  document.body.style.overflow = S.sheet ? 'hidden' : '';
  if (fn.after) fn.after(same);
  paintSync();
}
const go = h => { location.hash = h; };
const rep = h => { history.replaceState(null, '', h); render(); };
const openSheet = (name, init) => { Object.assign(S, init || {}); S.sheet = name; render(); };
A.closeSheet = (d, el, e) => { if (el.classList.contains('ov') && e.target !== el) return; S.sheet = null; render(); };
A.set = d => { S[d.k] = d.v; render(); };            // 버튼으로 상태 값 바꾸기
A.tog = d => { S[d.k] = !S[d.k]; render(); };
A.sheet = d => openSheet(d.s, d.k ? { [d.k]: d.v } : null);
A.back = () => history.back();
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2200); }

document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]'); if (!el) return;
  const f = A[el.dataset.a]; if (!f) return;
  if (el.tagName === 'A' && !el.getAttribute('href')) e.preventDefault();
  f(el.dataset, el, e);
});
document.addEventListener('input', e => {
  const k = e.target.dataset.m; if (!k) return;
  S[k] = e.target.value;
  const lv = e.target.dataset.live;       // 검색창: 입력칸은 그대로 두고 결과 영역만 다시 그림(한글 입력 끊김 방지)
  if (lv && L[lv]) { const box = $('#live'); if (box) box.innerHTML = L[lv](parse()); }
});
document.addEventListener('change', e => { const f = e.target.dataset.c; if (f && A[f]) A[f](e.target.dataset, e.target, e); });
window.addEventListener('hashchange', render);
window.addEventListener('online', flush);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || !API || !ME) return;
  flush();
  // 10분 넘게 지났고 입력 중이 아니면 조용히 최신 내용으로
  const old = !lastLoad || (new Date() - new Date(lastLoad.replace(' ', 'T'))) > 6e5;
  if (old && !S.sheet && ['home', 'cal', 'more', 'players', 'todos'].includes(parse().name)) refresh(true);
});

/* 공용 조각 */
const ICON_BACK = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#15171c" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>';
const bar = (title, back, label, right = '') => `<div class="top"><a class="back" href="${back}">${ICON_BACK}<span>${esc(label)}</span></a><span class="ttl">${esc(title)}</span><span class="rt">${right}</span></div>`;
const btn = (label, k, v, cur, cls = '') => `<button type="button" class="b ${cls} ${String(cur) === String(v) ? 'on' : ''}" data-a="set" data-k="${k}" data-v="${esc(v)}">${label}</button>`;
const inp = (k, ph = '', extra = '') => `<input class="in" data-m="${k}" value="${esc(S[k] ?? '')}" placeholder="${esc(ph)}" ${extra}>`;
const dateInp = (k) => `<input class="in" type="date" data-m="${k}" data-c="rerender" value="${esc(S[k] ?? '')}">`;
A.rerender = () => render();
const absPill = a => `<span class="pill" style="background:${ABSCOL[a.사유] || '#5f6b7d'}">${esc(a.사유)}</span>`;
const absLine = (a, d) => { const p = byId('선수', a.선수id); return `<div class="row">${absPill(a)}<span class="f1 el" style="font-size:12px;font-weight:700">${esc(p.이름)} <span class="mut" style="font-weight:400">${p.학년}학년${a.부위 ? ' · ' + esc(a.부위) : ''}</span></span><span class="xs nw">${diffDays(a.시작일, d || today()) + 1}일째</span></div>`; };

/* ───────── 로그인 ───────── */
R.login = () => {
  const staff = DB ? T('스태프').filter(s => s.활성 !== 'N') : [];
  return `<div class="top hometop" style="justify-content:center"><span class="brand">FC HYUNWOO U15</span></div>
  <div class="pg" style="padding-top:28px">
    <div class="card"><span class="h">스태프 로그인</span>
      ${API ? `<span class="s">팀 비밀번호를 넣으면 선생님 목록이 떠요</span><input class="in" type="password" id="pw" placeholder="팀 비밀번호" autocomplete="current-password"><button class="b pri" data-a="login">확인</button>`
      : `<div class="note"><b>체험 모드</b> · 아직 구글 시트에 연결하지 않았어요. 12월 9일에 내보낸 자료로 열리고, 바꾼 내용은 이 기기에만 저장돼요.</div>${DB ? '' : '<button class="b pri" data-a="login">자료 불러오기</button>'}`}
      ${staff.length ? `<span class="q" style="margin-top:6px">누구세요?</span><div class="g2">${staff.map(s => `<button class="b" style="height:60px;flex-direction:column;gap:0" data-a="pickMe" data-id="${s.id}"><b>${esc(s.이름)}</b><span class="xs">${esc(s.역할)}</span></button>`).join('')}</div>` : ''}
    </div>
    <span class="hint" style="text-align:center">선수·보호자 연락처가 들어 있는 앱이에요. 다른 사람과 같이 쓰는 기기에서는 쓰고 나서 로그아웃하세요.</span>
  </div>`;
};
A.login = async () => {
  const pw = $('#pw') ? $('#pw').value : '';
  if (API && !pw) return toast('비밀번호를 넣어 주세요');
  try { toast('불러오는 중…'); await loadAll(pw); render(); }
  catch (e) { DB = null; LS.del('fchw.pw'); toast(API ? (/비밀번호|막혔/.test(e.message) ? e.message : '연결이 안 돼요') : '자료를 못 읽었어요 · ' + e.message); }
};
A.pickMe = d => { const s = byId('스태프', d.id); ME = { id: s.id, 이름: s.이름, 역할: s.역할 }; LS.set('fchw.me', ME); location.hash = '#/'; render(); };
A.logout = () => {
  if (OUT.length && !confirm(`아직 시트에 못 보낸 변경 ${OUT.length}건이 있어요. 로그아웃하면 사라져요. 계속할까요?`)) return;
  ['fchw.me', 'fchw.pw', 'fchw.db', 'fchw.out', 'fchw.loaded', 'fchw.push'].forEach(LS.del);
  ME = null; DB = null; OUT = []; location.hash = '#/'; render();
};
A.refresh = () => refresh(false);
A.resetDemo = async () => { if (!confirm('이 기기에서 바꾼 내용을 지우고 내보낸 자료로 되돌릴까요?')) return; await loadAll(); toast('되돌렸어요'); render(); };

/* ───────── 푸시 알림 (Firebase 웹) ───────── */
const pushSupported = () => !!FB && !!API && 'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window;
const loadScript = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('알림 모듈을 못 불러왔어요')); document.head.appendChild(s); });
let fbMsg = null;
async function fbMessaging() {
  if (fbMsg) return fbMsg;
  await loadScript(`https://www.gstatic.com/firebasejs/${FB_VER}/firebase-app-compat.js`);
  await loadScript(`https://www.gstatic.com/firebasejs/${FB_VER}/firebase-messaging-compat.js`);
  firebase.initializeApp(FB.config);
  fbMsg = firebase.messaging();
  fbMsg.onMessage(p => { const n = p.notification || p.data || {}; toast(`🔔 ${n.title || '알림'}${n.body ? ' · ' + n.body : ''}`); refresh(true); });   // 앱을 보고 있을 때 온 알림
  return fbMsg;
}
/** 이 기기를 알림 받을 기기로 서버에 등록 (스태프 한 사람당 기기 하나) */
async function pushRegister() {
  const m = await fbMessaging(), reg = await navigator.serviceWorker.ready;
  const tok = await m.getToken({ vapidKey: FB.vapidKey, serviceWorkerRegistration: reg });
  if (!tok) throw new Error('알림 토큰을 못 받았어요');
  if (tok !== LS.get('fchw.push', '')) { await api({ user: ME.이름, pushToken: tok }); LS.set('fchw.push', tok); }
  return tok;
}
A.pushOn = async () => {
  try {
    if (Notification.permission === 'denied') return toast('이 폰에서 알림이 차단돼 있어요 · 폰 설정에서 풀어 주세요');
    if (await Notification.requestPermission() !== 'granted') return toast('알림을 허용해야 받을 수 있어요');
    toast('알림 등록 중…'); await pushRegister(); toast('이 폰으로 알림이 와요 ✓'); render();
  } catch (e) { toast('알림 등록 실패 · ' + e.message); }
};
const pushState = () => !pushSupported() ? 'none' : Notification.permission === 'granted' && LS.get('fchw.push', '') ? 'on' : 'off';
if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.fchwOpen) { location.hash = e.data.fchwOpen; refresh(true); } });

async function boot() {
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    // 새 버전이 깔리면 한 번 자동으로 새로 열어 옛 화면이 남지 않게 합니다.
    const had = !!navigator.serviceWorker.controller; let done = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !done) { done = true; location.reload(); } });
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => r.update()).catch(() => {});
  }
  if (!API && !DB) { try { await loadAll(); } catch (e) { DB = null; } }
  render();
  if (API && ME && DB) refresh(true);
  if (ME && DB && pushState() === 'on') pushRegister().catch(() => {});   // 토큰이 바뀌었으면 다시 등록
}
