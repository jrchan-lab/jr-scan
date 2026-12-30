// regress.js — 记进度第二份 整批回归测试（30-Dec，第九轮）。假资料、假密码 2468，不连真服务器。
// 用法：打开 fake.html，在 console 跑  eval(await (await fetch('regress.js', { cache: 'no-store' })).text()); await REG.run('late')
// 每题照旧数「送出几次」（press / who）。结果在 REG.out。
(function () {
  const A = 'CUTI-S5-20261229', B = 'CUTI-S5-20261230', T = '2026-12-30';
  const Fw = () => document.getElementById('f').contentWindow, Dd = () => Fw().document, S = ms => new Promise(r => setTimeout(r, ms));
  const until = async (fn, ms = 6000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (fn()) return true; } catch (e) {} await S(100); } return false; };
  const inn = () => { const p = Dd().getElementById('pinBox'); return !!p && p.hidden && !!Dd().querySelector('[data-k]'); };
  const pinUp = () => { const p = Dd().getElementById('pinBox'); return !!p && !p.hidden; };
  const card = n => [...Dd().querySelectorAll('[data-k]')].find(e => { const m = e.querySelector('.nm'); return m && m.textContent === n; }) || null;
  const mg = () => { const m = Dd().getElementById('msg'); return m && !m.hidden ? m.textContent : ''; };
  const sent = fn => Fw().FAKE.sent.filter(x => x.startsWith(fn + ':')).length;
  const last = () => Fw().FAKE.q.length - 1;
  const btn = (t, root) => [...(root || Dd()).querySelectorAll('button')].find(b => b.offsetParent !== null && b.textContent.includes(t)) || null;
  const tag = n => { const c = card(n || '学生甲'); return !inn() ? (pinUp() ? '打密码画面' : '没进去') : c ? c.querySelector('.st').textContent.trim() : '（卡不见了）'; };
  const cardText = n => { const c = card(n || '学生甲'); return c ? c.textContent.replace(/\s+/g, ' ') : ''; };
  const loadRaw = async () => { const F = Fw().FAKE, h = F.hold, n = F.net; F.hold = false; F.net = 'ok'; const r = await (await Fw().fetch('x', { body: JSON.stringify({ fn: 'load', args: [F.right] }) })).json(); F.hold = h; F.net = n; F.sent.pop(); return r; };
  const drive = async (name) => { const r = await loadRaw(); const s = ((r.result.state[T] || {})['S5-fake|' + (name || '学生甲')]) || { papers: {} }; const L = (r.result.people['S5-fake'] || []).join(','); return (s.absent ? '没来' : ['A', 'B'].map(x => { const p = s.papers[x === 'A' ? A : B]; return x + ':' + (p ? (p.status === '做到' ? '第' + p.face + '面' : p.status) : '—'); }).join(' ')) + ' 名单:' + L; };
  const other = (st, face, pid, name) => Fw().FAKE.other('press', { date: T, cls: 'S5-fake', name: name || '学生甲', status: st, face: face || 0, paper_id: st === '没来' ? '' : (pid || A), paper: 'x', faces: 3, req: 'other-' + Math.random().toString(36).slice(2, 10) });
  const otherWho = (name, on) => Fw().FAKE.other('who', { cls: 'S5-fake', name, on, req: 'other-w' + Math.random().toString(36).slice(2, 9) });
  const typePin = async v => { const d = Dd(); d.getElementById('pin').value = v; d.getElementById('pinBox').requestSubmit(); await S(2800); };
  const press = a => card('学生甲').querySelector('[data-a="' + a + '"]').click();
  const whoBtn = async (name) => { const d = Dd(); if (!d.querySelector('[data-who="' + name + '"]')) { d.querySelector('[data-who="open"]').click(); await S(200); } d.querySelector('[data-who="' + name + '"]').click(); };
  let PG = 'late', VC = true;
  const start = async () => { await boot(PG, 'ok', '2468'); document.getElementById('f').style.width = '390px'; await until(inn, 8000); Fw().FAKE.vcheck = VC; if (VC) { Dd().dispatchEvent(new Event('visibilitychange')); await S(1000); } const F = Fw().FAKE; return F; };
  const C = [];
  const add = (group, name, fn, want) => C.push({ group, name, fn, want });
  // 每题回 { s: 送出次数, t: 卡上标签, m: 提示, d: Drive, x: 其他 }
  const done = async (F, p0, w0, x) => ({ s: sent('press') - p0 + sent('who') - w0, t: tag(), m: mg(), d: await drive(), c: cardText(), x: x || '' });

  // ── 第五版 11 题（学生甲按「做完」）
  add('第五版', '送出后断线·已存', async F => { F.hold = true; press('做完'); await S(150); F.hold = false; F.go(last(), 'cut'); await S(3500); }, r => r.s === 1 && r.t === '做完' && /A:做完/.test(r.d));
  add('第五版', '送出后断线·没存', async F => { F.hold = true; F.net = 'off'; press('做完'); await S(150); F.net = 'ok'; F.hold = false; F.go(last()); await S(3500); }, r => r.s === 1 && /还没记/.test(r.t) && /不是你按的/.test(r.m) && /A:—/.test(r.d));
  add('第五版', '等太久·已存', async F => { F.hold = true; press('做完'); await S(150); F.hold = false; F.go(last(), 'abort'); await S(3500); }, r => r.s === 1 && r.t === '做完');
  add('第五版', '等太久·没存', async F => { F.hold = true; F.net = 'off'; press('做完'); await S(150); F.net = 'ok'; F.hold = false; F.go(last(), 'abort'); await S(3500); }, r => r.s === 1 && /还没记/.test(r.t) && /不是你按的/.test(r.m));
  add('第五版', '送出时密码已换', async F => { F.right = '1357'; press('做完'); await S(3200); const up = pinUp(); await typePin('1357'); return 'pin=' + up; }, r => r.s === 1 && r.x === 'pin=true' && /没保存到/.test(r.c + r.m) && !!/撤回|再存一次/.test(r.c) && /A:—/.test(r.d));
  add('第五版', '核对时断线→再核对', async F => { F.hold = true; press('做完'); await S(150); F.net = 'off'; F.hold = false; F.go(last(), 'cut'); await S(3500); const mid = cardText(); F.net = 'ok'; const b = btn('再核对', card('学生甲')) || btn('再核对'); b && b.click(); await S(2500); return /还没确认/.test(mid) ? '中间=还没确认' : '中间=' + mid.slice(0, 40); }, r => r.s === 1 && r.x === '中间=还没确认' && r.t === '做完');
  add('第五版', '核对时断线→网络回来自己读', async F => { F.hold = true; press('做完'); await S(150); F.net = 'off'; F.hold = false; F.go(last(), 'cut'); await S(3500); F.net = 'ok'; Fw().dispatchEvent(new Event('online')); await S(2500); }, r => r.s === 1 && r.t === '做完');
  add('第五版', '核对时密码已换（小V②）', async F => { F.hold = true; press('做完'); await S(150); F.right = '1357'; F.hold = false; F.go(last(), 'cut'); await S(3500); const up = pinUp(); await typePin('1357'); return 'pin=' + up; }, r => r.s === 1 && r.x === 'pin=true' && r.t === '做完');
  add('第五版', '两次读先后对调（比按早送出的读最后才回）', async F => { F.hold = true; Dd().dispatchEvent(new Event('visibilitychange')); await S(200); const r0 = last(); /* 按之前送出的读：还没记 */ press('做完'); await S(200); const i = last(); F.go(i, 'cut'); await S(600); const r1 = last(); F.hold = false; if (r1 > i) { F.go(r1); await S(1000); } const after1 = tag(); F.go(r0); await S(1500); return 'reads=' + (r1 > i ? 2 : 1) + ' 后读先回=' + after1; }, r => r.s === 1 && /后读先回=做完/.test(r.x) && r.t === '做完' && /A:做完/.test(r.d));
  add('第五版', '重新打密码先打错', async F => { F.right = '1357'; press('做完'); await S(3200); await typePin('1111'); const said = Dd().getElementById('pinSay').textContent; await typePin('1357'); return said; }, r => r.s === 1 && /不对/.test(r.x) && inn());
  add('第五版', '真的没网→网络好了再核对', async F => { F.net = 'off'; press('做完'); await S(3500); const mid = cardText(); F.net = 'ok'; const b = btn('再核对', card('学生甲')) || btn('再核对'); b && b.click(); await S(2500); return /还没确认/.test(mid) ? '中间=还没确认' : '中间=' + mid.slice(0, 40); }, r => r.s === 1 && r.x === '中间=还没确认' && /还没记/.test(r.t));
  // ── 撤回那批
  add('撤回', '平常撤回', async F => { press('做完'); await S(2200); const u = btn('撤回'); u && u.click(); await S(2500); return 'u=' + !!u; }, r => r.s === 2 && r.x === 'u=true' && /还没记/.test(r.t) && /A:—/.test(r.d));
  add('撤回', '另一部手机改过才撤回', async F => { press('做完'); await S(2200); other('做到', 2); const u = btn('撤回'); u && u.click(); await S(5500); return 'u=' + !!u; }, r => /没撤回/.test(r.m) && /A:第2面/.test(r.d));
  add('撤回', '再记一份后撤回', async F => { press('做完'); await S(2200); press('再记'); await S(300); const x = [...Dd().querySelectorAll('.ov [data-paper]')].find(e => e.getAttribute('data-paper') === B); x && x.click(); await S(300); card('学生甲').querySelector('[data-a="第几面"]').click(); await S(300); Dd().querySelector('.ov [data-face="2"]').click(); await until(() => card('学生甲').querySelector('[data-a="撤回"]'), 5000); const u = card('学生甲').querySelector('[data-a="撤回"]'); u && u.click(); await S(3000); const mid = ''; await S(3000); return 'u=' + !!u; }, r => r.x === 'u=true' && /A:做完 B:—/.test(r.d));
  // ── 迟到、旧画面、写了才出错
  add('迟到', '迟到的做完不盖掉后按的没做', async F => { F.hold = true; F.defer = true; press('做完'); await S(150); const i = last(); F.defer = false; F.hold = false; F.go(i, 'abort'); await until(() => /不是你按的|没保存到/.test(mg() + cardText()) && !/保存中|核对/.test(tag()), 12000); press('没做'); await until(() => tag() === '没做', 6000); const took = F.apply(i); await S(300); return 'held=' + (i >= 0) + ' 迟到写进去=' + took; }, r => /held=true/.test(r.x) && /A:没做/.test(r.d));
  add('旧画面', '旧画面按的没存，讲清楚，再按一次存到', async F => { other('做到', 2); press('做完'); await until(() => /没存/.test(mg()) && !/核对/.test(tag()), 9000); const m1 = mg(); press('做完'); await S(2500); return m1; }, r => /没存/.test(r.x) && /第 2 面/.test(r.x) && /A:做完/.test(r.d));
  add('写了才出错', '写了才出错→核对中→读回做完', async F => { F.after = true; press('做完'); await S(150); F.after = false; await S(3500); }, r => r.s === 1 && r.t === '做完');
  // ── 名单
  add('名单', '拿掉学生乙', async F => { await whoBtn('学生乙'); await S(2500); }, r => r.s === 1 && !/学生乙/.test(r.d.split('名单:')[1]));
  add('名单', '名单断线·已存', async F => { F.hold = true; await whoBtn('学生乙'); await S(150); F.hold = false; F.go(last(), 'cut'); await S(3500); }, r => r.s === 1 && /不在这一班|名单/.test(r.m + Dd().body.textContent) && !/学生乙/.test(r.d.split('名单:')[1]));
  add('名单', '名单断线·没存', async F => { F.hold = true; F.net = 'off'; await whoBtn('学生乙'); await S(150); F.net = 'ok'; F.hold = false; F.go(last()); await S(3500); }, r => r.s === 1 && /学生乙/.test(r.d.split('名单:')[1]));
  add('名单', '旧画面改名单不收', async F => { otherWho('学生丙', true); await whoBtn('学生乙'); await S(5500); }, r => /学生乙/.test(r.d.split('名单:')[1]) && /学生乙/.test(r.m));
  add('名单', '已经被拿掉的学生，按一下（第九轮）', async F => { otherWho('学生甲', false); press('做完'); await S(5000); return mg(); }, r => r.s === 1 && /不在这一班/.test(r.x) && !/学生甲/.test(r.d.split('名单:')[1]) && r.t === '（卡不见了）');
  // ── 密码
  add('密码', '一开始打错再打对', async F => { await boot(PG, 'ok', null); await until(pinUp, 6000); Fw().FAKE.vcheck = VC; await typePin('1111'); const said = Dd().getElementById('pinSay').textContent; await typePin('2468'); return said; }, r => /不对/.test(r.x) && inn());
  add('密码', '没网第一次打开', async F => { await boot(PG, 'off', '2468'); await until(() => Dd().getElementById('retrySay').textContent, 8000); const t = Dd().getElementById('retrySay').textContent; Fw().FAKE.net = 'ok'; Dd().getElementById('retryGo').click(); await until(inn, 6000); return t; }, r => /没有网络/.test(r.x) && inn());
  add('密码', '手机存的旧密码', async F => { await boot(PG, 'ok', '1111'); await S(3000); const up = pinUp(); await typePin('2468'); return 'pin=' + up; }, r => r.x === 'pin=true' && inn());

  async function run(pg, vc, only) {
    PG = pg || 'late'; VC = vc === undefined ? PG !== 'old' && PG !== 'new' : vc; const out = window.REG.out = [];
    for (const k of C) { if (only && !only.test(k.group + k.name)) continue; let row;
      try { const F = await start(); const p0 = sent('press'), w0 = sent('who'); const x = await k.fn(F); const r = await done(F, p0, w0, x); row = { ...r, ok: !!k.want(r) }; }
      catch (e) { row = { ok: false, err: String(e) }; }
      out.push({ g: k.group, n: k.name, ...row }); await S(800); }
    window.REG.done = true; return out;
  }
  const show = () => window.REG.out.map(r => (r.ok ? 'ok  ' : 'FAIL') + ' ' + r.g + ' · ' + r.n + (r.err ? ' ERR ' + r.err : ' ‖ 送出 ' + r.s + ' ‖ ' + r.t + ' ‖ ' + (r.m || '—').slice(0, 60) + ' ‖ ' + r.d + (r.x ? ' ‖ ' + String(r.x).slice(0, 50) : ''))).join('\n');
  window.REG = { run, show, out: [], cases: C, h: { Fw, Dd, S, card, mg, sent, last, drive, other, otherWho, typePin, press, start, tag } };
})();
