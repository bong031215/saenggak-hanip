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

  // 맞히면 풀이를 펼친 채로 두고 답을 바꾸지 못하게 한다. done이 false면 처음 상태로 돌린다.
  function finish(done) {
    el('sol').hidden = !done;
    el('send').hidden = done;
    document.querySelectorAll('input[name=a]').forEach(function (i) {
      i.disabled = done;
      if (!done) i.checked = false;
    });
  }
  document.addEventListener('click', function (ev) {
    if (ev.target.id !== 'send') return;
    var picked = document.querySelector('input[name=a]:checked');
    var right = !!picked && picked.value === el('sol').dataset.a;
    el('msg').textContent = right ? '정답입니다.' : picked ? '정답이 아닙니다' : '답을 먼저 골라 주세요.';
    if (right) finish(true);
  });
  // 다른 답을 고르면 앞서 나온 말을 지운다.
  document.addEventListener('change', function (ev) {
    if (ev.target.name === 'a') el('msg').textContent = '';
  });
  // 새로고침하거나 나갔다 돌아오면 브라우저가 기억한 화면 대신 처음 상태로 보여 준다.
  window.addEventListener('pageshow', function () {
    if (!el('sol')) return;
    el('msg').textContent = '';
    finish(false);
  });

  // 목록 화면: 지난 '오늘의 문제'(날짜 있음)가 맨 위에 붙고, 모두 10개까지만 보여 준다.
  var opened = dayOf(Date.now()), more = el('more');
  if (more) {
    var now = opened - more.dataset.start, all = Array.from(more.children);
    var current = Math.max.apply(null, all.map(function (li) { return +li.dataset.n; }).filter(function (n) { return n <= now; }));
    // 지금 나가는 문제와 아직 나가지 않은 문제는 숨겨 둔다.
    var ready = all.filter(function (li) { return !(+li.dataset.n >= current); });
    // 가장 최근 10개만 보인다. 새 문제가 붙으면 맨 아래 문제부터 사라진다.
    ready.forEach(function (li, i) { li.hidden = i >= 10; });
  }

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
      main.querySelector('.near').remove();
      box.innerHTML = main.innerHTML;
    }).catch(function () {
      shown = '';
      box.innerHTML = '<p>문제를 불러오지 못했습니다. <a href="' + url + '">오늘의 문제 열기</a></p>';
    });
  }
  load();
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) return;
    // 켜 둔 채 날이 바뀌었으면 새 문제를 받으려고 화면을 다시 연다.
    if ((box || more) && dayOf(Date.now()) !== opened) { location.reload(); return; }
    load();
    count();
  });
})();
