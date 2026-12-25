(function () {
  var el = function (id) { return document.getElementById(id); };
  // 한국 시간으로 며칠째 날인지 센다.
  var dayOf = function (t) { return Math.floor((t + 324e5) / 864e5); };

  // 방문자 수를 세는 곳(counter/worker.js). 공개된 사이트에서만 센다.
  var COUNT = location.hostname === 'saenggakhanip.com' ? 'https://saenggak-hanip.saenggakhanip.workers.dev/c' : '';
  // 하루에 한 번만 세려고 마지막 방문 날짜만 브라우저에 둔다. 저장이 막힌 브라우저는 세지 않는다.
  function count() {
    if (!COUNT || !navigator.sendBeacon) return;
    try {
      var day = String(dayOf(Date.now()));
      if (localStorage.getItem('hanip-day') === day) return;
      if (navigator.sendBeacon(COUNT)) localStorage.setItem('hanip-day', day);
    } catch (e) {}
  }
  count();

  // 맞힌 문제의 이름만 브라우저에 둔다. 저장이 막힌 브라우저에서는 새로고침하면 처음 상태로 돌아간다.
  function solved(slug) {
    try {
      if (slug === undefined) return localStorage.getItem('hanip-done');
      if (slug) localStorage.setItem('hanip-done', slug);
      else localStorage.removeItem('hanip-done');
    } catch (e) {}
  }

  // 맞히면 풀이를 펼친 채로 두고 답을 바꾸지 못하게 한다. done이 false면 처음 상태로 돌린다.
  function finish(done) {
    el('sol').hidden = !done;
    el('send').hidden = done;
    document.querySelectorAll('input[name=a]').forEach(function (i) {
      i.disabled = done;
      if (!done) i.checked = false;
    });
  }
  // 이미 맞힌 문제면 정답과 풀이를 보여 주고, 아니면 처음 상태로 보여 준다.
  function restore() {
    if (!el('sol')) return;
    var done = solved() === el('sol').dataset.slug;
    finish(done);
    if (done) document.querySelector('input[name=a][value="' + el('sol').dataset.a + '"]').checked = true;
    el('msg').textContent = done ? '정답입니다.' : '';
  }
  // 사이트 주소를 나눈다. 휴대폰과 태블릿에서는 앱을 고르는 공유 창을 열고, 컴퓨터에서는 주소를 복사한다.
  function share(label) {
    var url = 'https://saenggakhanip.com/';
    var say = function (t) {
      label.textContent = t;
      setTimeout(function () { label.textContent = '공유하기'; }, 2500);
    };
    var done = function () { say('주소가 복사되었습니다.'); };
    // 복사 기능이 막힌 브라우저에서는 보이지 않는 칸에 주소를 넣고 옛 방법으로 복사한다.
    var old = function () {
      var box = document.createElement('textarea'), ok = false;
      box.value = url;
      box.readOnly = true;
      box.style.cssText = 'position:fixed;top:0;opacity:0';
      document.body.append(box);
      box.select();
      try { ok = document.execCommand('copy'); } catch (e) {}
      box.remove();
      if (ok) done(); else say('복사하지 못했습니다.');
    };
    var copy = function () {
      if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, old);
      else old();
    };
    // 아이패드는 자신을 맥이라고 알리므로 손가락으로 누르는 화면인지도 본다.
    var ua = navigator.userAgent;
    var phone = /Android|iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    if (!phone || !navigator.share) { copy(); return; }
    // 공유 창을 그냥 닫았을 때는 아무것도 하지 않는다.
    navigator.share({ title: '생각 한입', text: '하루 한 문제, 논리 추론', url: url }).catch(function (e) { if (e.name !== 'AbortError') copy(); });
  }
  document.addEventListener('click', function (ev) {
    var button = ev.target.closest('#share');
    if (button) { share(button.querySelector('span')); return; }
    if (ev.target.id === 'again') {
      solved('');
      restore();
      scrollTo(0, 0);
      return;
    }
    if (ev.target.id !== 'send') return;
    var picked = document.querySelector('input[name=a]:checked');
    var right = !!picked && picked.value === el('sol').dataset.a;
    el('msg').textContent = right ? '정답입니다.' : picked ? '정답이 아닙니다' : '답을 먼저 골라 주세요.';
    if (right) {
      solved(el('sol').dataset.slug);
      finish(true);
    }
  });
  // 다른 답을 고르면 앞서 나온 말을 지운다.
  document.addEventListener('change', function (ev) {
    if (ev.target.name === 'a') el('msg').textContent = '';
  });
  // 새로고침하거나 나갔다 돌아왔을 때. 맞히기 전에 고른 답은 남기지 않는다.
  window.addEventListener('pageshow', restore);

  var opened = dayOf(Date.now());
  // 오늘의 문제 화면: 한국 시간 날짜에 맞는 문제를 불러온다.
  var box = el('today');
  var list = box ? box.dataset.q.split(' ') : [], shown = '';
  function load() {
    if (!box) return;
    // 새 문제가 아직 없으면 마지막 문제를 그대로 보여 준다.
    var slug = list[Math.max(0, Math.min(dayOf(Date.now()) - box.dataset.start, list.length - 1))];
    if (slug === shown) return;
    shown = slug;
    var url = 'q/' + slug + '.html';
    fetch(url).then(function (r) {
      if (!r.ok) throw r.status;
      return r.text();
    }).then(function (t) {
      var main = new DOMParser().parseFromString(t, 'text/html').querySelector('main');
      box.innerHTML = main.innerHTML;
      restore();
    }).catch(function () {
      shown = '';
      box.innerHTML = '<p>문제를 불러오지 못했습니다. <a href="' + url + '">오늘의 문제 열기</a></p>';
    });
  }
  load();
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) return;
    // 켜 둔 채 날이 바뀌었으면 새 문제를 받으려고 화면을 다시 연다.
    if (box && dayOf(Date.now()) !== opened) { location.reload(); return; }
    load();
    count();
  });
})();
