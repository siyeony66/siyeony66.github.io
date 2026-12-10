/* ============================================================
   12월 공용 일정 — app.js
   데이터는 data.js 에서 읽고, 화면만 그립니다.
   ============================================================ */
(function () {
  'use strict';

  /* 관리자 편집 비밀번호 (대장 지정 · 페이지 소스를 보면 보이는 잠금입니다) */
  var ADMIN_PIN = '1234';
  var UNLOCK_KEY = 'dec-schedule.unlocked';

  var DATA = null;
  var API = '';
  var STORE_KEY = 'dec-schedule.v1';
  var WEEK = ['일', '월', '화', '수', '목', '금', '토'];

  var state = {
    data: null,
    peopleById: {},
    filter: 'all',
    view: 'web',
    forced: false,
    selected: '',
    today: '',
    idx: new Map(),
    dirty: false,
    sync: 'ok',
    rev: 0,
    adminTab: 'events',
    timeMode: 'clock',
    formPeople: [],
    todoPeople: [],
    editingEventId: null,
    editingTodoId: null
  };

  /* ---------------- 작은 도구들 ---------------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function pad(n) { return String(n).padStart(2, '0'); }

  /* 월/일이 넘쳐도 Date 가 알아서 넘겨 줍니다 (13월 → 다음 해 1월) */
  function keyOf(y, m, d) {
    var dt = new Date(y, m - 1, d);
    return dt.getFullYear() + '-' + pad(dt.getMonth() + 1) + '-' + pad(dt.getDate());
  }

  function parseKey(key) {
    var p = key.split('-').map(Number);
    return new Date(p[0], p[1] - 1, p[2]);
  }

  function todayKey() { return keyOf(new Date().getFullYear(), new Date().getMonth() + 1, new Date().getDate()); }

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function rgba(hex, a) {
    var h = String(hex || '').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    if (h.length !== 6) return 'rgba(79,70,229,' + a + ')';
    var n = parseInt(h, 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  function uid(prefix) {
    return (prefix || 'id') + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  var toastTimer = null;
  function toast(text, undoFn) {
    var el = $('#toast');
    var act = $('#toastAction');
    $('#toastText').textContent = text;
    if (undoFn) {
      act.hidden = false;
      act.onclick = function () {
        el.classList.remove('is-show');
        act.hidden = true;
        undoFn();
      };
    } else {
      act.hidden = true;
      act.onclick = null;
    }
    el.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-show'); }, undoFn ? 6000 : 2600);
  }

  /* ---------------- 데이터 ---------------- */
  function loadData() {
    var base = clone(DATA);
    base.events = base.events || [];
    base.todos = base.todos || [];
    base.people = base.people || [];
    base.holidays = base.holidays || {};

    var saved = null;
    try { saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); } catch (e) { saved = null; }

    if (saved && Array.isArray(saved.events) && Array.isArray(saved.todos)) {
      base.events = saved.events;
      base.todos = saved.todos;
      state.dirty = saved.source !== 'sheet';
    } else {
      state.dirty = false;
    }

    state.data = base;
    state.peopleById = {};
    base.people.forEach(function (p) { state.peopleById[p.id] = p; });
  }

  function saveData(source) {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({
        events: state.data.events,
        todos: state.data.todos,
        source: source === 'sheet' ? 'sheet' : 'local',
        savedAt: new Date().toISOString()
      }));
      state.dirty = source === 'sheet' ? false : true;
    } catch (e) {
      toast('브라우저 저장 공간을 쓸 수 없어요');
    }
  }

  /* ---------------- 구글 시트 연동 ----------------
     data.js 의 apiUrl 이 비어 있으면 예전처럼 이 브라우저에만 저장합니다.
     주소가 있으면 읽기(GET)·저장(POST)이 구글 시트로 오갑니다.
       · 일정 / 메모장 항목 추가·수정·삭제 : 관리자 비밀번호(pin)와 함께 전체 저장
       · 메모장 체크박스 : 비밀번호 없이 그 항목의 done 값만 저장 (친구 누구나 → 모두에게 공유)
  ------------------------------------------------ */
  function hasApi() { return !!API; }

  function apiGetUrl() {
    return API + (API.indexOf('?') === -1 ? '?' : '&') + 't=' + Date.now();
  }

  function fetchWithTimeout(url, options, ms) {
    if (typeof AbortController === 'undefined') return fetch(url, options);
    var ctl = new AbortController();
    var timer = setTimeout(function () { ctl.abort(); }, ms || 15000);
    var opts = Object.assign({}, options, { signal: ctl.signal });
    return fetch(url, opts).then(function (res) {
      clearTimeout(timer);
      return res;
    }, function (err) {
      clearTimeout(timer);
      throw err;
    });
  }

  function peopleList(v) {
    var list = Array.isArray(v) ? v : String(v == null ? '' : v).split(',');
    var out = [];
    list.forEach(function (id) {
      var s = String(id == null ? '' : id).trim();
      if (s && out.indexOf(s) === -1) out.push(s);
    });
    return out.length ? out : ['all'];
  }

  var DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
  var TIME_RE = /^\d{2}:\d{2}$/;

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function normalizeDate(raw) {
    var s = String(raw == null ? '' : raw).trim();
    if (!s) return '';
    if (DATE_RE.test(s)) return s;
    var m = s.match(/^(\d{4})[./-](\d{1,2})[./-](\d{1,2})$/);
    if (m) return m[1] + '-' + pad2(+m[2]) + '-' + pad2(+m[3]);
    var d = new Date(s);
    if (!isNaN(d.getTime())) {
      var kst = new Date(d.getTime() + 9 * 3600000);
      return kst.getUTCFullYear() + '-' + pad2(kst.getUTCMonth() + 1) + '-' + pad2(kst.getUTCDate());
    }
    return '';
  }

  function normalizeTime(raw) {
    var s = String(raw == null ? '' : raw).trim();
    if (!s) return '';
    if (TIME_RE.test(s)) return s;
    var m = s.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
    if (m) return pad2(+m[1]) + ':' + m[2];
    if (s.indexOf('GMT') !== -1 || s.indexOf('T') !== -1) {
      var d = new Date(s);
      if (!isNaN(d.getTime())) {
        var kst = new Date(d.getTime() + 9 * 3600000);
        return pad2(kst.getUTCHours()) + ':' + pad2(kst.getUTCMinutes());
      }
    }
    return s;
  }

  function eventsFromRemote(list) {
    return (Array.isArray(list) ? list : []).map(function (ev) {
      if (!ev) return null;
      var date = normalizeDate(ev.date);
      var title = String(ev.title == null ? '' : ev.title).trim();
      if (!DATE_RE.test(date) || !title) return null;
      return {
        id: String(ev.id || uid('ev')),
        date: date,
        start: normalizeTime(ev.start),
        end: normalizeTime(ev.end),
        title: title,
        place: String(ev.place == null ? '' : ev.place).trim(),
        memo: String(ev.memo == null ? '' : ev.memo).trim(),
        people: peopleList(ev.people)
      };
    }).filter(Boolean);
  }

  function todosFromRemote(list) {
    return (Array.isArray(list) ? list : []).filter(function (td) {
      return td && String(td.text == null ? '' : td.text).trim() !== '';
    }).map(function (td) {
      return {
        id: String(td.id || uid('td')),
        text: String(td.text).trim(),
        /* 시트가 날짜를 Date 문자열로 내려도 YYYY-MM-DD 로 맞춥니다 */
        due: normalizeDate(td.due),
        done: td.done === true || String(td.done).toLowerCase() === 'true',
        people: peopleList(td.people)
      };
    });
  }

  /* 내용이 같은지 가볍게 비교해서, 바뀐 게 없으면 다시 그리지 않습니다 */
  function signatureOf(events, todos) {
    return events.map(function (ev) {
      return [ev.id, ev.date, ev.start, ev.end, ev.title, ev.place, ev.memo, (ev.people || []).join(',')].join('\u0001');
    }).join('\u0002') + '\u0003' + todos.map(function (td) {
      return [td.id, td.text, td.due, td.done ? '1' : '0', (td.people || []).join(',')].join('\u0001');
    }).join('\u0002');
  }

  function pullRemote(opts) {
    if (!hasApi()) return Promise.resolve(false);
    var quiet = !!(opts && opts.quiet);
    var rev = state.rev;

    return fetchWithTimeout(apiGetUrl(), { method: 'GET', cache: 'no-store', redirect: 'follow' }, 15000)
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (json) {
        if (!json || json.ok !== true) throw new Error((json && json.error) || 'bad payload');
        /* 받아 오는 사이에 내가 고쳤으면, 오래된 내용으로 덮어쓰지 않습니다 */
        if (rev !== state.rev) return true;

        var events = eventsFromRemote(json.events);
        var todos = todosFromRemote(json.todos);
        var changed = signatureOf(events, todos) !== signatureOf(state.data.events, state.data.todos);

        state.data.events = events;
        state.data.todos = todos;
        state.sync = 'ok';
        state.dirty = false;
        saveData('sheet');
        if (changed) renderAll();
        else renderChrome();
        return true;
      })
      .catch(function () {
        state.sync = 'error';
        renderChrome();
        if (!quiet) toast('구글 시트에 연결하지 못했어요 · 저장된 내용으로 보여요');
        return false;
      });
  }

  /* POST 는 앞의 요청이 끝난 뒤에 보냅니다 (동시에 눌러도 순서가 뒤집히지 않게) */
  var pushChain = Promise.resolve();

  function postApi(body) {
    if (!hasApi()) return Promise.resolve(false);
    var payload = JSON.stringify(body);

    var run = pushChain.then(function () {
      return fetchWithTimeout(API, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: payload,
        redirect: 'follow',
        cache: 'no-store'
      }, 20000);
    }).then(function (res) {
      return res.text();
    }).then(function (txt) {
      var json = null;
      try { json = JSON.parse(txt); } catch (e) { json = null; }
      if (!json || json.ok !== true) throw new Error((json && json.error) || 'save failed');
      return json;
    });

    pushChain = run.catch(function () {});
    return run;
  }

  /* 관리자 편집 저장 : 일정·메모장 전체를 비밀번호와 함께 보냅니다 */
  function pushAll() {
    return postApi({
      pin: ADMIN_PIN,
      events: state.data.events,
      todos: state.data.todos
    }).then(function () {
      state.sync = 'ok';
      state.dirty = false;
      saveData('sheet');
      renderChrome();
      return true;
    });
  }

  /* 메모장 체크 저장 : 그 항목의 done 값만 바꿉니다 (비밀번호 없이) */
  function pushTodoDone(id, done) {
    return postApi({ action: 'toggleTodo', id: id, done: !!done }).then(function () {
      state.sync = 'ok';
      state.dirty = false;
      saveData('sheet');
      renderChrome();
      return true;
    });
  }

  /* 화면 변경 → 브라우저 저장 → (연결돼 있으면) 구글 시트에도 저장 */
  function persist(okText, undoFn) {
    state.rev += 1;
    saveData('local');
    if (!hasApi()) {
      toast(okText, undoFn);
      return;
    }

    toast(okText + ' · 구글 시트에 저장하는 중…', undoFn);
    pushAll().then(function () {
      var el = $('#toast');
      if (!el.classList.contains('is-show')) {
        toast('구글 시트에 저장됐어요 (모두에게 반영)');
        return;
      }
      $('#toastText').textContent = okText + ' · 구글 시트에 저장됐어요 (모두에게 반영)';
    }).catch(function () {
      state.sync = 'error';
      renderChrome();
      toast('구글 시트에 저장하지 못했어요 · 이 브라우저에만 저장됐어요', undoFn);
    });
  }

  /* 친구가 메모장 체크를 눌렀을 때도 모두에게 반영되도록 주기적으로 새로 받아 옵니다 */
  var syncTimer = null;
  var SYNC_MS = 30000;

  function syncNow() {
    if (!hasApi() || state.dirty) return;
    if (document.visibilityState === 'hidden') return;
    if (!$('#adminModal').hidden) return;
    if (!$('#eventForm').hidden || !$('#todoForm').hidden) return;
    pullRemote({ quiet: true });
  }

  function startSyncLoop() {
    if (!hasApi()) return;
    clearInterval(syncTimer);
    syncTimer = setInterval(syncNow, SYNC_MS);
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') syncNow();
    });
  }

  function monthLabel() { return state.data.year + '년 ' + state.data.month + '월'; }

  function holidayOf(date) { return state.data.holidays[date] || ''; }

  function buildIndex() {
    var map = new Map();
    state.data.events.forEach(function (ev) {
      if (!map.has(ev.date)) map.set(ev.date, []);
      map.get(ev.date).push(ev);
    });
    map.forEach(function (list) { list.sort(byTime); });
    return map;
  }

  /* 시간이 있는 일정이 먼저 — 시각(HH:MM)은 이른 순, '오전~낮' 같은 직접 입력은 그다음,
     시간 미정은 맨 뒤 */
  function byTime(a, b) {
    var ra = timeRank(a), rb = timeRank(b);
    if (ra !== rb) return ra - rb;
    if (ra === 0 || ra === 1) {
      var c = String(a.start).localeCompare(String(b.start));
      if (c) return c;
    }
    return String(a.title).localeCompare(String(b.title));
  }

  function matches(ev) {
    if (state.filter === 'all') return true;
    var p = ev.people || [];
    return p.indexOf('all') !== -1 || p.indexOf(state.filter) !== -1;
  }

  function todoMatches(todo) {
    if (state.filter === 'all') return true;
    var p = todo.people || [];
    return !p.length || p.indexOf('all') !== -1 || p.indexOf(state.filter) !== -1;
  }

  function eventsOn(date) { return (state.idx.get(date) || []).filter(matches); }

  function eventColor(ev) {
    var p = ev.people || [];
    if (!p.length || p.indexOf('all') !== -1) return '#4f46e5';
    var person = state.peopleById[p[0]];
    return person ? person.color : '#4f46e5';
  }

  function personChip(id) {
    if (id === 'all' || !id) {
      return '<span class="p-chip" style="--c:#4f46e5;--cbg:#eef1fe">전체</span>';
    }
    var p = state.peopleById[id];
    if (!p) return '';
    return '<span class="p-chip" style="--c:' + p.color + ';--cbg:' + rgba(p.color, .12) + '">' + esc(p.name) + '</span>';
  }

  var CLOCK = /^\d{1,2}:\d{2}$/;

  function timeText(ev) { return String((ev && ev.start) || '').trim(); }
  function hasTime(ev) { return timeText(ev) !== ''; }
  function isClock(ev) { return CLOCK.test(timeText(ev)); }

  /* 표에 보이는 시간 한 덩어리: '18:30~20:00' / '오전~낮' / '시간 미정' */
  function timeLabel(ev) {
    var s = timeText(ev);
    if (!s) return '시간 미정';
    var e = String((ev && ev.end) || '').trim();
    return (e && CLOCK.test(s) && CLOCK.test(e)) ? s + '~' + e : s;
  }

  function timeRank(ev) {
    if (!hasTime(ev)) return 2;
    return isClock(ev) ? 0 : 1;
  }

  /* ---------------- 달력 칸 만들기 ---------------- */
  function monthCells() {
    var y = state.data.year, m = state.data.month;
    var firstDow = new Date(y, m - 1, 1).getDay();
    var daysIn = new Date(y, m, 0).getDate();
    var prevDays = new Date(y, m - 1, 0).getDate();
    var cells = [];
    var i;

    for (i = firstDow; i > 0; i--) {
      var pd = prevDays - i + 1;
      cells.push({ date: keyOf(y, m - 1, pd), day: pd, out: true });
    }
    for (var d = 1; d <= daysIn; d++) {
      cells.push({ date: keyOf(y, m, d), day: d, out: false });
    }
    var next = 1;
    while (cells.length % 7 !== 0) {
      cells.push({ date: keyOf(y, m + 1, next), day: next, out: true });
      next++;
    }
    cells.forEach(function (c) {
      c.holiday = holidayOf(c.date);
      c.evs = c.out ? [] : eventsOn(c.date);
    });
    return cells;
  }

  /* ---------------- 헤더·필터 ---------------- */
  function renderChrome() {
    var d = state.data;
    var title = d.title || (d.month + '월 공용 일정');
    $('#pageTitle').textContent = title;
    $('#pageSub').textContent = d.subtitle || (d.year + '년 ' + d.month + '월 · 모두의 일정');
    $('#brandMonth').textContent = d.month;
    $('#webCalTitle').textContent = monthLabel();
    $('#mCalTitle').textContent = monthLabel();

    var badge = $('#dirtyBadge');
    if (hasApi()) {
      badge.textContent = '시트 연결 안 됨';
      badge.hidden = state.sync !== 'error';
    } else {
      badge.textContent = '로컬 편집본';
      badge.hidden = !state.dirty;
    }

    renderSyncNote();
    /* 탭 제목: data.js 의 docTitle 이 있으면 그걸 씀 (예: 고3의 조건 · 12월 헌신예배 일정) */
    document.title = (d.docTitle || title) + ' · ' + d.year;
  }

  /* 관리자 편집 화면 안내문 — 연동 상태에 따라 문구가 바뀝니다 */
  function renderSyncNote() {
    var el = $('#syncNotice');
    if (!el) return;

    if (!hasApi()) {
      el.innerHTML = '<b>지금 편집은 이 브라우저에만 저장돼요.</b> 모두가 같이 보려면 구글 시트(Apps Script) 연동이 필요해요. ' +
        '연동 전까지는 고친 내용이 내 화면에만 보입니다.';
      return;
    }
    if (state.sync === 'error') {
      el.innerHTML = '<b>구글 시트에 연결하지 못했어요.</b> 지금 고친 내용은 이 브라우저에만 저장됩니다. 새로고침해서 다시 연결해 보세요.';
      return;
    }
    if (state.sync === 'idle') {
      el.innerHTML = '<b>구글 시트에서 최신 일정을 불러오는 중이에요.</b> 잠시 뒤에 다시 확인해 주세요.';
      return;
    }
    el.innerHTML = '<b>저장하면 구글 시트에 바로 반영돼요.</b> 일정도, 메모장 체크도 모두에게 같이 보입니다.';
  }

  function renderFilters() {
    var bar = $('#filterBar');
    var total = state.data.events.length;
    var html = '<button type="button" class="chip" data-filter="all" aria-pressed="' + (state.filter === 'all') +
      '" style="--c:#4f46e5"><span class="dot"></span>전체<span class="cnt">' + total + '</span></button>';

    state.data.people.forEach(function (p) {
      var n = state.data.events.filter(function (ev) {
        var list = ev.people || [];
        return list.indexOf('all') !== -1 || list.indexOf(p.id) !== -1;
      }).length;
      html += '<button type="button" class="chip" data-filter="' + p.id + '" aria-pressed="' + (state.filter === p.id) +
        '" style="--c:' + p.color + '"><span class="dot"></span>' + esc(p.name) +
        '<span class="cnt">' + n + '</span></button>';
    });

    bar.innerHTML = html;
  }

  /* ---------------- 웹 달력 ---------------- */
  function renderWebGrid() {
    var grid = $('#webGrid');
    var cells = monthCells();
    var rows = Math.ceil(cells.length / 7);

    grid.innerHTML = cells.map(function (c, i) {
      var dow = i % 7;
      var lastRow = i >= (rows - 1) * 7;
      var cls = ['cal-cell'];
      if (c.out) cls.push('is-out');
      if (c.date === state.selected) cls.push('is-selected');
      if (c.date === state.today && !c.out) cls.push('is-today');
      if (dow === 0 || c.holiday) cls.push('is-red');
      else if (dow === 6) cls.push('is-blue');
      if (lastRow) cls.push('is-last');

      var label = (parseKey(c.date).getMonth() + 1) + '월 ' + c.day + '일 ' + WEEK[dow] + '요일, 일정 ' + c.evs.length + '건';
      var chips = c.evs.slice(0, 3).map(function (ev) {
        var color = eventColor(ev);
        var t = hasTime(ev) ? '<span class="ev-t">' + esc(timeText(ev)) + '</span>' : '';
        return '<span class="ev' + (t ? ' has-time' : '') + '" title="' + esc(timeLabel(ev) + ' ' + ev.title) + '" style="--c:' + color + ';--cbg:' + rgba(color, .1) + '">' +
          t + '<span class="ev-name">' + esc(ev.title) + '</span></span>';
      }).join('');
      var more = c.evs.length > 3 ? '<span class="cell-more">+' + (c.evs.length - 3) + '개</span>' : '';
      var hol = c.holiday ? '<span class="holiday-name">' + esc(c.holiday) + '</span>' : '';

      if (c.out) {
        return '<div class="' + cls.join(' ') + '"><span class="cell-top"><span class="cell-num">' + c.day + '</span></span></div>';
      }
      return '<button type="button" class="' + cls.join(' ') + '" data-date="' + c.date + '" aria-pressed="' +
        (c.date === state.selected) + '" aria-label="' + esc(label) + '">' +
        '<span class="cell-top"><span class="cell-num">' + c.day + '</span>' + hol + '</span>' +
        '<span class="cell-evs">' + chips + '</span>' + more + '</button>';
    }).join('');
  }

  function renderGridHead() {
    var html = WEEK.map(function (w) { return '<span>' + w + '</span>'; }).join('');
    $('#webGridHead').innerHTML = html;
    $('#mGridHead').innerHTML = html;
  }

  /* ---------------- 상세 패널 ---------------- */
  function eventItemHtml(ev) {
    var color = eventColor(ev);
    var people = (ev.people && ev.people.length ? ev.people : ['all']).map(personChip).join('');
    var place = ev.place ? '<div class="ev-place">📍 ' + esc(ev.place) + '</div>' : '';
    var memo = ev.memo ? '<p class="ev-memo">' + esc(ev.memo) + '</p>' : '';
    var timed = hasTime(ev);
    var badge = '<span class="time-badge' + (timed ? '' : ' is-undecided') +
      (timed && !isClock(ev) ? ' is-text' : '') + '">' + esc(timeLabel(ev)) + '</span>';
    return '<li class="ev-item' + (timed ? ' has-time' : ' is-undecided') + '" style="--c:' + color + '">' +
      '<div class="ev-badges">' + badge + '</div>' +
      '<div class="ev-main">' +
        '<div class="ev-title">' + esc(ev.title) + '</div>' +
        place + memo +
        '<div class="ev-chips">' + people + '</div>' +
      '</div></li>';
  }

  function filterLabel() {
    if (state.filter === 'all') return '전체 일정';
    var p = state.peopleById[state.filter];
    return (p ? p.name : '') + ' 님 일정';
  }

  function renderDetail() {
    var el = $('#webDetail');
    var date = state.selected;
    if (!date) { el.innerHTML = ''; return; }
    var d = parseKey(date);
    var evs = eventsOn(date);
    var hol = holidayOf(date);
    var sub = hol ? '<div class="detail-sub is-holiday">' + esc(hol) + '</div>'
      : '<div class="detail-sub">' + esc(filterLabel()) + '</div>';

    var body = evs.length
      ? '<ul class="ev-list">' + evs.map(eventItemHtml).join('') + '</ul>'
      : '<div class="empty"><div class="empty-title">이 날은 일정이 없어요</div>' +
        '<p class="empty-sub">🔒 관리자 편집에서 일정을 추가할 수 있어요.</p></div>';

    el.innerHTML =
      '<div class="detail-head">' +
        '<div><div class="detail-date">' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일' +
          '<span class="detail-wd">' + WEEK[d.getDay()] + '요일</span></div>' + sub + '</div>' +
        '<span class="detail-count' + (evs.length ? '' : ' is-zero') + '">' + evs.length + '건</span>' +
      '</div>' + body;
  }

  /* ---------------- 메모장 ---------------- */
  function todoItemHtml(t) {
    var due = t.due ? '<span class="todo-due">' + (parseKey(t.due).getMonth() + 1) + '/' + parseKey(t.due).getDate() + '</span>' : '';
    var ppl = (t.people && t.people.length && t.people.indexOf('all') === -1)
      ? '<span class="todo-chips">' + t.people.map(personChip).join('') + '</span>' : '';
    return '<li class="todo' + (t.done ? ' is-done' : '') + '">' +
      '<button type="button" class="todo-check" data-todo-toggle="' + t.id + '" aria-pressed="' + !!t.done +
        '" aria-label="' + esc(t.text) + ' 완료 표시"></button>' +
      '<div class="todo-body"><span class="todo-text">' + esc(t.text) + '</span>' + ppl + '</div>' +
      due + '</li>';
  }

  function renderMemo(targetId) {
    var el = document.getElementById(targetId);
    if (!el) return;
    var todos = state.data.todos.filter(todoMatches);
    var done = todos.filter(function (t) { return t.done; }).length;
    var list = todos.length ? todos.map(todoItemHtml).join('') : '<li class="todo-empty">할 일이 없어요</li>';
    var note = state.data.notice
      ? '<div class="memo-note"><span class="memo-note-label">공지</span><p>' + esc(state.data.notice) + '</p></div>'
      : '';

    el.innerHTML =
      '<div class="memo-head"><h3>✅ 해야 할 일정 메모장</h3>' +
        '<span class="memo-count">' + done + '/' + todos.length + '</span></div>' +
      '<ul class="todo-list">' + list + '</ul>' + note +
      '<p class="memo-foot">' + memoFoot() + '</p>';
  }

  function memoFoot() {
    if (!hasApi()) return '체크와 수정 내용은 이 브라우저에 저장돼요. 모두와 함께 보려면 데이터 연동이 필요해요.';
    if (state.sync === 'error') return '구글 시트에 연결하지 못해 이 브라우저에만 저장되고 있어요.';
    return '체크와 수정 내용은 구글 시트에 저장돼요 · 모두에게 바로 반영됩니다.';
  }

  /* ---------------- 구성 정리 (회의록) ----------------
     data.js 의 program 을 접었다 펼 수 있는 목록으로 그립니다.
     일정·메모장 데이터와 따로 움직여서, 달력을 건드리지 않습니다.
  ------------------------------------------------ */
  function quizLine(text) {
    var s = String(text == null ? '' : text);
    var m = s.match(/^(.*?)\((진실|구라)\)\s*(\d+)?\s*$/);
    if (!m) return esc(s);
    var n = m[3] ? '<b class="pg-num">' + esc(m[3]) + '</b>' : '';
    return esc(m[1]) +
      '<span class="pg-tag ' + (m[2] === '진실' ? 'is-true' : 'is-false') + '">' + m[2] + '</span>' + n;
  }

  function programGroupHtml(g, key, isOpen) {
    var head = '<h4 class="pg-group-head">' + esc(g.head) + '</h4>';

    if (g.quiz) {
      var body = g.quiz.map(function (q) {
        return '<div class="pg-quiz"><div class="pg-who">' + esc(q.who) + '</div><ul>' +
          (q.items || []).map(function (it) { return '<li>' + quizLine(it) + '</li>'; }).join('') +
          '</ul></div>';
      }).join('');
      return '<details class="pg-group is-quiz" data-pg="' + key + '"' +
        (isOpen(key, false) ? ' open' : '') + '><summary>' + head + '</summary>' +
        '<div class="pg-group-body">' + body + '</div></details>';
    }

    var tag = g.ordered ? 'ol' : 'ul';
    var list = (g.items || []).map(function (it) { return '<li>' + esc(it) + '</li>'; }).join('');
    return '<div class="pg-group">' + head + '<' + tag + ' class="pg-list">' + list + '</' + tag + '></div>';
  }

  function renderProgram(targetId) {
    var el = document.getElementById(targetId);
    if (!el) return;
    var p = state.data.program;
    if (!p || !p.sections || !p.sections.length) { el.hidden = true; return; }

    /* 다시 그려도 펼쳐 둔 상태는 그대로 (메모장 체크할 때마다 접히지 않게) */
    var openState = {};
    $$('details[data-pg]', el).forEach(function (d) { openState[d.dataset.pg] = d.open; });
    function isOpen(key, fallback) {
      return Object.prototype.hasOwnProperty.call(openState, key) ? openState[key] : fallback;
    }

    el.hidden = false;
    el.innerHTML =
      '<div class="memo-head"><h3>📋 구성 정리</h3>' +
        '<span class="memo-count">' + esc(p.updated || '회의록') + '</span></div>' +
      p.sections.map(function (sec, i) {
        var note = sec.note ? '<span class="pg-note">' + esc(sec.note) + '</span>' : '';
        var groups = (sec.groups || []).map(function (g, gi) {
          return programGroupHtml(g, 's' + i + 'g' + gi, isOpen);
        }).join('');
        return '<details class="pg-sec" data-pg="s' + i + '"' + (isOpen('s' + i, i === 0) ? ' open' : '') + '>' +
          '<summary><span class="pg-title">' + esc(sec.title) + '</span>' + note + '</summary>' +
          '<div class="pg-sec-body">' + groups + '</div>' +
          '</details>';
      }).join('') +
      '<p class="memo-foot">12/10 회의록 정리본을 그대로 옮겼어요.</p>';
  }

  /* ---------------- 모바일 ---------------- */
  function renderMobileGrid() {
    var cells = monthCells();
    $('#mGrid').innerHTML = cells.map(function (c, i) {
      var dow = i % 7;
      var cls = ['mini-cell'];
      if (c.out) cls.push('is-out');
      if (c.date === state.selected) cls.push('is-selected');
      if (dow === 0 || c.holiday) cls.push('is-red');
      else if (dow === 6) cls.push('is-blue');
      var cnt = c.evs.length
        ? '<span class="mini-count" style="--c:' + eventColor(c.evs[0]) + ';--cbg:' + rgba(eventColor(c.evs[0]), .12) + '">' + c.evs.length + '</span>'
        : '';
      if (c.out) return '<div class="' + cls.join(' ') + '"><span class="mini-num">' + c.day + '</span></div>';
      return '<button type="button" class="' + cls.join(' ') + '" data-date="' + c.date + '" aria-label="' +
        (parseKey(c.date).getMonth() + 1) + '월 ' + c.day + '일 ' + WEEK[dow] + '요일, 일정 ' + c.evs.length + '건">' +
        '<span class="mini-num">' + c.day + '</span>' + cnt + '</button>';
    }).join('');
  }

  function renderMobileList() {
    var seen = {};
    state.data.events.filter(matches).forEach(function (ev) { seen[ev.date] = true; });
    if (state.selected) seen[state.selected] = true;
    var dates = Object.keys(seen).sort();
    var el = $('#mobileList');

    el.innerHTML = dates.map(function (date) {
      var d = parseKey(date);
      var evs = eventsOn(date);
      var dow = d.getDay();
      var cls = ['m-card'];
      if (date === state.selected) cls.push('is-selected');
      if (dow === 0) cls.push('is-sun');
      else if (dow === 6) cls.push('is-sat');
      if (holidayOf(date)) cls.push('is-hol');
      var body = evs.length
        ? '<ul class="ev-list">' + evs.map(eventItemHtml).join('') + '</ul>'
        : '<p class="m-empty">이 날은 일정이 없어요.</p>';
      return '<article class="' + cls.join(' ') + '" id="card-' + date + '" data-date="' + date + '">' +
        '<header class="m-head"><span class="m-daynum">' + d.getDate() + '</span>' +
        '<span class="m-daymeta"><b>' + (d.getMonth() + 1) + '월 ' + WEEK[dow] + '요일</b>' +
        '<span>' + (holidayOf(date) ? esc(holidayOf(date)) + ' · ' : '') + evs.length + '건</span></span></header>' +
        body + '</article>';
    }).join('');
  }

  /* ---------------- 관리자 편집 ---------------- */
  function renderAdmin() {
    if ($('#adminModal').hidden) return;

    var events = state.data.events.slice().sort(function (a, b) {
      return a.date.localeCompare(b.date) || byTime(a, b);
    });
    var todos = state.data.todos;

    $('#adminEventCount').textContent = '일정 ' + events.length + '개';
    $('#adminTodoCount').textContent = '할 일 ' + todos.length + '개';

    $('#adminEventList').innerHTML = events.length ? events.map(function (ev) {
      var d = parseKey(ev.date);
      var names = (ev.people && ev.people.length ? ev.people : ['all']).map(function (id) {
        return id === 'all' ? '전체' : (state.peopleById[id] ? state.peopleById[id].name : '?');
      }).join(', ');
      return '<li class="admin-row">' +
        '<div class="admin-row-main">' +
          '<div class="admin-row-top"><span class="admin-date">' + (d.getMonth() + 1) + '/' + d.getDate() + ' (' + WEEK[d.getDay()] + ')</span>' +
          '<span class="admin-time' + (hasTime(ev) ? ' is-set' : '') + '">' + esc(timeLabel(ev)) + '</span>' +
          '<span class="admin-title">' + esc(ev.title) + '</span></div>' +
          '<div class="admin-row-sub">' + esc(names) + (ev.place ? ' · ' + esc(ev.place) : '') + '</div>' +
        '</div>' +
        '<div class="admin-row-actions">' +
          '<button type="button" class="btn-mini" data-ev-edit="' + ev.id + '">수정</button>' +
          '<button type="button" class="btn-mini is-danger" data-ev-del="' + ev.id + '">삭제</button>' +
        '</div></li>';
    }).join('') : '<li class="admin-empty">아직 일정이 없어요</li>';

    $('#adminTodoList').innerHTML = todos.length ? todos.map(function (t) {
      return '<li class="admin-row' + (t.done ? ' is-done' : '') + '">' +
        '<div class="admin-row-main">' +
          '<div class="admin-row-top"><span class="admin-title">' + esc(t.text) + '</span></div>' +
          '<div class="admin-row-sub">' + (t.due ? '마감 ' + (parseKey(t.due).getMonth() + 1) + '/' + parseKey(t.due).getDate() : '마감 없음') +
          ' · ' + (t.done ? '완료' : '진행 중') + '</div>' +
        '</div>' +
        '<div class="admin-row-actions">' +
          '<button type="button" class="btn-mini" data-todo-edit="' + t.id + '">수정</button>' +
          '<button type="button" class="btn-mini is-danger" data-todo-del="' + t.id + '">삭제</button>' +
        '</div></li>';
    }).join('') : '<li class="admin-empty">아직 할 일이 없어요</li>';
  }

  function setTab(tab) {
    state.adminTab = tab;
    $$('.tabs button').forEach(function (b) {
      b.setAttribute('aria-selected', String(b.dataset.tab === tab));
    });
    $('#tabEvents').hidden = tab !== 'events';
    $('#tabTodos').hidden = tab !== 'todos';
  }

  function renderPeopleSelect(containerId, selected, handler) {
    var el = document.getElementById(containerId);
    var ids = ['all'].concat(state.data.people.map(function (p) { return p.id; }));
    el.innerHTML = ids.map(function (id) {
      var p = state.peopleById[id];
      var color = id === 'all' ? '#4f46e5' : p.color;
      var name = id === 'all' ? '전체' : p.name;
      var on = selected.indexOf(id) !== -1;
      return '<button type="button" class="p-btn" data-pp="' + id + '" aria-pressed="' + on +
        '" style="--c:' + color + '"><span class="dot"></span>' + esc(name) + '</button>';
    }).join('');
    el.onclick = function (e) {
      var btn = e.target.closest('[data-pp]');
      if (!btn) return;
      handler(btn.dataset.pp);
    };
  }

  /* 폼 안 인원 선택 토글: '전체'는 단독, 나머지는 다중 */
  function togglePeople(list, id) {
    if (id === 'all') return ['all'];
    var arr = list.filter(function (x) { return x !== 'all'; });
    if (arr.indexOf(id) !== -1) arr = arr.filter(function (x) { return x !== id; });
    else arr.push(id);
    if (!arr.length) return ['all'];
    var order = state.data.people.map(function (p) { return p.id; });
    arr.sort(function (a, b) { return order.indexOf(a) - order.indexOf(b); });
    return arr;
  }

  /* 시간 입력 방식: 시각(시작·끝) / 직접 입력('오전~낮') */
  function setTimeMode(mode) {
    state.timeMode = mode === 'text' ? 'text' : 'clock';
    $$('[data-time-mode]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.timeMode === state.timeMode));
    });
    var isText = state.timeMode === 'text';
    $('#fStartField').hidden = isText;
    $('#fEndField').hidden = isText;
    $('#fTimeTextField').hidden = !isText;
  }

  function openEventForm(ev) {
    state.editingEventId = ev ? ev.id : null;
    var form = $('#eventForm');
    form.hidden = false;
    $('#eventFormTitle').textContent = ev ? '일정 수정' : '새 일정';
    $('#fDate').value = ev ? ev.date : (state.selected || keyOf(state.data.year, state.data.month, 1));
    var freeText = ev && hasTime(ev) && !isClock(ev);
    $('#fStart').value = ev && isClock(ev) ? timeText(ev) : '';
    $('#fEnd').value = ev && isClock(ev) && CLOCK.test(String(ev.end || '')) ? ev.end : '';
    $('#fTimeText').value = freeText ? timeText(ev) : '';
    setTimeMode(freeText ? 'text' : 'clock');
    $('#fTitle').value = ev ? ev.title : '';
    $('#fPlace').value = ev && ev.place ? ev.place : '';
    $('#fMemo').value = ev && ev.memo ? ev.memo : '';
    state.formPeople = ev ? (ev.people && ev.people.length ? ev.people.slice() : ['all']) : ['all'];
    function onPeople(id) {
      state.formPeople = togglePeople(state.formPeople, id);
      renderPeopleSelect('fPeople', state.formPeople, onPeople);
    }
    renderPeopleSelect('fPeople', state.formPeople, onPeople);
    $('#fTitle').focus();
    form.scrollIntoView({ block: 'nearest' });
  }

  function closeEventForm() {
    state.editingEventId = null;
    $('#eventForm').hidden = true;
    $('#eventForm').reset();
    setTimeMode('clock');
  }

  function openTodoForm(todo) {
    state.editingTodoId = todo ? todo.id : null;
    var form = $('#todoForm');
    form.hidden = false;
    $('#todoFormTitle').textContent = todo ? '할 일 수정' : '새 할 일';
    $('#tText').value = todo ? todo.text : '';
    $('#tDue').value = todo && todo.due ? todo.due : '';
    state.todoPeople = todo && todo.people && todo.people.length ? todo.people.slice() : ['all'];
    function onTodoPeople(id) {
      state.todoPeople = togglePeople(state.todoPeople, id);
      renderPeopleSelect('tPeople', state.todoPeople, onTodoPeople);
    }
    renderPeopleSelect('tPeople', state.todoPeople, onTodoPeople);
    $('#tText').focus();
    form.scrollIntoView({ block: 'nearest' });
  }

  function closeTodoForm() {
    state.editingTodoId = null;
    $('#todoForm').hidden = true;
    $('#todoForm').reset();
  }

  function saveEventFromForm() {
    var title = $('#fTitle').value.trim();
    var date = $('#fDate').value;
    if (!date) { toast('날짜를 골라 주세요'); $('#fDate').focus(); return; }
    if (!title) { toast('제목을 넣어 주세요'); $('#fTitle').focus(); return; }

    var mode = state.timeMode;
    var start = mode === 'text' ? $('#fTimeText').value.trim() : $('#fStart').value;
    var end = mode === 'text' ? '' : $('#fEnd').value;
    if (!start) end = '';

    var payload = {
      date: date,
      title: title,
      start: start,
      end: end,
      place: $('#fPlace').value.trim(),
      memo: $('#fMemo').value.trim(),
      people: state.formPeople.length ? state.formPeople.slice() : ['all']
    };

    if (end && end < start) {
      toast('끝나는 시간이 시작보다 빨라요');
      return;
    }

    var okText;
    if (state.editingEventId) {
      var ev = state.data.events.filter(function (x) { return x.id === state.editingEventId; })[0];
      if (ev) {
        Object.keys(payload).forEach(function (k) { ev[k] = payload[k]; });
        delete ev.allDay;
      }
      okText = '일정을 고쳤어요';
    } else {
      state.data.events.push(Object.assign({ id: uid('ev') }, payload));
      state.selected = date;
      okText = '일정을 추가했어요';
    }
    closeEventForm();
    renderAll();
    persist(okText);
  }

  function saveTodoFromForm() {
    var text = $('#tText').value.trim();
    if (!text) { toast('할 일 내용을 넣어 주세요'); $('#tText').focus(); return; }
    var payload = {
      text: text,
      due: $('#tDue').value || '',
      people: state.todoPeople.length ? state.todoPeople.slice() : ['all']
    };
    var okText;
    if (state.editingTodoId) {
      var t = state.data.todos.filter(function (x) { return x.id === state.editingTodoId; })[0];
      if (t) Object.keys(payload).forEach(function (k) { t[k] = payload[k]; });
      okText = '할 일을 고쳤어요';
    } else {
      state.data.todos.push(Object.assign({ id: uid('td'), done: false }, payload));
      okText = '할 일을 추가했어요';
    }
    closeTodoForm();
    renderAll();
    persist(okText);
  }

  function deleteEvent(id) {
    var idx = state.data.events.map(function (e) { return e.id; }).indexOf(id);
    if (idx < 0) return;
    var removed = state.data.events.splice(idx, 1)[0];
    renderAll();
    persist('일정을 삭제했어요', function () {
      state.data.events.splice(idx, 0, removed);
      renderAll();
      persist('일정을 되살렸어요');
    });
  }

  function deleteTodo(id) {
    var idx = state.data.todos.map(function (e) { return e.id; }).indexOf(id);
    if (idx < 0) return;
    var removed = state.data.todos.splice(idx, 1)[0];
    renderAll();
    persist('할 일을 삭제했어요', function () {
      state.data.todos.splice(idx, 0, removed);
      renderAll();
      persist('할 일을 되살렸어요');
    });
  }

  /* 메모장 체크 — 친구 누구나 누를 수 있고, 누른 결과가 구글 시트에 바로 저장돼요 */
  function toggleTodo(id) {
    var t = state.data.todos.filter(function (x) { return x.id === id; })[0];
    if (!t) return;
    t.done = !t.done;
    state.rev += 1;
    saveData('local');
    renderAll();

    if (!hasApi()) {
      toast(t.done ? '완료로 표시했어요 (이 브라우저에만 저장)' : '완료를 풀었어요 (이 브라우저에만 저장)');
      return;
    }

    pushTodoDone(t.id, t.done).then(function () {
      toast('구글 시트에 저장됐어요 (모두에게 반영)');
    }).catch(function () {
      state.sync = 'error';
      renderChrome();
      toast('체크 상태를 저장하지 못했어요 · 잠시 뒤 다시 눌러 주세요');
    });
  }

  function resetLocal() {
    if (hasApi()) {
      try { localStorage.removeItem(STORE_KEY); } catch (e) {}
      loadData();
      renderAll();
      toast('구글 시트에서 다시 불러오는 중…');
      pullRemote().then(function (ok) {
        if (ok) toast('구글 시트 내용으로 새로 불러왔어요');
      });
      return;
    }

    var backup = null;
    try { backup = localStorage.getItem(STORE_KEY); } catch (e) { backup = null; }
    try { localStorage.removeItem(STORE_KEY); } catch (e) {}
    loadData();
    renderAll();
    toast('data.js 기본 내용으로 되돌렸어요', backup ? function () {
      try { localStorage.setItem(STORE_KEY, backup); } catch (e) {}
      loadData();
      renderAll();
    } : null);
  }

  /* ---------------- 열기/닫기 ---------------- */
  function lockBody(lock) { document.body.classList.toggle('is-locked', !!lock); }

  function isUnlocked() {
    try { return sessionStorage.getItem(UNLOCK_KEY) === '1'; } catch (e) { return false; }
  }

  function markUnlocked() {
    try { sessionStorage.setItem(UNLOCK_KEY, '1'); } catch (e) {}
  }

  function openGate() {
    if (isUnlocked()) { openAdmin(); return; }
    var gate = $('#gateModal');
    gate.hidden = false;
    lockBody(true);
    $('#pinInput').value = '';
    $('#pinError').hidden = true;
    setTimeout(function () { $('#pinInput').focus(); }, 40);
  }

  function closeGate() {
    $('#gateModal').hidden = true;
    lockBody(false);
  }

  function openAdmin() {
    $('#gateModal').hidden = true;
    $('#adminModal').hidden = false;
    lockBody(true);
    setTab(state.adminTab);
    renderAdmin();
    $('#adminOpen').setAttribute('aria-expanded', 'true');

    /* 열기 직전에 시트의 최신 내용을 한 번 받아 둡니다 (남의 편집을 덮어쓰지 않게) */
    if (hasApi() && !state.dirty) pullRemote({ quiet: true });
  }

  function closeAdmin() {
    $('#adminModal').hidden = true;
    closeEventForm();
    closeTodoForm();
    lockBody(false);
    $('#adminOpen').setAttribute('aria-expanded', 'false');
  }

  function submitPin(e) {
    e.preventDefault();
    var value = $('#pinInput').value.trim();
    if (value === ADMIN_PIN) {
      markUnlocked();
      closeGate();
      openAdmin();
      return;
    }
    var err = $('#pinError');
    err.hidden = false;
    var panel = $('#gateModal .modal-panel');
    panel.classList.remove('gate-shake');
    void panel.offsetWidth;
    panel.classList.add('gate-shake');
    $('#pinInput').value = '';
    $('#pinInput').focus();
    setTimeout(function () { err.hidden = true; }, 2600);
  }

  /* ---------------- 보기 전환 ---------------- */
  function applyView() {
    var mobile = state.view === 'mobile';
    $('#viewWeb').hidden = mobile;
    $('#viewMobile').hidden = !mobile;
    document.body.classList.toggle('mode-mobile', mobile);
    document.body.classList.toggle('mode-web', !mobile);
    $$('[data-view-btn]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.viewBtn === state.view));
    });
  }

  function selectDate(date, opts) {
    if (!date || date === state.selected) {
      if (opts && opts.scroll) scrollToCard(date);
      return;
    }
    state.selected = date;
    renderAll();
    if (opts && opts.scroll) scrollToCard(date);
  }

  function scrollToCard(date) {
    if (state.view !== 'mobile') return;
    var card = document.getElementById('card-' + date);
    if (card) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ---------------- 렌더 전체 ---------------- */
  function renderAll() {
    state.idx = buildIndex();
    renderChrome();
    renderFilters();
    renderWebGrid();
    renderDetail();
    renderMemo('webMemo');
    renderProgram('webProgram');
    renderMobileGrid();
    renderMobileList();
    renderMemo('mobileMemo');
    renderProgram('mobileProgram');
    renderAdmin();
  }

  /* ---------------- 이벤트 묶기 ---------------- */
  function bind() {
    document.addEventListener('click', function (e) {
      var t = e.target;

      var toggle = t.closest('[data-todo-toggle]');
      if (toggle) { toggleTodo(toggle.dataset.todoToggle); return; }

      var filterBtn = t.closest('[data-filter]');
      if (filterBtn) { state.filter = filterBtn.dataset.filter; renderAll(); return; }

      var mini = t.closest('.mini-cell[data-date]');
      if (mini) { selectDate(mini.dataset.date, { scroll: true }); return; }

      var cell = t.closest('.cal-cell[data-date]');
      if (cell) { selectDate(cell.dataset.date); return; }

      var card = t.closest('.m-card[data-date]');
      if (card) { selectDate(card.dataset.date); return; }

      var evEdit = t.closest('[data-ev-edit]');
      if (evEdit) {
        var ev = state.data.events.filter(function (x) { return x.id === evEdit.dataset.evEdit; })[0];
        if (ev) openEventForm(ev);
        return;
      }

      var evDel = t.closest('[data-ev-del]');
      if (evDel) { deleteEvent(evDel.dataset.evDel); return; }

      var todoEdit = t.closest('[data-todo-edit]');
      if (todoEdit) {
        var td = state.data.todos.filter(function (x) { return x.id === todoEdit.dataset.todoEdit; })[0];
        if (td) openTodoForm(td);
        return;
      }

      var todoDel = t.closest('[data-todo-del]');
      if (todoDel) { deleteTodo(todoDel.dataset.todoDel); return; }

      if (t.closest('[data-close-gate]')) { closeGate(); return; }
      if (t.closest('[data-close-admin]')) { closeAdmin(); return; }
    });

    $$('[data-view-btn]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.forced = true;
        state.view = btn.dataset.viewBtn;
        applyView();
        renderAll();
      });
    });

    $('#adminOpen').addEventListener('click', openGate);
    $('#gateForm').addEventListener('submit', submitPin);

    $$('.tabs button').forEach(function (b) {
      b.addEventListener('click', function () { setTab(b.dataset.tab); });
    });

    $('#addEventBtn').addEventListener('click', function () { openEventForm(null); });
    $$('[data-time-mode]').forEach(function (b) {
      b.addEventListener('click', function () { setTimeMode(b.dataset.timeMode); });
    });
    $('#cancelEvent').addEventListener('click', closeEventForm);
    $('#eventForm').addEventListener('submit', function (e) { e.preventDefault(); saveEventFromForm(); });

    $('#addTodoBtn').addEventListener('click', function () { openTodoForm(null); });
    $('#cancelTodo').addEventListener('click', closeTodoForm);
    $('#todoForm').addEventListener('submit', function (e) { e.preventDefault(); saveTodoFromForm(); });

    $('#resetBtn').addEventListener('click', resetLocal);

    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (!$('#gateModal').hidden) { closeGate(); return; }
      if (!$('#adminModal').hidden) { closeAdmin(); }
    });

    var rt = null;
    window.addEventListener('resize', function () {
      if (state.forced) return;
      clearTimeout(rt);
      rt = setTimeout(function () {
        var next = window.innerWidth < 760 ? 'mobile' : 'web';
        if (next !== state.view) {
          state.view = next;
          applyView();
          renderAll();
        }
      }, 160);
    });
  }

  /* ---------------- 시작 ---------------- */
  function init() {
    DATA = window.SCHEDULE_DATA || {};
    API = String((DATA && DATA.apiUrl) || '').trim();
    state.sync = hasApi() ? 'idle' : 'ok';
    loadData();
    state.today = todayKey();

    var y = state.data.year, m = state.data.month;
    var firstKey = keyOf(y, m, 1);
    var lastKey = keyOf(y, m + 1, 0);
    state.selected = (state.today >= firstKey && state.today <= lastKey) ? state.today : firstKey;

    state.view = window.innerWidth < 760 ? 'mobile' : 'web';

    /* 날짜 입력 범위는 이 달로 제한 (달력에 보이는 날짜만 넣게) */
    ['#fDate', '#tDue'].forEach(function (sel) {
      var input = $(sel);
      input.min = firstKey;
      input.max = lastKey;
    });

    renderGridHead();
    applyView();
    renderAll();
    bind();

    if (hasApi()) {
      pullRemote({ quiet: true }).then(function (ok) {
        if (!ok) toast('구글 시트에 연결하지 못했어요 · 저장된 내용으로 보여요');
      });
      startSyncLoop();
    }
  }

  /* data.js 는 항상 새로 받아 옵니다 (수정 후 새로고침하면 바로 반영) */
  function showDataError() {
    var msg = '<div class="empty" style="padding:40px 16px"><div class="empty-title">일정을 불러오지 못했어요</div>' +
      '<p class="empty-sub">잠시 뒤 새로고침해 주세요.</p></div>';
    var g = document.getElementById('webGrid');
    if (g) g.innerHTML = msg;
  }

  function boot() {
    if (window.SCHEDULE_DATA) { init(); return; }
    var s = document.createElement('script');
    s.src = 'data.js?t=' + Date.now();
    s.onload = function () { init(); };
    s.onerror = function () { showDataError(); };
    document.head.appendChild(s);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
