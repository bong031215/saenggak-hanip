(() => {
  const el = (id) => document.getElementById(id);
  // 한국 시간으로 며칠째 날인지 센다.
  const today = () => Math.floor((Date.now() + 324e5) / 864e5);
  const opened = today();

  // 방문자 수를 센다(counter/worker.js). 공개된 사이트에서만, 하루에 한 번만 세려고 마지막 방문 날짜를 브라우저에 둔다.
  function count() {
    if (location.hostname !== 'saenggakhanip.com') return;
    try {
      const day = String(today());
      if (localStorage.getItem('hanip-day') === day) return;
      if (navigator.sendBeacon('https://saenggak-hanip.saenggakhanip.workers.dev/c')) localStorage.setItem('hanip-day', day);
    } catch {} // 저장이 막힌 브라우저는 세지 않는다.
  }

  // 맞히면 풀이를 펼친 채로 두고 답을 바꾸지 못하게 한다. done이 false면 처음 상태로 돌린다.
  function finish(done) {
    if (!el('sol')) return;
    el('sol').hidden = !done;
    el('send').hidden = done;
    el('msg').textContent = done ? '정답입니다.' : '';
    document.querySelectorAll('input[name=a]').forEach((i) => {
      i.disabled = done;
      if (!done) i.checked = false;
    });
  }

  function send() {
    const picked = document.querySelector('input[name=a]:checked');
    if (picked && picked.value === el('sol').dataset.a) finish(true);
    else el('msg').textContent = picked ? '정답이 아닙니다' : '답을 먼저 골라 주세요.';
  }

  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // 복사 기능이 막힌 브라우저에서는 보이지 않는 칸에 넣고 옛 방법으로 복사한다.
      const box = document.createElement('textarea');
      box.value = text;
      box.readOnly = true;
      box.style.cssText = 'position:fixed;top:0;opacity:0';
      document.body.append(box);
      box.select();
      const ok = document.execCommand('copy');
      box.remove();
      return ok;
    }
  }

  // 사이트 주소를 나눈다. 휴대폰과 태블릿에서는 앱을 고르는 공유 창을 열고, 컴퓨터에서는 주소를 복사한다.
  async function share() {
    const url = 'https://saenggakhanip.com/', ua = navigator.userAgent;
    // 아이패드는 자신을 맥이라고 알리므로 손가락으로 누르는 화면인지도 본다.
    if (navigator.share && (/Android|iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1))) {
      try {
        await navigator.share({ title: '생각 한입', text: '하루 한 문제, 논리 추론', url });
        return;
      } catch (e) {
        if (e.name === 'AbortError') return; // 공유 창을 그냥 닫음
      }
    }
    const label = el('share').querySelector('span');
    label.textContent = await copy(url) ? '주소가 복사되었습니다.' : '복사하지 못했습니다.';
    setTimeout(() => { label.textContent = '공유하기'; }, 2500);
  }

  // 오늘의 문제 화면: 한국 시간 날짜에 맞는 문제를 불러온다.
  const box = el('today');
  let loaded = !box;
  async function load() {
    if (loaded) return;
    loaded = true;
    // 새 문제가 아직 없으면 마지막 문제를 그대로 보여 준다.
    const list = box.dataset.q.split(' ');
    const url = `q/${list[Math.max(0, Math.min(opened - box.dataset.start, list.length - 1))]}.html`;
    try {
      const r = await fetch(url);
      if (!r.ok) throw r.status;
      box.innerHTML = new DOMParser().parseFromString(await r.text(), 'text/html').querySelector('main').innerHTML;
    } catch {
      loaded = false; // 화면으로 다시 돌아오면 또 불러온다.
      box.innerHTML = `<p>문제를 불러오지 못했습니다. <a href="${url}">오늘의 문제 열기</a></p>`;
    }
  }

  document.addEventListener('click', (ev) => {
    const button = ev.target.closest('button');
    if (!button) return;
    if (button.id === 'send') send();
    if (button.id === 'share') share();
    if (button.id === 'again') {
      finish(false);
      scrollTo(0, 0);
    }
  });
  // 다른 답을 고르면 앞서 나온 말을 지운다.
  document.addEventListener('change', () => { el('msg').textContent = ''; });
  // 새로고침하거나 나갔다 돌아오면 브라우저가 기억한 화면 대신 처음 상태로 보여 준다.
  window.addEventListener('pageshow', () => finish(false));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    // 켜 둔 채 날이 바뀌었으면 새 문제를 받으려고 화면을 다시 연다.
    if (box && today() !== opened) return location.reload();
    load();
    count();
  });

  load();
  count();
  // 2026-12-25에 잠깐 저장했던 맞힌 문제의 이름을 지운다. 2027년 2월부터는 이 줄을 없애도 된다.
  try { localStorage.removeItem('hanip-done'); } catch {}
})();
