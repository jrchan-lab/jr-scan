/* One page, five places (JR, 29-Dec 6:07 PM: 「一按就会 glitch，好像换网页这样」). It was: 记进度, 学生, 电话 and 拍卷 were pages of their own, so every press loaded a page again, empty for a moment.
   Now each place is made once and kept: a press takes the old one out and puts the new one in within one drawing, the bar is never touched. Where he was in a place, and photos not saved yet, are still there when he comes back.
   Every place keeps its own address (days.html, scan.html …): each of those files is this same page, open on its own place. So a link, a reload, Back and a phone without a net all work.
   Each place has its own style sheet; only the one of the place on the screen counts, so the places need not know of each other. */
window.Z = (function () {
  'use strict';
  var FILE = { '': 'today', 'index.html': 'today', 'days.html': 'days', 'scan.html': 'scan', 'student.html': 'student', 'call.html': 'call' }, NAME = { today: '小知', days: '记进度', scan: '拍卷', student: '学生', call: '电话' };
  var BAR = { today: 'today', days: 'progress', scan: 'scan', student: 'student', call: 'call' }, base = location.pathname.replace(/[^/]*$/, ''), roots = {}, making = {}, page = {}, top = {}, cur = '', real = typeof EXEC === 'string' && EXEC;
  function place(u) { u = new URL(u, location.href); var f = u.pathname.slice(base.length); return u.origin === location.origin && u.pathname.indexOf(base) === 0 && FILE.hasOwnProperty(f) && !(real && FILE[f] !== 'today') ? FILE[f] : ''; }
  /* what a place is made of waits in a template. Sizes that a script writes into the page (data-s) are set here, because the page allows no style written into its text */
  function root(k) { if (!roots[k]) { var d = document.createElement('div'); d.className = 'z'; d.id = 'z-' + k; d.appendChild(document.importNode(document.getElementById('t-' + k).content, true)); roots[k] = d; dress(d); new MutationObserver(function (L) { L.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.nodeType === 1) dress(n); }); }); }).observe(d, { childList: true, subtree: true }); } return roots[k]; }
  function dress(n) { var A = [].slice.call(n.querySelectorAll('[data-s]')); if (n.hasAttribute('data-s')) A.push(n); A.forEach(function (e) { e.style.cssText = e.getAttribute('data-s'); }); }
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
  return { root: root, go: go, now: now, at: function (k) { return cur === k; }, page: function (k, f) { making[k] = f; if (k === cur) { var p = make(k); if (p.show) p.show({}); } },
    /* a listener of the window that only hears while its place is on the screen */
    on: function (k, type, f, w) { (w || window).addEventListener(type, function (e) { if (cur === k) f(e); }); },
    /* something to be done in another place, in the same press (the camera opens only inside a press) */
    ask: function (k, u, what) { go(u, what); }, back: function (k, u, what) { if (history.state && history.state.from === k) { var p = make(k); if (p.tell) p.tell(what); history.back(); } else go(u, what); },
    start: function () { var k = place(location.href) || 'today', w = ''; try { w = sessionStorage.getItem('demoWho') || ''; } catch (e) {} if (k !== 'today' && k !== 'call' && !w) { history.replaceState(null, '', './'); k = 'today'; } put(k); },
    /* the other places are made while nobody waits, so that the first press has nothing to wait for either */
    warm: function () { if (real) return; ['days', 'scan', 'student', 'call'].forEach(function (k, i) { setTimeout(function () { make(k); }, 60 * i); }); } };
})();
