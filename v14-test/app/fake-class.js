/* Made-up pupils for the example of 记进度 and 学生. Nothing is sent anywhere: what is pressed is kept for this tab, so that a press in 记进度 shows on the pupil's card.
   The days are the real days around today; the class times are invented (the real ones from 4 Jan are not in any program yet). */
(function () {
  var Z = 'Asia/Kuala_Lumpur', iso = function (d) { return new Intl.DateTimeFormat('en-CA', { timeZone: Z }).format(d); }, now = new Date(), TODAY = iso(now), day = function (n) { return iso(new Date(now.getTime() + n * 864e5)); }, dow = function (d) { return new Date(d + 'T00:00:00Z').getUTCDay(); };
  var CL = [['s2', '二年级（假的）', 'S2', ['假小雨', '假小晴'], '3:00–4:30 PM'], ['s4', '四年级（假的）', 'S4', ['假阿明'], '3:00–4:30 PM'], ['s5', '五年级（假的）', 'S5', ['假学生一', '假学生二', '假学生三'], '7:30–9:00 PM'], ['s6', '六年级（假的）', 'S6', ['假阿华', '假阿美'], '7:30–9:00 PM'], ['f1', '中一（假的）', 'F1', ['假大伟'], '8:00–9:30 PM']];
  var MANY = +new URLSearchParams(location.search).get('many') || 0; if (MANY > 5) CL.push(['f2', '中二（假的）', 'F2', ['假美玲', '假志强'], '8:00–9:30 PM']);   // ?many=3..6: so many classes on one day, to see how they lie
  var PAPERS = [{ id: 'DEMO-A', cls: 'S5', name: '五年级华文', faces: 2 }, { id: 'DEMO-B', cls: 'S2', name: '二年级数学', faces: 2 }, { id: 'DEMO-C', cls: 'S6', name: '六年级科学', faces: 2 }].map(function (p) { p.date = day(-1); p.no = ''; return p; });
  var N = 0, S = {}; function rec(d, c, n, id, st, face) { var o = S[d] = S[d] || {}, k = o[c + '|' + n] = o[c + '|' + n] || { absent: false, at: '', papers: {} }, p = PAPERS.filter(function (x) { return x.id === id; })[0]; N++; if (!id) k.absent = true; else k.papers[id] = { status: st, face: face || 0, faces: p.faces, paper: p.name, at: d + 'T0' + (N % 10) + ':00:00' }; }
  rec(day(-1), 's5', '假学生一', 'DEMO-A', '做到', 1); rec(day(-1), 's5', '假学生二', 'DEMO-A', '没做'); rec(day(-1), 's2', '假小雨', 'DEMO-B', '做完'); rec(day(-1), 's6', '假阿美'); rec(day(-1), 's5', '假学生三');
  var KEY = 'demoPress', L = []; try { L = JSON.parse(sessionStorage.getItem(KEY)) || []; } catch (e) {}
  function apply(r) { var o = S[r.date] = S[r.date] || {}, k = r.cls + '|' + r.name, s = o[k] = o[k] || { absent: false, at: '', papers: {} }; N++;
    if (r.status === '没来') { s.absent = true; s.papers = {}; } else if (r.status === '清掉') { if (r.paper_id) delete s.papers[r.paper_id]; else { s.absent = false; s.papers = {}; } } else { s.absent = false; s.papers[r.paper_id] = { status: r.status, face: r.face || 0, faces: r.faces || 0, paper: r.paper, at: r.at }; } }
  L.forEach(apply); var copy = function (x) { return JSON.parse(JSON.stringify(x)); };
  // the paper for 六年级 is there only once it was looked at and printed in 小知 (the example is joined up)
  var A = {}; try { A = JSON.parse(sessionStorage.getItem('demoActs')) || {}; } catch (e) {} var ready = function () { return PAPERS.filter(function (p) { return p.id !== 'DEMO-C' || (A['demo-next'] && A['demo-next'].what === 'ok'); }).map(function (p) { var o = copy(p); if (p.id === 'DEMO-C') o.date = TODAY; return o; }); };
  function view() { var p = {}; CL.forEach(function (c) { p[c[0]] = c[3]; }); return { n: N, state: copy(S), people: p }; }
  var W = function (sub, skill, d) { return { sub: sub, skill: skill, day: day(-d) }; };
  window.FAKE = function (fn, args) { return new Promise(function (ok, no) { setTimeout(function () {
    var a = (args || [])[0] || {};
    if (fn === 'load') { var v = view(); v.version = '28-Dec-10'; v.today = TODAY; v.list_at = TODAY + 'T09:00:00'; v.names = {}; v.days = [-1, 0, 1].map(function (n) { return { date: day(n), on: true }; }); v.classes = CL.map(function (c) { return { id: c[0], name: c[1], grades: [c[2]], students: c[3], papers: '', time: c[4] }; }); v.papers = ready(); try { v.me = sessionStorage.getItem('demoWho') || 'Jr'; } catch (e) { v.me = 'Jr'; } return ok(v); }
    if (fn === 'press') { a.at = new Date().toISOString().slice(0, 19); var t0 = JSON.stringify(L.concat([a])), back = null; try { sessionStorage.setItem(KEY, t0); back = sessionStorage.getItem(KEY); } catch (e) {} if (back !== t0) { var x0 = new Error('这部手机放不进去'); x0.said = true; return no(x0); } L.push(a); apply(a); return ok(view()); }   // kept, or told: never a tick for what was not kept
    if (fn === 'sample') { var t = dow(TODAY), v2 = view(); return ok({ today: TODAY, on: ['s2', 's5', 's6'], classes: CL.map(function (c, i) { return { id: c[0], name: c[1].replace('（假的）', ''), time: c[4], days: (MANY ? i < MANY : i !== 1 && i < 4) ? [t, (t + 2) % 7] : [(t + 1) % 7, (t + 3) % 7], students: c[3] }; }), state: v2.state, papers: ready(), old: { from: day(-3), to: day(0) }, first: day(-1),
      /* from the old 小知 on the PC (JR, 29-Dec): who teaches, what to print and whether it is printed; how many papers were photographed; what went wrong in the last one (words, never marks) */
      lessons: { s2: ['妈妈', 1], s4: ['妈妈', 1], s5: ['Jr', 2], s6: ['妈妈', 1], f1: ['Jr', 1], f2: ['Jr', 1] }, printed: [].concat(A['demo-print'] && A['demo-print'].what === 'ok' ? ['DEMO-A', 'DEMO-B'] : [], A['demo-next'] && A['demo-next'].what === 'ok' ? ['DEMO-C'] : []), shot: (function () { var o = {}, asked = !(A['demo-who'] && A['demo-who'].what === 'ok'); o[TODAY] = [0, 0]; o[day(-1)] = [4, asked ? 1 : 0]; return o; })(),
      lost: { '假学生一': { paper: '五年级华文', day: day(-1), bad: ['句号写成逗号，两处', '「的」和「得」用错'], next: ['先练五句标点', '再写一段短的'] }, '假小雨': { paper: '二年级数学', day: day(-1), bad: ['借位忘记减一'], next: ['两位数减法，六题'] } },
      weak: { '假学生一': { more: 2, items: [W('数学', '应用题', 1), W('数学', '分数', 2), W('华文', '标点符号', 1), W('英文', '比较级', 3), W('英文', '过去式', 4)] }, '假小雨': { more: 0, items: [W('数学', '退位减法', 1)] }, '假阿美': { more: 0, items: [] } } }); }
    var F = window.FAKE.face; if (fn === 'tops') { var o = {}; ((args || [])[0] || []).forEach(function (id) { var u = F(id, 1); if (u) o[id] = u; }); return ok(o); }
    if (fn === 'thumbs') { var id = String((args || [])[0]); return ok({ 1: F(id, 1), 2: F(id, 2) }); }
    if (fn === 'big') { var m = /^(DEMO-[ABC])(?:-p(\d))?$/.exec(String((args || [])[0])); return ok(m ? F(m[1], +(m[2] || 1)) : ''); }
    var e = new Error('例子里没有这个。'); e.said = true; no(e);
  }, 250); }); };
  window.FAKE.face = function (id, n) { return /^DEMO-[ABC]$/.test(id) && n >= 1 && n <= 2 ? 'papers/' + id + '-' + n + '.jpg' : ''; };
})();
