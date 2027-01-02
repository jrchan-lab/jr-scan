/* One page, five places (JR, 29-Dec 6:07 PM: 「一按就会 glitch，好像换网页这样」). It was: 记进度, 学生, 电话 and 拍卷 were pages of their own, so every press loaded a page again, empty for a moment.
   Now each place is made once and kept: a press takes the old one out and puts the new one in within one drawing, the bar is never touched. Where he was in a place, and photos not saved yet, are still there when he comes back.
   Every place keeps its own address (days.html, scan.html …): each of those files is this same page, open on its own place. So a link, a reload, Back and a phone without a net all work.
   Each place has its own style sheet; only the one of the place on the screen counts, so the places need not know of each other. */
window.Z = (function () {
  'use strict';
  var FILE = { '': 'today', 'index.html': 'today', 'days.html': 'days', 'scan.html': 'scan', 'student.html': 'student', 'call.html': 'call' }, NAME = { today: '小知', days: '记进度', scan: '拍卷', student: '学生', call: '电话' };
  var BAR = { today: 'today', days: 'progress', scan: 'scan', student: 'student', call: 'call' }, base = location.pathname.replace(/[^/]*$/, ''), roots = {}, making = {}, page = {}, top = {}, cur = '', real = typeof EXEC === 'string' && EXEC, LK = window.LINK;
  function place(u) { u = new URL(u, location.href); var f = u.pathname.slice(base.length); return u.origin === location.origin && u.pathname.indexOf(base) === 0 && FILE.hasOwnProperty(f) && may(FILE[f]) ? FILE[f] : ''; }
  /* with real programs only the places that have something real behind them: 拍卷 and 电话 have not */
  function may(k) { return LK ? k === 'today' || k === 'days' || k === 'student' : !real || k === 'today'; }
  /* what a place is made of waits in a template. Sizes that a script writes into the page (data-s) are set here, because the page allows no style written into its text */
  function root(k) { if (!roots[k]) { var d = document.createElement('div'); d.className = 'z'; d.id = 'z-' + k; d.appendChild(document.importNode(document.getElementById('t-' + k).content, true)); roots[k] = d; dress(d); new MutationObserver(function (L) { L.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.nodeType === 1) dress(n); }); }); }).observe(d, { childList: true, subtree: true }); } return roots[k]; }
  function dress(n) { var A = [].slice.call(n.querySelectorAll('[data-s]')); if (n.hasAttribute('data-s')) A.push(n); A.forEach(function (e) { e.style.cssText = e.getAttribute('data-s'); });
    if (LK) { var F = [].slice.call(n.querySelectorAll('[data-f3]')); if (n.hasAttribute('data-f3')) F.push(n); F.forEach(function (e) { var a = e.getAttribute('data-f3').split('|'); LK.pic(a[0], +a[1], a[2] === 'L').then(function (u) { if (u) e.src = u; else none(e, '没有图'); }, function (x) { none(e, x && x.two ? '有两张，先不放' : '拿不到图'); }); }); } }
  function none(e, t) { var s = document.createElement('span'); s.className = 'nopic'; s.textContent = t; if (e.parentNode) e.replaceWith(s); }
  /* the picture of face n of a paper, as text to be put into the page; '' = there is none. With the real program it comes a moment later (dress) */
  function img(id, n, more, large) { if (LK) return '<img data-f3="' + id + '|' + n + '|' + (large ? 'L' : '') + '" ' + (more || 'alt=""') + '>'; var u = FAKE.face(id, n); return u ? '<img src="' + u + '" ' + (more || 'alt=""') + '>' : ''; }
  function make(k) { if (!page[k] && making[k]) { var f = making[k]; page[k] = f(root(k)) || {}; } return page[k] || {}; }
  /* out with one, in with the other, in one go: nothing is drawn in between */
  function put(k) { var old = cur; if (k === old) return false; if (old) { top[old] = scrollY; if (page[old] && page[old].hide) page[old].hide(); }
    var L = document.querySelectorAll('link[data-z]'); for (var i = 0; i < L.length; i++) L[i].media = L[i].getAttribute('data-z') === k ? 'all' : 'not all';
    cur = k; document.body.classList.toggle('air4', k !== 'today'); document.documentElement.setAttribute('data-here', BAR[k]); document.title = NAME[k];
    if (old && root(old).parentNode) root(old).remove(); document.body.insertBefore(root(k), document.body.firstChild); if (window.zhiBar) zhiBar.at(BAR[k]); return true; }
  function arrive(k, what) { var fresh = put(k), p = make(k); if (fresh) { if (p.show) p.show(what || {}); scrollTo(0, top[k] || 0); } else if (p.move) p.move(what || {}); }
  /* go to an address of ours without loading anything; an address that is not ours is an ordinary one */
  function go(u, what) { var k = place(u); if (!k) return location.assign(u); var to = new URL(u, location.href); if (to.href !== location.href) history.pushState({ from: cur }, '', to.pathname + to.search + to.hash); arrive(k, what); }
  history.scrollRestoration = 'manual';
  addEventListener('popstate', function () { var k = place(location.href); if (k && k !== cur) arrive(k, {}); });
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[href]'); if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || (a.target && a.target !== '_self') || !place(a.href)) return; e.preventDefault(); go(a.href); });
  /* the class that is here now, or comes next today; when all are over, the last one, with has: the last one it is true for */
  function mins(t) { var m = /(\d+):(\d+)\s*(AM|PM)?/.exec(t || ''); return m ? (m[1] % 12 + (m[3] === 'PM' ? 12 : 0)) * 60 + +m[2] : -1; }
  function now(L, has) { var n = new Date(Date.now() + 288e5), t = n.getUTCHours() * 60 + n.getUTCMinutes(), C = L.map(function (c) { var p = String(c.time).split('–'); return { id: c.id, s: mins(p[0] + ' ' + (/[AP]M/.test(p[0]) ? '' : (String(p[1]).match(/[AP]M/) || [''])[0])), e: mins(p[1]) }; }), on = C.filter(function (c) { return c.e > t; }).sort(function (a, b) { return a.s - b.s; })[0]; return (on || (has && C.filter(function (c) { return has(c.id); }).pop()) || C[C.length - 1] || {}).id || ''; }
  /* does this paper belong to this class; the example has one year for each class */
  function of(c, p) { return LK ? LK.of(c, p) : p.cls === c.id.toUpperCase(); }
  /* a place that got nothing: shut (its password), or what the program itself said, or no net */
  function sorry(e, again) { var shut = e && e.said && e.message === '密码不对。'; return '<p class="no">' + (shut ? '记进度还没开，要先打密码。' : e && e.said ? String(e.message).replace(/[&<>]/g, '') : '拿不到资料。看有没有网。') + '</p><p>' + (shut ? '<a class="ln more" href="./#today">去打密码</a>' : again) + '</p>'; }
  return { has: may, sorry: sorry, img: img, of: of, demo: !LK, root: root, go: go, now: now, at: function (k) { return cur === k; }, page: function (k, f) { making[k] = f; if (k === cur) { var p = make(k); if (p.show) p.show({}); } },
    /* a listener of the window that only hears while its place is on the screen */
    on: function (k, type, f, w) { (w || window).addEventListener(type, function (e) { if (cur === k) f(e); }); },
    /* something to be done in another place, in the same press (the camera opens only inside a press) */
    ask: function (k, u, what) { go(u, what); }, back: function (k, u, what) { if (history.state && history.state.from === k) { var p = make(k); if (p.tell) p.tell(what); history.back(); } else go(u, what); },
    start: function () { var k = place(location.href) || 'today', w = ''; try { w = LK ? (LK.isOpen('rec') ? 'x' : '') : sessionStorage.getItem('demoWho') || ''; } catch (e) {} if (k !== 'today' && k !== 'call' && !w) { history.replaceState(null, '', './'); k = 'today'; } put(k); },
    /* the other places are made while nobody waits, so that the first press has nothing to wait for either */
    warm: function () { if (real && !LK) return; ['days', 'scan', 'student', 'call'].filter(may).forEach(function (k, i) { setTimeout(function () { make(k); }, 60 * i); }); } };
})();
