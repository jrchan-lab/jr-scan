

{
const $ = id => document.getElementById(id);
const OLD_DAYS = 3;        // a line with no news for this long is marked
const CHECK_HOURS = 36;    // the page itself not checked for this long: warn
const TZ = "Asia/Kuala_Lumpur";
const data = { items:null, day:null, rules:null, board:null, system:null, now:null, times:null };
let LIST = null, view = "day", greeted = false, WHO = "Jr";
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const dayNo = d => { const p = new Intl.DateTimeFormat("en-CA",{timeZone:TZ}).format(d); return Math.round(Date.parse(p+"T00:00:00Z")/864e5); };
const short = iso => new Intl.DateTimeFormat("en-GB",{timeZone:TZ,day:"numeric",month:"short"}).format(new Date(iso));
const clock = iso => new Intl.DateTimeFormat("en-US",{timeZone:TZ,hour:"numeric",minute:"2-digit"}).format(new Date(iso));
const ok = iso => typeof iso === "string" && !isNaN(Date.parse(iso));
const STUCK_HOURS = 2;
let openRow = null, listKey = "", moreOpen = null;
/* One item: a name on the left, by when on the right. Pressing lays the page out once, at its final size;
   what you then see moving is only pictures being slid and faded, so a phone never has to redraw while it moves. */
const DUR = 340, EASE = "cubic-bezier(.22,.9,.28,1)", MOVES = ".item,.gr,#rest>.head,#doing>.lab,#doing>.none";
const quiet = () => still.matches;
function item(id, cls, name, meta, mcls, fill){
  const n = el("div","item "+cls), b = el("button","head"), f = el("div","fold"), inn = el("div","in"); n.dataset.id = id; b.type = "button";
  b.append(el("span","n",name), el("span","m "+(mcls||""),meta)); inn.append(...fill); f.append(inn); if (cls==="first") { const u = el("i","sun"); u.append(el("i","cap"), el("i","haze")); n.append(u); } n.append(el("i","glass"), b, f);
  b.onclick = () => toggle(id); setOpen(n, openRow===id); return n;
}
function setOpen(n, is){ n.classList.toggle("open",is); n.querySelector(".head").setAttribute("aria-expanded",is); }
const alive = new Set(), play = (n,frames,o) => { const a = n.animate(frames,{duration:DUR,easing:EASE,fill:"backwards",...o}); alive.add(a); a.onfinish = a.oncancel = () => alive.delete(a); return a; };
function flip(change, fly){
  const seen = () => [...document.querySelectorAll(MOVES)].filter(n=>n.offsetParent), was = new Map(), glass = new Map(), gone = [], move = !quiet() && !calm;
  if (move) { seen().forEach(n=>was.set(n, n.getBoundingClientRect().top)); document.querySelectorAll(".item.open,.item.first").forEach(n=>glass.set(n, n.querySelector(".glass").getBoundingClientRect().height)); }
  const open = document.querySelector(".item.open"), old = open && move ? { n:open, g:open.querySelector(".glass"), w:open.offsetWidth, h:open.offsetHeight, c:open.querySelector(".in").cloneNode(true) } : null;
  [...alive].forEach(a=>a.cancel()); document.querySelectorAll(".ghost").forEach(n=>n.remove());
  change(); if (fly) lampTo(); if (!move) { const now = document.querySelector(".item.open .in"); if (now && !quiet()) play(now,[{opacity:0},{opacity:1}],{duration:200}); return; }
  const by = new Map(), H = innerHeight; seen().forEach(n=>{ if (was.has(n)) by.set(n, was.get(n)-n.getBoundingClientRect().top); });
  const box = new Map(seen().map(n=>[n,n.getBoundingClientRect()]));
  by.forEach((d,n)=>{ const up = n.parentElement.closest(MOVES), own = d-(up && by.get(up) || 0), r = box.get(n); if (Math.abs(own)<.5 || r.top>H+300 && r.top+d>H+300 || r.bottom<-300 && r.bottom+d<-300) return; play(n,[{transform:"translateY("+own.toFixed(1)+"px)"},{transform:"none"}]); });
  const now = document.querySelector(".item.open");
  if (now && now!==(old&&old.n)) { const g = now.querySelector(".glass"), r = g.getBoundingClientRect(), first = now.classList.contains("first");
    if (first) play(g,[{transform:"scaleY("+(glass.get(now)/r.height)+")"},{transform:"none"}]);
    else play(g,[{transform:"translateY(9px) scale("+(36/r.width)+","+(36/r.height)+")",opacity:0},{opacity:1,offset:.12},{transform:"none",opacity:1}],{delay:50});
    play(now.querySelector(".in"),[{opacity:0,transform:"translateY(-10px)"},{opacity:1,transform:"none"}],{delay:90,duration:260}); }
  else if (now && glass.has(now)) play(now.querySelector(".glass"),[{transform:"scaleY("+(glass.get(now)/now.querySelector(".glass").getBoundingClientRect().height)+")"},{transform:"none"}]);
  if (old && now!==old.n && old.n.isConnected) { const first = old.n.classList.contains("first"), t = el("div","ghost in"); t.append(...old.c.childNodes); t.style.top = old.n.querySelector(".head").offsetHeight+"px"; t.ariaHidden = "true"; old.n.append(t); play(t,[{opacity:1},{opacity:0}],{duration:110,easing:"linear",fill:"both"}).finished.then(()=>t.remove(),()=>t.remove());
    if (first) play(old.g,[{transform:"scaleY("+(old.h/old.n.offsetHeight)+")"},{transform:"none"}]);
    else { const g = el("i","glass ghost"); g.style.height = old.h+"px"; old.n.prepend(g); play(g,[{transform:"none",opacity:1},{opacity:1,offset:.5},{transform:"translateY(9px) scale("+(36/old.w)+","+(36/old.h)+")",opacity:0}],{duration:260,fill:"both"}).finished.then(()=>g.remove(),()=>g.remove()); } }
  meter();
}
function toggle(id){ flip(()=>{ openRow = openRow===id ? null : id; document.querySelectorAll(".item").forEach(n=>setOpen(n, n.dataset.id===openRow)); }, true); }
/* how many pictures a second this very phone managed during the last press; two slow ones in a row and the page keeps only the lamp and the fade */
let calm = false, slow = 0;
function meter(){ const t = []; const f = x => { t.push(x); if (x-t[0]<DUR+60) requestAnimationFrame(f); else { const n = t.length-1, ms = t[n]-t[0], worst = Math.max(...t.slice(1).map((v,i)=>v-t[i])), fps = Math.round(n*1000/ms);
  slow = fps<42 || worst>90 ? slow+1 : 0; if (slow>1) calm = true; dispatchEvent(new CustomEvent("measured",{detail:{fps,worst:Math.round(worst),calm}})); } }; requestAnimationFrame(f); }
const steps = x => { const a = [el("p",null,x.step||x.next||"还没有写。")];
  if (Array.isArray(x.stops) && x.stops.length && x.lane!=="jan") { const t = el("ol","track"); x.stops.forEach((v,i)=>{ const li = el("li", i<x.at?"past":i===x.at?"now":"", String(v)); if (i===x.at) li.setAttribute("aria-current","step"); t.append(li); }); a.push(t); } return a; };
const mark = x => byTime(x)==="过了时间" ? "look" : ok(x.due) ? "you" : "";
const task = (x, meta, cls, more="") => item(x.id, more, verb(x), meta, cls, steps(x));
function drawList(){
  if (!data.items) return;
  const m = new Map(), id = x => String(x.id||"").split("/").pop();
  data.items.forEach(x => m.set(id(x), {...x, id:id(x)}));
  (data.now||[]).forEach(x => { const k = id(x), i = m.get(k); if (i && x.state==="done") m.set("done-"+k, {...x, id:"done-"+k}); else m.set(k, {...i, ...x, id:k}); });
  const all = [...m.values()].map(x => { const h = ok(x.updated) ? (Date.now()-Date.parse(x.updated))/36e5 : Infinity, state = x.state || "wait";
    let on = state==="work" ? x.by||"大C" : x.on || x.who || x.by || (x.lane==="xv" ? "等小V" : x.lane==="jr" ? "等你" : "大C"); if (WHO!=="Jr") on = on.replace("你","Jr").replace("妈妈","你"); const kind = state==="work" ? (h>STUCK_HOURS ? "stuck" : "work") : (WHO==="Jr" ? /你|妈妈/ : /你/).test(on) ? "you" : /小V/.test(on) ? "xv" : "own";
    return {...x, h, state, on, kind}; });
  // `due` is a firm hour; `day` is a day without an hour, and comes after everything firm on that day
  const at = x => ok(x.due) ? Date.parse(x.due) : ok(x.day) ? Date.parse(x.day+"T23:00:00+08:00") : 9e15, order = (a,b) => at(a)-at(b) || (a.order||99)-(b.order||99);
  const work = all.filter(x=>x.state==="work").sort((a,b)=>a.h-b.h), next = all.filter(x=>x.state!=="work" && x.state!=="done").sort(order), you = next.filter(x=>x.kind==="you" && x.lane!=="jan");
  const near = you.filter(x=>x.due||x.day||x.soon), rest = you.filter(x=>!near.includes(x)), mine = next.filter(x=>!you.includes(x)), done = all.filter(x=>x.state==="done" && x.h<24*14).sort((a,b)=>a.h-b.h);
  LIST = {work, next, near, rest, mine, done, you};
  $("msg").hidden = true; const k = JSON.stringify([near.map(byTime), near, rest, work.map(x=>[x.title,x.step,x.kind,ago(x.updated)]), mine, done.length, data.day, data.rules]);
  if (k!==listKey) { listKey = k; if (moreOpen===null) moreOpen = matchMedia("(min-width:860px)").matches;
    const first = near.length && (ok(near[0].due)||ok(near[0].day)) ? near[0] : null;
    $("wait").replaceChildren(...near.map(x=>task(x, byTime(x)||"有空", mark(x), x===first ? "first" : "")));
    const r = $("rest"), b = el("button","more head"), f = el("div","fold"); b.type = "button"; b.append(el("span","n","另外 "+rest.length+" 件"), el("span","m","没有期限"));
    const quick = rest.filter(x=>x.quick), slowly = rest.filter(x=>!x.quick); if (quick.length && slowly.length) f.append(el("h3","gh gr","回一句就好"), ...quick.map(x=>task(x,"","")), el("h3","gh gr","要坐下来做"), ...slowly.map(x=>task(x,"",""))); else f.append(...rest.map(x=>task(x,"","")));
    const set = () => { r.classList.toggle("open",moreOpen); b.setAttribute("aria-expanded",moreOpen); }; set();
    b.onclick = () => flip(()=>{ moreOpen = !moreOpen; if (!moreOpen && rest.some(x=>x.id===openRow)) { openRow = null; r.querySelectorAll(".item").forEach(n=>setOpen(n,false)); } set(); }, true); r.hidden = !rest.length; r.replaceChildren(b,f);
    $("doing").replaceChildren(el("h2","lab","正在做"), ...(work.length ? work.map(x=>task(x, x.kind==="stuck" ? "太久没有写" : x.on+"，"+ago(x.updated), x.kind==="stuck" ? "look" : "")) : [el("p","none","现在没有。")]));
    drawDoors(); if (openRow && !document.querySelector(".item.open")) openRow = null; }
  drawTop();
}
setInterval(drawList, 60000);
/* A long list is cut by when. The time stands in a column of its own in front; only the nearest group is open. */
const groupOpen = new Map();
const line = (t, name, w, wc, cls) => { const n = el("li","r "+(cls||"")); n.append(el("span","t",t||""), el("span","n",name)); if (w) n.append(el("span","w "+(wc||""),w)); return n; };
function group(door, name, rows, open){
  const key = door+name, g = el("div","gr"), b = el("button","gh"), u = el("ul"); if (!groupOpen.has(key)) groupOpen.set(key,open); b.type = "button"; b.append(el("span",null,name), el("span","m",rows.length)); u.append(...rows); g.append(b,u);
  const set = () => { g.classList.toggle("open",groupOpen.get(key)); b.setAttribute("aria-expanded",groupOpen.get(key)); }; set();
  b.onclick = () => flip(()=>{ groupOpen.set(key,!groupOpen.get(key)); set(); }, true); return g;
}
const groups = (door, all) => all.filter(g=>g[1].length).map((g,i)=>group(door, g[0], g[1], i===0));
const away = x => { const at = ok(x.due) ? x.due : ok(x.day) ? x.day+"T12:00:00+08:00" : null; return at ? dayNo(new Date(at))-dayNo(new Date()) : null; };
function drawDoors(){
  const out = [], by = (a,b)=>(a.order||0)-(b.order||0), today = dayNo(new Date());
  if (LIST.mine.length) { const near = [], week = [], later = [], none = [];
    LIST.mine.forEach(x => { const d = away(x), who = /大C/.test(x.on) ? "" : x.on, w = byTime(x);
      const t = d===null ? "" : d<2 ? w : short(x.due||x.day)+(/前$/.test(w) ? " 前" : ""); (d===null ? (x.lane==="jan" ? later : none) : d<2 ? near : d<8 ? week : later).push(line(t, verb(x), who, /你/.test(who)?"you":"")); });
    out.push(item("door-接下来","door","接下来",LIST.mine.length+" 件","",groups("next",[["今天和明天",near],["七天内",week],[new Date()<new Date("2027-02-01T00:00:00+08:00") ? "一月" : "以后",later],["还没排日子",none]]))); }
  if (LIST.done.length) { const d = [[],[],[]]; LIST.done.forEach(x=>{ const n = today-dayNo(new Date(x.updated)); d[Math.min(2,Math.max(0,n))].push(line(n>1 ? short(x.updated) : clock(x.updated), x.title, "", "", "small")); });
    out.push(item("door-做完","door","做完",LIST.done.length+" 件","",groups("done",[["今天",d[0]],["昨天",d[1]],["更早",d[2]]]))); }
  if (data.day && data.day.length) { const word = { half:"一半", no:"还没有" }, u = el("ul"); data.day.slice().sort(by).forEach(x=>u.append(line(x.short||x.time, x.title, x.state==="ok" ? "做到了" : x.word||word[x.state], x.state==="no" ? "look" : "", x.state==="ok" ? "dim" : "")));
    const left = data.day.filter(x=>x.state!=="ok").length; out.push(item("door-一天怎样跑","door","一天怎样跑",left ? left+" 步还没做到" : "都做到了","",[u])); }
  if (data.rules && data.rules.length) { const w = el("div","rules"); data.rules.slice().sort(by).forEach(r=>{ const d = el("div"); d.append(el("h3","n",r.title), el("p",null,r.text)); if (typeof r.url==="string" && r.url.startsWith("https://")) { const a = el("a",null,r.link||"打开"); a.href = r.url; a.target = "_blank"; a.rel = "noopener"; d.append(a); } w.append(d); }); out.push(item("door-规矩","door","规矩",data.rules.length+" 条","",[w])); }
  $("system").replaceChildren(...out);
}
function drawCheck(){ const b = data.board; if (!b || !ok(b.checked)) return; const h = (Date.now()-Date.parse(b.checked))/36e5; $("warn").hidden = h < CHECK_HOURS; $("warn").textContent = "这一页 "+Math.max(1,Math.floor(h/24))+" 天没有人对过，先问大C。"; }
const drawDay = () => { listKey = ""; drawList(); }, drawRules = drawDay;


/* A state is only as good as its last real check: too old, or no time, and it reads 没查. */
const WORD = { ok:["✓","好"], watch:["!","要看"], bad:["✕","坏了"], none:["?","没查"] };
function live(x){
  const gap = ok(x.checked) ? (Date.now()-Date.parse(x.checked))/36e5 : Infinity;
  const old = !(gap > -0.2 && gap <= (Number(x.hours)||24));
  return { old, state: old || !WORD[x.state] ? "none" : x.state };
}


/* ---------- 一盏灯 ----------
   The line runs from 4 AM today for 40 hours; its height is the sun, not how busy it is.
   Moments come from `times` (fixed hours) and from every task with a `due`. */
const HOUR = 36e5, SPAN = 40, START_AT = 4, SUN = 13.25;
const still = matchMedia("(prefers-reduced-motion: reduce)");
const stage = $("stage"), cv = stage.querySelector("canvas"), cx = cv.getContext("2d"), [gA,gB] = $("app").querySelectorAll(".glow"), spark = $("spark");
const sky = $("sky"), read = $("read"), dial = $("dial"), grip = $("grip"), back = $("back");
let T0 = 0, STOPS = [], sel = "now", part = null, free = null, geo = null, D = 1;
let dimL, litL, L = {h:0,x:0,y:0,e:1}, drag = null, dust = [], run = 0, lastT = 0, intro = 1, key = "";

const elev = h => Math.cos((h+START_AT-SUN)/24*2*Math.PI);
/* ---- the shapes a day can take ----
   at(h): where an hour lies. inv(x,y): which hour lies under the finger. draw: the board, once. labels: the words, once a minute. */
let pat = "stops", base = null;
const hm = h => clock(T0+h*HOUR).replace(/ [AP]M/,""), ahead = h => dayNo(new Date(T0+h*HOUR))-dayNo(new Date());
/* the one that is counted down to is Jr's own: a class, or a job with a firm hour. The checks and the backups are only small marks. */
const nextStop = () => STOPS.find(s=>s.own && s.h>nowH()+1/120), left = h => { const m = Math.max(1,Math.round((h-nowH())*60)), H = Math.floor(m/60); return "还有 "+(H ? H+" 小时"+(m%60 ? " "+m%60+" 分" : "") : m+" 分钟"); };
const wide = () => innerWidth>=860;
const word = (text,x,y,cls,id,from) => { const n = el("span",cls,text); n.dataset.id = id||""; n.style.left = x.toFixed(1)+"px"; n.style.top = y.toFixed(1)+"px"; n.style.transform = "translate("+(from===0?0:from===1?-100:-50)+"%,-50%)"; sky.append(n); return n; };
function rub(g,f,len,a,col,wid){ g.fillStyle = col; let s = 7; const rnd = () => (s=(s*16807)%2147483647)/2147483647, n = len*3|0;
  for (let i=0;i<n;i++) { const [x,y,nx,ny] = f(i/n), thin = .55+.45*Math.sin(i*.013)*Math.sin(i*.0047+2); for (let k=0;k<4;k++) { const o = (rnd()+rnd()+rnd()-1.5)*wid; if (rnd()<.24) continue; g.globalAlpha = a*(.25+.75*rnd())*(.7+.3*thin); const z = .5+rnd()*.75; g.fillRect(x+nx*o+rnd()-.5,y+ny*o+rnd()-.5,z,z); } } g.globalAlpha = 1; }
const bead = (g,x,y,s,r=4.5) => { g.beginPath(); g.arc(x,y,r,0,7); g.fillStyle = "#0f1c17"; g.fill(); g.lineWidth = 1.5; g.strokeStyle = s.you ? "#f3d25a" : "#e2e6d8"; g.stroke(); if (s.done) { g.beginPath(); g.arc(x,y,r-2.3,0,7); g.fillStyle = "#f0efe6"; g.fill(); } };
const beads = g => STOPS.forEach(s=>bead(g, X(s.h), Y(s.h), s, s.id==="now"?5:4.5));
const clear = () => sky.querySelectorAll("span").forEach(n=>n.remove());
const P = {
 wave:{ at:h=>[geo.l+(geo.r-geo.l)*h/SPAN, geo.mid-elev(h)*geo.amp] },

 /* 车站: every moment is a stop, evenly spaced, with its name. Tomorrow lies one step lower. */
 stops:{ grab:true,
  keep(all){ const now = nowH(), m = all.filter(s=>s.id!=="now"), k = Math.max(0,Math.min(m.length-5, m.findIndex(s=>s.h>now)-1)), five = m.findIndex(s=>s.h>now)<0 ? m.slice(-5) : m.slice(k,k+5), mine = m.find(s=>s.own && s.h>now); if (mine && !five.includes(mine)) five[five.length-1] = mine; return all.filter(s=>s.id==="now"||five.includes(s)); },
  g(){ const m = STOPS.filter(s=>s.id!=="now"), W = wide(), y1 = geo.top+(W?70:64), y2 = y1+(W?62:50), pad = W?64:38, n = m.length, l = geo.sl, r = geo.sl+sky.clientWidth, step = n>1 ? (r-l-pad*2)/(n-1) : 0;
    const pts = m.map((s,i)=>({h:s.h, x:l+pad+i*step, y:ahead(s.h)>0?y2:y1, s})); return { pts, l:W?l:l-2, r:W?r:r+2, y1, y2, step }; },
  legs(){ const q = this.g(), p = q.pts, f = p[0], z = p[p.length-1]; return [{h:0,x:q.l,y:f?f.y:q.y1}, ...p, {h:SPAN,x:q.r,y:z?z.y:q.y1}]; },
  bend(a,b,x){ if (a.y===b.y) return a.y; const d = Math.abs(b.y-a.y), m = (a.x+b.x)/2, t = Math.max(0,Math.min(1,(x-(m-d/2))/d)); return a.y+(b.y-a.y)*t; },
  at(h){ const k = this.legs(); for (let i=1;i<k.length;i++) if (h<=k[i].h || i===k.length-1) { const a = k[i-1], b = k[i], t = Math.max(0,Math.min(1,(h-a.h)/((b.h-a.h)||1))), x = a.x+(b.x-a.x)*t; return [x,this.bend(a,b,x)]; } },
  inv(x){ const k = this.legs(); for (let i=1;i<k.length;i++) if (x<=k[i].x || i===k.length-1) { const a = k[i-1], b = k[i]; return a.h+(b.h-a.h)*Math.max(0,Math.min(1,(x-a.x)/(b.x-a.x))); } },
  draw(g){ const q = this.g(), k = this.legs(), y = x => { for (let i=1;i<k.length;i++) if (x<=k[i].x || i===k.length-1) return this.bend(k[i-1],k[i],x); }, now = this.at(nowH())[0], n = nextStop();
    const line = (x0,x1) => u => { const x = x0+(x1-x0)*u, s = y(x+1)-y(x-1), c = Math.hypot(2,s); return [x,y(x),-s/c,2/c]; };
    rub(g,line(now,q.r),(q.r-now)*1.15,.6,"#c3ccbc",1.7); rub(g,line(q.l,now),(now-q.l)*1.15,1,"#fbf6e2",2.6);
    q.pts.forEach(p=>{ if (n&&p.s===n) { g.beginPath(); g.arc(p.x,p.y,10,0,7); g.fillStyle = "rgba(255,247,214,.28)"; g.fill(); } if (p.s.own) bead(g,p.x,p.y,p.s,n&&p.s===n?7:6); else { g.beginPath(); g.arc(p.x,p.y,4,0,7); g.fillStyle = p.h<nowH() && !p.s.done ? "#0f1c17" : p.s.done ? "#e2e6d8" : "#0f1c17"; g.fill(); g.lineWidth = 1.2; g.strokeStyle = "#9fada0"; g.stroke(); } }); bead(g,...this.at(nowH()),{},5); },
  labels(){ clear(); const q = this.g(), ox = geo.sl, oy = geo.top, n = nextStop(), w = sky.clientWidth; let first = true;
    q.pts.forEach(p=>{ const low = p.y===q.y2 && ahead(p.h)>0, past = p.h<nowH(), c = past || !p.s.own ? "past" : p.s===n ? "next bold" : "later", far = (p.s===n ? 4 : 0), x = p.x-ox, y = p.y-oy, t = hm(p.h);
      const nm = cx.font = '14px "Noto Sans SC",sans-serif', half = cx.measureText(p.s.big).width/2, X0 = Math.max(half+8,Math.min(w-half-8,x));
      word(low && first ? "明天 "+t : t, X0, y+(low ? 23+far : -42-far), c, p.s.id); word(p.s.big, X0, y+(low ? 42+far : -23-far), c, p.s.id); if (low) first = false;
      if (p.s===n) low ? word(left(p.h), Math.min(w-10,x+cx.measureText(left(p.h)).width-10), y-24, "next", p.s.id, 1) : word(left(p.h), Math.max(cx.measureText(left(p.h)).width+10,x+10), y+24, "next", p.s.id, 1); }); } }
};

const X = h => P[pat].at(h)[0], Y = h => P[pat].at(h)[1];
const nowH = () => (Date.now()-T0)/HOUR, ymd = t => new Intl.DateTimeFormat("en-CA",{timeZone:TZ}).format(new Date(t));
const say1 = h => { const t = T0+h*HOUR, d = dayNo(new Date(t))-dayNo(new Date()), hr = (h+START_AT)%24, c = clock(t);
  const w = d<0 ? "昨天 " : (d===0?"今":"明")+(hr<6?"天凌晨 ":hr<12?"早 ":hr>=18.5?"晚 ":"天 "); return w+(w.endsWith("天 ") ? c : c.replace(/ [AP]M/,"")); };
const NUM = ["没有","一","两","三","四","五","六","七","八","九","十"], num = n => NUM[n] || n;

function moments(){
  const today = ymd(Date.now()-START_AT*HOUR); T0 = Date.parse(today+"T00:00:00+08:00")+START_AT*HOUR;
  const sys = new Map((data.system||[]).map(x=>[String(x.id).split("/").pop(), x])), m = new Map();
  (data.times||[]).forEach(t => { if (!/^\d\d:\d\d$/.test(t.at||"")) return;
    for (let i=0;i<3;i++) { const day = ymd(T0+i*24*HOUR-START_AT*HOUR+HOUR), at = Date.parse(day+"T"+t.at+":00+08:00"), h = (at-T0)/HOUR;
      if (h<0 || h>SPAN || (Array.isArray(t.dates) && !t.dates.includes(day)) || (t.from && day<t.from)) continue;
      const lines = t.note ? [t.note] : [], s = t.part && sys.get(t.part); let done = false;
      if (h > nowH()) {}
      else if (s) { const r = live(s), seen = Date.parse(s.checked), again = (data.times||[]).some(o=>{ if (o.part!==t.part) return false; let a = Date.parse(day+"T"+o.at+":00+08:00"); if (a<=at) a += 24*HOUR; return a<=seen; });
        done = !r.old && r.state==="ok" && seen>=at && !again; lines.push(seen>=at && !r.old ? (again ? "后来有跑过" : "有跑") : "过了时间，还没查到有没有跑。"); }
      else lines.push("时间过了。");
      m.set(at, {id:"t"+at, h, big:t.title, lines, done, label:t.label, own:!t.part}); } });
  (LIST ? LIST.next : []).forEach(x => { if (!ok(x.due)) return; const at = Date.parse(x.due), h = (at-T0)/HOUR; if (h<0 || h>SPAN) return;
    const s = m.get(at) || {id:"t"+at, h, big:verb(x).length>8?"有事要做好":verb(x), lines:[]}; if (!s.due) { s.due = []; m.set(at,s); } s.due.push(verb(x)); if (x.kind==="you") s.you = s.own = true; });
  m.forEach(s => { if (s.due) s.lines = ["先做好："+s.due.join("、"), ...s.lines.filter(l=>l!=="还没到。")]; });
  STOPS = [...m.values(), {id:"now", h:Math.min(SPAN-.5,nowH())}].sort((a,b)=>a.h-b.h);
  if (P[pat].keep) STOPS = P[pat].keep(STOPS);
  if (!STOPS.some(s=>s.id===sel)) sel = "now";
}
const stopOf = id => STOPS.find(s=>s.id===id);

/* ---- the words ---- */
const verb = x => x.do || x.title || "";
const byTime = x => ok(x.due) && Date.now()>Date.parse(x.due) ? "过了时间" : dayWords(x);
/* 星期一 2:30 PM 前 reads 明天 2:30 PM 前 the day before, and 今天 on the day */
const dayWords = x => { const t = x.dueText || x.when || "", at = ok(x.due) ? x.due : ok(x.day) ? x.day+"T12:00:00+08:00" : "", d = at ? dayNo(new Date(at))-dayNo(new Date()) : 9; return d===0||d===1 ? t.replace(/^(星期.|\d+ [A-Z][a-z]{2} ?)/, d ? "明天" : "今天") : t; };
const ago = iso => { if (!ok(iso)) return "没写几时"; const m = (Date.now()-Date.parse(iso))/6e4; return m<1 ? "刚刚" : m<60 ? Math.floor(m)+" 分钟前" : m<1440 ? Math.floor(m/60)+" 小时前" : short(iso); };
/* 早安 from 5 AM, 午安 from noon, 晚安 from 7 PM, when it gets dark here */
const hello = () => { const h = +new Intl.DateTimeFormat("en-GB",{timeZone:TZ,hour:"2-digit",hourCycle:"h23"}).format(new Date()); return (h>=5&&h<12 ? "早安" : h>=12&&h<19 ? "午安" : "晚安")+"，"+WHO; };
function brief(){
  const near = LIST.near, t = dayNo(new Date()), late = near.filter(x=>byTime(x)==="过了时间").length, on = d => near.filter(x=>ok(x.due) && byTime(x)!=="过了时间" && dayNo(new Date(x.due))===t+d).length;
  if (!near.length) return ["没有急的事。",""];
  const a = num(near.length)+"件等你，"; return late ? [a+num(late)+"件过了时间。","look"] : [a+(on(0) ? num(on(0))+"件今天要好。" : on(1) ? num(on(1))+"件明天要好。" : "都不赶。"),""];
}
function words(){
  const out = [], head = (t,big) => out.push(el("div","when",t), el("div","big"+(big.length>6?" long":""),big)), p = (t,c) => t && out.push(el("p",c,t));
  const rows = data.system.map(x=>({x,...live(x)})), bad = rows.filter(r=>r.state==="bad"), look = rows.filter(r=>r.state==="watch" && !(r.x.need && !r.old));
  if (part) { const {x,state,old} = rows.find(r=>r.x.id===part), need = x.need && !old && state!=="bad";
    head(ok(x.checked) ? short(x.checked)+" "+clock(x.checked)+" 查过" : "没查过", x.name); p(need ? x.need : old && x.state!=="none" ? "太久没查" : x.now, need ? "you" : state==="watch"||state==="bad" ? "look" : ""); if (!need) p(x.fix); p(x.stop && "停了："+x.stop); }
  else if (free!=null) { const n = STOPS.find(s=>s.h>free && s.id!=="now"); head(say1(free),"没有排事"); p(n ? "下一件："+n.big+"，"+(n.label||say1(n.h)) : ""); }
  else if (sel!=="now") { const s = stopOf(sel); head(s.label ? say1(s.h).split(" ")[0]+" "+s.label : say1(s.h), s.big); s.lines.forEach(t=>p(t)); }
  else if (view==="sys") { head("现在 "+clock(Date.now()), bad.length ? (bad.length===1 ? bad[0].x.name+"坏了" : num(bad.length)+"样坏了") : look.length ? num(look.length)+"样要看" : "没有坏的"); p("灯是上次查的，不是现在正在查。"); }
  else { head("现在 "+clock(Date.now()), hello()); out[1].classList.add("hello"); { const [a,b] = hello().split("，"); out[1].replaceChildren(a, el("i",null,"，"), b); } if (!greeted) out[1].classList.add("lit"); if (bad.length) p(bad.length===1 ? bad[0].x.name+"坏了。"+(bad[0].x.need||"") : num(bad.length)+"样坏了。","look"); p(...brief()); }
  const k = out.map(n=>n.outerHTML).join("").replace(" lit",""); if (k===key) return;
  if (sel==="now" && !part && free==null && view==="day") setTimeout(()=>{ greeted = true; },2600);
  const same = key && read.children.length===out.length && out.every((n,i)=>i===0 || n.outerHTML===read.children[i].outerHTML);
  key = k; if (same) { read.children[0].textContent = out[0].textContent; return; }
  read.replaceChildren(...out); read.classList.remove("fresh"); void read.offsetWidth; read.classList.add("fresh");
}

/* ---- the picture ---- */
function chalk(a,col,wid){
  const c = document.createElement("canvas"); c.width = cv.width; c.height = Math.ceil((geo.h+20)*D); const g = c.getContext("2d"); g.scale(D,D); g.translate(0,10-geo.top); g.fillStyle = col;
  let s = 7; const rnd = () => (s=(s*16807)%2147483647)/2147483647, n = (geo.r-geo.l)*3|0;
  for (let i=0;i<n;i++) { const h = SPAN*i/n, x = X(h), y = Y(h), thin = .55+.45*Math.sin(i*.013)*Math.sin(i*.0047+2);
    for (let k=0;k<4;k++) { const o = (rnd()+rnd()+rnd()-1.5)*wid; if (rnd()<.24) continue; g.globalAlpha = a*(.25+.75*rnd())*(.7+.3*thin); const z = .5+rnd()*.75; g.fillRect(x+rnd()-.5,y+o,z,z); } }
  return c;
}
/* a small time beside each ring; each one looks for a free spot so that none sits on another or on the line */
let labelKey = "";
function labels(){
  if (!geo) return; if (pat!=="wave") { base = null; P[pat].labels(); if (!run && !drag) paint(); return; } const k = shape+Math.round(X(nowH())/6)+STOPS.filter(s=>s.id!=="now").map(s=>s.id).join(); if (k===labelKey) return; labelKey = k;
  sky.querySelectorAll("span").forEach(n=>n.remove());
  const m = cx; m.font = '14px "Noto Sans SC",sans-serif'; const W = sky.clientWidth, taken = [], pad = 3;
  const hits = b => { if (b.x<6 || b.x+b.w>W-6 || b.y<0 || b.y+b.h>geo.h) return true;
    if (taken.some(t=>b.x<t.x+t.w+pad && t.x<b.x+b.w+pad && b.y<t.y+t.h+1 && t.y<b.y+b.h+1)) return true;
    for (let i=0;i<=16;i++) { const x = b.x-3+(b.w+6)*i/16, y = Y((x+geo.sl-geo.l)/(geo.r-geo.l)*SPAN)-geo.top; if (y>b.y-2 && y<b.y+b.h+2) return true; } return false; };
  STOPS.forEach(s=>{ const z = s.id==="now" ? 24 : 8; taken.push({x:X(s.h)-geo.sl-z,y:Y(s.h)-geo.top-z,w:z*2,h:z*2}); });
  const put = (text,x,y,far,id) => { const w = Math.ceil(m.measureText(text).width), h = 16;
    const spots = far.map(d=>[[x-w/2,y-h-d],[x-w/2,y+d],[x+d,y-h/2],[x-w-d,y-h/2],[x+d-4,y+d-6],[x-w-d+4,y+d-6],[x+d-4,y-h-d+6],[x-w-d+4,y-h-d+6]]).flat();
    const p = spots.map(([a,b])=>({x:a,y:b,w,h})).find(b=>!hits(b)); if (!p) return; taken.push(p);
    const n = el("span",null,text); n.dataset.id = id; n.style.left = p.x+"px"; n.style.top = p.y+"px"; sky.append(n); };
  STOPS.filter(s=>s.id!=="now").forEach(s=>put(clock(T0+s.h*HOUR).replace(/ [AP]M/,""), X(s.h)-geo.sl, Y(s.h)-geo.top, [11,16,22,30,40], s.id));
  put("明天", X(30.5)-geo.sl, geo.mid-geo.top+14, [0,8], "");
}
let shape = "";
function size(){
  const w = stage.clientWidth, h = stage.clientHeight, s = sky.getBoundingClientRect(), o = stage.getBoundingClientRect(), wide = innerWidth>=860;
  const k = [pat,w,h,Math.round(s.top-o.top),devicePixelRatio].join(); if (k===shape || !s.height) return; shape = k;
  D = Math.min(devicePixelRatio||1,2); cv.width = w*D; cv.height = h*D;
  geo = { l: wide ? s.left-o.left : 0, r: wide ? s.right-o.left : w, top:s.top-o.top, h:s.height, amp:s.height*.36, mid:s.top-o.top+s.height*.47, sl:s.left-o.left, ob:o };
  if (pat!=="wave") { labels(); if (!drag) jump(); return; }
  labelKey = ""; dimL = chalk(.62,"#c3ccbc",1.1); litL = chalk(.95,"#fbf6e2",1.5);
  labels();
  if (!drag) jump();
}
function goal(){
  const open = openRow && document.querySelector(".item.open"), o = stage.getBoundingClientRect();
  if (open) { const b = open.getBoundingClientRect(), g = open.querySelector(".head").getBoundingClientRect(), first = open.classList.contains("first"); return { x:b.left-o.left-(first ? 0 : innerWidth>=860 ? 20 : 14), y:g.top-o.top+g.height*(first ? .4 : .5), e:elev(nowH()), off:1 }; }
  if (part) { const b = $("parts").querySelector('[data-id="'+part+'"]').getBoundingClientRect(); return { x:b.left-o.left-15, y:b.top-o.top+b.height/2, e:elev(nowH()), off:1 }; }
  const h = drag ? drag.h : stopOf(sel).h; return { h, x:X(h), y:Y(h), e:elev(h) };
}
/* two layers: the board (line and rings, drawn only when they change) and the light (three ready-made pictures that are only moved) */
const spot = () => "translate3d("+L.x.toFixed(2)+"px,"+L.y.toFixed(2)+"px,0)"; let shade = -1;
function lit(){ const day = Math.max(0,Math.min(1,(L.e+.35)/.9)), soft = L.h==null ? .72 : .9; return [((.25+.75*day)*soft).toFixed(3), ((1-day)*soft).toFixed(3), day]; }
function place(){
  const [a,b,day] = lit(); spark.style.transform = gA.style.transform = gB.style.transform = spot(); gA.style.opacity = a; gB.style.opacity = b;
  if (Math.abs(day-shade)>.04) { shade = day; $("wait").style.setProperty("--day",day.toFixed(2)); }
  if (L.h!=null) grip.style.transform = "translate("+(L.x-geo.sl)+"px,"+(L.y-geo.top)+"px)";
}
function paint(){
  if (!geo) return;
  if (pat!=="wave") { if (!STOPS.length) return; if (!base) { base = document.createElement("canvas"); base.width = cv.width; base.height = cv.height; const g = base.getContext("2d"); g.scale(D,D); P[pat].draw(g); }
    cx.setTransform(1,0,0,1,0,0); cx.clearRect(0,0,cv.width,cv.height); cx.drawImage(base,0,0); cx.setTransform(D,0,0,D,0,0); specks(); return; }
  const upto = intro<1 ? SPAN*intro : SPAN, top = (geo.top-10)*D, clipTo = (img,h) => { cx.save(); cx.beginPath(); cx.rect(0,0,X(h)*D,cv.height); cx.clip(); cx.drawImage(img,0,top); cx.restore(); };
  cx.setTransform(1,0,0,1,0,0); cx.clearRect(0,0,cv.width,cv.height); clipTo(dimL,upto); clipTo(litL,Math.min(nowH(),upto));
  cx.setTransform(D,0,0,D,0,0);
  const g = cx.createLinearGradient(geo.l,0,geo.r,0); g.addColorStop(0,"rgba(240,239,230,.03)"); g.addColorStop(.5,"rgba(240,239,230,.17)"); g.addColorStop(1,"rgba(240,239,230,.03)"); cx.fillStyle = g; cx.fillRect(geo.l,geo.mid,geo.r-geo.l,1);
  STOPS.forEach(s=>{ if (s.h>upto) return; const x = X(s.h), y = Y(s.h); cx.beginPath(); cx.arc(x,y,s.id==="now"?5:4.5,0,7); cx.fillStyle = "#0f1c17"; cx.fill(); cx.lineWidth = 1.5; cx.strokeStyle = s.you ? "#f3d25a" : "#e2e6d8"; cx.stroke(); if (s.done) { cx.beginPath(); cx.arc(x,y,2.2,0,7); cx.fillStyle = "#f0efe6"; cx.fill(); } });
  specks();
}
function specks(){
  for (const d of dust) { cx.globalAlpha = Math.max(0,d.a); cx.fillStyle = "#f7f1dc"; cx.fillRect(d.x,d.y,d.s,d.s); } cx.globalAlpha = 1;
}
let flight = [];
const land = () => { if (!flight.length) return; const m = new DOMMatrix(getComputedStyle(spark).transform); flight.forEach(a=>a.cancel()); flight = []; L.x = m.e; L.y = m.f; };
function jump(){ land(); const g = goal(); L = {h:g.off?null:g.h, x:g.x, y:g.y, e:g.e}; place(); paint(); }
/* off the line the lamp flies as a ready-made move handed to the phone in one piece, not step by step */
function fly(){
  if (run) { cancelAnimationFrame(run); run = 0; dust = []; paint(); } land(); const from = spot(), [a0,b0] = lit(), g = goal(); L = {h:g.off?null:g.h, x:g.x, y:g.y, e:g.e}; place(); if (still.matches) return;
  const to = spot(), [a1,b1] = lit(), o = {duration:260,easing:"cubic-bezier(.3,.75,.25,1)"};
  flight = [spark.animate([{transform:from},{transform:to}],o), gA.animate([{transform:from,opacity:a0},{transform:to,opacity:a1}],o), gB.animate([{transform:from,opacity:b0},{transform:to,opacity:b1}],o)];
  const mine = flight; mine[0].onfinish = () => { if (flight===mine) flight = []; };
}
function tick(t){
  const dt = Math.min(.05,(t-lastT)/1000||.016); lastT = t;
  if (intro<1) { const raw = Math.min(1,(tick.p=(tick.p||0)+dt/2.2)); intro = 1-Math.pow(1-raw,2.2); const h = Math.min(nowH(),SPAN*intro); L = {h,x:X(h),y:Y(h),e:elev(h)}; if (raw>=1) intro = 1; place(); paint(); run = requestAnimationFrame(tick); return; }
  const g = goal(); if (L.h==null) { run = 0; if (Math.hypot(g.x-L.x,g.y-L.y)>.5) fly(); return; }
  if (g.off) { run = 0; fly(); return; }
  const k = drag ? 1 : 1-Math.exp(-dt*7.5), ox = L.x, oy = L.y, had = dust.length; L.h += (g.h-L.h)*k; L.x = X(L.h); L.y = Y(L.h); L.e = elev(L.h); const busy = Math.abs(g.h-L.h)>.004, v = Math.hypot(L.x-ox,L.y-oy);
  if (v>1.6 && dust.length<46) for (let i=0;i<Math.min(3,v/3);i++) dust.push({x:L.x+(Math.random()-.5)*6,y:L.y+2,vx:(Math.random()-.5)*10,vy:6+Math.random()*16,a:.75,s:.7+Math.random()*1.1});
  dust = dust.filter(d=>(d.vy+=60*dt,d.x+=d.vx*dt,d.y+=d.vy*dt,d.a-=dt*.75)>0);
  place(); if (had||dust.length) paint(); run = busy||dust.length||drag ? requestAnimationFrame(tick) : 0;
}
function go(){ if (still.matches) { dust = []; jump(); return; } if (!run) { land(); lastT = performance.now(); run = requestAnimationFrame(tick); } }

/* the lamp leaves the line for whatever is open, and goes home when nothing is */
function lampTo(){ if (!geo) return; intro = 1; part = null; free = null; sel = "now"; if (STOPS.length) { words(); marks(); fly(); } }
const shut = () => { if (openRow) toggle(openRow); };

/* ---- the hand ----
   touch-action:pan-y alone gave every slanted swipe to the page, and following the line down is a slanted swipe.
   So: on the light itself every direction is ours; near the line, a swipe that runs sideways or along the line is ours;
   any other swipe scrolls the page as usual. */
const at = e => { const o = stage.getBoundingClientRect(); return [e.clientX-o.left, e.clientY-o.top]; };
const hOf = (x,y,near) => pat!=="wave" ? P[pat].inv(x,y,near) : Math.max(0,Math.min(SPAN,(x-geo.l)/(geo.r-geo.l)*SPAN));
function ours(x0,y0,dx,dy){
  if (Math.hypot(x0-L.x,y0-L.y)<56 && L.h!=null) return true;
  const ax = Math.abs(dx), ay = Math.abs(dy); if (ax>=ay*.8) return true;
  if (P[pat].grab===false) return false; const h = hOf(x0,y0); if (pat==="wave" ? Math.abs(Y(h)-y0)>40 : Math.hypot(X(h)-x0,Y(h)-y0)>40) return false;
  const tx = X(h+.4)-X(h-.4), ty = Y(h+.4)-Y(h-.4), c = Math.abs(dx*tx+dy*ty)/(Math.hypot(dx,dy)*Math.hypot(tx,ty)); return c>.86;
}
function begin(e,x0,y0){ shut(); intro = 1; drag = { id:e.pointerId, x:x0, y:y0, h: L.h!=null && Math.abs(x0-L.x)<26 && (pat==="wave" || Math.abs(y0-L.y)<26) ? L.h : hOf(x0,y0) }; land(); if (L.h==null) L.h = drag.h; part = null; tick.p = 1; try { sky.setPointerCapture(e.pointerId); } catch {} }
let press = null;
function follow(e){
  // sideways, the light moves exactly as far as the finger; up and down along a slope count too
  const [x,y] = at(e), dx = x-drag.x, dy = y-drag.y, per = (geo.r-geo.l)/SPAN, side = dx/per; let step = side; drag.x = x; drag.y = y;
  if (Math.abs(dy)>Math.abs(dx)*.6) { const ty = (Y(drag.h+.1)-Y(drag.h-.1))/.2, along = (dx*per+dy*ty)/(per*per+ty*ty); if (Math.abs(along)>Math.abs(side) && along*side>=0) step = along; }
  const h = drag.h = pat==="wave" ? Math.max(0,Math.min(SPAN,drag.h+step)) : hOf(x,y,drag.h);
  const n = STOPS.reduce((b,s)=>Math.abs(s.h-h)<Math.abs(b.h-h)?s:b), near = Math.hypot(X(n.h)-X(h), pat==="wave" ? 0 : Y(n.h)-Y(h))<14;
  if (near) { if (sel!==n.id || free!=null) { try { navigator.vibrate && navigator.vibrate(7); } catch {} } sel = n.id; free = null; } else free = Math.round(h*6)/6;
  marks(); words(); go();
}
sky.addEventListener("pointerdown", e => { if (e.button || drag || !e.isPrimary) return; const [x,y] = at(e); press = { id:e.pointerId, x, y, touch:e.pointerType==="touch" }; if (!press.touch || (L.h!=null && Math.hypot(x-L.x,y-L.y)<56)) { begin(e,x,y); follow(e); } });
sky.addEventListener("touchmove", e => { if (drag) { if (e.cancelable) e.preventDefault(); return; } if (!press || e.touches.length>1) return;
  const [x,y] = at(e.touches[0]), dx = x-press.x, dy = y-press.y; if (!dx && !dy) return;
  if (ours(press.x,press.y,dx,dy)) { if (e.cancelable) e.preventDefault(); press.mine = true; } else press.page = true; }, {passive:false});
sky.addEventListener("pointermove", e => { if (drag) { if (e.pointerId===drag.id) follow(e); return; }
  if (!press || press.id!==e.pointerId || press.page) return; const [x,y] = at(e), dx = x-press.x, dy = y-press.y;
  if (Math.hypot(dx,dy)>2 && (press.mine || ours(press.x,press.y,dx,dy))) { begin(e,press.x,press.y); follow(e); } });
function drop(e){ if (press && press.id===e.pointerId) { const tap = !drag && e.type==="pointerup" && !press.page; const {x,y} = press; press = null; if (tap) { const h = hOf(x,y), far = s => pat==="wave" ? Math.abs(s.h-h) : Math.hypot(X(s.h)-x,Y(s.h)-y); pick(STOPS.reduce((b,s)=>far(s)<far(b)?s:b).id); return; } }
  if (!drag || e.pointerId!==drag.id) return; const h = drag.h; drag = null; if (free!=null) { sel = STOPS.reduce((b,s)=>Math.abs(s.h-h)<Math.abs(b.h-h)?s:b).id; free = null; } marks(); words(); go(); }
sky.addEventListener("pointerup", drop); sky.addEventListener("pointercancel", drop);
function pick(id){ shut(); intro = 1; sel = id; part = null; free = null; marks(); words(); go(); }
function pickPart(id){ shut(); intro = 1; part = part===id ? null : id; if (!part) sel = "now"; free = null; marks(); words(); go(); }
back.onclick = () => { pick("now"); dial.focus({preventScroll:true}); };
dial.oninput = () => pick(STOPS[+dial.value].id);
addEventListener("keydown", e => { if (e.key==="Escape" && STOPS.length) { if (openRow) shut(); else pick("now"); } });
function marks(){
  sky.querySelectorAll("span").forEach(n=>n.classList.toggle("on", n.dataset.id===sel && !part && free==null));
  sky.querySelectorAll("span").forEach(n=>n.classList.toggle("here", n.dataset.id===sel && sel!=="now" && !part && free==null));
  stage.classList.toggle("away", !!part || free!=null || sel!=="now"); dial.max = STOPS.length-1; const i = STOPS.findIndex(s=>s.id===sel), s = STOPS[i]; dial.value = i;
  dial.setAttribute("aria-valuetext", sel==="now" ? "现在" : say1(s.h)+" "+s.big); $("parts").querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed", b.dataset.id===part));
}

/* ---- draw from the data ---- */
let partsKey = "";
function drawSystem(){
  if (!data.system || !data.system.length) return;
  data.system.forEach(x=>x.id = String(x.id).split("/").pop());
  const list = data.system.sort((a,b)=>(a.order||0)-(b.order||0)).map(x=>({x,...live(x)})), k = JSON.stringify(list.map(r=>[r.x.name,r.state,r.old,r.x.need]));
  if (k!==partsKey) { partsKey = k; const bad = list.filter(r=>r.state==="bad"||r.state==="watch"&&!(r.x.need&&!r.old)).length; $("bad").textContent = bad || ""; $("bad").setAttribute("aria-label", bad ? bad+" 样要看" : "");
    $("parts").replaceChildren(...list.map(({x,old,state})=>{ const you = x.need && !old && state!=="bad", b = el("button", you ? "you" : state); b.type = "button"; b.dataset.id = x.id;
      if (state==="ok"||state==="none"&&!you) b.classList.add("rest"); b.append(el("i","glass"), el("span",null,x.name), el("b",null, you ? "等你" : WORD[state][1])); b.onclick = () => pickPart(x.id); return b; })); }
  drawTop();
}
let shown = false;
function drawTop(){
  if (!LIST || !data.system) return;
  if (WHO==="Jr" && !data.system.length) { $("msg").hidden = false; $("msg").textContent = "上面的灯没加载到，下面的单照样看得到。"; return; }
  if (drag) return;
  moments(); $("date").textContent = new Intl.DateTimeFormat("en-GB",{timeZone:TZ,day:"numeric",month:"short"}).format(new Date())+" 星期"+"日一二三四五六"[new Date(Date.now()+8*HOUR).getUTCDay()];
  sky.hidden = false; words(); marks(); labels();
  if (!shown) { shown = true; let seen = 0; try { seen = +localStorage.getItem("lamp")||0; localStorage.setItem("lamp",Date.now()); } catch {}
    if (!still.matches && Date.now()-seen>6*HOUR && pat==="wave") intro = 0; }
  size(); if (intro<1) go(); else if (!run) { if (part || Math.abs((L.h??-9)-stopOf(sel).h)<.1) jump(); else go(); }
}
{ const n = document.createElement("canvas"); n.width = n.height = 160; const g = n.getContext("2d"), d = g.createImageData(160,160); for (let i=0;i<d.data.length;i+=4) { d.data[i] = d.data[i+1] = d.data[i+2] = Math.random()*255; d.data[i+3] = 255; } g.putImageData(d,0,0); document.documentElement.style.setProperty("--grain","url("+n.toDataURL()+")"); }
new ResizeObserver(() => { if (shown) size(); }).observe(stage);
let wide0 = innerWidth; addEventListener("resize", () => { if (shown && innerWidth!==wide0) { wide0 = innerWidth; requestAnimationFrame(jump); } });
function show(v){ view = v; stage.classList.toggle("sys", v==="sys"); $("parts").hidden = $("system").hidden = v!=="sys"; $("today").hidden = v!=="day"; document.querySelectorAll("[data-view]").forEach(b=>b.setAttribute("aria-pressed", b.dataset.view===v)); shut(); part = null; free = null; sel = "now"; $("tabs").dataset.on = v; if (STOPS.length) { words(); marks(); size(); go(); } }
document.querySelectorAll("[data-view]").forEach(b=>b.onclick = () => { if (b.dataset.view!==view) { show(b.dataset.view); scrollTo({top:0}); } });

/* the two lights are small pictures, enlarged by the screen */
[[gA,"214,200,128",.36],[gB,"122,176,172",.34]].forEach(([c,rgb,a])=>{ c.width = c.height = 200; const g = c.getContext("2d"), q = g.createRadialGradient(100,100,0,100,100,100); for (let i=0;i<=24;i++) { const u = i/24; q.addColorStop(u,"rgba("+rgb+","+(a*Math.exp(-Math.pow(u/.41,2))*(1-u*u*u)).toFixed(4)+")"); } g.fillStyle = q; g.fillRect(0,0,200,200); });

/* ---- where the data comes from ----
   One Google Sheet, only ever added to; the Google program puts the lines together and answers this person's lists at once.
   Nothing private is kept on the phone, only the password (as the other phone pages do): no net = the page opens and shows no list.
   What is on the screen is always the server's answer to the password that is saved NOW. No EXEC address = the made-up example. */
const PIN = "jrScanPin", MARK = "jrLockMark", EVERY = 2*6e4, STALE = 30*6e4;   // MARK changes at every lock, so that every window hears of it
let pin = "", seal = "", gotAt = 0, busy = false, turn = 0, isShut = false;
const store = { ok:true, get(k){ try { return localStorage.getItem(k) || ""; } catch { this.ok = false; return ""; } }, set(k,v){ try { localStorage.setItem(k,v); } catch { this.ok = false; } }, del(k){ try { localStorage.removeItem(k); } catch {} } };
const NAMES = ["system","times","now","items","day","rules"], NONET = "没连上网，看不到单。连上了会自己出来。";
/* Shut: first the screen, then everything this window remembers. The new start asks the server again, for whoever is signed in by then. */
function leave(text){ if (isShut) return; isShut = true; turn++; pin = ""; document.documentElement.hidden = true; try { sessionStorage.setItem("say", text||""); } catch {} location.reload(); }
/* Still the same person as when this answer was asked for? Another window may have locked, or somebody else signed in there. */
const same = () => !store.ok || (store.get(PIN)===pin && store.get(MARK)===seal);
function take(v){
  if (!v || !/^(Jr|妈妈)$/.test(v.who) || NAMES.some(n=>!Array.isArray(v[n]))) throw new Error("看不懂");
  WHO = v.who; $("app").classList.toggle("mom", WHO!=="Jr"); $("rooms").hidden = false; $("door").hidden = true;
  NAMES.forEach(n => data[n] = v[n].filter(x=>x && typeof x==="object" && x.id)); data.board = v.meta && v.meta.board || null;
  [...data.now, ...data.items].forEach(x=>{ if (!/^20\d\d-\d\d-\d\d$/.test(x.day||"")) delete x.day; });
  data.times.forEach(t=>{ if (t.part==="class") delete t.part; });   // the drawing knows a class by its having no part
  const bad = v.bad||[], b = $("badrows"); b.hidden = !(v.paused || bad.length);
  b.textContent = v.paused ? "有一行资料看不懂，先不给看。跟 Jr 讲一声。" : "表里有 "+v.badCount+" 行要修："+bad.slice(0,5).map(x=>"第 "+x.row+" 行"+(x.id ? "（"+x.group+" "+x.id+"）" : "")+x.why).join("；")+"。修好以前，妈妈看不到"+(bad.some(x=>!x.id) ? "单" : "那几件")+"。叫大C 修。";
  drawSystem(); drawList(); drawCheck();
}
function door(text){ $("msg").hidden = !text; $("msg").textContent = text || ""; $("door").hidden = false; }
function foot(late){ const at = new Date(gotAt); $("fresh").textContent = !gotAt ? "" : (late ? "没连上，这是 " : "资料是 ")+(dayNo(at)===dayNo(new Date()) ? "" : short(at.toISOString())+" ")+clock(at.toISOString())+" 拿的。"; $("fresh").className = late ? "look" : ""; }
async function ask(p){
  const c = new AbortController(), t = setTimeout(()=>c.abort(), 25000);
  try { const r = await fetch(EXEC, {method:"POST", redirect:"follow", signal:c.signal, body:JSON.stringify({fn:"board", args:[p]})}); const o = JSON.parse(await r.text()); if (!o.ok) { const e = new Error(o.error); e.said = true; throw e; } return o.result; }
  finally { clearTimeout(t); }
}
async function refresh(tried){
  if (isShut || (busy && !tried)) return; const me = ++turn, pin0 = store.get(PIN), mark0 = store.get(MARK); busy = true;
  if (!tried && !same()) return leave("");
  try { const v = await ask(tried||pin); if (isShut || me!==turn) return;
    if (store.ok && (store.get(PIN)!==pin0 || store.get(MARK)!==mark0)) return leave("");   // somebody locked or signed in while we waited: this answer is nobody's
    if (gotAt && v.who!==WHO) return leave("");   // the saved password is another person's now: nothing of the last one stays
    if (tried) { pin = tried; store.set(PIN,pin); seal = mark0; } $("lock").hidden = false;
    try { take(v); } catch (x) { console.warn(x); $("wait").replaceChildren(); $("doing").replaceChildren(); $("system").replaceChildren(); $("msg").hidden = false; $("msg").textContent = "资料有一格怪怪的，画不出来。叫大C 看。"; }
    gotAt = Date.now(); foot(false); }
  catch (e) { if (isShut || me!==turn) return;
    if (e.said && e.message==="密码不对。") { if (tried) door("密码不对。"); else { if (store.get(PIN)===pin) { store.del(PIN); store.set(MARK, stamp()); } leave("密码换过了，再打一次。"); } }
    else if (gotAt) { if (e.said || Date.now()-gotAt>STALE) leave(""); else foot(true); }   // Google answers and says no: that is not a lost net
    else { if (!tried) $("lock").hidden = false; $("msg").hidden = false; $("msg").textContent = e.said ? "没拿到："+e.message : tried ? "没连上网。连上了再打一次密码。" : NONET; if (tried) $("door").hidden = false; } }
  finally { if (me===turn) busy = false; }
}
const stamp = () => Date.now().toString(36)+Math.random().toString(36).slice(2);
/* Back on the screen, or time to look again: first whether this window may still show what it shows, then the server. */
function look(soon){ if (isShut || !pin || document.hidden) return; if (!same() || (gotAt && Date.now()-gotAt>STALE)) return leave(""); if (!soon || Date.now()-gotAt>20000) refresh(); }
async function start(){
  store.del("jrOverviewLast");   // the first test version kept a copy here
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(()=>{});
  addEventListener("pagehide", ()=>{ document.documentElement.hidden = true; }); addEventListener("pageshow", e=>{ if (e.persisted) leave(""); });   // the Back button must not bring an old screen back
  if (!EXEC) { const v = await fetch("demo.json").then(r=>r.json()).catch(()=>null); if (!v) { $("msg").textContent = NONET; setTimeout(()=>location.reload(), 8000); addEventListener("online", ()=>location.reload()); return; }
    $("msg").hidden = true; $("try").hidden = false; $("lock").textContent = "换一个人看"; $("lock").onclick = () => location.reload();
    $("rooms").querySelector('[data-to="progress"]').onclick = e => { e.preventDefault(); $("roomsay").textContent = "例子里先不开，免得按到真的记录。"; };
    document.querySelectorAll("[data-try]").forEach(b=>b.onclick = () => { const who = b.dataset.try; $("try").hidden = true; take(shift(v, who)); $("fresh").textContent = "测试版，全部是假的例子。"+(who!=="Jr" ? "" : "「学生」会开真的那页，要密码。"); $("lock").hidden = false; });
    return; }
  addEventListener("storage", e=>{ if (e.key===null || e.key===MARK || (e.key===PIN && e.newValue!==pin)) if (pin || busy) leave(""); });
  addEventListener("online", ()=>look()); document.addEventListener("visibilitychange", ()=>look(true)); setInterval(look, EVERY); setInterval(()=>{ if (!gotAt) look(); }, 1e4);   // no list yet: try more often, for the browser does not always say that the net is back
  $("door").onsubmit = e => { e.preventDefault(); const p = $("pin").value.trim(); if (!p) return; $("pin").value = ""; $("msg").hidden = false; $("msg").textContent = "在开…"; busy = false; refresh(p); };
  $("lock").onclick = () => { store.del(PIN); store.set(MARK, stamp()); leave(""); };
  pin = store.get(PIN); seal = store.get(MARK); let say = ""; try { say = sessionStorage.getItem("say")||""; sessionStorage.removeItem("say"); } catch {}
  if (!pin) return door(say); refresh();
}
/* the example is written for one day; move it to today so that it always looks alive */
function shift(v, who){ const d = dayNo(new Date())-dayNo(new Date(v.base+"T12:00:00+08:00")), f = s => s.replace(/20\d\d-\d\d-\d\d/g, x=>new Date(Date.parse(x+"T00:00:00Z")+d*864e5).toISOString().slice(0,10)); const o = JSON.parse(f(JSON.stringify(v[who]))); o.now.forEach(x=>{ if (x.state==="work") x.updated = new Date(Date.now()-3e5).toISOString(); }); return o; }

start();
setInterval(()=>{ drawSystem(); drawList(); drawCheck(); }, 6e5);
document.addEventListener("visibilitychange",()=>{ if (!document.hidden) { drawSystem(); drawList(); drawCheck(); } });

}
