'use strict';
/* ───────── 스케줄표 만들기 (이미지 → 밴드 공유) ───────── */
const SC = { navy: '#1c2a4d', gold: '#f2c23c', bg: '#f3f4f8', ink: '#1a2238', mut: '#737b8f', line: '#dfe3ec', red: '#d6453a', blue: '#2d6fd6' };
const SCF = (w, px) => `${w} ${px}px "Noto Sans KR", sans-serif`;
let schedBlob = null, schedName = '';

/** 학부모에게 보여 줄 그날 일정 (스태프 일정은 뺌) */
function schedDay(d) {
  const evs = events().filter(e => onDate(e, d) && e.유형 !== '스태프일정').sort((a, b) => (a.킥오프 || '99').localeCompare(b.킥오프 || '99'));
  const out = [];
  evs.filter(e => e.유형 === '대회기간').forEach(e => out.push({ tag: '대회', color: KCOL.대회, title: e.대회명 || '대회 기간', sub: [e.경기장, gl(e.학년)].filter(Boolean).join(' · '), short: e.대회명 || '대회' }));
  evs.filter(isMatch).forEach(e => out.push({ tag: e.종류, color: KCOL[kindKey(e)], title: `vs ${e.상대 || '미정'}`, grade: gl(e.학년),
    sub: [e.킥오프 ? `킥오프 ${e.킥오프}` : '', e.집합 ? `집합 ${e.집합}${e.집합장소 ? ' ' + e.집합장소 : ''}` : '', e.경기장].filter(Boolean).join(' · '), short: `${e.킥오프 || ''} ${e.상대 || '경기'}`.trim() }));
  evs.filter(e => e.유형 === '훈련변동').forEach(e => out.push({ tag: '변동', color: KCOL.훈련변동, title: e.종류 || e.비고 || '훈련 변동', grade: '', sub: [e.킥오프, e.경기장, e.비고 && e.종류 ? e.비고 : ''].filter(Boolean).join(' · '), short: e.종류 || '변동' }));
  const busy = new Set(evs.filter(e => isMatch(e) || e.유형 === '훈련변동').flatMap(e => (e.학년 || '1,2,3').split(',')));
  const rest = ['1', '2', '3'].filter(g => !busy.has(g));
  if (!isWeekend(d) && rest.length) out.push({ tag: '훈련', color: '#5f6b7d', title: `${setting('훈련시간', '17:00')} 정규 훈련`, grade: rest.length === 3 ? '전 학년' : rest.join('·') + '학년', sub: '현우스타디움', train: true });
  if (!out.length) out.push({ tag: '휴식', color: '#9aa1b0', title: '휴식', grade: '', sub: '', rest: true });
  return out;
}

function scRR(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function scFit(c, t, max) { t = String(t || ''); if (c.measureText(t).width <= max) return t; while (t.length > 1 && c.measureText(t + '…').width > max) t = t.slice(0, -1); return t + '…'; }
function scWrap(c, t, max) { const lines = []; String(t || '').split('\n').forEach(par => { let cur = ''; par.split(' ').forEach(w => { const nx = cur ? cur + ' ' + w : w; if (c.measureText(nx).width > max && cur) { lines.push(cur); cur = w; } else cur = nx; }); lines.push(cur); }); return lines; }
function scHead(c, W, title, sub) {
  c.fillStyle = SC.navy; c.fillRect(0, 0, W, 220); c.fillStyle = SC.gold; c.fillRect(0, 220, W, 10);
  c.textBaseline = 'alphabetic'; c.textAlign = 'left';
  c.fillStyle = '#c9d0e3'; c.font = SCF(500, 30); c.fillText('인천 FC현우 U15', 60, 78);
  c.fillStyle = '#fff'; c.font = SCF(900, 68); c.fillText(title, 58, 160);
  c.fillStyle = SC.gold; c.font = SCF(900, 36); c.textAlign = 'right'; c.fillText(sub, W - 60, 160); c.textAlign = 'left';
}
function scFoot(c, W, y, draw) {
  const note = setting('안내문', '').trim(); c.font = SCF(500, 25);
  const lines = note ? scWrap(c, note, W - 160) : [], h = (lines.length ? 50 + lines.length * 38 : 0) + 70;
  if (draw) {
    if (lines.length) { c.fillStyle = '#fff'; scRR(c, 40, y, W - 80, 36 + lines.length * 38, 18); c.fill(); c.fillStyle = SC.ink; c.font = SCF(500, 25); lines.forEach((l, i) => c.fillText(l, 80, y + 50 + i * 38)); }
    c.fillStyle = SC.mut; c.font = SCF(500, 22); c.textAlign = 'center'; c.fillText('일정은 사정에 따라 바뀔 수 있습니다 · FC현우 U15', W / 2, y + h - 28); c.textAlign = 'left';
  }
  return h;
}

/** 주간 일정표: ws = 그 주 월요일 */
function drawWeek(ws) {
  const W = 1080, days = [...Array(7)].map((_, i) => addDays(ws, i)), items = days.map(schedDay), IH = 92;
  const hs = items.map(it => Math.max(124, 32 + it.length * IH));
  const cv = document.createElement('canvas'), c = cv.getContext('2d');
  cv.width = W; cv.height = 230 + 34 + hs.reduce((a, b) => a + b + 16, 0) + 14 + scFoot(c, W, 0, false);
  c.fillStyle = SC.bg; c.fillRect(0, 0, W, cv.height);
  scHead(c, W, '주간 일정표', `${md(days[0]).replace('/', '.')}(월) ~ ${md(days[6]).replace('/', '.')}(일)`);
  let y = 264;
  days.forEach((d, i) => {
    const h = hs[i], wd = dow(d), dc = wd === 0 ? SC.red : wd === 6 ? SC.blue : SC.navy;
    c.fillStyle = '#fff'; scRR(c, 40, y, W - 80, h, 22); c.fill();
    c.fillStyle = dc; scRR(c, 40, y, 150, h, 22); c.fill(); c.fillRect(170, y, 20, h);
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = SCF(900, 46); c.fillText(DOW[wd], 115, y + h / 2 + 2); c.font = SCF(700, 24); c.fillStyle = '#ffffffcc'; c.fillText(md(d).replace('/', '.'), 115, y + h / 2 + 38); c.textAlign = 'left';
    items[i].forEach((it, k) => {
      const iy = y + 16 + k * IH + (h - 32 - items[i].length * IH) / 2, x = 222;
      if (k) { c.fillStyle = SC.line; c.fillRect(x, iy - 1, W - 80 - 150 - 64, 2); }
      c.font = SCF(700, 22); const tw = c.measureText(it.tag).width + 28;
      c.fillStyle = it.color; scRR(c, x, iy + 14, tw, 36, 10); c.fill(); c.fillStyle = '#fff'; c.fillText(it.tag, x + 14, iy + 40);
      c.font = SCF(700, 24); const gw = it.grade ? c.measureText(it.grade).width + 20 : 0;
      c.fillStyle = it.rest ? SC.mut : SC.ink; c.font = SCF(900, 34); c.fillText(scFit(c, it.title, W - 80 - (x + tw + 16) - gw - 10), x + tw + 16, iy + 44);
      if (it.grade) { c.fillStyle = SC.mut; c.font = SCF(700, 24); c.textAlign = 'right'; c.fillText(it.grade, W - 68, iy + 42); c.textAlign = 'left'; }
      if (it.sub) { c.fillStyle = SC.mut; c.font = SCF(500, 24); c.fillText(scFit(c, it.sub, W - 80 - x - 20), x, iy + 80); }
    });
    y += h + 16;
  });
  scFoot(c, W, y + 14, true);
  return cv;
}

/** 월간 일정표: m = 'YYYY-MM' */
function drawMonth(m) {
  const W = 1080, first = m + '-01', start = addDays(first, -dow(first)), cells = [...Array(42)].map((_, i) => addDays(start, i));
  const weeks = [...Array(6)].map((_, w) => cells.slice(w * 7, w * 7 + 7)).filter(w => w.some(d => d.slice(0, 7) === m));
  const data = d => schedDay(d).filter(it => !it.train && !(it.rest && isWeekend(d)));
  const CW = (W - 60) / 7, LH = 34, hs = weeks.map(w => Math.max(150, 62 + Math.max(...w.map(d => d.slice(0, 7) === m ? data(d).length : 0)) * LH + 10));
  const cv = document.createElement('canvas'), c = cv.getContext('2d');
  cv.width = W; cv.height = 230 + 30 + 50 + hs.reduce((a, b) => a + b, 0) + 70 + 24 + scFoot(c, W, 0, false);
  c.fillStyle = SC.bg; c.fillRect(0, 0, W, cv.height);
  scHead(c, W, '월간 일정표', `${m.slice(0, 4)}년 ${+m.slice(5)}월`);
  let y = 260; c.textAlign = 'center'; c.font = SCF(900, 26);
  [...DOW].forEach((w, i) => { c.fillStyle = i === 0 ? SC.red : i === 6 ? SC.blue : SC.navy; c.fillText(w, 30 + CW * i + CW / 2, y + 32); }); c.textAlign = 'left'; y += 50;
  c.fillStyle = '#fff'; scRR(c, 30, y, W - 60, hs.reduce((a, b) => a + b, 0), 20); c.fill();
  weeks.forEach((w, wi) => {
    const h = hs[wi];
    if (wi) { c.fillStyle = SC.line; c.fillRect(30, y - 1, W - 60, 2); }
    w.forEach((d, i) => {
      const x = 30 + CW * i, inM = d.slice(0, 7) === m, wd = dow(d);
      if (i) { c.fillStyle = SC.line; c.fillRect(x - 1, y, 2, h); }
      if (!inM) return;
      c.fillStyle = wd === 0 ? SC.red : wd === 6 ? SC.blue : SC.ink; c.font = SCF(900, 30); c.fillText(String(+d.slice(8)), x + 12, y + 42);
      data(d).forEach((it, k) => {
        const ty = y + 62 + k * LH; c.fillStyle = it.color; scRR(c, x + 8, ty, 6, 26, 3); c.fill();
        c.fillStyle = it.rest ? SC.mut : SC.ink; c.font = SCF(700, 20); c.fillText(scFit(c, it.short || it.title, CW - 30), x + 20, ty + 21);
      });
    });
    y += h;
  });
  y += 24; c.font = SCF(700, 22); let lx = 44;
  [['저학년리그', KCOL.저학년리그], ['고학년리그', KCOL.고학년리그], ['연습경기', KCOL.연습경기], ['대회', KCOL.대회], ['훈련 변동', KCOL.훈련변동]].forEach(([t, col]) => { c.fillStyle = col; scRR(c, lx, y + 4, 8, 26, 4); c.fill(); c.fillStyle = SC.ink; c.fillText(t, lx + 16, y + 26); lx += c.measureText(t).width + 44; });
  c.fillStyle = SC.mut; c.font = SCF(500, 22); c.fillText(`표시가 없는 평일은 ${setting('훈련시간', '17:00')} 정규 훈련 (현우스타디움)`, 44, y + 62);
  scFoot(c, W, y + 70 + 24, true);
  return cv;
}

R.sched = r => {
  init({ mode: r.q.m === 'month' ? 'month' : 'week', ws: weekStart(r.q.d || addDays(today(), dow(today()) === 6 || dow(today()) === 0 ? 2 : 0)), mo: (r.q.d || today()).slice(0, 7) });
  const wk = S.mode === 'week', label = wk ? `${mdw(S.ws)} ~ ${mdw(addDays(S.ws, 6))}` : `${S.mo.slice(0, 4)}년 ${+S.mo.slice(5)}월`;
  const tw = weekStart(today()), rel = wk ? (S.ws === tw ? '이번 주' : S.ws === addDays(tw, 7) ? '다음 주' : S.ws === addDays(tw, -7) ? '지난주' : '') : (S.mo === curMonth() ? '이번 달' : S.mo === addMonth(curMonth(), 1) ? '다음 달' : '');
  return bar('스케줄표 만들기', '#/cal', '일정') + `<div class="pg">
    <div class="tabs">${[['week', '주간 일정표'], ['month', '월간 일정표']].map(([v, l]) => btn(l, 'mode', v, S.mode, 'sm')).join('')}</div>
    <div class="card"><div class="sb" style="align-items:center"><button class="b xsm" data-a="schedNav" data-n="-1" style="width:44px;height:40px;font-size:20px">‹</button><span class="col" style="align-items:center;gap:0"><b style="font-size:16px">${label}</b>${rel ? `<span class="s">${rel}</span>` : ''}</span><button class="b xsm" data-a="schedNav" data-n="1" style="width:44px;height:40px;font-size:20px">›</button></div></div>
    <button class="b pri" data-a="schedShare">밴드에 올리기 (공유)</button>
    <div class="g2"><button class="b sm" data-a="schedSave">이미지로 저장</button><a class="b sm" href="#/cal">일정 고치러 가기</a></div>
    <span class="hint">"밴드에 올리기"를 누르면 공유 창이 떠요. 거기서 밴드를 고르면 이 그림이 붙은 채로 글쓰기 화면이 열려요. 스태프 일정은 그림에 안 들어가요.</span>
    <div id="schedbox" class="schedbox"><span class="s">그리는 중…</span></div></div>`;
};
R.sched.after = () => {
  const key = S.mode + S.ws + S.mo, box = $('#schedbox'); schedBlob = null;
  const run = () => {
    if (!S || key !== S.mode + S.ws + S.mo || !$('#schedbox')) return;
    const cv = S.mode === 'week' ? drawWeek(S.ws) : drawMonth(S.mo);
    schedName = S.mode === 'week' ? `FC현우 주간일정표 ${S.ws}.png` : `FC현우 월간일정표 ${S.mo}.png`;
    cv.toBlob(b => { if (!$('#schedbox') || key !== S.mode + S.ws + S.mo) return; schedBlob = b; const img = new Image(); img.alt = '일정표 미리보기'; img.src = URL.createObjectURL(b); $('#schedbox').replaceChildren(img); }, 'image/png');
  };
  const fonts = document.fonts && document.fonts.load ? Promise.all([document.fonts.load(SCF(900, 40), '가'), document.fonts.load(SCF(700, 40), '가'), document.fonts.load(SCF(500, 40), '가')]).catch(() => {}) : Promise.resolve();
  Promise.race([fonts, new Promise(r => setTimeout(r, 2500))]).then(run);
  if (!box) return;
};
A.schedNav = d => { if (S.mode === 'week') S.ws = addDays(S.ws, 7 * +d.n); else S.mo = addMonth(S.mo, +d.n); render(); };
function schedDownload() { const a = document.createElement('a'); a.href = URL.createObjectURL(schedBlob); a.download = schedName; document.body.appendChild(a); a.click(); a.remove(); toast('이미지를 저장했어요'); }
A.schedSave = () => { if (!schedBlob) return toast('아직 그리는 중이에요'); schedDownload(); };
A.schedShare = async () => {
  if (!schedBlob) return toast('아직 그리는 중이에요');
  const file = new File([schedBlob], schedName, { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: schedName.replace('.png', '') }); } catch (e) { if (e && e.name !== 'AbortError') toast('공유 창을 열지 못했어요. "이미지로 저장"을 눌러 주세요'); }
  } else { schedDownload(); toast('이 기기는 바로 공유가 안 돼서 이미지로 저장했어요'); }
};
