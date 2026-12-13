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

/** 주간 일정표 — 기존 밴드용 양식(학년 3줄 × 요일 7칸)과 같은 모양. ws = 그 주 월요일 */
const WK = { bg: '#f3f1ec', navy: '#15213d', gold: '#b8963a', mut: '#8a8f9c', grn: '#2f7d4f', cream: '#fdf1d3', pill: '#f0b429', badge: '#f0564a', red: '#d9453f', blue: '#3f6fd1', rest: '#ebe7e1', stripe: '#e2ddd5' };
let wkEmblem = null;
/** 그날 그 학년이 하는 것 한 가지 */
function wkCell(d, g) {
  const evs = events().filter(e => onDate(e, d) && (!e.학년 || e.학년.split(',').includes(g))).sort((a, b) => (a.킥오프 || '99').localeCompare(b.킥오프 || '99'));
  const m = evs.find(isMatch); if (m) return { k: 'm' + m.id, type: 'match', e: m };
  const v = evs.find(e => e.유형 === '훈련변동');
  if (v) return /휴식/.test(v.종류 + v.비고) ? { k: 'rest', type: 'rest' } : { k: 'v' + v.id, type: 'var', e: v };
  return isWeekend(d) ? { k: 'rest', type: 'rest' } : { k: 'train' + g, type: 'train' };
}
/** 안내 문구 초안: 경기별 집합 안내 + 설정의 안내문. 한 줄에 하나, **사이**는 빨간 굵은 글씨 */
function wkNoteText(ws) {
  const out = [];
  [...Array(7)].map((_, i) => addDays(ws, i)).forEach(d => events().filter(e => onDate(e, d) && isMatch(e) && e.집합).sort((a, b) => (a.킥오프 || '').localeCompare(b.킥오프 || '')).forEach(e => out.push(`${mdw(d)} ${e.상대 || ''} ${e.종류}는 **${`${e.집합} ${e.집합장소 || e.경기장 || ''} 집합`.replace(/\s+/g, ' ')}**입니다.`)));
  setting('안내문', '').split(/\n+/).map(s => s.trim()).filter(Boolean).forEach(l => out.push(l));
  return out.join('\n');
}
const wkNotes = text => String(text || '').split(/\n+/).map(s => s.trim()).filter(Boolean).map(l => l.split('**').map((t, i) => [t, i % 2]));
function drawWeek(ws, noteText) {
  const K = 3200 / 2324, W = 2324, days = [...Array(7)].map((_, i) => addDays(ws, i)), GR = ['3', '2', '1'];
  const notes = wkNotes(noteText == null ? wkNoteText(ws) : noteText), NH = 110 + Math.max(1, notes.length) * 55 + 30, H = 1127 + NH + 76;
  const cv = document.createElement('canvas'), c = cv.getContext('2d'); cv.width = 3200; cv.height = Math.round(H * K); c.scale(K, K);
  const F = (w, px) => SCF(w, px), ctr = (t, x, y) => { c.textAlign = 'center'; c.fillText(t, x, y); c.textAlign = 'left'; };
  const card = (x, y, w, h, fill, r = 24) => { c.save(); c.shadowColor = 'rgba(30,25,10,.07)'; c.shadowBlur = 14; c.shadowOffsetY = 4; c.fillStyle = fill; scRR(c, x, y, w, h, r); c.fill(); c.restore(); };
  c.fillStyle = WK.bg; c.fillRect(0, 0, W, H); c.textBaseline = 'alphabetic';
  // 머리
  if (wkEmblem) c.drawImage(wkEmblem, 90, 62, 332, 424, 101, 72, 100, 128);
  c.fillStyle = WK.gold; c.font = F(700, 25); 'FC HYUNWOO U15'.split('').reduce((x, ch) => { c.fillText(ch, x, 112); return x + c.measureText(ch).width + 7; }, 260);
  c.fillStyle = WK.navy; c.font = F(900, 68); c.fillText('이번 주 일정 안내', 258, 186);
  c.fillStyle = WK.navy; scRR(c, 1912, 95, 330, 90, 45); c.fill();
  c.font = F(700, 38); const a = md(days[0]).replace('/', '.'), b = md(days[6]).replace('/', '.'), wa = c.measureText(a).width, wd = c.measureText(' — ').width, wb = c.measureText(b).width, sx = 2077 - (wa + wd + wb) / 2;
  c.fillStyle = '#fff'; c.fillText(a, sx, 154); c.fillStyle = '#e9c75a'; c.fillText(' — ', sx + wa, 154); c.fillStyle = '#fff'; c.fillText(b, sx + wa + wd, 154);
  // 요일
  const CX = i => 209 + i * 293, CW = 278, RY = [400, 632, 865], RH = 217;
  days.forEach((d, i) => { const wdn = dow(d), col = wdn === 0 ? WK.red : wdn === 6 ? WK.blue : WK.navy, x = CX(i) + CW / 2;
    c.fillStyle = wdn === 0 ? WK.red : wdn === 6 ? WK.blue : WK.mut; c.font = F(500, 26); ctr(DOW[wdn], x, 302);
    c.fillStyle = col; c.font = F(900, 46); ctr(md(d).replace('/', '.'), x, 356); c.fillRect(CX(i), 380, CW, 5); });
  // 학년 칸
  GR.forEach((g, r) => { c.fillStyle = WK.navy; scRR(c, 82, RY[r], 112, RH, 26); c.fill(); c.fillStyle = '#fff'; c.font = F(900, 54); ctr(g, 138, RY[r] + 112); c.font = F(500, 23); ctr('학년', 138, RY[r] + 146); });
  const dot = (x, y) => { c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); };
  const place = (t, x, y, max) => { c.font = F(500, 23); c.fillStyle = WK.mut; const s = scFit(c, t, max - 24), w = c.measureText(s).width; dot(x - w / 2 - 8, y - 8); ctr(s, x + 8, y); };
  days.forEach((d, i) => {
    const x = CX(i), mx = x + CW / 2, cells = GR.map(g => wkCell(d, g));
    for (let r = 0; r < 3;) {
      let n = 1; while (r + n < 3 && cells[r + n].k === cells[r].k && cells[r].type !== 'train') n++;
      const cl = cells[r], y = RY[r], h = RY[r + n - 1] + RH - y, my = y + h / 2;
      if (cl.type === 'train') { card(x, y, CW, h, '#fff'); c.fillStyle = WK.navy; c.font = F(900, 46); ctr(setting('훈련시간', '17:00'), mx, my - 22); c.fillStyle = WK.grn; c.font = F(900, 29); ctr('훈련', mx, my + 19); place('현우스타디움', mx, my + 54, CW - 30); }
      else if (cl.type === 'rest') { c.save(); scRR(c, x, y, CW, h, 24); c.clip(); c.fillStyle = WK.rest; c.fillRect(x, y, CW, h); c.strokeStyle = WK.stripe; c.lineWidth = 16; for (let o = -h; o < CW + h; o += 46) { c.beginPath(); c.moveTo(x + o, y + h); c.lineTo(x + o + h, y); c.stroke(); } c.restore(); c.fillStyle = '#9a958c'; c.font = F(700, 32); ctr('휴 식', mx, my + 11); }
      else if (cl.type === 'var') { const e = cl.e; card(x, y, CW, h, '#fff'); c.fillStyle = WK.navy; c.font = F(900, 30); const ls = scWrap(c, e.종류 || e.비고 || '훈련 변동', CW - 36).slice(0, 3); const top = my - (ls.length * 40 + (e.킥오프 || e.경기장 ? 40 : 0)) / 2 + 30; ls.forEach((l, k) => ctr(l, mx, top + k * 40)); if (e.킥오프 || e.경기장) place([e.킥오프, e.경기장].filter(Boolean).join(' '), mx, top + ls.length * 40 + 4, CW - 30); }
      else { const e = cl.e, big = h > 300, g = big ? 1 : .82; card(x, y, CW, h, WK.cream);
        c.font = F(900, 36 * g); let name = [e.상대 || '미정']; const vsw = 40 * g;
        if (c.measureText(name[0]).width + vsw > CW - 30) { if (big) { c.font = F(900, 36); name = scWrap(c, name[0], CW - 40).slice(0, 2); if (name.length === 1 && c.measureText(name[0]).width > CW - 40 - vsw) name = [name[0].slice(0, Math.ceil(name[0].length / 2)), name[0].slice(Math.ceil(name[0].length / 2))]; } else { let px = 36 * g; while (px > 18 && c.measureText(name[0]).width + vsw > CW - 24) { px -= 1; c.font = F(900, px); } } }
        const nameFont = c.font, nh = (big ? 46 : 40) * name.length;
        const parts = [['pill', big ? 44 : 34], ['name', nh + (big ? 22 : 6)], e.경기장 ? ['venue', big ? 38 : 34] : null, e.킥오프 ? ['ko', big ? 50 : 38] : null, e.집합 ? ['meet', big ? 56 : 46] : null].filter(Boolean);
        let ty = my - parts.reduce((s, p) => s + p[1], 0) / 2 - (big ? 0 : 2);
        parts.forEach(([k, ph]) => {
          if (k === 'pill') { c.font = F(900, 22); const pw = c.measureText(e.종류).width + 36, phh = big ? 42 : 34; c.fillStyle = e.종류 === '연습경기' ? WK.pill : KCOL[kindKey(e)]; scRR(c, mx - pw / 2, ty, pw, phh, phh / 2); c.fill(); c.fillStyle = e.종류 === '연습경기' ? WK.navy : '#fff'; ctr(e.종류, mx, ty + phh / 2 + 8); }
          else if (k === 'name') { c.font = nameFont; const w0 = c.measureText(name[0]).width, bx = mx - (w0 + vsw) / 2; c.fillStyle = WK.mut; c.font = F(500, 24 * g); c.fillText('vs', bx, ty + ph - (name.length - 1) * 46 - 8); c.fillStyle = WK.navy; c.font = nameFont; c.fillText(name[0], bx + vsw, ty + ph - (name.length - 1) * 46 - 6); if (name[1]) ctr(name[1], mx, ty + ph - 6); }
          else if (k === 'venue') place(e.경기장, mx, ty + ph - 8, CW - 24);
          else if (k === 'ko') { c.font = F(500, 26 * (big ? 1 : .92)); const w1 = c.measureText('킥오프 ').width; c.font = F(900, 26 * (big ? 1 : .92)); const w2 = c.measureText(e.킥오프).width, bx = mx - (w1 + w2) / 2; c.fillStyle = WK.navy; c.font = F(500, 26 * (big ? 1 : .92)); c.fillText('킥오프 ', bx, ty + ph - 8); c.font = F(900, 26 * (big ? 1 : .92)); c.fillText(e.킥오프, bx + w1, ty + ph - 8); }
          else { const t = `${e.집합} 집합`, bh = big ? 52 : 42; c.font = F(900, big ? 28 : 25); const bw = c.measureText(t).width + (big ? 44 : 34); c.fillStyle = WK.badge; scRR(c, mx - bw / 2, ty + ph - bh, bw, bh, 12); c.fill(); c.fillStyle = '#fff'; ctr(t, mx, ty + ph - bh / 2 + (big ? 10 : 9)); }
          ty += ph;
        });
      }
      r += n;
    }
  });
  // 학부모님 안내
  card(82, 1127, 2160, NH, '#fff', 30);
  c.fillStyle = WK.navy; c.font = F(900, 30); c.fillText('학부모님 안내', 125, 1192); const tw = c.measureText('학부모님 안내').width;
  c.fillStyle = WK.mut; c.font = F(500, 23); c.fillText('일정은 상황에 따라 변동될 수 있습니다', 125 + tw + 16, 1191);
  notes.forEach((segs, i) => { const y = 1249 + i * 55; c.fillStyle = '#e0b84a'; dot(131, y - 9); let x = 157, px = 28;
    const width = p => segs.reduce((s, [t, red]) => { c.font = F(red ? 900 : 500, p); return s + c.measureText(t).width; }, 0); while (px > 18 && width(px) > 2040) px--;
    segs.forEach(([t, red]) => { c.font = F(red ? 900 : 500, px); c.fillStyle = red ? WK.red : '#2a3142'; c.fillText(t, x, y); x += c.measureText(t).width; }); });
  if (!notes.length) { c.fillStyle = WK.mut; c.font = F(500, 26); c.fillText('이번 주 안내 사항이 없습니다.', 157, 1249); }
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
  if (S.notes == null || S.notesFor !== S.ws) { S.notes = wkNoteText(S.ws); S.notesFor = S.ws; }
  const wk = S.mode === 'week', label = wk ? `${mdw(S.ws)} ~ ${mdw(addDays(S.ws, 6))}` : `${S.mo.slice(0, 4)}년 ${+S.mo.slice(5)}월`;
  const tw = weekStart(today()), rel = wk ? (S.ws === tw ? '이번 주' : S.ws === addDays(tw, 7) ? '다음 주' : S.ws === addDays(tw, -7) ? '지난주' : '') : (S.mo === curMonth() ? '이번 달' : S.mo === addMonth(curMonth(), 1) ? '다음 달' : '');
  return bar('스케줄표 만들기', '#/cal', '일정') + `<div class="pg">
    <div class="tabs">${[['week', '주간 일정표'], ['month', '월간 일정표']].map(([v, l]) => btn(l, 'mode', v, S.mode, 'sm')).join('')}</div>
    <div class="card"><div class="sb" style="align-items:center"><button class="b xsm" data-a="schedNav" data-n="-1" style="width:44px;height:40px;font-size:20px">‹</button><span class="col" style="align-items:center;gap:0"><b style="font-size:16px">${label}</b>${rel ? `<span class="s">${rel}</span>` : ''}</span><button class="b xsm" data-a="schedNav" data-n="1" style="width:44px;height:40px;font-size:20px">›</button></div></div>
    <button class="b pri" data-a="schedShare">밴드에 올리기 (공유)</button>
    <div class="g2"><button class="b sm" data-a="schedSave">이미지로 저장</button><a class="b sm" href="#/cal">일정 고치러 가기</a></div>
    <span class="hint">"밴드에 올리기"를 누르면 공유 창이 떠요. 거기서 밴드를 고르면 이 그림이 붙은 채로 글쓰기 화면이 열려요. 스태프 일정은 그림에 안 들어가요.</span>
    ${wk ? `<label class="col"><span class="q">학부모님 안내 문구 (한 줄에 하나씩)</span><textarea class="in" data-m="notes" rows="${Math.min(9, Math.max(4, S.notes.split('\n').length + 1))}" style="height:auto;padding:12px;line-height:1.5;font-size:13.5px">${esc(S.notes)}</textarea></label>
      <div class="g2"><button class="b sm on" data-a="rerender">문구 반영하기</button><button class="b sm" data-a="schedNoteReset">문구 처음대로</button></div>
      <span class="hint">빨갛게 강조할 부분은 **이렇게** 별 두 개로 감싸 주세요. 버스 출발 시간 같은 안내는 여기에 직접 적으면 돼요.</span>` : ''}
    <div id="schedbox" class="schedbox"><span class="s">그리는 중…</span></div></div>`;
};
R.sched.after = () => {
  const key = S.mode + S.ws + S.mo + S.notes, box = $('#schedbox'); schedBlob = null;
  const run = () => {
    if (!S || key !== S.mode + S.ws + S.mo + S.notes || !$('#schedbox')) return;
    const cv = S.mode === 'week' ? drawWeek(S.ws, S.notes) : drawMonth(S.mo);
    schedName = S.mode === 'week' ? `FC현우 주간일정표 ${S.ws}.png` : `FC현우 월간일정표 ${S.mo}.png`;
    cv.toBlob(b => { if (!$('#schedbox') || key !== S.mode + S.ws + S.mo + S.notes) return; schedBlob = b; const img = new Image(); img.alt = '일정표 미리보기'; img.src = URL.createObjectURL(b); $('#schedbox').replaceChildren(img); }, 'image/png');
  };
  const fonts = document.fonts && document.fonts.load ? Promise.all([document.fonts.load(SCF(900, 40), '가'), document.fonts.load(SCF(700, 40), '가'), document.fonts.load(SCF(500, 40), '가')]).catch(() => {}) : Promise.resolve();
  const emb = wkEmblem ? Promise.resolve() : new Promise(r => { const im = new Image(); im.onload = () => { try { const k = document.createElement('canvas'); k.width = k.height = 512; const x = k.getContext('2d'); x.drawImage(im, 0, 0, 512, 512); const d = x.getImageData(0, 0, 512, 512), p = d.data;
      for (let i = 0; i < p.length; i += 4) { const px = (i / 4) % 512, py = Math.floor(i / 4 / 512), out = Math.hypot(px - 256, py - 335) > 150; if (out) p[i + 3] = Math.max(0, Math.min(255, (Math.max(p[i], p[i + 1], p[i + 2]) - 28) * 5)); }
      x.putImageData(d, 0, 0); wkEmblem = k; } catch (e) { wkEmblem = im; } r(); }; im.onerror = r; im.src = 'icon-512.png'; });
  Promise.race([Promise.all([fonts, emb]), new Promise(r => setTimeout(r, 2500))]).then(run);
  if (!box) return;
};
A.schedNoteReset = () => { S.notes = null; render(); };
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
