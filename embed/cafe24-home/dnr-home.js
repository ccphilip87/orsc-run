/* 쇼피파이 dnr-dense-home 스크립트 1~178줄(첫 화면 그림 + 콜라주). 상품 영역 타자·맨 위로 버튼은 뺌, 끝에 시작 코드만 다시 붙임 */

(function(){
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const INK = '#16191c', PAPER = '#f2f2f0', SHEET = '#f7f7f4', BLUE = '#1f5fd0', RED = '#e3412b';
  const fontFor = (fs, w) => `${w || 600} ${fs}px "IBM Plex Mono", monospace`;
  // 값 노이즈
  const hash = (x, y) => { let h = (x*374761393 + y*668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
  const lerp = (a, b, t) => a + (b-a)*t, sm = t => t*t*(3-2*t);
  function vnoise(x, y){ const xi = Math.floor(x), yi = Math.floor(y), xf = x-xi, yf = y-yi;
    return lerp(lerp(hash(xi,yi), hash(xi+1,yi), sm(xf)), lerp(hash(xi,yi+1), hash(xi+1,yi+1), sm(xf)), sm(yf)); }
  const fbm = (x, y) => (vnoise(x,y)*.55 + vnoise(x*2.1,y*2.1)*.3 + vnoise(x*4.3,y*4.3)*.15);

  /* ---------- 첫 화면: 찢어진 종이 + 강가·흐르는 강·윤슬 (2026-10-21, v4 북한강 배경으로 되돌림) ----------
     장면 (u,v = 0..1). 강은 오른쪽 위에서 찢어진 가장자리 쪽 왼쪽 아래로 흘러 들어감 → 찢긴 틈의 파란 물과 이어짐.
     v4와 같은 그림. 글자 러너는 콜라주에 러너 조각이 있어 뺌. 트랙 배경 = sections/dnr-dense-home.v5_track.liquid */
  const cv = document.getElementById('dnrArt'), ctx = cv.getContext('2d');
  let W, H, dpr, fs, cw, ch, cols, rows, photo, paper, mask, rim, mctx, rctx, tearAt, glints = [], visible = true, heroDirty = true, compDirty = true, CELLS = [];
  const riverC = u => .50 + .20*(1-u) + .025*Math.sin(u*7);
  const riverHalf = u => .045 + .06*(1-u);
  const ridge = u => .16 + .07*Math.sin(u*4.2 + .6) + .035*Math.sin(u*11.3);
  const hill = (u, v) => Math.sin(u*9 + v*3) * .5 + fbm(u*6, v*6);
  // 칸 하나의 글자: 언덕(경사 방향 / \ | _), 갈대(| i l !), 앞쪽 풀(, ' ; " /). 반환 [글자, 종류(h 언덕·하늘 · g 풀 · r 강물), 강 가운데서 거리]
  function glyph(u, v, c, r){
    const rc = riverC(u), rh = riverHalf(u), dv = v - rc;
    if (Math.abs(dv) < rh) return ['', 'r', Math.abs(dv)/rh];                                 // 강물은 움직임 쪽
    const R = ridge(u);
    if (v < R) return hash(c, r) > .992 ? ['.', 'h'] : null;                                  // 하늘: 거의 빈 종이
    if (dv < 0){                                                                              // 강 건너편 언덕
      const toRiver = (rc - rh) - v;
      if (toRiver < .035) return ['Ii|l!'[Math.floor(hash(c,r)*5)], 'h'];                     // 물가 갈대
      const e = .004, h0 = hill(u, v), hx = hill(u+e, v) - h0, hy = hill(u, v+e) - h0;
      const shade = .35 + .65*Math.min(1, (v - R)/.25);
      if (hash(c, r+7) > shade*.95 + .1) return null;
      if (Math.abs(v - R) < .012) return ['_', 'h'];
      const k = ((Math.atan2(hy, hx) + Math.PI) / Math.PI * 4) | 0;                           // 경사 방향 → 글자
      return [['-','\\','|','/','-','\\','|','/','-'][k], 'h'];
    }
    const below = v - (rc + rh);                                                              // 이쪽 물가·풀밭
    if (below < .03) return ['~_-.'[Math.floor(hash(c,r)*4)], 'h'];
    if (hash(c, r+3) > Math.min(1, .25 + below*2.2)) return null;
    return [",';\"/\\|.,"[Math.floor(hash(c+1, r)*9)], 'g'];
  }
  // 포인트 색: 물결 글자의 일부만 파랑, 아주 드물게 빨강 → 전체 글자의 5% 미만
  const accent = (g, a, b) => { const h = hash(a*7 + 3, b*13 + 5); if ('_~-='.includes(g) && h > .93) return BLUE; if (h < .012) return RED; return INK; };
  function build(){
    const cssW = cv.clientWidth || document.documentElement.clientWidth; if (!cssW) return requestAnimationFrame(build);
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = cssW; H = Math.round(W * (W < 750 ? 1.45 : .56));
    cv.width = W*dpr; cv.height = H*dpr; cv.style.height = H + 'px';
    fs = W < 750 ? 8 : W < 1000 ? 9 : 10;
    ctx.font = fontFor(fs); cw = ctx.measureText('M').width || fs*.6; ch = fs*1.08;
    cols = Math.ceil(W/cw); rows = Math.ceil(H/ch);
    // 찢어진 선: 위 오른쪽 → 아래 왼쪽, 큰 굴곡 + 잔 톱니
    const base = W < 750 ? [.46, .20] : [.40, .24];
    tearAt = y => { const v = y/H; return W*(base[0] - (base[0]-base[1])*v) + W*.06*(fbm(v*3.1, 7.7) - .5)*2 + (hash(Math.floor(y/3), 91) - .5)*5; };
    const mk = s => { const c = document.createElement('canvas'); c.width = Math.round(W*s); c.height = Math.round(H*s); const x = c.getContext('2d'); return [c, x]; };
    // 파란 강물(찢긴 틈으로 보이는 사진 쪽)
    let wx; [photo, wx] = mk(dpr); wx.scale(dpr, dpr);
    const g = wx.createLinearGradient(0, 0, W*.5, H); g.addColorStop(0, '#2b6fd4'); g.addColorStop(.55, '#0f43a8'); g.addColorStop(1, '#0a2f86');
    wx.fillStyle = g; wx.fillRect(0, 0, W, H);
    for (let y=0;y<H;y+=2){ for (let x=0;x<W;x+=3){ const n = fbm(x*.006 - y*.002, y*.03); const f = fbm(x*.02 + y*.004, y*.11);
      const a = Math.max(0, n - .5)*1.4 + Math.max(0, f - .62)*1.6; if (a < .02) continue; wx.fillStyle = `rgba(214,232,255,${Math.min(.75, a).toFixed(3)})`; wx.fillRect(x, y, 3, 1.4); } }
    const img = wx.getImageData(0, 0, photo.width, photo.height); for (let i=0;i<img.data.length;i+=4){ const k = (Math.random()-.5)*18; img.data[i]+=k; img.data[i+1]+=k; img.data[i+2]+=k; } wx.putImageData(img, 0, 0);
    glints = []; for (let i=0;i<(W<750?140:260);i++){ const y = Math.random()*H, x = Math.random()*tearAt(y); if (fbm(x*.006 - y*.002, y*.03) < .46) continue; glints.push([x, y, Math.random()*6.28, .6 + Math.random()*1.8, 1 + Math.random()*2.2]); }
    // 종이 + 글자 풍경
    let px; [paper, px] = mk(dpr); px.scale(dpr, dpr);
    px.fillStyle = SHEET; px.fillRect(0, 0, W, H);
    for (let i=0;i<W*H/90;i++){ px.fillStyle = `rgba(0,0,0,${(Math.random()*.035).toFixed(3)})`; px.fillRect(Math.random()*W, Math.random()*H, 1, 1); }
    CELLS = [];
    for (let r=0;r<rows;r++) for (let c=0;c<cols;c++){
      const x = c*cw, y = r*ch; if (x < tearAt(y) + 10) continue;
      const t = glyph(x/W, y/H, c, r); if (t) CELLS.push({ x, y, c, r, g: t[0], type: t[1], e: t[2], col: accent(t[0], c, r) });
    }
    // 찢긴 가장자리용 마스크·결
    let mx, rx; [mask, mx] = mk(dpr); [rim, rx] = mk(dpr); mx.scale(dpr, dpr); rx.scale(dpr, dpr); mctx = mx; rctx = rx;
    paintTear(); heroDirty = true; compDirty = true;
  }
  function paintTear(){
    // 찢긴 틈(파란 물이 보이는 곳)은 마스크에, 종이 섬유 테두리는 rim에
    mctx.clearRect(0,0,W,H); rctx.clearRect(0,0,W,H);
    mctx.fillStyle = '#000'; rctx.fillStyle = '#fff';
    mctx.beginPath(); mctx.moveTo(0,0); for (let y=0;y<=H;y+=3) mctx.lineTo(tearAt(y), y); mctx.lineTo(0,H); mctx.closePath(); mctx.fill();
    rctx.beginPath(); rctx.moveTo(0,0); for (let y=0;y<=H;y+=3) rctx.lineTo(tearAt(y) - 5 - hash(y,5)*9, y); for (let y=H;y>=0;y-=3) rctx.lineTo(tearAt(y), y); rctx.closePath(); rctx.fill();
    for (let i=0;i<H*1.2;i++){ const y = Math.random()*H, x0 = tearAt(y) - 4 - Math.random()*12; rctx.strokeStyle = `rgba(255,255,255,${(.4+Math.random()*.5).toFixed(2)})`; rctx.lineWidth = .6;
      rctx.beginPath(); rctx.moveTo(x0, y); rctx.lineTo(x0 - 2 - Math.random()*5, y + (Math.random()-.5)*4); rctx.stroke(); }
  }
  // 문지르면 종이가 찢겨 강물이 드러남 (콜라주 조각은 클릭을 통과시킴)
  function tear(px, py){
    if (!mctx) return; const r = W < 750 ? 22 : 34;
    const blob = (c, rr) => { c.beginPath(); for (let i=0;i<=18;i++){ const a = i/18*Math.PI*2, j = rr*(.75+Math.random()*.4); const xx = px+Math.cos(a)*j, yy = py+Math.sin(a)*j; i ? c.lineTo(xx,yy) : c.moveTo(xx,yy); } c.closePath(); c.fill(); };
    rctx.fillStyle = '#fff'; blob(rctx, r*1.2); mctx.fillStyle = '#000'; blob(mctx, r); heroDirty = true; compDirty = true;
  }
  const at = e => { const b = cv.getBoundingClientRect(); return [e.clientX-b.left, e.clientY-b.top]; };
  let down = false;
  cv.addEventListener('pointerdown', e => { down = true; tear(...at(e)); });
  cv.addEventListener('pointermove', e => { if (down) tear(...at(e)); });
  addEventListener('pointerup', () => down = false);
  cv.addEventListener('touchmove', e => { const t = e.touches[0]; tear(...at(t)); }, {passive:true});
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(cv);
  let comp;
  /* 글자 움직임: 강물 = 줄무늬가 오른쪽 위에서 왼쪽 아래로 흘러가고 윤슬(* +)이 반짝였다 사라짐(v4 그대로).
     앞쪽 풀 = 바람 물결이 지나가며 / 로 살짝 기울었다 돌아옴. 언덕·갈대는 그대로. 동작 줄이기 설정이면 멈춘 그림 */
  const FLOW = '~-=_~-.';
  function glyphAt(cl, t){
    if (cl.type === 'r'){
      const s = reduce ? 0 : t*2.2, n = fbm(cl.c*.22 + s, cl.r*.9 + s*.3);
      if (!reduce && cl.e < .8 && hash(cl.c*3 + Math.floor(t*7 + hash(cl.c, cl.r)*9), cl.r) > .975) return [hash(cl.c, cl.r+1) > .5 ? '*' : '+', INK, 1];
      if (n < .30 + cl.e*.22) return null;
      return [FLOW[Math.floor(n*FLOW.length*1.4) % FLOW.length], hash(cl.c + Math.floor(t*.5), cl.r*3) > .955 ? BLUE : INK];
    }
    if (cl.type === 'g' && !reduce){ const w = Math.sin(cl.x*.012 + cl.y*.02 - t*.9) + .35*Math.sin(cl.x*.031 - t*.5); if (w > 1.05) return ['/', cl.col]; if (w > .95) return ["'", cl.col]; }
    return [cl.g, cl.col];
  }
  function hero(now){
    if (!paper) return; const t = (now || 0)/1000;
    ctx.setTransform(1,0,0,1,0,0); ctx.drawImage(paper, 0, 0);
    ctx.setTransform(dpr,0,0,dpr,0,0); ctx.textBaseline = 'top';
    let cur = '', bold = -1;
    for (const cl of CELLS){ const g = glyphAt(cl, t); if (!g) continue;
      const b = g[2] ? 1 : 0; if (b !== bold){ bold = b; ctx.font = b ? fontFor(fs+1, 700) : fontFor(fs); }
      if (g[1] !== cur){ cur = g[1]; ctx.fillStyle = cur; } ctx.fillText(g[0], cl.x, cl.y); }
    // 찢긴 틈: 파란 물 + 윤슬 반짝임 (반짝임 때문에 매 프레임 합성)
    comp = comp || document.createElement('canvas'); if (comp.width !== cv.width || comp.height !== cv.height){ comp.width = cv.width; comp.height = cv.height; }
    const k = comp.getContext('2d'); k.setTransform(1,0,0,1,0,0); k.globalCompositeOperation = 'source-over'; k.clearRect(0,0,comp.width,comp.height);
    k.drawImage(photo, 0, 0); k.setTransform(dpr,0,0,dpr,0,0);
    for (const [x, y, ph, sp, sz] of glints){ const a = reduce ? .5 : Math.pow(Math.max(0, Math.sin(t*sp + ph)), 10); if (a < .05) continue;
      k.fillStyle = `rgba(255,255,255,${a.toFixed(2)})`; k.fillRect(x - sz*2, y - .5, sz*4, 1); k.fillRect(x - .5, y - sz, 1, sz*2); k.fillRect(x - 1, y - 1, 2, 2); }
    k.setTransform(1,0,0,1,0,0); k.globalCompositeOperation = 'destination-in'; k.drawImage(mask, 0, 0);
    ctx.setTransform(1,0,0,1,0,0); ctx.drawImage(rim, 0, 0); ctx.drawImage(comp, 0, 0);
  }

  /* ---------- 콜라주: 조각이 다 준비되면 차례로 붙고, 데스크톱에서는 마우스를 따라 깊이별로 살짝 움직임 ---------- */
  const col = document.getElementById('dnrCollage'), stageEl = document.getElementById('dnrStage'), pcs = [...col.querySelectorAll('.dnr-pc')];
  Promise.all(pcs.map(im => im.decode ? im.decode().catch(() => {}) : Promise.resolve())).then(() => col.classList.add('go'));
  // 따라 움직임: 데스크톱은 마우스, 휴대폰은 문지르는 손가락 위치. 깊이(--d)가 클수록 많이 움직임
  let modelBusy = false;                                              // 모델이 클릭으로 흔들리는 동안 다른 조각은 멈춤
  const setPar = (mx, my) => { if (!modelBusy) pcs.forEach(p => { const d = +p.style.getPropertyValue('--d') || 0; p.style.setProperty('--px', (-mx*18*d).toFixed(1) + 'px'); p.style.setProperty('--py', (-my*12*d).toFixed(1) + 'px'); }); };
  const parAt = (x, y) => { const b = stageEl.getBoundingClientRect(); setPar((x - b.left)/b.width - .5, (y - b.top)/b.height - .5); };
  if (!reduce){
    if (matchMedia('(hover: hover) and (pointer: fine)').matches){
      stageEl.addEventListener('pointermove', e => parAt(e.clientX, e.clientY));
      stageEl.addEventListener('pointerleave', () => setPar(0, 0));
    } else {
      stageEl.addEventListener('touchmove', e => { const t = e.touches[0]; if (t) parAt(t.clientX, t.clientY); }, {passive:true});
      stageEl.addEventListener('touchend', () => setPar(0, 0), {passive:true});
    }
  }
  /* 가만히 있을 때: 조각마다 다른 주기로 1~3px·1° 안쪽에서 떠다님(모델은 거의 그대로).
     4~6초마다 모델이 아닌 조각 하나가 바람 맞은 듯 들렸다 내려앉음.
     스크롤: 뒤쪽 조각일수록 늦게 따라와 깊이가 생김. 맨 앞 슬로건은 그대로(히어로 바닥에 붙어 있게)
     히어로를 클릭(데스크톱)·탭(휴대폰)하면 모델이 같은 식으로 흔들리고, 그동안 다른 조각은 떠다님·마우스 따라감을 멈춤 */
  if (!reduce){
    const FL = pcs.map(p => {
      const person = p.classList.contains('dnr-pc--person'), z = +p.style.getPropertyValue('--z') || 0, k = person ? .3 : 1, sg = () => Math.random() < .5 ? -1 : 1;
      return { p, person, front: z >= 7, ax: (1 + Math.random()*2)*k*sg(), ay: (1.5 + Math.random()*1.5)*k*sg(), ar: (.3 + Math.random()*.6)*(person ? .25 : 1)*sg(),
        tx: 5 + Math.random()*4, ty: 6 + Math.random()*4, tr: 7 + Math.random()*4, ph: Math.random()*6.283,
        sd: z >= 7 ? 0 : person ? .035 : .06 + (4 - Math.min(z, 4))*.012 };                  // 스크롤 깊이(히어로 높이 대비)
    });
    const model = FL.find(f => f.person);
    let heroOn = true, fl = null, nextFl = 2.5, tf = 0, tPrev = 0;          // tf = 떠다님 시계(모델이 흔들리는 동안 멈춰서 다시 움직일 때 튀지 않음)
    stageEl.addEventListener('click', () => { if (!model) return; const t = performance.now()/1000; fl = { f: model, t0: t, solo: true }; nextFl = t + .6 + 4 + Math.random()*2; });
    new IntersectionObserver(es => { heroOn = es[0].isIntersecting; }).observe(stageEl);
    const anim = now => {
      requestAnimationFrame(anim); const t = now/1000, dt = tPrev ? Math.min(.1, t - tPrev) : 0; tPrev = t; if (!heroOn) return;
      const solo = !!(fl && fl.solo); modelBusy = solo; if (!solo) tf += dt;
      const hh = stageEl.offsetHeight, s = Math.max(0, Math.min(1, -stageEl.getBoundingClientRect().top / hh));
      if (!fl && t > nextFl){ const c = FL.filter(f => !f.person); fl = { f: c[Math.floor(Math.random()*c.length)], t0: t }; nextFl = t + 4 + Math.random()*2; }
      for (const f of FL){
        // 맨 앞 슬로건은 아래로만 흔들림 → 히어로 바닥에서 떨어지지 않음
        const wy = Math.sin(tf*6.283/f.ty + f.ph*1.7), fy = f.front ? Math.abs(f.ay)*(.5 + .5*wy) : f.ay*wy;
        let x = f.ax*Math.sin(tf*6.283/f.tx + f.ph), y = fy + f.sd*hh*s, r = f.ar*Math.sin(tf*6.283/f.tr + f.ph*.6), sc = 1;
        if (fl && fl.f === f){ const u = (t - fl.t0)/(fl.solo ? .6 : 1.2);
          if (u >= 1) fl = null; else { const e = Math.sin(Math.PI*u); r += Math.sin(u*6.283*(fl.solo ? 1.25 : 2.5))*(1 - u)*1.8; if (!f.front) y -= 4*e; sc = 1 + .025*e; } }
        f.p.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) rotate(${r.toFixed(3)}deg) scale(${sc.toFixed(4)})`;
      }
    };
    requestAnimationFrame(anim);
  }
  /* 시작·창 크기 변경 (쇼피파이 원본 329~332줄에서 상품 영역 field·progress만 뺌) */
  let last = 0;
  function loop(t){ if (t - last > 45){ last = t; if (visible && (heroDirty || !reduce)){ heroDirty = false; hero(t); } } if (!reduce) requestAnimationFrame(loop); }
  function start(){ build(); if (reduce) hero(); else loop(0); }
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(start);
  let rt, lw = innerWidth; addEventListener('resize', () => { if (innerWidth === lw) return; lw = innerWidth; clearTimeout(rt); rt = setTimeout(() => { build(); if (reduce) hero(); }, 200); });
})();

/* 카페24 홈 "나에게 맞는 싱글렛 찾기" (2026-12-21)
   쇼피파이 snippets/dnr-one-singlet.liquid 스크립트를 카페24용으로 옮김.
   - 버튼 두 개(쇼피파이처럼): "상세 페이지 보기"(?dnr_size=S, 상세가 사이즈를 미리 고름) · "장바구니 담기".
   - 담기는 카페24 상세의 장바구니 버튼이 보내는 것과 같은 요청(POST /exec/front/order/basket/)을 홈에서 보냄.
     카페24 공개 API가 아니라 내부 주소라 카페24가 바꾸면 깨질 수 있음 → 실패하면 안내 문구와 상세 페이지 링크, 사이즈 코드를 못 읽었으면 상세 페이지로 넘김.
   - 카페24 화면에는 남은 수량이 없고 품절 여부만 있음 → 사이즈마다 있음/품절만 표시.
     품절 여부와 가격은 상세 페이지 HTML의 option_stock_data·product_price를 읽어 옴(페이지가 열린 뒤 8개를 한꺼번에).
     읽기에 실패하면 모두 '있음'으로 둠 — 상세 페이지에서 품절이면 어차피 담기가 막힘.
   - IMG = 사진 위치. 빌드 때 채움. */
(function () {
  var root = document.getElementById('dnr1');
  if (!root) return;
  var IMG = 'https://orsc.run/embed/cafe24-home/p/';
  /* 카페24 상품번호 · 가격(읽어 오기 전 기본값) · 사이즈 */
  var P = {
    al_cs_w: { no: 53, price: 52000, sizes: ['S', 'M', 'L'] },
    as_cs_w: { no: 54, price: 49000, sizes: ['S', 'M', 'L'] },
    al_cs_m: { no: 55, price: 52000, sizes: ['M', 'L', 'XL'] },
    as_cs_m: { no: 56, price: 49000, sizes: ['M', 'L', 'XL'] },
    al_hv_w: { no: 57, price: 52000, sizes: ['S', 'M', 'L'] },
    as_hv_w: { no: 58, price: 49000, sizes: ['S', 'M', 'L'] },
    al_hv_m: { no: 59, price: 52000, sizes: ['M', 'L', 'XL'] },
    as_hv_m: { no: 60, price: 49000, sizes: ['M', 'L', 'XL'] }
  };
  var IMGEXT = { worn: '.jpg', model: '.webp', back: '.webp', flat: '.jpg' };
  var F = { al: 'Air Light', as: 'Air Swift' }, C = { cs: 'clear sky', hv: 'hairy vetch' }, G = { w: '여성', m: '남성' };
  var $ = function (q) { return document.querySelector(q); };
  var $$ = function (q) { return [].slice.call(document.querySelectorAll(q)); };
  var won = function (n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '원'; };
  Object.keys(P).forEach(function (k) { P[k].out = {}; P[k].code = {}; });

  var fit = 'w';
  try {
    var qf = new URLSearchParams(location.search).get('fit');
    if (qf === 'men' || qf === 'women') localStorage.setItem('dnr_fit', qf);
    if ((localStorage.getItem('dnr_fit') || 'women') === 'men') fit = 'm';
  } catch (e) {}
  var s = { f: 'al', c: 'cs', g: fit, size: null, shot: 0 };
  /* 광고 랜딩용: ?line=air-swift|air-light & ?colour=hairy-vetch|clear-sky */
  try { var qs = new URLSearchParams(location.search), ql = qs.get('line'), qc = qs.get('colour'); if (ql === 'air-swift') s.f = 'as'; if (ql === 'air-light') s.f = 'al'; if (qc === 'hairy-vetch') s.c = 'hv'; if (qc === 'clear-sky') s.c = 'cs'; } catch (e) {}

  function key(f, c, g) { return (f || s.f) + '_' + (c || s.c) + '_' + (g || s.g); }
  function ok(k, t) { var p = P[k]; return !!p && p.sizes.indexOf(t) >= 0 && !p.out[t]; }
  function url(k, t) { return '/product/detail.html?product_no=' + P[k].no + (t ? '&dnr_size=' + encodeURIComponent(t) : ''); }
  function shots(k) {
    var order = k.slice(-1) === 'w' ? ['worn', 'model', 'back', 'flat'] : ['model', 'worn', 'back', 'flat'];
    return order.map(function (n) { return [IMG + k + '_' + n + IMGEXT[n], IMG + k + '_' + n + '_s' + IMGEXT[n]]; });
  }
  function show(box, id, src, alt) {
    var hit = null;
    [].forEach.call(box.children, function (im) { var on = im.getAttribute('data-id') === id; im.classList.toggle('is-on', on); if (on) hit = im; });
    if (!hit && src) { hit = new Image(); hit.alt = alt || ''; hit.setAttribute('data-id', id); hit.src = src; box.appendChild(hit); requestAnimationFrame(function () { hit.classList.add('is-on'); }); }
  }

  function board() {
    var grid = $('#dnr1Board'); if (!grid) return; var html = '';
    ['w', 'm'].forEach(function (g) {
      var sizes = P['al_cs_' + g].sizes;
      html += '<table class="dnr1-tbl"><caption>' + G[g] + '</caption><thead><tr><th></th>' + sizes.map(function (z) { return '<th>' + z + '</th>'; }).join('') + '</tr></thead><tbody>';
      ['al_cs', 'al_hv', 'as_cs', 'as_hv'].forEach(function (fc) {
        var k = fc + '_' + g, f = fc.slice(0, 2), c = fc.slice(3);
        html += '<tr><th scope="row">' + F[f] + '<br>' + C[c] + '</th>' + sizes.map(function (z) {
          var y = ok(k, z);
          return '<td><button type="button" ' + (y ? '' : 'disabled ') + 'data-pick="' + [f, c, g, z].join(',') + '" aria-label="' + F[f] + ', ' + C[c] + ', ' + G[g] + ' ' + z + ': ' + (y ? '있음' : '품절') + '">' + (y ? '<i class="dnr1-dot dnr1-dot--' + c + '"></i>' : '—') + '</button></td>';
        }).join('') + '</tr>';
      });
      html += '</tbody></table>';
    });
    grid.innerHTML = html;
  }

  function render() {
    var k = key(), p = P[k];
    if (!s.size || !ok(k, s.size)) { s.size = null; p.sizes.forEach(function (t) { if (!s.size && ok(k, t)) s.size = t; }); }
    root.setAttribute('data-c', s.c);
    var sh = shots(k); if (s.shot >= sh.length) s.shot = 0;
    show($('#dnr1Ph'), k + ':' + s.shot, sh[s.shot][0], G[s.g] + ' ' + F[s.f] + ' 싱글렛, ' + C[s.c]);
    var mk = s.f + '_' + s.c;
    show($('#dnr1Loupe'), mk, IMG + 'macro_' + mk + '.jpg', '');
    $$('.dnr1-cmp__ph').forEach(function (box) { var m = box.getAttribute('data-macro') + '_' + s.c; show(box, m, IMG + 'macro_' + m + '.jpg', F[m.slice(0, 2)] + ' 원단 확대'); });
    $('#dnr1Tag').textContent = F[s.f] + ' · ' + C[s.c];
    $('#dnr1LoupeCap').textContent = s.f === 'al' ? '안 비침' : '메시';
    $('#dnr1Thumbs').innerHTML = sh.map(function (im, i) { return '<button type="button" data-shot="' + i + '" class="' + (i === s.shot ? 'is-on' : '') + '" aria-label="사진 ' + (i + 1) + '"><img src="' + im[1] + '" alt="" loading="lazy" width="100" height="100"></button>'; }).join('');
    $$('#dnr1 [data-f]').forEach(function (b) { b.classList.toggle('is-on', b.getAttribute('data-f') === s.f); });
    $$('#dnr1 .dnr1-opt[data-c]').forEach(function (b) { b.classList.toggle('is-on', b.getAttribute('data-c') === s.c); });
    $$('#dnr1 [data-g]').forEach(function (b) { b.classList.toggle('is-on', b.getAttribute('data-g') === s.g); });
    $$('.dnr1 [data-wt]').forEach(function (w) { w.textContent = s.g === 'm' ? '42g' : '33g'; });
    $('#dnr1FabricHint').textContent = won(p.price);
    $('#dnr1ColourHint').textContent = C[s.c];
    $('#dnr1Sizes').innerHTML = p.sizes.map(function (t) {
      var y = ok(k, t);
      return '<button type="button" class="dnr1-size' + (t === s.size ? ' is-on' : '') + '" data-size="' + t + '"' + (y ? '' : ' disabled') + '><b>' + t + '</b><small>' + (y ? '있음' : '품절') + '</small></button>';
    }).join('');
    $('#dnr1FitNote').textContent = s.g === 'w' ? '모델 165cm · S 착용' : '모델 175cm · M 착용';
    $('#dnr1Name').textContent = F[s.f] + ' · ' + C[s.c] + ' · ' + G[s.g] + (s.size ? ' ' + s.size : '');
    $('#dnr1Price').textContent = won(p.price);
    $('#dnr1Details').href = url(k, s.size);
    var add = $('#dnr1Add');
    add.disabled = !s.size || !!s.busy;
    add.classList.toggle('is-busy', !!s.busy);
    add.textContent = s.busy ? '담는 중…' : s.size ? '장바구니 담기' : '이 핏은 품절 — 다른 색을 골라 보세요';
  }

  /* 품절·가격 읽기: 상세 페이지 HTML의 option_stock_data(사이즈별 is_selling·stock_number)와 product_price */
  // 재고 읽기: 상세 8쪽(약 410KB)을 읽으므로 같은 창에서는 5분 동안 다시 쓰기
  var CK = 'dnr_stock_v2';
  function load() {
    try {
      var c = JSON.parse(sessionStorage.getItem(CK) || 'null');
      if (c && Date.now() - c.t < 300000) {
        Object.keys(c.p).forEach(function (k) { if (P[k]) { P[k].price = c.p[k].price; P[k].out = c.p[k].out; P[k].sizes = c.p[k].sizes; P[k].code = c.p[k].code || {}; } });
        board(); render(); return;
      }
    } catch (err) {}
    var keys = Object.keys(P);
    Promise.all(keys.map(function (k) {
      return fetch(url(k), { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (h) {
        var pr = h.match(/product_price\s*=\s*'?(\d+)/); if (pr) P[k].price = +pr[1];
        var m = h.match(/option_stock_data\s*=\s*'(.*?)';/); if (!m) return;
        var d = JSON.parse(m[1].replace(/\\"/g, '"').replace(/\\\\/g, '\\'));
        Object.keys(d).forEach(function (id) {
          var v = d[id], t = v.option_value;
          P[k].code[t] = id;
          if (v.is_display === 'F') { P[k].sizes = P[k].sizes.filter(function (x) { return x !== t; }); return; }
          P[k].out[t] = v.is_selling === 'F' || (v.stock_number !== null && v.stock_number !== undefined && +v.stock_number <= 0);
        });
      }).catch(function () {});
    })).then(function () {
      board(); render();
      try { var o = {}; Object.keys(P).forEach(function (k) { o[k] = { price: P[k].price, out: P[k].out, sizes: P[k].sizes, code: P[k].code }; }); sessionStorage.setItem(CK, JSON.stringify({ t: Date.now(), p: o })); } catch (err) {}
    });
  }

  /* 장바구니 담기 */
  var PRE = (location.pathname.match(/^\/skin-skin\d+/) || [''])[0]; // 디자인 미리보기 주소(/skin-skin19/…)에서도 같은 스킨으로
  function msg(html) { $('#dnr1Msg').innerHTML = html; }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function count() {
    fetch(PRE + '/exec/front/manage/async?module=BasketProduct&path_role=ORDER_BASKET&EC_MOBILE=false', { credentials: 'same-origin' })
      .then(function (r) { return r.json(); })
      .then(function (j) { var n = (j.BasketProduct || []).length; $$('.EC-Layout-Basket-count').forEach(function (e) { e.textContent = n; }); })
      .catch(function () {});
  }
  function addCart() {
    var k = key(), t = s.size, code = t && P[k].code[t];
    if (!t || s.busy) return;
    if (!code) { location.href = url(k, t); return; } // 사이즈 코드를 아직 못 읽었으면 상세 페이지에서 담기
    s.busy = true; msg(''); render();
    var f = new URLSearchParams(), put = function (a, b) { f.append(a, b); };
    put('command', 'add'); put('product_no', P[k].no); put('selected_item[]', '1||' + code); put('option1', code);
    put('optionids[]', 'option1'); put('needed[]', 'option1'); put('option_type', 'T'); put('has_option', 'T');
    put('quantity', 1); put('product_min', 1); put('product_max', -1); put('product_max_type', 'F'); put('product_price', P[k].price);
    put('basket_type', 'A0000'); put('delvType', 'A'); put('prd_detail_ship_type', 'P'); put('redirect', 1);
    put('main_cate_no', 0); put('display_group', 0); put('is_individual', 'F'); put('is_direct_buy', 'F'); put('is_cultural_tax', 'F');
    put('relation_product', 'yes'); put('order_login_skip_entry', 'T');
    fetch(PRE + '/exec/front/order/basket/', { method: 'POST', credentials: 'same-origin',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8', 'X-Requested-With': 'XMLHttpRequest' }, body: f.toString() })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        s.busy = false;
        if (+j.result !== 0) {
          var why = String(j.alertMSG || '').split('\n')[0].trim() || '담지 못했습니다.';
          msg(esc(why) + ' <a href="' + url(k, t) + '">상세 페이지에서 담기 →</a>');
          render(); return;
        }
        msg('담았습니다 — ' + esc($('#dnr1Name').textContent) + '. <a href="' + PRE + '/order/basket.html">장바구니 보기 →</a>');
        render(); count();
        try { if (window.fbq) fbq('track', 'AddToCart', { content_ids: [String(P[k].no)], content_type: 'product', value: P[k].price, currency: 'KRW' }); } catch (err) {}
        try { if (window.gtag) gtag('event', 'add_to_cart', { currency: 'KRW', value: P[k].price, items: [{ item_id: String(P[k].no), item_name: F[s.f] + ' ' + C[s.c] + ' ' + G[s.g], item_variant: t, price: P[k].price, quantity: 1 }] }); } catch (err) {}
      })
      .catch(function () { s.busy = false; msg('담지 못했습니다. <a href="' + url(k, t) + '">상세 페이지에서 담기 →</a>'); render(); });
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('.dnr1 button') : null; if (!b || b.disabled) return;
    var a = function (n) { return b.getAttribute(n); };
    if (b.id === 'dnr1Add') { addCart(); return; }
    if (a('data-f')) { s.f = a('data-f'); s.shot = 0; }
    else if (a('data-c') && b.classList.contains('dnr1-opt')) { s.c = a('data-c'); s.shot = 0; }
    else if (a('data-g')) { s.g = a('data-g'); s.size = null; s.shot = 0; try { localStorage.setItem('dnr_fit', s.g === 'm' ? 'men' : 'women'); } catch (err) {} }
    else if (a('data-size')) { s.size = a('data-size'); }
    else if (a('data-shot')) { s.shot = +a('data-shot'); }
    else if (a('data-jump-f')) { s.f = a('data-jump-f'); s.shot = 0; root.scrollIntoView({ behavior: 'smooth' }); }
    else if (a('data-pick')) { var x = a('data-pick').split(','); s.f = x[0]; s.c = x[1]; s.g = x[2]; s.size = x[3]; s.shot = 0; root.scrollIntoView({ behavior: 'smooth' }); }
    else return;
    msg('');
    render();
  });
  board();
  render();
  if (document.readyState === 'complete') load(); else window.addEventListener('load', load);
})();
