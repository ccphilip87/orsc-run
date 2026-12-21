/* do nut run 카페24 상세 — 쇼피파이 상세 모양 맞추기 (2026-12-21)
   사이즈 드롭다운 → 버튼(품절 표시, 홈에서 넘어온 ?dnr_size 미리 고르기), 제목 아래 후기 카드, 담기 아래 접는 안내 칸 */
(function () {
  var sel = document.getElementById('product_option_id1');
  if (!sel || document.querySelector('.dnr-sz')) return;
  var no = (typeof iProductNo !== 'undefined' && iProductNo) || +((location.search.match(/product_no=(\d+)/) || [])[1]);
  var P = { 53: ['L', 'W'], 54: ['S', 'W'], 55: ['L', 'M'], 56: ['S', 'M'], 57: ['L', 'W'], 58: ['S', 'W'], 59: ['L', 'M'], 60: ['S', 'M'] };
  var p = P[no];
  if (!p) return; // 싱글렛 8개만. 다른 상품(옵션이 여러 개일 수 있음)은 카페24 기본 그대로
  var $ = window.jQuery;

  // 1. 사이즈 버튼
  var row = sel.closest('tr') || sel.parentElement;
  var box = document.createElement('div');
  box.className = 'dnr-sz';
  box.innerHTML = '<div class="dnr-sz__top"><b>사이즈</b><a href="/article/notice/1/50/">사이즈 가이드</a></div><div class="dnr-sz__row"></div>';
  var rowEl = box.querySelector('.dnr-sz__row');
  var anySold = false;
  Array.prototype.forEach.call(sel.options, function (o) {
    if (!o.value || o.value.charAt(0) === '*') return;
    var sold = o.disabled || /품절/.test(o.text);
    if (sold) anySold = true;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'dnr-sz__b';
    b.textContent = o.text.replace(/\s*\[품절\]\s*/, '').trim();
    b.dataset.v = o.value;
    b.setAttribute('aria-label', b.textContent + (sold ? ' 품절' : ''));
    if (sold) b.disabled = true;
    b.addEventListener('click', function () { pick(b); });
    rowEl.appendChild(b);
  });
  if (anySold) {
    var n = document.createElement('p');
    n.className = 'dnr-sz__note';
    n.innerHTML = '품절된 사이즈는 <a href="http://pf.kakao.com/_yWqsX" target="_blank" rel="noopener">카카오톡 채널</a>을 추가하시면 다시 들어올 때 알려드립니다.';
    box.appendChild(n);
  }
  var table = sel.closest('table');
  (table || row).parentNode.insertBefore(box, table || row);
  if (table) table.classList.add('dnr-sz-hide'); else row.classList.add('dnr-sz-hide');

  function pick(b) {
    if (b.disabled) return;
    // 한 번에 한 사이즈만: 이미 담아 둔 줄은 지우고 새로 고름
    Array.prototype.forEach.call(document.querySelectorAll('#totalProducts .option_box_del'), function (d) { d.click(); });
    if ($) $(sel).val(b.dataset.v).trigger('change');
    else { sel.value = b.dataset.v; sel.dispatchEvent(new Event('change', { bubbles: true })); }
    Array.prototype.forEach.call(rowEl.children, function (x) { x.classList.toggle('is-on', x === b); });
  }
  var want = (location.search.match(/[?&]dnr_size=([A-Za-z]+)/) || [])[1];
  if (want) {
    var go = function () {
      var t = Array.prototype.find.call(rowEl.children, function (x) { return x.textContent.toUpperCase() === want.toUpperCase(); });
      if (t && !t.disabled) pick(t);
    };
    if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
  }

  // 2. 제목 아래 후기 카드 (카페24 상품 사용후기 원문)
  var R = [
    ['땀을 흡수한 이후에도 가벼움이 유지된다는 점이 더 마음에 들었던 싱글렛.', 'Air Light · 168cm / 55kg, M'],
    ['너무 짧지도 너무 길지도않아 비율이 딱 예뻐보이는 싱글렛입니다.', 'Air Swift · clear sky · 여성'],
    ['연습 롱런때 더운 날씨였는데 36k까지 쓸림 없이 잘 달렸고요.', 'Air Swift · 175cm, M'],
    ['에어라이트와 스위프트 둘중 고민하다가 통기성을 포기할 수 없어 스위프트로 겟! 했습니다', 'Air Swift · 여성 M']
  ];
  var line = p[0] === 'L' ? 'Air Light' : 'Air Swift';
  R.sort(function (a, b) { return (b[1].indexOf(line) === 0) - (a[1].indexOf(line) === 0); }); // 지금 보는 라인 후기 먼저
  var head = document.querySelector('.headingArea');
  if (head) {
    var i = 0, card = document.createElement('div');
    card.className = 'dnr-rv';
    card.innerHTML = '<button type="button" class="dnr-rv__nav dnr-rv__nav--p" aria-label="이전 후기">‹</button>' +
      '<div class="dnr-rv__stars" aria-label="별점 5점">★★★★★</div><p class="dnr-rv__q"></p><div class="dnr-rv__c"><span></span><a href="/board/review/list.html?board_no=4">후기 전체 보기</a></div>' +
      '<button type="button" class="dnr-rv__nav dnr-rv__nav--n" aria-label="다음 후기">›</button>';
    var show = function () { card.querySelector('.dnr-rv__q').textContent = '“' + R[i][0] + '”'; card.querySelector('.dnr-rv__c span').textContent = R[i][1]; };
    card.querySelector('.dnr-rv__nav--p').onclick = function () { i = (i + R.length - 1) % R.length; show(); };
    card.querySelector('.dnr-rv__nav--n').onclick = function () { i = (i + 1) % R.length; show(); };
    show();
    head.parentNode.insertBefore(card, head.nextSibling);
  }

  // 3. 담기 버튼 아래 접는 안내 칸
  {
    var L = p[0] === 'L', W = p[1] === 'W';
    var wt = L ? (W ? '33g(여성 S)' : '42g(남성 M)') : (W ? '39g(여성 S)' : '49g(남성 M)');
    var info = L ? ['폴리에스터 100%', '약 ' + wt, '선명한 색, 부드러운 신축', '옆선 없음']
                 : ['폴리에스터 92% · 스판덱스 8%', '약 ' + wt, '4방향 스트레치', '빠르게 마르고 바람이 잘 통하는 메시'];
    var li = function (a) { return '<ul><li>' + a.join('</li><li>') + '</li></ul>'; };
    var acc = document.createElement('div');
    acc.className = 'dnr-acc';
    acc.innerHTML =
      '<details><summary>상품 정보</summary>' + li(info) + '</details>' +
      '<details><summary>세탁·관리</summary>' + li(['찬물 손세탁, 표백제 사용 금지', '그늘에서 말리고, 다림질은 낮은 온도로', '세탁기를 쓸 때는 꼭 세탁망에 넣어 주세요']) + '</details>' +
      '<details><summary>배송·교환</summary>' + li(['무료배송 · CJ대한통운', '결제 후 1~3일(영업일) 안에 출고합니다', '받으신 날부터 7일 안에 교환·반품 배송비 없이 가능합니다', '자세한 기준은 아래 이용안내를 확인해 주세요']) + '</details>';
    var buy = document.querySelector('.gobuy');
    var wrap = buy && buy.closest('.wrap');
    if (wrap) wrap.parentNode.insertBefore(acc, wrap.nextSibling);
  }
})();
