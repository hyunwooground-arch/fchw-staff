'use strict';
/* ───────── 공문 만들기 (기존 한글 양식 그대로 → 이미지 → 밴드 공유) ─────────
   연락처·이메일·직인은 공개 저장소에 넣지 않고 이 기기에만 기억합니다(fchw.gm). */
const GMK = 'fchw.gm';
const gmInfo = () => ({ addr: '21529  인천광역시 남동구 만수동 58', tel: '', main: '', email: '', seal: '', ...LS.get(GMK, {}) });
const GMT = 'fchw.gmtpl';   // 한글 틀 파일(기존 공문) — 이 기기에만
const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
const gmTpl = () => { const t = LS.get(GMT, null); return t && t.d ? t : null; };
const gmImgs = {};
const gmLoad = (k, src) => gmImgs[k] && gmImgs[k].src0 === src ? Promise.resolve() : new Promise(r => {
  if (!src) { delete gmImgs[k]; return r(); }
  const im = new Image(); im.onload = () => { im.src0 = src; gmImgs[k] = im; r(); }; im.onerror = () => r(); im.src = src;
});
const gmNextNo = y => { const ns = T('일정').map(e => String(e.공문번호 || '').match(/^(\d{4})-(\d+)$/)).filter(m => m && m[1] === String(y)).map(m => +m[2]); return `${y}-${String((ns.length ? Math.max(...ns) : 0) + 1).padStart(3, '0')}`; };
const gmWord = e => e.종류 === '연습경기' ? '연습경기' : /리그/.test(e.종류) ? '리그경기' : (e.대회명 || e.종류 || '경기');
const gmJosa = w => { const ch = String(w).trim().slice(-1).charCodeAt(0); return ch >= 0xac00 && ch <= 0xd7a3 && (ch - 0xac00) % 28 ? '을' : '를'; };
const gmSchool = s => /학교$/.test(s) ? s + '장' : /[초중고]$/.test(s) ? s + '학교장' : s + '장';
/** 이 경기에 가는 선수: 엔트리가 있으면 그 명단, 없으면 해당 학년 전원 */
function gmPlayers(e) {
  const en = T('엔트리').find(x => x.일정id === e.id);
  const ids = en ? [...J(en.데려갈선수), ...J(en.선발), ...J(en.후보)].filter(Boolean) : [];
  const ps = ids.length ? [...new Set(ids)].map(id => byId('선수', id)).filter(Boolean) : (e.학년 || '1,2,3').split(',').flatMap(g => players(g));
  return ps.sort((a, b) => (b.학년 - a.학년) || a.이름.localeCompare(b.이름, 'ko'));
}
function gmWrap(c, t, max) {
  const out = [];
  String(t || '').split('\n').forEach(par => {
    let cur = '';
    par.split(' ').forEach(w => {
      const nx = cur ? cur + ' ' + w : w;
      if (c.measureText(nx).width <= max) { cur = nx; return; }
      if (cur) out.push(cur); cur = '';
      for (const ch of w) { if (cur && c.measureText(cur + ch).width > max) { out.push(cur); cur = ch; } else cur += ch; }
    });
    out.push(cur);
  });
  return out;
}

/** A4 한 장 (724×1024 기준으로 그리고 2.4배로 확대) */
function gmDraw(o) {
  const K = 2.4, W = 724, H = 1024, cv = document.createElement('canvas'); cv.width = Math.round(W * K); cv.height = Math.round(H * K);
  const c = cv.getContext('2d'); c.scale(K, K); c.fillStyle = '#fff'; c.fillRect(0, 0, W, H);
  const F = (w, px) => `${w} ${px}px "Noto Sans KR", sans-serif`, ink = '#111';
  const tx = (t, x, y, f, al = 'left', col = ink) => { c.font = f; c.textAlign = al; c.fillStyle = col; c.fillText(t, x, y); };
  c.textBaseline = 'alphabetic';
  if (gmImgs.mark) c.drawImage(gmImgs.mark, 120, 298, 484, 484);
  if (gmImgs.head) c.drawImage(gmImgs.head, 122, 84, 480, 120);
  const B = F(400, 12.5), BB = F(700, 12.5);
  tx('수   신   자', 86, 244, B); tx(o.to, 172, 244, B);
  tx('(경         유)', 84, 271, B); tx(o.via || '', 172, 271, B);
  tx('제         목', 86, 298, B, 'left', '#1c2a6b'); tx(o.title, 172, 298, B);
  c.fillStyle = ink; c.fillRect(70, 307, 582, 2);
  let y = 342;
  tx('1. 귀 교의 앞날의 무궁한 발전을 기원합니다.', 70, y, B);
  y += 20; tx('2.', 70, y, B); c.font = B;
  gmWrap(c, o.body, 562).forEach((l, i) => { tx(l, 88, y + i * 20, B); if (i) y += 0; });
  y += (gmWrap(c, o.body, 562).length - 1) * 20 + 38;
  c.font = BB; const lw = c.measureText('참가학생 : ').width; tx('참가학생 : ', 70, y, BB);
  const sl = gmWrap(c, o.stu, 580 - lw); sl.forEach((l, i) => tx(l, 70 + lw, y + i * 19, BB)); y += (sl.length - 1) * 19;
  y += 24; tx('- 아 래 -', 362, y, B, 'center');
  y += 21; tx('가. 경기일정', 88, y, B);
  // 표
  y += 16; const X = [72, 155, 297, 477, 563, 651], hh = 26, f11 = F(400, 11);
  c.font = f11;
  const cells = [[o.date.replace(/-/g, '.'), `(${DOW[dow(o.date)]})`], [o.ko, ...(o.tnote ? gmWrap(c, `(${o.tnote})`, X[2] - X[1] - 18) : [])], gmWrap(c, o.place, X[3] - X[2] - 22), gmWrap(c, o.opp, X[4] - X[3] - 14), gmWrap(c, o.leave, X[5] - X[4] - 14)];
  const bh = Math.max(70, Math.max(...cells.map(l => l.length)) * 17 + 26);
  c.fillStyle = '#d9d9f2'; c.fillRect(X[0], y, X[5] - X[0], hh);
  ['날짜', '시간', '장소', '상대팀', '조퇴시간'].forEach((t, i) => tx(t, (X[i] + X[i + 1]) / 2, y + 17.5, F(400, 12), 'center'));
  cells.forEach((ls, i) => { const y0 = y + hh + bh / 2 - (ls.length - 1) * 8.5 + 4; ls.forEach((l, j) => tx(l, (X[i] + X[i + 1]) / 2, y0 + j * 17, f11, 'center')); });
  c.strokeStyle = '#000'; c.lineWidth = 1; c.strokeRect(X[0] + .5, y + .5, X[5] - X[0], hh + bh);
  c.lineWidth = .7; c.beginPath(); c.moveTo(X[0], y + hh + .5); c.lineTo(X[5], y + hh + .5);
  X.slice(1, 5).forEach(x => { c.moveTo(x + .5, y); c.lineTo(x + .5, y + hh + bh); }); c.stroke();
  y += hh + bh + 22; tx(`나. 주최 / 주관 : FC현우U15 , ${o.host}`, 88, y, B);
  y += 21; tx(`다. 담  당  자 : ${o.who} ${o.role}${o.tel ? ` ( ${o.tel} )` : ''}`, 88, y, B);
  // 직인 줄
  y = Math.max(y + 70, 692);
  if (gmImgs.head) c.drawImage(gmImgs.head, 270, 50, 780, 170, 201, y, 250, 250 * 170 / 780);
  tx('단장', 482, y + 20, F(700, 13)); tx('(인)', 484, y + 40, F(700, 13));
  if (gmImgs.seal) { const s = gmImgs.seal, r = Math.min(50 / s.width, 50 / s.height); c.drawImage(s, 513 - s.width * r / 2, y + 27 - s.height * r / 2, s.width * r, s.height * r); }
  // 바닥
  const by = Math.max(y + 96, 796); c.fillStyle = ink; c.fillRect(70, by, 582, 2);
  const f12 = F(400, 12), b12 = F(700, 12);
  tx('담당자', 80, by + 25, b12); const wv = `${o.who}(${o.role})${o.tel ? ` [${o.tel}]` : ''}`; tx(wv, 134, by + 25, f12);
  c.font = f12; const dx = 134 + c.measureText(wv).width + 16; tx('감독', dx, by + 25, b12); tx(o.dir, dx + 38, by + 25, f12);
  tx('시행', 80, by + 51, b12); tx(`㈜에프씨현우   ${o.no}  (${o.issued.replace(/-/g, '.')}.)`, 134, by + 51, f12); tx('접수', 441, by + 51, b12);
  tx('우', 80, by + 73, b12); tx(o.addr, 134, by + 73, f12);
  tx('전화', 80, by + 93, b12); tx(o.main, 134, by + 93, f12); if (o.email) tx('/' + o.email, 640, by + 93, f12, 'right');
  return cv;
}

const gmOpts = e => {
  const i = gmInfo(), dir = T('스태프').find(s => s.역할 === '감독');
  return { to: S.to, title: `FC현우U15 ${S.word} 참가협조 요청서`, body: `FC현우 축구클럽에서는 선수들 ${S.word}${gmJosa(S.word)} 아래와 같이 시행하고자 합니다. 아래 기재된 선수들이 참가할 수 있도록 협조하여 주시기 바랍니다.`,
    stu: S.stu, date: e.날짜, ko: e.킥오프 || '', tnote: S.tnote, place: S.place, opp: e.상대 || '', leave: S.leave, host: S.host,
    who: ME.이름, role: /감독/.test(ME.역할) ? '감독' : '코치', tel: i.tel, dir: dir ? dir.이름 : '', no: S.no, issued: S.issued || today(), addr: i.addr, main: i.main, email: i.email };
};
/** 밴드에 같이 올릴 글 초안 */
function gmBandText(e) {
  const day = `${+e.날짜.slice(5, 7)}월 ${+e.날짜.slice(8)}일(${DOW[dow(e.날짜)]})`, w = S.word || gmWord(e);
  return [`[공문] ${md(e.날짜)}(${DOW[dow(e.날짜)]}) ${w} vs ${e.상대 || '미정'}${e.학년 ? ` (${gl(e.학년)})` : ''}`, '',
    '안녕하세요, FC현우 U15입니다.', `${day} ${w} 학교 제출용 협조 공문을 올려드립니다.`, '',
    `■ 일시 : ${day}${e.킥오프 ? ` ${e.킥오프} 킥오프` : ''}`, S.tnote ? `■ 집합 : ${S.tnote.replace(/\s*집합$/, '')}` : null, `■ 장소 : ${S.place || e.경기장 || ''}`, `■ 상대 : ${e.상대 || '미정'}`, e.학년 ? `■ 대상 : ${gl(e.학년)}` : null, '',
    '첨부된 한글 파일에 학교 · 학년 · 반 · 이름 · 조퇴시간을 적어 담임 선생님께 제출해 주세요.', '감사합니다.'].filter(l => l != null).join('\n');
}
function gmCopy(text) {
  try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).catch(() => {}); return true; } } catch (e) { /* 아래로 */ }
  try { const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(t); t.select(); const ok = document.execCommand('copy'); t.remove(); return ok; } catch (e) { return false; }
}
A.gmBandCopy = () => { const e = byId('일정', parse().a[0]); toast(gmCopy(S.band || gmBandText(e)) ? '글을 복사했어요. 밴드 글쓰기에서 붙여넣기 하세요' : '복사가 안 됐어요. 글을 길게 눌러 직접 복사해 주세요'); };
const gmKey = () => JSON.stringify([S.to, S.word, S.stu, S.tnote, S.place, S.leave, S.host, S.no, S.issued]);

R.gm = r => {
  const e = byId('일정', r.a[0]);
  if (!e || !isMatch(e)) {   // 목록
    const up = events().filter(x => isMatch(x) && x.날짜 >= today()).sort((a, b) => (a.날짜 + a.킥오프).localeCompare(b.날짜 + b.킥오프));
    const i = gmInfo();
    return bar('공문 만들기', '#/more', '메뉴') + `<div class="pg">
      <span class="hint">경기를 고르면 지금 쓰는 양식 그대로 한글(.hwp) 공문이 만들어져요. 밴드에 한글 파일로 올릴 수 있어요.</span>
      ${up.length ? up.map(x => { const st = x.공문상태 || '미처리', c = st === '완료' ? 'grn' : st === '불필요' ? 'mut' : 'amb'; return `<a class="li" href="#/gm/${x.id}"><div class="f1 col" style="gap:0"><b>${mdw(x.날짜)} vs ${esc(x.상대 || '미정')}</b><span class="s">${esc([x.킥오프, x.경기장, gl(x.학년)].filter(Boolean).join(' · '))}</span></div><span class="s ${c}" style="font-weight:900">${st === '완료' ? '✓ ' + esc(x.공문번호 || '완료') : st} ›</span></a>`; }).join('') : '<div class="empty">다가오는 경기가 없어요</div>'}
      <a class="li" href="#/gm-set"><div class="f1 col" style="gap:0"><b>공문 기본 정보</b><span class="s">${gmTpl() ? '한글 틀 등록됨' : '한글 틀 없음'} · ${i.tel ? '연락처' : '연락처 없음'} · ${i.seal ? '직인' : '직인 없음'}</span></div><span class="s navy" style="font-weight:900">${i.tel && i.seal && gmTpl() ? '고치기' : '넣기'} ›</span></a></div>`;
  }
  init(() => ({ to: '인천 OO중학교장', stu: 'O학년O반 OOO', sch: '', word: gmWord(e), tnote: e.집합 ? `${e.집합} ${e.집합장소 || ''} 집합`.replace(/\s+/g, ' ').trim() : '', place: e.경기장 + (e.주소 ? ` (${e.주소})` : ''), host: e.상대 || '', leave: e.조퇴 || 'O교시', no: e.공문번호 || gmNextNo(today().slice(0, 4)), issued: today() }));
  const i = gmInfo(), schools = [...new Set(gmPlayers(e).map(p => p.학교).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ko'));
  const f = (k, label, ph = '') => `<label class="col"><span class="q">${label}</span>${inp(k, ph)}</label>`;
  return bar('공문 만들기', `#/event/${e.id}`, '경기') + `<div class="pg">
    <div class="card"><div class="sb"><b style="font-size:16px">${mdw(e.날짜)} vs ${esc(e.상대 || '미정')}</b><span class="s">${esc(e.종류)} · ${gl(e.학년)}</span></div>
      <span class="s">공문 ${esc(e.공문상태 || '미처리')}${e.공문번호 ? ' · ' + esc(e.공문번호) : ''}</span></div>
    <button class="b pri" data-a="gmHwp">밴드에 올리기 (한글 파일)</button>
    <div class="g2"><button class="b sm" data-a="gmHwp" data-dl="1">한글 파일로 저장</button><button class="b sm ${e.공문상태 === '완료' && e.공문번호 === S.no ? 'on' : ''}" data-a="gmDone">${e.공문상태 === '완료' && e.공문번호 === S.no ? '✓ 완료로 기록됨' : '공문 완료로 기록'}</button></div>
    ${S.hwpSaved ? `<div class="card" style="background:var(--grnbg);border-color:#cfe6d9"><b>✓ 폰에 저장했어요 · ${esc(S.hwpSaved)}</b>
      ${S.hwpWhy ? '<span class="s">이 폰의 브라우저는 한글 파일을 밴드로 바로 넘기는 것을 막아 둬서, 밴드에서 파일을 골라 붙여야 해요.</span>' : ''}
      <span class="s">밴드 열기 → 글쓰기 → ${S.hwpCopied ? '길게 눌러 붙여넣기(글은 복사해 뒀어요) → ' : ''}파일 첨부 → 방금 저장한 파일(다운로드 폴더 맨 위)</span>
      <a class="b pri" href="https://band.us/" target="_blank" rel="noopener">밴드 열기</a></div>` : ''}
    <span class="hint">아래 그림은 미리보기예요. 밴드에는 한글(.hwp) 파일로만 올라가요.</span>
    ${gmTpl() ? '' : `<a class="note row" href="#/gm-set?b=${e.id}"><div class="f1 col" style="gap:2px"><b>밴드에 올리려면 한글 틀을 한 번 등록해야 해요</b><span class="s">기존 공문 한글 파일 하나를 고르면 연락처 · 직인도 같이 들어와요</span></div><span class="s navy" style="font-weight:900">등록 ›</span></a>`}
    ${i.tel && i.seal || !gmTpl() ? '' : `<a class="note row" href="#/gm-set?b=${e.id}"><div class="f1 col" style="gap:2px"><b>${[i.tel ? '' : '담당자 연락처', i.seal ? '' : '직인'].filter(Boolean).join('와 ')}이 아직 없어요</b><span class="s">한 번만 넣어 두면 이 폰에서 계속 써요</span></div><span class="s navy" style="font-weight:900">넣기 ›</span></a>`}
    <div id="schedbox" class="schedbox"><span class="s">그리는 중…</span></div>
    <div class="card"><div class="sb"><span class="h">밴드에 같이 올릴 글</span>${S.band ? '<button class="b xsm" data-a="set" data-k="band" data-v="">처음대로</button>' : ''}</div>
      <textarea class="in" data-m="band" rows="13" style="height:auto;padding:12px;line-height:1.5;font-size:13.5px">${esc(S.band || gmBandText(e))}</textarea>
      <button class="b on" data-a="gmBandCopy">글 복사하기</button>
      <span class="hint">"밴드에 올리기"를 누르면 이 글도 자동으로 복사돼요. 밴드 글쓰기에서 길게 눌러 붙여넣기 하면 돼요. 여기서 고쳐도 돼요.</span></div>
    <div class="card"><span class="h">내용 고치기</span>
      <label class="col"><span class="q">어느 학교에 낼 공문이에요?</span><select class="in" data-m="sch" data-c="gmSch"><option value="">공통 양식 (학교 · 이름 빈칸)</option>${schools.map(s => `<option ${S.sch === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></label>
      ${f('to', '수신자')}
      <label class="col"><span class="q">참가학생</span><textarea class="in" data-m="stu" rows="${Math.min(6, Math.max(2, Math.ceil(S.stu.length / 22)))}" style="height:auto;padding:10px 12px;line-height:1.5">${esc(S.stu)}</textarea></label>
      <div class="g2">${f('leave', '조퇴시간', '예) 5교시')}${f('word', '무슨 경기', '연습경기')}</div>
      ${f('tnote', '시간 아래 집합 안내', '예) 13:50 현우스타디움 집합 후 구단버스 이동')}
      ${f('place', '장소 (주소 포함)')}
      ${f('host', '주관 (상대 정식 이름)', '예) 안양중학교')}
      <div class="g2">${f('no', '공문 번호')}<label class="col"><span class="q">시행일</span><input class="in" type="date" data-m="issued" value="${esc(S.issued)}"></label></div>
      <button class="b on" data-a="rerender">고친 내용 반영하기</button>
      <span class="hint">날짜 · 킥오프 · 상대팀은 경기 정보에서 가져와요. 틀리면 경기 수정에서 고쳐 주세요.</span></div></div>`;
};
R.gm.after = () => {
  const e = byId('일정', parse().a[0]); if (!e || !$('#schedbox')) return;
  const key = gmKey(), i = gmInfo(); schedBlob = null;
  const fonts = document.fonts && document.fonts.load ? Promise.all([document.fonts.load(SCF(700, 20), '가'), document.fonts.load(SCF(400, 20), '가')]).catch(() => {}) : Promise.resolve();
  Promise.race([Promise.all([fonts, gmLoad('head', 'img/gm-head.png'), gmLoad('mark', 'img/gm-mark.png'), gmLoad('seal', i.seal)]), new Promise(r => setTimeout(r, 3000))]).then(() => {
    if (parse().name !== 'gm' || key !== gmKey() || !$('#schedbox')) return;
    const cv = gmDraw(gmOpts(e));
    cv.toBlob(b => { if (key !== gmKey() || !$('#schedbox')) return; const img = new Image(); img.alt = '공문 미리보기'; img.src = URL.createObjectURL(b); $('#schedbox').replaceChildren(img); }, 'image/png');
  });
};
A.gmSch = () => {
  const e = byId('일정', parse().a[0]);
  if (!S.sch) { S.to = '인천 OO중학교장'; S.stu = 'O학년O반 OOO'; }
  else { S.to = gmSchool(S.sch); S.stu = gmPlayers(e).filter(p => p.학교 === S.sch).map(p => `${p.학년}학년 O반 ${p.이름}`).join(', '); }
  render();
};
function gmSend(blob, name, dlOnly, text, copied) {
  const file = new File([blob], name, { type: blob.type });
  const dl = why => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); S.hwpSaved = name; S.hwpWhy = why; S.hwpCopied = !!copied; render(); };
  if (dlOnly) return dl('');
  // 안드로이드 크롬·삼성 인터넷은 웹에서 한글 파일 공유를 막아 둬서, 그때는 저장 후 밴드에서 첨부하도록 안내합니다.
  if (navigator.canShare && navigator.canShare({ files: [file] })) return navigator.share({ files: [file], title: name.replace(/\.\w+$/, ''), ...(text ? { text } : {}) }).catch(e => { if (e && e.name !== 'AbortError') dl('block'); });
  dl('block');
}
A.gmHwp = async d => {
  const e = byId('일정', parse().a[0]), t = gmTpl();
  const band = S.band || gmBandText(e), copied = !(d && d.dl) && t ? gmCopy(band) : false;
  if (!t) { toast('먼저 한글 틀 파일을 등록해 주세요'); location.hash = `#/gm-set?b=${e.id}`; return; }
  try {
    const o = gmOpts(e); let prv = null;
    try { const big = gmDraw(o), k = document.createElement('canvas'); k.width = 724; k.height = 1024; k.getContext('2d').drawImage(big, 0, 0, 724, 1024); prv = new Uint8Array(await (await new Promise(r => k.toBlob(r, 'image/png'))).arrayBuffer()); } catch (err) { /* 미리보기 그림은 틀 것 그대로 */ }
    const i = LS.get(GMK, {});
    const out = await HWP.fill(unb64(t.d), { ...o, dow: DOW[dow(e.날짜)], tel: i.tel || '', main: i.main || '', email: i.email || '', addr: i.addr || '', prv });
    gmSend(new Blob([out], { type: 'application/x-hwp' }), `${e.날짜.slice(5).replace('-', '')} ${S.word} ${e.상대 || ''}.hwp`.replace(/[\\/:*?"<>|]/g, ''), !!(d && d.dl), band, copied);
  } catch (err) { console.warn(err); toast(err && err.message ? err.message : '한글 파일을 만들지 못했어요'); }
};
A.gmDone = () => {
  const e = byId('일정', parse().a[0]), no = (S.no || '').trim();
  if (!no) return toast('공문 번호를 적어 주세요');
  const dup = T('일정').find(x => x.id !== e.id && x.공문번호 === no);
  if (dup && !confirm(`${no}는 ${mdw(dup.날짜)} ${dup.상대} 공문에서 이미 쓴 번호예요. 그래도 이 번호로 기록할까요?`)) return;
  if (!confirm(`이 경기 공문을 "완료 · ${no}"로 기록할까요?`)) return;
  save('일정', { ...e, 공문상태: '완료', 공문번호: no }); toast('공문 완료로 기록했어요'); render();
};

/* 공문 기본 정보 — 이 기기에만 저장 */
R['gm-set'] = r => {
  init(() => { const i = gmInfo(); return { tel: i.tel, main: i.main, email: i.email, addr: i.addr, seal: i.seal }; });
  const back = r.q.b ? `#/gm/${r.q.b}` : '#/gm';
  const f = (k, label, ph = '', extra = '') => `<label class="col"><span class="q">${label}</span>${inp(k, ph, extra)}</label>`;
  return bar('공문 기본 정보', back, '공문') + `<div class="pg">
    <span class="hint">공문 아래쪽에 들어가는 내용이에요. 연락처와 직인은 이 폰에만 저장되고, 다른 선생님 폰에서는 각자 한 번씩 넣으면 돼요.</span>
    <div class="card">${f('tel', `담당자(${esc(ME.이름)}) 연락처`, '010-0000-0000', 'inputmode="tel" autocomplete="off"')}${f('main', '맨 아래 "전화"', '010-0000-0000', 'inputmode="tel" autocomplete="off"')}${f('email', '이메일', 'name@example.com', 'inputmode="email" autocomplete="off"')}${f('addr', '우편번호 · 주소')}</div>
    <div class="card"><span class="h">한글 틀 파일</span>
      <span class="s">${gmTpl() ? `등록됨 · ${esc(gmTpl().n)}` : '기존 공문 한글 파일(.hwp) 하나를 골라 주세요. 그 파일의 로고 · 표 · 직인을 그대로 쓰고, 연락처와 직인도 자동으로 가져와요.'}</span>
      <label class="b sm ${gmTpl() ? '' : 'on'}" style="cursor:pointer">${gmTpl() ? '다른 파일로 바꾸기' : '한글 파일 고르기'}<input id="tplf" type="file" accept=".hwp,application/x-hwp,application/haansofthwp,application/vnd.hancom.hwp" hidden></label></div>
    <div class="card"><span class="h">직인</span>
      ${S.seal ? `<div class="row"><img src="${esc(S.seal)}" alt="직인" style="width:72px;height:72px;object-fit:contain;border:1px solid var(--line);border-radius:10px;background:#fff"><span class="f1 s">등록된 직인이에요. "단장 (인)" 위에 찍혀요.</span><button class="b xsm dan" data-a="set" data-k="seal" data-v="">빼기</button></div>` : '<span class="s">직인 그림(배경이 투명하거나 흰색인 PNG)을 골라 주세요. 없으면 "단장 (인)" 글자만 나와요.</span>'}
      <label class="b sm" style="cursor:pointer">${S.seal ? '다른 그림으로 바꾸기' : '직인 그림 고르기'}<input id="sealf" type="file" accept="image/*" hidden></label></div>
    <button class="b pri" data-a="gmSetSave" data-b="${esc(back)}">저장</button></div>`;
};
/** 그림들 중 빨간 도장이 찍힌 것을 찾아 도장만 오려 냅니다 */
async function gmSealFrom(imgs) {
  for (const bytes of imgs) {
    try {
      const im = await new Promise((r, j) => { const x = new Image(); x.onload = () => r(x); x.onerror = j; x.src = URL.createObjectURL(new Blob([bytes])); });
      const k = document.createElement('canvas'); k.width = im.width; k.height = im.height; const x = k.getContext('2d'); x.drawImage(im, 0, 0);
      const g = x.getImageData(0, 0, k.width, k.height), p = g.data; let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1, n = 0;
      for (let i = 0; i < p.length; i += 4) { const red = p[i + 3] > 40 && p[i] > p[i + 1] + 50 && p[i] > p[i + 2] + 50; if (red) { const px = (i / 4) % k.width, py = Math.floor(i / 4 / k.width); x0 = Math.min(x0, px); y0 = Math.min(y0, py); x1 = Math.max(x1, px); y1 = Math.max(y1, py); n++; } else p[i + 3] = 0; }
      const w = x1 - x0 + 1, h = y1 - y0 + 1;
      if (n < 800 || w > 400 || h > 400 || Math.max(w, h) > Math.min(w, h) * 1.6) continue;   // 도장처럼 생긴 것만
      x.putImageData(g, 0, 0); const c = document.createElement('canvas'); c.width = w + 4; c.height = h + 4; c.getContext('2d').drawImage(k, x0, y0, w, h, 2, 2, w, h);
      return c.toDataURL('image/png');
    } catch (err) { /* 다음 그림 */ }
  }
  return '';
}
R['gm-set'].after = () => {
  const tf = $('#tplf');
  if (tf) tf.onchange = async () => {
    const file = tf.files && tf.files[0]; if (!file) return;
    try {
      const bytes = new Uint8Array(await file.arrayBuffer()), inf = await HWP.info(bytes);
      if (!inf.hasTable) return toast('경기일정 표가 있는 기존 공문 파일을 골라 주세요');
      LS.set(GMT, { n: file.name, d: b64(bytes) });
      if (!gmTpl()) return toast('기기 저장 공간이 부족해서 틀을 등록하지 못했어요');
      const seal = await gmSealFrom(inf.imgs), got = [];
      if (!S.tel && inf.tel && inf.whoName && ME.이름.includes(inf.whoName)) { S.tel = inf.tel; got.push('연락처'); }
      if (!S.main && inf.main) { S.main = inf.main; got.push('전화'); }
      if (!S.email && inf.email) { S.email = inf.email; got.push('이메일'); }
      if (inf.addr) S.addr = inf.addr;
      if (!S.seal && seal) { S.seal = seal; got.push('직인'); }
      LS.set(GMK, { tel: (S.tel || '').trim(), main: (S.main || '').trim(), email: (S.email || '').trim(), addr: (S.addr || '').trim(), seal: S.seal || '' });
      toast(got.length ? `틀을 등록하고 ${got.join(' · ')}도 가져왔어요` : '틀을 등록했어요'); render();
    } catch (err) { console.warn(err); toast(err && err.message ? err.message : '파일을 읽지 못했어요'); }
  };
  const el = $('#sealf'); if (!el) return;
  el.onchange = () => {
    const file = el.files && el.files[0]; if (!file) return;
    const im = new Image();
    im.onload = () => {
      const r = Math.min(1, 300 / Math.max(im.width, im.height)), k = document.createElement('canvas'); k.width = Math.round(im.width * r); k.height = Math.round(im.height * r);
      const x = k.getContext('2d'); x.drawImage(im, 0, 0, k.width, k.height);
      try { const d = x.getImageData(0, 0, k.width, k.height), p = d.data; for (let i = 0; i < p.length; i += 4) if (p[i] > 235 && p[i + 1] > 235 && p[i + 2] > 235) p[i + 3] = 0; x.putImageData(d, 0, 0); } catch (err) { /* 그대로 씀 */ }
      S.seal = k.toDataURL('image/png'); URL.revokeObjectURL(im.src); render();
    };
    im.onerror = () => toast('그림을 읽지 못했어요');
    im.src = URL.createObjectURL(file);
  };
};
A.gmSetSave = d => {
  LS.set(GMK, { tel: (S.tel || '').trim(), main: (S.main || '').trim(), email: (S.email || '').trim(), addr: (S.addr || '').trim(), seal: S.seal || '' });
  toast('이 폰에 저장했어요'); location.hash = d.b;
};
