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
  const mg = () => { const m = Dd().getElementById('msg'), box = m && !m.hidden ? [...m.querySelectorAll('.nt')].map(e => e.textContent) : []; return box.concat([...Dd().querySelectorAll('.cn')].map(e => e.getAttribute('data-full'))).join('\n'); };   // 下面那一格 + 每张卡上的提示
  const sent = fn => Fw().FAKE.sent.filter(x => x.startsWith(fn + ':')).length;
  const last = () => Fw().FAKE.q.length - 1;
  const btn = (t, root) => [...(root || Dd()).querySelectorAll('button')].find(b => b.offsetParent !== null && b.textContent.includes(t)) || null;
  const tag = n => { const c = card(n || '学生甲'); return !inn() ? (pinUp() ? '打密码画面' : '没进去') : c ? c.querySelector('.st').textContent.trim() : '（卡不见了）'; };
  const cardText = n => { const c = card(n || '学生甲'); return c ? c.textContent.replace(/\s+/g, ' ') : ''; };
  const loadRaw = async () => { const F = Fw().FAKE, h = F.hold, n = F.net; F.hold = false; F.net = 'ok'; const r = await (await Fw().fetch('x', { body: JSON.stringify({ fn: 'load', args: [F.right] }) })).json(); F.hold = h; F.net = n; F.sent.pop(); return r; };
  const driveDay = async (date) => { const r = await loadRaw(); const st = ((r.result.state[date] || {})['S5-fake|学生甲']) || { papers: {} }; return st.absent ? '没来' : ['A', 'B'].map(x => { const p = st.papers[x === 'A' ? A : B]; return x + ':' + (p ? (p.status === '做到' ? '第' + p.face + '面' : p.status) : '—'); }).join(' '); };
  const drive = async (name) => { const r = await loadRaw(); const s = ((r.result.state[T] || {})['S5-fake|' + (name || '学生甲')]) || { papers: {} }; const L = (r.result.people['S5-fake'] || []).join(','); return (s.absent ? '没来' : ['A', 'B'].map(x => { const p = s.papers[x === 'A' ? A : B]; return x + ':' + (p ? (p.status === '做到' ? '第' + p.face + '面' : p.status) : '—'); }).join(' ')) + ' 名单:' + L; };
  const otherOf = (name, st, face, pid) => other(st, face, pid, name);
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
  add('第五版', '送出后断线·没存', async F => { F.hold = true; F.net = 'off'; press('做完'); await S(150); F.net = 'ok'; F.hold = false; F.go(last()); await S(3500); }, r => r.s === 1 && /还没记/.test(r.t) && /还没收到确认/.test(r.m) && !/没存/.test(r.m) && /A:—/.test(r.d));
  add('第五版', '等太久·已存', async F => { F.hold = true; press('做完'); await S(150); F.hold = false; F.go(last(), 'abort'); await S(3500); }, r => r.s === 1 && r.t === '做完');
  add('第五版', '等太久·没存', async F => { F.hold = true; F.net = 'off'; press('做完'); await S(150); F.net = 'ok'; F.hold = false; F.go(last(), 'abort'); await S(3500); }, r => r.s === 1 && /还没记/.test(r.t) && /还没收到确认/.test(r.m) && !/没存/.test(r.m));
  add('第五版', '送出时密码已换', async F => { F.right = '1357'; press('做完'); await S(3200); const up = pinUp(); await typePin('1357'); return 'pin=' + up; }, r => r.s === 1 && r.x === 'pin=true' && /没保存到/.test(r.c + r.m) && !!/撤回|再存一次/.test(r.c) && /A:—/.test(r.d));
  add('第五版', '核对时断线→再核对', async F => { F.hold = true; press('做完'); await S(150); F.net = 'off'; F.hold = false; F.go(last(), 'cut'); await S(3500); const mid = cardText(); F.net = 'ok'; const b = btn('再核对', card('学生甲')) || btn('再核对'); b && b.click(); await S(2500); return /还没确认/.test(mid) ? '中间=还没确认' : '中间=' + mid.slice(0, 40); }, r => r.s === 1 && r.x === '中间=还没确认' && r.t === '做完');
  add('第五版', '核对时断线→网络回来自己读', async F => { F.hold = true; press('做完'); await S(150); F.net = 'off'; F.hold = false; F.go(last(), 'cut'); await S(3500); F.net = 'ok'; Fw().dispatchEvent(new Event('online')); await S(2500); }, r => r.s === 1 && r.t === '做完');
  add('第五版', '核对时密码已换（小V②）', async F => { F.hold = true; press('做完'); await S(150); F.right = '1357'; F.hold = false; F.go(last(), 'cut'); await S(3500); const up = pinUp(); await typePin('1357'); return 'pin=' + up; }, r => r.s === 1 && r.x === 'pin=true' && r.t === '做完');
  add('第五版', '两次读先后对调（比按早送出的读最后才回）', async F => { F.hold = true; Dd().dispatchEvent(new Event('visibilitychange')); await S(200); const r0 = last(); /* 按之前送出的读：还没记 */ press('做完'); await S(200); const i = last(); F.go(i, 'cut'); await S(600); const r1 = last(); F.hold = false; if (r1 > i) { F.go(r1); await S(1000); } const after1 = tag(); F.go(r0); await S(1500); return 'reads=' + (r1 > i ? 2 : 1) + ' 后读先回=' + after1; }, r => r.s === 1 && /后读先回=做完/.test(r.x) && r.t === '做完' && /A:做完/.test(r.d));
  add('第五版', '重新进去比旧核对先回（小V①）', async F => { F.hold = true; press('做完'); await S(150); F.go(last(), 'cut'); await until(() => F.q.length > 1, 3000); const r1 = last(); F.right = '1357'; card('学生乙').querySelector('[data-a="没做"]').click(); await S(150); F.go(last()); await until(pinUp, 6000); const up = pinUp(); Dd().getElementById('pin').value = '1357'; Dd().getElementById('pinBox').requestSubmit(); await until(() => F.q.length > r1 + 2, 3000); F.hold = false; F.go(last()); await until(inn, 6000); await S(600); const after = tag(); const x = F.q[r1]; x.res = JSON.parse(JSON.stringify(x.res)); if (x.res.ok) { const st = x.res.result.state[T] || {}; if (st['S5-fake|学生甲']) st['S5-fake|学生甲'].papers = {}; } F.go(r1); await S(1500); return 'pin=' + up + ' 进去后=' + after; }, r => r.s === 2 && /pin=true 进去后=做完/.test(r.x) && r.t === '做完' && /A:做完/.test(r.d));
  add('第五版', '旧核对比重新进去先回', async F => { F.hold = true; press('做完'); await S(150); F.go(last(), 'cut'); await until(() => F.q.length > 1, 3000); const r1 = last(); F.right = '1357'; card('学生乙').querySelector('[data-a="没做"]').click(); await S(150); F.go(last()); await until(pinUp, 6000); F.go(r1); await S(1500); const still = pinUp(); Dd().getElementById('pin').value = '1357'; Dd().getElementById('pinBox').requestSubmit(); await until(() => F.q.length > r1 + 2, 3000); F.hold = false; F.go(last()); await until(inn, 6000); await S(800); return '旧读回来后还在打密码=' + still; }, r => r.s === 2 && /=true/.test(r.x) && r.t === '做完' && /A:做完/.test(r.d));
  add('第五版', '重新打密码先打错', async F => { F.right = '1357'; press('做完'); await S(3200); await typePin('1111'); const said = Dd().getElementById('pinSay').textContent; await typePin('1357'); return said; }, r => r.s === 1 && /不对/.test(r.x) && inn());
  add('第五版', '真的没网→网络好了再核对', async F => { F.net = 'off'; press('做完'); await S(3500); const mid = cardText(); F.net = 'ok'; const b = btn('再核对', card('学生甲')) || btn('再核对'); b && b.click(); await S(2500); return /还没确认/.test(mid) ? '中间=还没确认' : '中间=' + mid.slice(0, 40); }, r => r.s === 1 && r.x === '中间=还没确认' && /还没记/.test(r.t));
  // ── 撤回那批
  add('撤回', '平常撤回', async F => { press('做完'); await S(2200); const u = btn('撤回'); u && u.click(); await S(2500); return 'u=' + !!u; }, r => r.s === 2 && r.x === 'u=true' && /还没记/.test(r.t) && /A:—/.test(r.d));
  add('撤回', '另一部手机改过才撤回', async F => { press('做完'); await S(2200); other('做到', 2); const u = btn('撤回'); u && u.click(); await S(5500); return 'u=' + !!u; }, r => /撤回没做到/.test(r.m) && /A:第2面/.test(r.d));
  add('撤回', '再记一份后撤回', async F => { press('做完'); await S(2200); press('再记'); await S(300); const x = [...Dd().querySelectorAll('.ov [data-paper]')].find(e => e.getAttribute('data-paper') === B); x && x.click(); await S(300); card('学生甲').querySelector('[data-a="第几面"]').click(); await S(300); Dd().querySelector('.ov [data-face="2"]').click(); await until(() => card('学生甲').querySelector('[data-a="撤回"]'), 5000); const u = card('学生甲').querySelector('[data-a="撤回"]'); u && u.click(); await S(3000); const mid = ''; await S(3000); return 'u=' + !!u; }, r => r.x === 'u=true' && /A:做完 B:—/.test(r.d));
  // ── 迟到、旧画面、写了才出错
  add('迟到', '迟到的做完不盖掉后按的没做', async F => { F.hold = true; F.defer = true; press('做完'); await S(150); const i = last(); F.defer = false; F.hold = false; F.go(i, 'abort'); await until(() => /没存|没保存到|还没收到确认/.test(mg() + cardText()) && !/保存中|核对/.test(tag()), 12000); press('没做'); await until(() => tag() === '没做', 6000); const took = F.apply(i); await S(300); return 'held=' + (i >= 0) + ' 迟到写进去=' + took; }, r => /held=true/.test(r.x) && /A:没做/.test(r.d));
  add('旧画面', '旧画面按的没存，讲清楚，再按一次存到', async F => { other('做到', 2); press('做完'); await until(() => /没存/.test(mg()) && !/核对/.test(tag()), 9000); const m1 = mg(); press('做完'); await S(2500); return m1; }, r => /没存/.test(r.x) && !/现在记的是「|再按一次/.test(r.x) && /A:做完/.test(r.d));
  add('写了才出错', '写了才出错→核对中→读回做完', async F => { F.after = true; press('做完'); await S(150); F.after = false; await S(3500); }, r => r.s === 1 && r.t === '做完');
  // ── 名单
  add('名单', '拿掉学生乙', async F => { await whoBtn('学生乙'); await S(2500); }, r => r.s === 1 && !/学生乙/.test(r.d.split('名单:')[1]));
  add('名单', '名单断线·已存', async F => { F.hold = true; await whoBtn('学生乙'); await S(150); F.hold = false; F.go(last(), 'cut'); await S(3500); }, r => r.s === 1 && /不在这一班|名单/.test(r.m + Dd().body.textContent) && !/学生乙/.test(r.d.split('名单:')[1]));
  add('名单', '名单断线·没存', async F => { F.hold = true; F.net = 'off'; await whoBtn('学生乙'); await S(150); F.net = 'ok'; F.hold = false; F.go(last()); await S(3500); }, r => r.s === 1 && /学生乙/.test(r.d.split('名单:')[1]));
  add('名单', '旧画面改名单不收', async F => { otherWho('学生丙', true); await whoBtn('学生乙'); await S(5500); }, r => /学生乙/.test(r.d.split('名单:')[1]) && /学生乙/.test(r.m));
  add('名单', '已经被拿掉的学生，按一下（第九轮）', async F => { otherWho('学生甲', false); press('做完'); await S(5000); return mg(); }, r => r.s === 1 && /不在这一班/.test(r.x) && !/学生甲/.test(r.d.split('名单:')[1]) && r.t === '（卡不见了）');
  // ── 几个学生同时按（小V 30-Dec 第十一轮：一个被拒、一个存到，被拒那个的提示不能被成功那个清掉）
  const pressOf = (n, a) => card(n).querySelector('[data-a="' + a + '"]').click();
  const many = async (F, order) => { other('做到', 2, A, '学生乙'); /* 另一部手机先改了乙，这部还没收到 */ F.hold = true; const q = {}; for (const n of ['学生甲', '学生乙', '学生丙'].slice(0, order.length)) { pressOf(n, '做完'); await until(() => F.q.length > Object.keys(q).length, 2000); q[n] = last(); }
    F.hold = false; for (const n of order) { F.go(q[n]); await S(1200); } await until(() => !/保存中|核对/.test(tag('学生甲') + tag('学生乙') + (card('学生丙') ? tag('学生丙') : '')), 9000); await S(600); return mg(); };
  add('同时按', '两个一起·被拒的先回', async F => many(F, ['学生乙', '学生甲']), r => r.s === 2 && /学生乙：.*没存/.test(r.x) && r.t === '做完');
  add('同时按', '两个一起·成功的先回', async F => many(F, ['学生甲', '学生乙']), r => r.s === 2 && /学生乙：.*没存/.test(r.x) && r.t === '做完');
  add('同时按', '三个一起（乙被拒，甲丙存到）', async F => { const m = await many(F, ['学生甲', '学生乙', '学生丙']); return m + ' ‖ 丙=' + tag('学生丙'); }, r => r.s === 3 && /学生乙：.*没存/.test(r.x) && r.t === '做完' && /丙=做完/.test(r.x));
  add('同时按', '两个都被拒，两行都留着', async F => { other('没来', 0, '', '学生甲'); const m = await many(F, ['学生甲', '学生乙']); return m; }, r => r.s === 2 && /学生甲：/.test(r.x) && /学生乙：/.test(r.x));
  add('同时按', '被拒的那个再按就存到，只清自己那一行', async F => { other('没来', 0, '', '学生甲'); await many(F, ['学生甲', '学生乙']); await until(() => /学生甲：/.test(mg()), 3000); pressOf('学生甲', '做完'); await until(() => tag() === '做完', 6000); await S(400); return mg(); }, r => /学生乙：/.test(r.x) && !/学生甲：/.test(r.x) && r.t === '做完');
  // ── 换日子（小V 30-Dec 第十二轮：学生的提示写日期，只显示画面上那一天的）
  const goDay = async (dir, want) => { Dd().getElementById(dir).click(); await until(() => Dd().getElementById('day').textContent.includes(want), 3000); await S(300); };
  const refusedOn = async (F, names) => { for (const n of names) other('做到', 2, A, n); for (const n of names) pressOf(n, '做完'); await until(() => names.every(n => new RegExp(n + '：').test(mg())), 9000); return mg(); };
  add('换日子', '一个提示：写日期，换到 29/12 不显示，换回来再出现', async F => { const m0 = await refusedOn(F, ['学生甲']); await goDay('prev', '29/12'); const m1 = mg(); await goDay('next', '30/12'); const m2 = mg(); return [m0, m1, m2].join(' ¦ '); }, r => { const [m0, m1, m2] = r.x.split(' ¦ '); return /^30\/12 学生甲：/.test(m0) && !/学生甲：/.test(m1) && /30\/12 还有 1 个提示/.test(m1) && /30\/12 学生甲：/.test(m2) && !/还有/.test(m2); });
  add('换日子', '几个提示：换日子只剩一行计数', async F => { await refusedOn(F, ['学生甲', '学生乙']); await goDay('prev', '29/12'); return mg(); }, r => /30\/12 还有 2 个提示/.test(r.x) && !/学生甲：|学生乙：/.test(r.x));
  add('换日子', '换到 29/12 再按：存在 29/12，不动 30/12', async F => { await refusedOn(F, ['学生甲']); await goDay('prev', '29/12'); pressOf('学生甲', '做完'); await until(() => tag() === '做完', 6000); await S(400); const d29 = await driveDay('2026-12-29'); return mg() + ' ¦ 29=' + d29; }, r => /29=A:做完/.test(r.x) && /A:第2面/.test(r.d) && /30\/12 还有 1 个提示/.test(r.x) && !/30\/12 学生甲：/.test(r.x));
  add('换日子', '换了以后才回来的回音：提示归 30/12，不出现在 29/12', async F => { other('做到', 2, A, '学生甲'); F.hold = true; pressOf('学生甲', '做完'); await until(() => F.q.length, 2000); const i = last(); await goDay('prev', '29/12'); F.hold = false; F.go(i); await until(() => /还有 1 个提示/.test(mg()), 9000); const m1 = mg(); await goDay('next', '30/12'); await until(() => /30\/12 学生甲：/.test(mg()), 4000); return m1 + ' ¦ ' + mg(); }, r => { const [m1, m2] = r.x.split(' ¦ '); return /30\/12 还有 1 个提示/.test(m1) && !/学生甲：/.test(m1) && /30\/12 学生甲：.*没存/.test(m2) && /A:第2面/.test(r.d); });
  add('换日子', '回到 30/12 再按那一张卡：只清那一行', async F => { await refusedOn(F, ['学生甲', '学生乙']); await goDay('prev', '29/12'); await goDay('next', '30/12'); pressOf('学生甲', '做完'); await until(() => tag() === '做完', 6000); await S(400); return mg(); }, r => !/学生甲：/.test(r.x) && /30\/12 学生乙：/.test(r.x));
  // ── 提示（小V 30-Dec 第十三轮：提示只讲刚才那一下，不讲现在、不叫再按；按一条只收那一条；重新打密码后还在）
  const noteEl = n => [...Dd().querySelectorAll('[data-n]')].find(e => (e.getAttribute('data-full') || e.textContent).includes(n + '：')) || null;
  add('提示', '旧提示不讲现在的值、不叫再按（另一部改了第 3 面、这部读回以后再看）', async F => { await refusedOn(F, ['学生甲']); other('做到', 3, A, '学生甲'); pressOf('学生乙', '做完'); await until(() => tag() === '第 3 面', 6000); await S(400); return mg() + ' ¦ 卡=' + tag(); }, r => /30\/12 学生甲：刚才按的.*「做完」没存，记录有变动/.test(r.x) && /卡=第 3 面/.test(r.x) && !/现在|再按一次|第 2 面|第 3 面/.test(r.x.split(' ¦ ')[0]));
  add('提示', '按一条只收那一条（同一天两条）', async F => { await refusedOn(F, ['学生甲', '学生乙']); noteEl('学生甲').click(); await S(300); return mg(); }, r => !/学生甲：/.test(r.x) && /学生乙：/.test(r.x));
  add('提示', '按一条只收那一条（别的日子的留着）', async F => { await refusedOn(F, ['学生甲']); await goDay('prev', '29/12'); Fw().FAKE.other('press', { date: '2026-12-29', cls: 'S5-fake', name: '学生甲', status: '做到', face: 2, paper_id: A, paper: 'x', faces: 3, req: 'other-' + Math.random().toString(36).slice(2, 10) }); pressOf('学生甲', '做完'); await until(() => /29\/12 学生甲：/.test(mg()), 9000); const m1 = mg(); noteEl('学生甲').click(); await S(300); const m2 = mg(); await goDay('next', '30/12'); return [m1, m2, mg()].join(' ¦ '); }, r => { const [m1, m2, m3] = r.x.split(' ¦ '); return /29\/12 学生甲：/.test(m1) && /30\/12 还有 1 个提示/.test(m1) && !/29\/12 学生甲：/.test(m2) && /30\/12 还有 1 个提示/.test(m2) && /30\/12 学生甲：/.test(m3); });
  add('提示', '重新打密码后还在（打密码时不显示）', async F => { await refusedOn(F, ['学生甲']); F.right = '1357'; pressOf('学生乙', '做完'); await until(pinUp, 8000); const locked = mg(); await typePin('1357'); await until(inn, 6000); await S(500); return locked + ' ¦ ' + mg(); }, r => { const [a, b] = r.x.split(' ¦ '); return !/学生甲：/.test(a) && /30\/12 学生甲：.*没存/.test(b); });
  // ── 没回音 ≠ 没存（小V 30-Dec 第十四轮）
  const lostThenLate = async (F, land) => { F.hold = true; F.defer = true; pressOf('学生甲', '做完'); await until(() => F.q.length, 2000); const i = last(); F.defer = false; F.hold = false; F.go(i, 'abort'); await until(() => /学生甲：/.test(mg()) && !/核对|保存中/.test(tag()), 12000); const m1 = mg(); if (land) F.apply(i); pressOf('学生乙', '做完'); await until(() => tag('学生乙') === '做完', 6000); await S(500); return m1 + ' ¦ ' + mg() + ' ¦ 卡=' + tag(); };
  add('没回音', '断线后其实迟写进去了，老师没再按：提示自己收起', async F => lostThenLate(F, true), r => { const [m1, m2] = r.x.split(' ¦ '); return /还没收到确认/.test(m1) && !/没存/.test(m1) && !/学生甲：/.test(m2) && /卡=做完/.test(r.x) && /A:做完/.test(r.d) && r.s === 2; });
  add('没回音', '断线后真的没写进去：提示留着「还没收到确认」', async F => lostThenLate(F, false), r => { const [m1, m2] = r.x.split(' ¦ '); return /还没收到确认/.test(m1) && /学生甲：.*还没收到确认/.test(m2) && /A:—/.test(r.d); });
  add('没回音', '服务器明讲不收：才说「没存」', async F => { const m = await refusedOn(F, ['学生甲']); return m; }, r => /学生甲：.*没存，记录有变动/.test(r.x) && !/还没收到确认/.test(r.x));
  add('没回音', '名单：断线后迟写进去，提示自己收起', async F => { F.hold = true; F.defer = true; await whoBtn('学生丙'); await until(() => F.q.length, 2000); const i = last(); F.defer = false; F.hold = false; F.go(i, 'abort'); await until(() => /学生丙：/.test(mg()), 12000); const m1 = mg(); F.apply(i); pressOf('学生乙', '做完'); await until(() => tag('学生乙') === '做完', 6000); await S(500); return m1 + ' ¦ ' + mg(); }, r => { const [m1, m2] = r.x.split(' ¦ '); return /还没收到确认/.test(m1) && !/学生丙：/.test(m2) && !/学生丙/.test(r.d.split('名单:')[1]); });
  // ── 第十五轮（小V）：分清是谁存的、明讲不收不看结果、不讲先后
  add('谁存的', '另一部记了一样的结果、这一下其实没存到：不能讲已存，讲「结果一样，还没收到确认」', async F => { F.hold = true; F.defer = true; pressOf('学生甲', '做完'); await until(() => F.q.length, 2000); const i = last(); F.defer = false; F.hold = false; other('做完', 0, A, '学生甲'); F.go(i, 'abort'); await until(() => /学生甲：/.test(mg()) && !/核对|保存中/.test(tag()), 12000); return mg(); }, r => /学生甲：.*结果一样.*还没收到确认/.test(r.x) && !/已经存到/.test(r.x));
  add('谁存的', '服务器明讲不收、结果刚好一样：讲「没存」，不讲「已经存到」', async F => { other('做完', 0, A, '学生甲'); F.hold = true; pressOf('学生甲', '做完'); await until(() => F.q.length, 2000); const i = last(); await goDay('prev', '29/12'); F.hold = false; F.go(i); await until(() => /30\/12 还有 1 个提示/.test(mg()), 9000); await goDay('next', '30/12'); await S(400); return mg(); }, r => /30\/12 学生甲：.*「做完」没存，记录有变动/.test(r.x) && !/已经存到/.test(r.x));
  add('谁存的', '拒绝的回音迟到、中间另一部又改：提示不讲哪一面、不讲先后', async F => { other('做到', 2, A, '学生甲'); F.hold = true; pressOf('学生甲', '做完'); await until(() => F.q.length, 2000); const i = last(); other('做到', 3, A, '学生甲'); F.hold = false; F.go(i); await until(() => /学生甲：/.test(mg()), 9000); await S(400); return mg(); }, r => /学生甲：.*没存，记录有变动/.test(r.x) && !/第 2 面|第 3 面|在那之前/.test(r.x));
  // ── 第十六轮（小V）：分几笔送的撤回。学生甲有 A 卷第 2 面、B 卷第 3 面，误按「没来」再撤回 = 两笔（先 A 后 B）
  const twoPapers = async () => { other('做到', 2, A, '学生甲'); other('做到', 3, B, '学生甲'); await boot(PG, 'ok', Fw().FAKE.saved, true); await until(inn, 9000); await until(() => /第 3 面/.test(tag()), 8000); await S(1200); press('没来'); await until(() => /没来/.test(tag()) && card('学生甲').querySelector('[data-a="撤回"]'), 8000); await S(300); return Fw().FAKE; };   // 先放好两份卷再打开页面（不跟读回撞）；回新的假服务器
  const undoBtn = async () => { await until(() => card('学生甲') && card('学生甲').querySelector('[data-a="撤回"]'), 6000); const u = card('学生甲') && card('学生甲').querySelector('[data-a="撤回"]'); if (!u) throw new Error('找不到撤回键：卡=' + tag() + ' 提示=' + mg().slice(0, 120) + ' 送出=' + Fw().FAKE.sent.slice(-4).join(',') + ' hold=' + Fw().FAKE.hold + ' q=' + Fw().FAKE.q.length); return u; };
  const undoFirstLost = async F => { const u = await undoBtn(); F.hold = true; F.defer = true; u.click(); await until(() => F.q.length, 3000); const i = F.q.findIndex(x => x.fn === 'press'); F.hold = false; F.defer = false; F.q.forEach((x, k) => { if (k !== i && !x.done) F.go(k); }); F.go(i, 'abort'); /* 只扣住撤回那一笔；同时被扣住的读回照常回 */ const z = await until(() => /已恢复 0\/2/.test(cardText()), 20000); return { i, z }; };
  const shown = () => { try { Object.defineProperty(Dd(), 'hidden', { configurable: true, get: () => false }); Object.defineProperty(Dd(), 'visibilityState', { configurable: true, get: () => 'visible' }); } catch (e) {} };   /* 这个分页在背景时 document.hidden 是真的，切回前台的读回就不会跑；考题当它是前台 */
  const reread = async (re) => { shown(); Dd().dispatchEvent(new Event('visibilitychange')); if (await until(() => re.test(cardText()), 9000)) return true; Dd().dispatchEvent(new Event('visibilitychange')); return until(() => re.test(cardText()), 12000); };
  const goOn = async () => { const b = card('学生甲') && card('学生甲').querySelector('[data-a="再存"]'); if (!b) return false; b.click(); await until(() => !card('学生甲').querySelector('[data-a="再存"]') && !/保存中/.test(tag()), 9000); await S(800); return true; };
  const reopen = async () => { await boot(PG, 'ok', Fw().FAKE.saved, true); await until(inn, 9000); await S(1500); };
  add('分几笔', '第一笔断线后才存到：不忘 B，显示已恢复 1/2，按再存一次送完', async F => { F = await twoPapers(); const { i, z } = await undoFirstLost(F); F.apply(i); const y = await reread(/已恢复 1\/2/); const mid = cardText(), s1 = sent('press'); const b = await goOn(); return 'z=' + z + ' y=' + y + ' 按前送出=' + s1 + ' b=' + b + ' 卡=' + /已恢复 1\/2/.test(mid); }, r => /z=true y=true 按前送出=2 b=true 卡=true/.test(r.x) && r.s === 3 && /A:第2面 B:第3面/.test(r.d) && !/已恢复|还没做完/.test(r.m));
  add('分几笔', '续存前另一部改了 A：不盖掉，讲只做了一部分', async F => { F = await twoPapers(); const { i, z } = await undoFirstLost(F); F.apply(i); const y = await reread(/已恢复 1\/2/); other('做到', 1, A, '学生甲'); const b = await goOn(); await until(() => /只做了一部分/.test(mg()), 9000); return 'z=' + z + ' y=' + y + ' b=' + b; }, r => /z=true y=true b=true/.test(r.x) && /撤回只做了一部分（已恢复 1\/2），记录有变动/.test(r.m) && /A:第1面 B:—/.test(r.d));
  add('分几笔', '还差一笔时关掉页面再打开：记得还差 B', async F => { F = await twoPapers(); const { i, z } = await undoFirstLost(F); F.apply(i); await reopen(); const y = await until(() => /已恢复 1\/2/.test(cardText()), 9000); const b = await goOn(); return 'z=' + z + ' y=' + y + ' b=' + b; }, r => /z=true y=true b=true/.test(r.x) && /A:第2面 B:第3面/.test(r.d) && !/已恢复|还没做完/.test(r.m));
  add('分几笔', '第一笔存到、第二笔还没送出就关掉页面：再打开记得还差 B', async F => { F = await twoPapers(); const u = await undoBtn(); F.hold = true; u.click(); await until(() => F.q.length, 3000); F.net = 'off'; F.go(last()); await until(() => F.q.length > 1, 4000); const none = !F.q[1].res; await reopen(); const y = await until(() => /已恢复 1\/2/.test(cardText()), 9000); const b = await goOn(); return 'y=' + y + ' b=' + b + ' 第二笔没到=' + none; }, r => /y=true b=true 第二笔没到=true/.test(r.x) && /A:第2面 B:第3面/.test(r.d) && !/已恢复|还没做完/.test(r.m));
  add('分几笔', '还差一笔时换去 29/12 再回来：还在，送得完', async F => { F = await twoPapers(); const { i, z } = await undoFirstLost(F); F.apply(i); const y = await reread(/已恢复 1\/2/); await goDay('prev', '29/12'); const away = mg(); await goDay('next', '30/12'); await S(400); const back = /已恢复 1\/2/.test(cardText()); const b = await goOn(); return 'z=' + z + ' y=' + y + ' 离开=' + /30\/12 还有 1 个提示/.test(away) + ' 回来=' + back + ' b=' + b; }, r => /z=true y=true 离开=true 回来=true b=true/.test(r.x) && /A:第2面 B:第3面/.test(r.d));
  add('分几笔', '还差一笔时密码换了、重打密码：还在，送得完', async F => { F = await twoPapers(); const { i, z } = await undoFirstLost(F); F.apply(i); const y = await reread(/已恢复 1\/2/); F.right = '1357'; shown(); Dd().dispatchEvent(new Event('visibilitychange')); await until(pinUp, 9000); const up = pinUp(); await typePin('1357'); await until(inn, 9000); const back = await until(() => /已恢复 1\/2/.test(cardText()), 6000); const b = await goOn(); return 'z=' + z + ' y=' + y + ' 锁=' + up + ' 回来=' + back + ' b=' + b; }, r => /z=true y=true 锁=true 回来=true b=true/.test(r.x) && /A:第2面 B:第3面/.test(r.d));
  // ── 密码
  add('密码', '一开始打错再打对', async F => { await boot(PG, 'ok', null); await until(pinUp, 6000); Fw().FAKE.vcheck = VC; await typePin('1111'); const said = Dd().getElementById('pinSay').textContent; await typePin('2468'); return said; }, r => /不对/.test(r.x) && inn());
  add('密码', '没网第一次打开', async F => { await boot(PG, 'off', '2468'); await until(() => Dd().getElementById('retrySay').textContent, 8000); const t = Dd().getElementById('retrySay').textContent; Fw().FAKE.net = 'ok'; Dd().getElementById('retryGo').click(); await until(inn, 6000); return t; }, r => /没有网络/.test(r.x) && inn());
  add('密码', '手机存的旧密码', async F => { await boot(PG, 'ok', '1111'); await S(3000); const up = pinUp(); await typePin('2468'); return 'pin=' + up; }, r => r.x === 'pin=true' && inn());

  // ── 第八轮 49 格：开始按 × 中间变了（两步的动作：改动跟着「学生乙」那一下的回应在窗打开时传到手机；按一下的动作：改动只在服务器）
  const STARTS = ['第几面', '清掉', '换卷', '再记一份', '改名单', '换人后按', '换日期后再按'], CHANGES = ['没变', '同一份卷改了', '换成另一份卷', '学生没来', '名单改了', '过了半夜', '密码换了'];
  const change = (F, ch, date, who) => { const o = (st, f, pid) => Fw().FAKE.other('press', { date, cls: 'S5-fake', name: '学生甲', status: st, face: f || 0, paper_id: st === '没来' ? '' : (pid || A), paper: 'x', faces: 3, req: 'other-' + Math.random().toString(36).slice(2, 10) });
    if (ch === '同一份卷改了') o('做到', 2); if (ch === '换成另一份卷') o('做到', 5, B); if (ch === '学生没来') o('没来'); if (ch === '名单改了') otherWho(who || '学生甲', false);
    if (ch === '过了半夜') Fw().Date.prototype.toDateString = function () { return 'Fri Jan 01 2027'; }; if (ch === '密码换了') F.right = '1357'; };
  const driveOn = async (date) => { const r = await loadRaw(); const s = ((r.result.state[date] || {})['S5-fake|学生甲']) || { papers: {} }; const L = (r.result.people['S5-fake'] || []).join(','); return (s.absent ? '没来' : ['A', 'B'].map(x => { const p = s.papers[x === 'A' ? A : B]; return x + ':' + (p ? (p.status === '做到' ? '第' + p.face + '面' : p.status) : '—'); }).join(' ')) + ' 名单:' + L; };
  async function cell(st, ch) {
    window.NOME = st === '换人后按'; let F = await start(); let d = Dd(); const date = st === '换日期后再按' ? '2026-12-29' : T;
    if (st === '清掉' || st === '再记一份') { let okp = false; for (let k = 0; k < 3 && !okp; k++) { if (k) { F = await start(); d = Dd(); } press('做完'); okp = await until(() => /做完/.test(tag()) && card('学生甲').querySelector('[data-a="清掉"]'), 5000); }   /* 用网页自己按做完（分页在背后时，切回页面那一下不会读） */ if (!okp) throw '准备做完没成功：' + tag(); }
    if (st === '换日期后再按') { d.getElementById('prev').click(); await until(() => /29\/12/.test(d.getElementById('day').textContent), 3000); }
    const before = await driveOn(date), p0 = sent('press'), w0 = sent('who'); let x = '', p1 = 0;
    if (st === '换人后按' || st === '换日期后再按') {   // 按一下：改动只到服务器，画面还没收到
      if (st === '换人后按') { press('做完'); await until(() => d.querySelector('.ov [data-me]'), 3000); change(F, ch, date); await S(100); const m = d.querySelector('.ov [data-me="Jr"]'); m && m.click(); }
      else { change(F, ch, date); await S(100); press('做完'); }
    } else {
      const R = F.right; F.hold = true; card('学生乙').querySelector('[data-a="没做"]').click(); await until(() => F.q.length, 2000); const i2 = last(); let keep = null; p1 = 1;   /* 学生乙那一下不算 */
      if (st === '第几面') { press('第几面'); await until(() => d.querySelector('.ov [data-face]'), 3000); }
      if (st === '清掉') { const b = card('学生甲').querySelector('[data-a="清掉"]'); b.click(); keep = b; }
      if (st === '换卷' || st === '再记一份') { press(st === '换卷' ? '换卷' : '再记'); await until(() => d.querySelector('.ov [data-paper]'), 3000); }
      if (st === '改名单') { if (!d.querySelector('[data-who="学生乙"]')) d.querySelector('[data-who="open"]').click(); await until(() => d.querySelector('[data-who="学生乙"]'), 3000); keep = d.querySelector('[data-who="学生乙"]').cloneNode(true); }
      await S(150); change(F, ch, date, st === '改名单' ? '学生乙' : '学生甲');
      if (ch === '密码换了') F.q[i2].res = { ok: false, error: '密码不对。' };
      else if (ch !== '没变' && ch !== '过了半夜') { F.hold = false; const r = await loadRaw(); F.q[i2].res = JSON.parse(JSON.stringify(F.q[i2].res)); if (F.q[i2].res.ok) { const q = F.q[i2].res.result; q.state = r.result.state; q.people = r.result.people; q.pv = r.result.pv; q.n = r.result.n; } }
      F.hold = false; F.go(i2); await S(600);
      const ov = d.querySelector('.ov');
      if (st === '第几面') { const f = ov && ov.querySelector('[data-face="3"]'); f ? f.click() : (x = '窗已关'); }
      if (st === '清掉') { const c = card('学生甲'); const b = c && c.querySelector('[data-a="清掉"]'); b ? b.click() : (x = '没有清掉键可按'); }
      if (st === '换卷' || st === '再记一份') { const p = ov && ([...ov.querySelectorAll('[data-paper]')].find(e => e.getAttribute('data-paper') === B) || ov.querySelector('[data-paper]')); p ? p.click() : (x = '窗已关'); }
      if (st === '改名单') { if (inn()) { d.getElementById('list').appendChild(keep); keep.click(); keep.remove(); } else x = '打密码画面'; }
    }
    await until(() => !/保存中|核对/.test(tag()), 9000); await S(400);
    const after = await driveOn(date); window.NOME = false;
    return { st, ch, s: sent('press') - p0 + sent('who') - w0 - p1, t: tag(), m: mg(), before, after, x };
  }
  // 预期：没变 → 送出（选卷 = 只改画面，0）；有变 → 两步的不送且讲原因（或卡不见 / 回打密码），按一下的被服务器拒；Drive 永远留另一部手机改的
  function judge(c) { const { st, ch, s, t, m, before, after } = c; const one = st === '换人后按' || st === '换日期后再按', pick = st === '换卷' || st === '再记一份';
    if (ch === '没变') return pick ? s === 0 : s === 1 && !/没存|没有送出/.test(m);
    if (ch === '过了半夜') return s === 0 && /新的一天/.test(m);
    if (ch === '密码换了') return t === '打密码画面' && (one ? s === 1 : s === 0) && after.split(' 名单')[0] === before.split(' 名单')[0];
    if (st === '改名单') return ch === '名单改了' ? s === 0 && /名单刚刚改过/.test(m) : s === 1;
    const kept = ch === '同一份卷改了' ? /A:第2面/.test(after) : ch === '换成另一份卷' ? /B:第5面/.test(after) : ch === '学生没来' ? /没来/.test(after) : ch === '名单改了' ? !/学生甲/.test(after.split('名单:')[1]) : true;
    if (one) return s === 1 && kept && (ch === '名单改了' ? /不在这一班/.test(m) : /没存|现在记的是/.test(m));
    if (ch === '名单改了') return s === 0 && kept && (/名单刚刚改过/.test(m) || t === '（卡不见了）');
    return s === 0 && kept && /刚刚被改过|卷刚刚换了/.test(m) && !/现在是「|现在记的是「/.test(m); }
  async function table(onlyStart) { const out = window.REG.tbl = []; for (const st of STARTS) { if (onlyStart && !onlyStart.test(st)) continue; for (const ch of CHANGES) { let c; try { c = await cell(st, ch); c.ok = judge(c); } catch (e) { c = { st, ch, ok: false, err: String(e) }; } out.push(c); await S(800); } } window.REG.tdone = true; return out; }
  const tshow = () => window.REG.tbl.map(c => (c.ok ? 'ok  ' : 'FAIL') + ' ' + c.st + ' × ' + c.ch + (c.err ? ' ERR ' + c.err : ' ‖ 送出 ' + c.s + ' ‖ ' + c.t + ' ‖ ' + (c.m || '—').replace(/请看清楚再选一次。|请看清楚再按。/g, '').slice(0, 50) + ' ‖ ' + c.before + ' → ' + c.after + (c.x ? ' ‖ ' + c.x : ''))).join('\n');

  async function run(pg, vc, only) {
    PG = pg || 'late'; VC = vc === undefined ? PG !== 'old' && PG !== 'new' : vc; const out = window.REG.out = [];
    for (const k of C) { if (only && !only.test(k.group + k.name)) continue; let row;
      try { const F = await start(); const p0 = sent('press'), w0 = sent('who'); const x = await k.fn(F); const r = await done(F, p0, w0, x); row = { ...r, ok: !!k.want(r) }; }
      catch (e) { row = { ok: false, err: String(e) + ' @' + String((e.stack || '').split('\n')[1] || '').trim().slice(0, 80) }; }
      out.push({ g: k.group, n: k.name, ...row }); await S(800); }
    window.REG.done = true; return out;
  }
  const show = () => window.REG.out.map(r => (r.ok ? 'ok  ' : 'FAIL') + ' ' + r.g + ' · ' + r.n + (r.err ? ' ERR ' + r.err : ' ‖ 送出 ' + r.s + ' ‖ ' + r.t + ' ‖ ' + (r.m || '—').slice(0, 60) + ' ‖ ' + r.d + (r.x ? ' ‖ ' + String(r.x).slice(0, 50) : ''))).join('\n');
  window.REG = { run, show, table, tshow, out: [], cases: C, h: { Fw, Dd, S, card, mg, sent, last, drive, other, otherWho, typePin, press, start, tag } };
})();
