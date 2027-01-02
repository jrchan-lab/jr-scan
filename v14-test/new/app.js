const LIVE = !!(EXEC || REC);   // real programs, not the example
const fmtOf = (l,o) => { const k = l+JSON.stringify(o), M = fmtOf.m = fmtOf.m||{}; return M[k] = M[k]||new Intl.DateTimeFormat(l,o); };


{
const HOME = Z.root("today"), $ = id => HOME.querySelector("#"+id);
const OLD_DAYS = 3;        // a line with no news for this long is marked
const CHECK_HOURS = 36;    // the page itself not checked for this long: warn
const TZ = "Asia/Kuala_Lumpur";
const data = { items:null, day:null, rules:null, board:null, system:null, now:null, times:null };
let LIST = null, view = "", WHO = "Jr";
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const dayNo = d => { const p = fmtOf("en-CA",{timeZone:TZ}).format(d); return Math.round(Date.parse(p+"T00:00:00Z")/864e5); };
const short = iso => fmtOf("en-GB",{timeZone:TZ,day:"numeric",month:"short"}).format(new Date(iso));
const clock = iso => fmtOf("en-US",{timeZone:TZ,hour:"numeric",minute:"2-digit"}).format(new Date(iso));
const ok = iso => typeof iso === "string" && !isNaN(Date.parse(iso));
const STUCK_HOURS = 2;
const quiet = () => still.matches;
const steps = x => { const a = [el("p",null,x.step||x.next||"还没有写。")];
  if (Array.isArray(x.stops) && x.stops.length && x.lane!=="jan") { const t = el("ol","track"); x.stops.forEach((v,i)=>{ const li = el("li", i<x.at?"past":i===x.at?"now":"", String(v)); if (i===x.at) li.setAttribute("aria-current","step"); t.append(li); }); a.push(t); } return a; };
const mark = x => byTime(x)==="过了时间" ? "look" : ok(x.due) ? "you" : "";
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
  const work = all.filter(x=>x.state==="work").sort((a,b)=>a.h-b.h), next = all.filter(x=>x.state!=="work" && x.state!=="done").sort(order), you = next.filter(x=>x.kind==="you" && (x.lane!=="jan" || x.alarm || (away(x)!=null && away(x)<=1)));
  const near = you.filter(x=>x.due||x.day||x.soon), rest = you.filter(x=>!near.includes(x)), mine = next.filter(x=>!you.includes(x)), done = all.filter(x=>x.state==="done" && x.h<24*14).sort((a,b)=>a.h-b.h);
  LIST = {work, next, near, rest, mine, done, you};
  today(); doors();
  drawTop();
}
setInterval(()=>{ if (HOME.isConnected) drawList(); else seen = ""; }, 60000);
const away = x => { const at = ok(x.due) ? x.due : ok(x.day) ? x.day+"T12:00:00+08:00" : null; return at ? dayNo(new Date(at))-dayNo(new Date()) : null; };
function drawCheck(){ const b = data.board; if (!b || !ok(b.checked)) return; const h = (Date.now()-Date.parse(b.checked))/36e5; $("warn").hidden = h < CHECK_HOURS; $("warn").textContent = "这一页 "+Math.max(1,Math.floor(h/24))+" 天没有人对过，先问大C。"; }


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
const wide = () => innerWidth>=860; let U = 1; const unit = () => { U = (parseFloat(getComputedStyle(document.body).fontSize)||14)/14; return U; };   // how large the words are now against the ordinary 14
const word = (text,x,y,cls,id,from) => { const n = el("span",cls,text); n.dataset.id = id||""; n.style.left = x.toFixed(1)+"px"; n.style.top = y.toFixed(1)+"px"; n.style.transform = "translate("+(from===0?0:from===1?-100:-50)+"%,-50%)"; sky.append(n); return n; };
function rub(g,f,len,a,col,wid){ g.fillStyle = col; let s = 7; const rnd = () => (s=(s*16807)%2147483647)/2147483647, n = len*3|0;
  for (let i=0;i<n;i++) { const [x,y,nx,ny] = f(i/n), thin = .55+.45*Math.sin(i*.013)*Math.sin(i*.0047+2); for (let k=0;k<4;k++) { const o = (rnd()+rnd()+rnd()-1.5)*wid; if (rnd()<.24) continue; g.globalAlpha = a*(.25+.75*rnd())*(.7+.3*thin); const z = .5+rnd()*.75; g.fillRect(x+nx*o+rnd()-.5,y+ny*o+rnd()-.5,z,z); } } g.globalAlpha = 1; }
const bead = (g,x,y,s,r=4.5) => { g.beginPath(); g.arc(x,y,r,0,7); g.fillStyle = "#0f1c17"; g.fill(); g.lineWidth = 1.5; g.strokeStyle = s.you ? "#f3d25a" : "#e2e6d8"; g.stroke(); if (s.done) { g.beginPath(); g.arc(x,y,r-2.3,0,7); g.fillStyle = "#f0efe6"; g.fill(); } };
const beads = g => STOPS.forEach(s=>bead(g, X(s.h), Y(s.h), s, s.id==="now"?5:4.5));
const clear = () => sky.querySelectorAll("span").forEach(n=>n.remove());
const few = () => Math.max(3, Math.min(5, Math.floor(sky.clientWidth/(68*unit()))));   // large words or a narrow phone: fewer stops, not smaller names
const P = {
 wave:{ at:h=>[geo.l+(geo.r-geo.l)*h/SPAN, geo.mid-elev(h)*geo.amp] },

 /* 车站: every moment is a stop, evenly spaced, with its name. Tomorrow lies one step lower. */
 stops:{ grab:true,
  keep(all){ const now = nowH(), m = all.filter(s=>s.id!=="now"), k = Math.max(0,Math.min(m.length-few(), m.findIndex(s=>s.h>now)-1)), five = m.findIndex(s=>s.h>now)<0 ? m.slice(-few()) : m.slice(k,k+few()), mine = m.find(s=>s.own && s.h>now); if (mine && !five.includes(mine)) five[five.length-1] = mine; return all.filter(s=>s.id==="now"||five.includes(s)); },
  g(){ const m = STOPS.filter(s=>s.id!=="now"), W = wide(), y1 = geo.top+(W?70:64)*U, y2 = y1+(W?62:50)*U, pad = (W?64:38)*U, n = m.length, l = geo.sl, r = geo.sl+sky.clientWidth, step = n>1 ? (r-l-pad*2)/(n-1) : 0;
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
      const nm = cx.font = (14*U)+'px "Noto Sans SC",sans-serif', half = cx.measureText(p.s.big).width/2, X0 = Math.max(half+8,Math.min(w-half-8,x));
      word(low && first ? "明天 "+t : t, X0, y+(low ? 23+far : -42-far)*U, c, p.s.id); word(p.s.big, X0, y+(low ? 42+far : -23-far)*U, c, p.s.id); if (low) first = false;
      if (p.s===n) low ? word(left(p.h), Math.min(w-10,x+cx.measureText(left(p.h)).width-10), y-24*U, "next", p.s.id, 1) : word(left(p.h), Math.max(cx.measureText(left(p.h)).width+10,x+10), y+24*U, "next", p.s.id, 1); }); } }
};

const X = h => P[pat].at(h)[0], Y = h => P[pat].at(h)[1];
const nowH = () => (Date.now()-T0)/HOUR, ymd = t => fmtOf("en-CA",{timeZone:TZ}).format(new Date(t));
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
      m.set(at, {id:"t"+at, h, big:t.title, lines, done, label:t.label, own:!t.part, cls:!t.part}); } });
  (LIST ? LIST.next : []).forEach(x => { if (!ok(x.due)) return; const at = Date.parse(x.due), h = (at-T0)/HOUR; if (h<0 || h>SPAN) return;
    const s = m.get(at) || {id:"t"+at, h, big:verb(x).length>5?"有事要做好":verb(x), lines:[]}; if (!s.due) { s.due = []; m.set(at,s); } s.due.push(verb(x)); if (x.kind==="you") s.you = s.own = true; });
  m.forEach(s => { if (s.due) s.lines = ["先做好："+s.due.join("、"), ...s.lines.filter(l=>l!=="还没到。")]; });
  STOPS = [...m.values(), {id:"now", h:Math.min(SPAN-.5,nowH())}].sort((a,b)=>a.h-b.h);
  if (P[pat].keep) STOPS = P[pat].keep(STOPS);
  if (!STOPS.some(s=>s.id===sel)) sel = "now";
}

/* ---- the words ---- */
const verb = x => x.do || x.title || "";
const byTime = x => ok(x.due) && Date.now()>Date.parse(x.due) ? "过了时间" : dayWords(x);
/* 星期一 2:30 PM 前 reads 明天 2:30 PM 前 the day before, and 今天 on the day */
const dayWords = x => { if (!ok(x.due)) return x.dueText || x.when || (ok(x.day) ? dayName(x.day+"T12:00:00+08:00") : ""); return dayName(x.due)+" "+clock(x.due)+" 前"; };   // worked out from the hour itself: words written yesterday would still say 明天
const dayName = iso => { const d = dayNo(new Date(iso))-dayNo(new Date()); return d===0 ? "今天" : d===1 ? "明天" : d===-1 ? "昨天" : d>1 && d<7 ? "星期"+"日一二三四五六"[new Date(Date.parse(iso)+8*36e5).getUTCDay()] : short(iso); };
const ago = iso => { if (!ok(iso)) return "没写几时"; const m = (Date.now()-Date.parse(iso))/6e4; return m<1 ? "刚刚" : m<60 ? Math.floor(m)+" 分钟前" : m<1440 ? Math.floor(m/60)+" 小时前" : short(iso); };
function brief(){
  const near = waiting(), t = dayNo(new Date()), late = near.filter(x=>byTime(x)==="过了时间").length, on = d => near.filter(x=>ok(x.due) && byTime(x)!=="过了时间" && dayNo(new Date(x.due))===t+d).length;
  if (!near.length) return ["没有急的事。",""];
  const a = num(near.length)+"件等你，"; return late ? [a+num(late)+"件过了时间。","look"] : [a+(on(0) ? num(on(0))+"件今天要好。" : on(1) ? num(on(1))+"件明天要好。" : "都不赶。"),""];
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
  unit(); const k = [pat,w,h,Math.round(s.top-o.top),devicePixelRatio,U].join(); if (k===shape || !s.height) return; shape = k;
  D = Math.min(devicePixelRatio||1,2); cv.width = w*D; cv.height = h*D;
  geo = { l: wide ? s.left-o.left : 0, r: wide ? s.right-o.left : w, top:s.top-o.top, h:s.height, amp:s.height*.36, mid:s.top-o.top+s.height*.47, sl:s.left-o.left, ob:o };
  if (pat!=="wave") { labels(); if (!drag) jump(); return; }
  labelKey = ""; dimL = chalk(.62,"#c3ccbc",1.1); litL = chalk(.95,"#fbf6e2",1.5);
  labels();
  if (!drag) jump();
}
function goal(){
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
function jump(){ if (!geo) return; land(); const g = goal(); L = {h:g.off?null:g.h, x:g.x, y:g.y, e:g.e}; place(); paint(); }
/* off the line the lamp flies as a ready-made move handed to the phone in one piece, not step by step */
function fly(){
  if (run) { cancelAnimationFrame(run); run = 0; dust = []; paint(); } land(); const from = spot(), [a0,b0] = lit(), g = goal(); L = {h:g.off?null:g.h, x:g.x, y:g.y, e:g.e}; place(); if (still.matches) return;
  const to = spot(), [a1,b1] = lit(), o = {duration:260,easing:"cubic-bezier(.3,.75,.25,1)"};
  flight = [spark.animate([{transform:from},{transform:to}],o), gA.animate([{transform:from,opacity:a0},{transform:to,opacity:a1}],o), gB.animate([{transform:from,opacity:b0},{transform:to,opacity:b1}],o)];
  const mine = flight; mine[0].onfinish = () => { if (flight===mine) flight = []; };
}
function tick(t){
  if (!HOME.isConnected) { run = 0; return; }
  const dt = Math.min(.05,(t-lastT)/1000||.016); lastT = t;
  if (intro<1) { const raw = Math.min(1,(tick.p=(tick.p||0)+dt/2.2)); intro = 1-Math.pow(1-raw,2.2); const h = Math.min(nowH(),SPAN*intro); L = {h,x:X(h),y:Y(h),e:elev(h)}; if (raw>=1) intro = 1; place(); paint(); run = requestAnimationFrame(tick); return; }
  const g = goal(); if (L.h==null) { run = 0; if (Math.hypot(g.x-L.x,g.y-L.y)>.5) fly(); return; }
  if (g.off) { run = 0; fly(); return; }
  const k = drag ? 1 : 1-Math.exp(-dt*7.5), ox = L.x, oy = L.y, had = dust.length; L.h += (g.h-L.h)*k; L.x = X(L.h); L.y = Y(L.h); L.e = elev(L.h); const busy = Math.abs(g.h-L.h)>.004, v = Math.hypot(L.x-ox,L.y-oy);
  if (v>1.6 && dust.length<46) for (let i=0;i<Math.min(3,v/3);i++) dust.push({x:L.x+(Math.random()-.5)*6,y:L.y+2,vx:(Math.random()-.5)*10,vy:6+Math.random()*16,a:.75,s:.7+Math.random()*1.1});
  dust = dust.filter(d=>(d.vy+=60*dt,d.x+=d.vx*dt,d.y+=d.vy*dt,d.a-=dt*.75)>0);
  place(); if (had||dust.length) paint(); run = busy||dust.length||drag ? requestAnimationFrame(tick) : 0;
}
function go(){ if (!geo) return; if (still.matches) { dust = []; jump(); return; } if (!run) { land(); lastT = performance.now(); run = requestAnimationFrame(tick); } }

const shut = () => {};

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
back.onclick = () => { pick("now"); dial.focus({preventScroll:true}); };
dial.oninput = () => pick(STOPS[+dial.value].id);
addEventListener("keydown", e => { if (e.key==="Escape" && STOPS.length && !$("sheet").open) pick("now"); });
function marks(){
  sky.querySelectorAll("span").forEach(n=>n.classList.toggle("on", n.dataset.id===sel && !part && free==null));
  sky.querySelectorAll("span").forEach(n=>n.classList.toggle("here", n.dataset.id===sel && sel!=="now" && !part && free==null));
  stage.classList.toggle("away", !!part || free!=null || sel!=="now"); dial.max = STOPS.length-1; const i = STOPS.findIndex(s=>s.id===sel), s = STOPS[i]; dial.value = i;
  dial.setAttribute("aria-valuetext", sel==="now" ? "现在" : say1(s.h)+" "+s.big);
}

/* ---- draw from the data ---- */
let shown = false;
function drawTop(){
  if (!LIST || !data.system) return;
  if (drag) return;
  moments(); $("date").textContent = fmtOf("en-GB",{timeZone:TZ,day:"numeric",month:"short"}).format(new Date())+" 星期"+"日一二三四五六"[new Date(Date.now()+8*HOUR).getUTCDay()];
  sky.hidden = view==="sys"; words(); marks(); labels();
  if (!shown) { shown = true; let seen = 0; try { seen = +localStorage.getItem("lamp")||0; localStorage.setItem("lamp",Date.now()); } catch {}
    if (!still.matches && Date.now()-seen>6*HOUR && pat==="wave") intro = 0; }
  size(); if (intro<1) go(); else if (!run) { if (part || Math.abs((L.h??-9)-stopOf(sel).h)<.1) jump(); else go(); }
}
{ const n = document.createElement("canvas"); n.width = n.height = 160; const g = n.getContext("2d"), d = g.createImageData(160,160); for (let i=0;i<d.data.length;i+=4) { d.data[i] = d.data[i+1] = d.data[i+2] = Math.random()*255; d.data[i+3] = 255; } g.putImageData(d,0,0); document.documentElement.style.setProperty("--grain","url("+n.toDataURL()+")"); }
new ResizeObserver(() => { if (shown && HOME.isConnected) size(); }).observe(stage);
let wide0 = innerWidth; addEventListener("resize", () => { if (shown && innerWidth!==wide0) { wide0 = innerWidth; requestAnimationFrame(jump); } });
/* the two lights are small pictures, enlarged by the screen */
[[gA,"214,200,128",.36],[gB,"122,176,172",.34]].forEach(([c,rgb,a])=>{ c.width = c.height = 200; const g = c.getContext("2d"), q = g.createRadialGradient(100,100,0,100,100,100); for (let i=0;i<=24;i++) { const u = i/24; q.addColorStop(u,"rgba("+rgb+","+(a*Math.exp(-Math.pow(u/.41,2))*(1-u*u*u)).toFixed(4)+")"); } g.fillStyle = q; g.fillRect(0,0,200,200); });

/* ==== 小知's own screens (JR, 28-Dec 9:48–9:53 PM). The line and the lamp come from the overview page as they are; everything here is what stands around them. ====
   今天 fits one screen: what waits, at most three rows; the rest opens in a sheet. A row leads to the act itself, not to a note about it. */
const Q = new URLSearchParams(location.search), sset = (k,v)=>{ try { v==null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k,v); } catch {} }, sget = k => { try { return sessionStorage.getItem(k)||""; } catch { return ""; } };
const svg = (d, cls) => { const n = document.createElementNS("http://www.w3.org/2000/svg","svg"); n.setAttribute("viewBox","0 0 24 24"); n.setAttribute("aria-hidden","true"); if (cls) n.setAttribute("class",cls); d.split("|").forEach(p=>{ const e = document.createElementNS("http://www.w3.org/2000/svg","path"); e.setAttribute("d",p); n.append(e); }); return n; };
const TICK = "M6.5 12.6l3.7 3.7 7.3-8";

/* ==== 要你定 / 要你做 (JR, 29-Dec 4:25 PM:「我现在的决定和任务」) ====
   One list, two groups, and nothing written twice: a line that carries its answers (`pick`) is something to decide, every other one something to do. What waits for 妈妈 is hers, so on Jr's page it stands under 另外的 and is not counted. */
const mine = x => !(WHO==="Jr" && /妈妈/.test(x.on)), isPick = x => Array.isArray(x.pick) && x.pick.length>1, byDue = (a,b) => (away(a)??9e9)-(away(b)??9e9) || (Date.parse(a.due)||9e15)-(Date.parse(b.due)||9e15) || (a.order||99)-(b.order||99);
const decide = () => LIST.you.filter(x=>isPick(x) && mine(x) && !urgent(x)).sort(byDue), todo = () => LIST.near.filter(x=>!isPick(x) && mine(x) && !urgent(x) && !x.inDesk).sort(byDue);
/* what the big words count: what is to be done and has a day, and what is urgent even without one */
const waiting = () => todo().concat(LIST.you.filter(urgent));
const num2 = n => n===2 ? "两" : num(n);
/* ---- the greeting ---- it says the real thing (JR chose 2乙, 29-Dec). Only what the list itself knows; a few ways to say it, one a day, so that it does not change at every look. Urgent, broken and held back never come here: words() says those plainly */
const TRUE = {
  soon: [t=>t+" 上课", t=>t+" 开门"],
  none: [()=>"都好了，去休息", ()=>"没有等你的事", ()=>"今天清空了"],
  noneDid: [d=>d+"，都清了", d=>d+"，去休息吧"],
  oneDid: [d=>d+"，剩一件", d=>d+"，还差一件"],
  one: [v=>v+"，就收工", v=>"只差"+v],
  more: [v=>"先"+v, v=>"从"+v+"开始"] };
function greet(){ const s = STOPS.find(x=>x.cls && x.h>nowH()), cls = s && s.h-nowH()<2 ? s : null, w = waiting(), o = OWED[0], n = w.length+(o ? 1 : 0), x = w.slice().sort(byDue)[0], t = dayNo(new Date()), pick = (L,v,or) => { const F = L.map(f=>f(v)).filter(w=>[...w].length<=8); return F.length ? F[(t+n)%F.length] : or; };   // 8 characters are what a phone has room for; what does not fit is not cut, it is said another way
  const last = LIST.done.find(y=>ok(y.updated) && dayNo(new Date(y.updated))===t && new RegExp(WHO==="Jr" ? "Jr" : "妈妈").test(y.doneBy||y.on||"")), did = last && ({print:"印好了",look:"看好了"})[last.act], v = o ? (o.d===kl(0) ? "记今天的进度" : "补昨天的进度") : x && verb(x);
  const q = decide().length;
  if (cls && n===0) return pick(TRUE.soon, clock(T0+cls.h*HOUR).replace(/ [AP]M/,"")); if (!n && q) return num2(q)+"样等你定"; if (!n) return did ? pick(TRUE.noneDid,did) : pick(TRUE.none);
  return n===1 && !q ? (did && pick(TRUE.oneDid,did)) || pick(TRUE.one,v,"剩一件") : pick(TRUE.more,v,num2(n)+"件等你"); }
/* the line under it: the one of the overview page. With something to decide the two groups below say the same, so it is left out */
const under = () => decide().length ? [] : brief();

/* 记进度 is shut or gives no answer: then nobody knows whether all is done, and it is not said (real programs only) */
const half = () => !window.LINK || waiting().length || OWED.length ? "" : !LINK.isOpen("rec") ? "记进度还没开" : !SAMPLE ? (RECST==="wait" || RECST==="ok" ? "在看记进度…" : "看不到记进度") : LINK.look ? "现在只看" : "";
/* ---- the words on top ---- */
function words(){
  if (!LIST) return; const out = [], p = (t,c) => t && out.push(el("p",c,t));
  if (view==="sys") { const s = sysSay(); out.push(el("div","big"+(s.big.length>7?" long":""),s.big)); p(s.sub); }
  else if (free!=null) { const n = STOPS.find(s=>s.h>free && s.id!=="now"); out.push(el("div","when",say1(free)), el("div","big","没有排事")); p(n ? "下一件："+n.big+"，"+(n.label||say1(n.h)) : ""); }
  else if (sel!=="now") { const s = stopOf(sel); out.push(el("div","when",s.label ? say1(s.h).split(" ")[0]+" "+s.label : say1(s.h)), el("div","big"+(s.big.length>6?" long":""),s.big)); s.lines.forEach(t=>p(t)); }
  else if (PAUSED) out.push(el("div","when",$("date").textContent+"，现在 "+clock(Date.now())), el("div","big hello long","单暂时看不到"));
  else { const bad = lamps().filter(r=>r.state==="bad"), hot = LIST.you.filter(urgent), w = hot.length ? "先处理这"+(hot.length>1 ? num2(hot.length) : "")+"件" : bad.length ? num2(bad.length)+"样坏了" : half() || greet(); out.push(el("div","when",$("date").textContent+"，现在 "+clock(Date.now())), el("div","big hello"+(w.length>6?" long":""),w)); if (bad.length) p(bad.map(r=>r.x.name).join("、")+"坏了。","look"); if (!half()) p(...under()); }
  const k = view+sel+free+out.map(n=>n.outerHTML).join(""); if (k===key) return; const move = key && !quiet() && key.slice(0,3)!==view.slice(0,3); key = k;
  /* only the words that changed are put in; the others are not touched, so nothing blinks */
  if (read.children.length===out.length && out.every((n,i)=>n.className===read.children[i].className)) out.forEach((n,i)=>{ if (read.children[i].textContent!==n.textContent) read.children[i].textContent = n.textContent; }); else read.replaceChildren(...out);
  read.classList.toggle("fresh", !!move);
}
const stopOf = id => STOPS.find(s=>s.id===id) || STOPS.find(s=>s.id==="now");

/* ---- 紧急 ---- only these may call themselves urgent; anything else with the mark is an ordinary thing. Kept short on purpose: when everything is urgent, nothing is. JR decides the list. */
const ALARM = { nopaper:"等下的课还没有卷", nosave:"记录存不进去" }, urgent = x => Object.hasOwn(ALARM, String(x.alarm||"")) && x.kind==="you";
const TRI = "M12 4.2L21 19.6H3z|M12 10v4.4|M12 17v.1";
function alarm(x){ const n = el("section","alarm"), h = el("p","ah"), b = button("去处理","main",()=>toSheet("do-"+x.id)); h.append(svg(TRI), el("b",null,"紧急"), el("span",null,byTime(x)||"现在")); n.append(h, el("h2","an",verb(x))); if (x.step||x.next) n.append(el("p",null,x.step||x.next)); n.append(b); return n; }

/* ---- 今天 ---- */
/* puts rows in place: a row that says the same as before stays the very same piece of the page */
function fill(box, rows){ const old = new Map([...box.children].map(n=>[n.dataset.k,n])); const want = rows.map(([k,make])=>{ const n = old.get(k) || make(); n.dataset.k = k; return n; });
  want.forEach((n,i)=>{ if (box.children[i]!==n) box.insertBefore(n, box.children[i]||null); }); while (box.children.length>want.length) box.lastChild.remove(); box.hidden = !want.length; }
const CHEV = "M9.5 6l6 6-6 6";
function row(name, meta, mcls, go, cls){ const b = el("button","row "+(cls||"")); b.type = "button"; if (cls==="lead") b.append(el("i","glass")); const t = el("span","rt"); t.append(el("span","n",name)); if (meta) t.append(el("span","m "+(mcls||""),meta)); b.append(t, svg(CHEV,"chev")); b.onclick = go; return b; }
const whose = x => WHO==="Jr" && /妈妈/.test(x.on) ? "妈妈" : "", waitRow = (x,lead) => { const w = [x.got ? "记了 "+x.got+"/"+x.count : byTime(x)||(isPick(x) ? "" : "有空"), whose(x)].filter(Boolean).join(" · "); return [JSON.stringify(["w",x.id,verb(x),w,mark(x),lead]), ()=>row(verb(x), w, mark(x), ()=>open1(x), lead?"lead":"")]; };
/* a press leads to the thing itself: the paper, the question, or for 记进度 the page with that class open. That one is done when the whole class is written down, nobody presses 做完 for it */
const noteAt = x => (LIVE && !window.LINK ? "../progress.html" : "days.html")+"?c="+encodeURIComponent(x.cls||""), open1 = x => x.act==="desk" ? toSheet("desk") : x.act==="note" ? Z.go(noteAt(x)) : toSheet("do-"+x.id);
let FOLD = [], fits = 3, slim = false, tight = false, bare = false, small = false, less = false;
/* how many rows this screen holds, asked again when the screen, the words or the list change. With a question on the page: first the news goes into 另外 (bare), last of all the question itself becomes one row (small); something urgent makes it one at once */
let FIT = null, stud = false; const fitKey = () => JSON.stringify([innerWidth, innerHeight, wide(), getComputedStyle(document.body).fontSize, owedK, LIST.you.map(x=>[x.id,verb(x),byTime(x),x.got,isPick(x)]), LIST.near.length, LIST.rest.length, LIST.work.map(x=>x.id), !!newsRow(true), !!studyRow(), !!lessonRow(), boxRow().length]);
function fit(){ if (!LIST || !HOME.isConnected) return; room(); if (view!=="sys") { const set = (v,r) => { const [f,s,t,b,m,l] = v; stud = !!r; fits = f; slim = !!s; tight = !!t; bare = !!b; small = !!m; less = !!l; today(); return $("app").offsetHeight<=innerHeight+1; }, k = fitKey();
    /* nothing that counts has changed: what fitted the last time is taken at once, so that no row is taken away and put back */
    if (!(FIT && FIT.k===k && set(FIT.v,FIT.r))) { for (const v of (wide() ? [[4],[4,0,1],[3,1,1],[2,1,1],[1,1,1],[2,1,1,0,1]] : [[3],[3,1],[2,1],[1,1],[1,1,0,1],...(OWED.length ? [[0,1,0,1]] : []),[2,1,0,0,1],[1,1,0,0,1],[1,1,0,1,1]]).concat(OWED.length ? [[1,1,1,0,0,1],[1,1,1,1,1,1]] : [])) { FIT = {k,v}; if (set(v)) break; }
      /* 研究 is no hurry: it has a row of its own only where nothing that is to be done has to give way, and no more is moved for it */
      if (studyRow()) { if (set(FIT.v,1)) FIT.r = 1; else set(FIT.v); } } } room(); }
/* the page is as high as the window really is; when all of it is seen it cannot be moved */
function room(){ if (!HOME.isConnected) return; const r = document.documentElement; r.style.setProperty("--vh", innerHeight+"px"); const all = $("app").offsetHeight<=innerHeight+1; if (all && scrollY) scrollTo(0,0); r.classList.toggle("fits", all); }
if (window.ResizeObserver) { const w = new ResizeObserver(()=>requestAnimationFrame(room)); w.observe($("app")); document.addEventListener("DOMContentLoaded", ()=>{ const b = document.querySelector(".bar4"); if (b) w.observe(b); }); }
addEventListener("resize", ()=>requestAnimationFrame(fit)); if (document.fonts) document.fonts.ready.then(fit);
function today(){
  $("msg").hidden = true; const due = x => { const d = away(x); return d!=null && d<=0; }, hot = LIST.near.concat(LIST.rest).filter(urgent), near = LIST.near.filter(x=>!hot.includes(x)), rest = LIST.rest.filter(x=>!hot.includes(x)), work = LIST.work;
  fill($("alarm"), hot.map(x=>[JSON.stringify([x.id,verb(x),x.step,x.next,byTime(x)]), ()=>alarm(x)])); if (window.zhiBar) window.zhiBar.alarm(hot.length);
  /* a smaller screen or larger words: fewer rows, never smaller words. What is due today or late is never folded away */
  const Q = decide(), D = todo(), first = D.filter((x,i)=>i<fits || due(x)), more = D.filter(x=>!first.includes(x)).concat(LIST.near.concat(LIST.rest).filter(x=>!D.includes(x) && !Q.includes(x) && !hot.includes(x) && !x.inDesk)), W = wide(); FOLD = more.map(x=>x.id);
  /* one question at a time, answered where it stands; the next comes when this one is done. The others are one press away */
  const over = more.length+(less ? 1 : 0) ? "另外"+num2(more.length+(less ? 1 : 0))+"件" : work.length ? "正在做"+num2(work.length)+"件" : "";
  const hid = [bare && newsRow(true) && "新闻",   /* a question on the page: the news keeps its row before the research does */
     studyRow() && "研究"].filter(Boolean).join("、"), q = Q[0], lab = (t,k,to) => ["lab"+t+k, ()=>{ const h = el("div","labs"); h.append(el("h2","lab",t)); if (k) h.append(button(k,"z",()=>toSheet(to))); return h; }], left = Q.length-1;
  fill($("ask"), !q ? [] : small || hot.length ? [[JSON.stringify(["qs",q.id,verb(q),left]), ()=>row(verb(q), "要你定"+(left ? num2(left+1)+"样" : ""), "you", ()=>toSheet(left ? "asks" : "do-"+q.id))]] : [lab("要你定", left ? "另外"+num2(left)+"样" : "", "asks"), [JSON.stringify(["q",seenOf(q),byTime(q)]), ()=>askCard(q)]]);
  document.body.classList.toggle("asks", !!q && !small && !hot.length);
  fill($("wait"), [...(q && (first.length || over || boxRow().length || OWED.length) ? [lab("要你做", W ? "" : hid ? hid+(over ? "和"+over : "") : over, "more")] : []), ...boxRow(), ...(less ? [] : oweRow()), ...(first.length ? first.map((x,i)=>waitRow(x,i===0 && !hot.length && !q)) : hot.length || q || OWED.length ? [] : [["none"+(PAUSED?2:more.length?1:0)+half(), ()=>el("p","none",PAUSED ? "修好了会自己出来。" : more.length ? "没有赶的。" : half() ? (LINK.look ? "要记，照旧用原来的记进度。" : "班和学生，要记进度开了才看得到。") : "都做完了。")]])]);
  const nr = newsRow(slim || hot.length>0), nw = newsRow(slim), lr = lessonRow(), say = more.length+(less ? 1 : 0) ? "另外 "+(more.length+(less ? 1 : 0))+" 件"+(stud || !studyRow() ? "" : "和研究") : work.length ? "正在做 "+work.length+" 件"+(stud || !studyRow() ? "" : "和研究") : "", R = [q ? !bare && newsRow(true) : nr, !q && (stud || !say) && studyRow(), !q && !slim && !hot.length && lr, !q && say && [say, ()=>row(say,"","",()=>toSheet("more"),"thin")], wantsInstall() && ["install", ()=>row("放上主屏幕","","",()=>toSheet("install"),"thin")]].filter(Boolean);
  fill($("rest"), R);
  const side = []; if (nw) side.push(nw); if (studyRow() && (stud || !more.length)) side.push(studyRow()); if (lr) side.push(lr); const ms = "另外 "+more.length+" 件"+(stud || !studyRow() ? "" : "和研究"); if (more.length) side.push([ms, ()=>row(ms,"","",()=>toSheet("more"),"thin")]); if (work.length && !tight) side.push(["h1",()=>el("h2","lab","正在做")], ...work.map(workRow)); fill($("side"), side);
}
/* photos that have not arrived yet lie in this phone (box.js). Said here, because an iPhone sends them only while 小知 is open */
function boxRow(){ const L = window.BOX ? BOX.list() : []; if (!L.length) return []; const bad = L.some(r=>r.err), m = bad ? "送不到" : navigator.onLine===false ? "没有网，有网会自己送" : BOX.busy() ? "在送…" : "会自己再送"; return [[JSON.stringify(["box",L.length,m]), ()=>row(L.length+" 份卷还没送", m, "look", ()=>Z.go("scan.html"))]]; }
/* a class that is over and not written down (owe.js): on top of what is to be done, on both phones, tonight and the next morning. This card is the sure one: a notice of the phone can be missed */
let OWED = [], ALLOWED = [], owedK = "", SAMPLE = null; const oweRow = () => OWED.length ? [[JSON.stringify(["owe",OWED]), ()=>{ const o = OWED[0], T = o.d===fmtOf("en-CA",{timeZone:TZ}).format(new Date()), k = OWED.length-1; return row((T ? "记" : "补昨天")+o.name.replace("（假的）","")+"的进度", (o.left===o.of ? "还没记" : "差 "+o.left+" 位")+(k ? "，另外 "+k+" 班" : ""), "look", ()=>Z.go("days.html?c="+encodeURIComponent(o.c)+"&d="+o.d), "owe"); }]] : [];
/* back from 记进度: what was pressed there is known here at once, without asking Google again */
function owedNow(){ const W = window.MARKS && MARKS.state(); if (!SAMPLE || !W || !W.state) return; owedFrom({...SAMPLE, n:W.n, state:W.state, people:W.people||SAMPLE.people, classes:SAMPLE.classes.map(c=>({...c, students:((W.people||{})[c.id]||c.students).slice()}))}); }
function askOwed(){ if (!window.OWE || (LIVE ? !window.LINK || !LINK.isOpen("rec") : !window.FAKE)) return; return ASK("sample").then(v=>{ const W = LIVE && window.MARKS && MARKS.state(); if (SAMPLE && W && W.n>v.n) return owedNow(); owedFrom(v); }).catch(()=>{}); }
function owedFrom(v){ const s0 = v, L = OWE.list(v.classes, v.state, v.today, v.off), own = LIVE ? joined(LASTV, v).items.filter(x=>x.act==="note" && x.state!=="done").map(x=>x.cls) : DEMO && demoWho ? replay(shift(DEMO, demoWho)).items.filter(x=>x.act==="note" && x.state!=="done").map(x=>x.cls) : [], k = JSON.stringify([L, own, v.state[v.today], v.classes.map(c=>c.students.length)]); if (k===owedK) return; owedK = k; SAMPLE = v; ALLOWED = L;
  /* a class that has its own line among the tasks (记五年级…) is not said a second time */
  OWED = L.filter(o=>!(o.d===v.today && own.includes(o.c))); try { const n = navigator; if (n.setAppBadge) L.length ? n.setAppBadge(L.length).catch(()=>{}) : n.clearAppBadge().catch(()=>{}); } catch {} if (s0.look) OWED = []; seen = ""; if (LIVE) { if (gotAt && LASTV) take(joined(LASTV)); return; } if (gotAt && demoWho && HOME.isConnected) demoTake(); }
/* with the real programs: 今天 also knows the classes of today from 记进度 itself. A class that 大C has a line for is not said twice; one that is written down is done, whoever wrote the line */
/* 审题 from 小知's own program (Desk.gs). LASTD = its last answer: what is to be looked at, and what was sent, from whichever phone. deskSay = why there is none */
let LASTD = null, deskSay = "", deskAsk = null, deskN = 0;   // deskN: goes up with every send and 撤回. A list that left before that is old when it comes, and is asked for again
function askDesk(){ if (!LIVE || !window.LINK || !LINK.desk()) return Promise.resolve(); if (!deskAsk) { const n0 = deskN; let old = false; deskAsk = LINK.call("zhi","desk").then(d=>{ if (n0!==deskN) { old = true; return; } if (!d || !Array.isArray(d.papers) || !d.sent) throw Object.assign(new Error("审题的名单不完整。"),{said:true}); Object.values(d.sent).forEach(a=>{ if (/T\d\d:\d\d:\d\d$/.test(a.at)) a.at += "+08:00"; }); LASTD = d; deskSay = ""; }, e=>{ deskSay = e.said ? e.message : "审题的名单还没拿到，看有没有网。"; }).then(()=>{ if (!old && !isShut && gotAt && LASTV) take(joined(LASTV)); }).finally(()=>{ deskAsk = null; if (old) askDesk(); }); } return deskAsk; }
const deskActs = () => { const o = {}; if (LASTD) Object.entries(LASTD.sent).forEach(([id,a])=>{ o["desk-"+id] = {...a, seen:{vers:[a.vers]}}; }); return o; };
function withDesk(v){ if (!LINK.desk() || (!LASTD && !deskSay)) return v; const o = {...v, desk:LASTD ? LASTD.papers : [], items:v.items.map(x=>({...x})) }; o.now = v.now.concat(deskNext(o, v.who)); intoDesk(o, v.who); o.items.push(...deskItem(o, v.who)); return o; }
function joined(v, now){ if (LIVE && window.LINK) v = withDesk(v); const s = now || SAMPLE; if (!LIVE || !window.LINK || !s) return v; const T = s.today, has = (c,n) => OWE.has(s.state, T, c, n), items = v.items.map(x=>{ if (x.act!=="note") return x; const c = s.classes.find(c=>c.id===x.cls); return c && c.students.length && c.students.every(n=>has(c,n)) ? {...x, state:"done", updated:new Date().toISOString(), doneBy:"全班记完"} : x; }), mine = new Set(items.concat(v.now).filter(x=>x.act==="note").map(x=>x.cls));
  if (!s.look) s.classes.filter(c=>s.on.includes(c.id) && c.students.length && !mine.has(c.id)).forEach(c=>{ const got = c.students.filter(n=>has(c,n)).length; items.push({id:"cls-"+c.id, act:"note", cls:c.id, title:"记"+c.name+"做到哪里", on:v.who==="Jr" ? "你" : v.who, day:T, when:OWE.over(T,c,T) ? "下课了，还没记" : c.time, count:c.students.length, ...(got ? {got} : {}), ...(got===c.students.length ? {state:"done", updated:new Date().toISOString(), doneBy:"全班记完"} : {})}); });
  const o = {...v, items, system:v.system.map(x=>({...x}))}; lampsOf(o); return classTimes(o); }
const workSay = x => x.wait || (x.kind==="stuck" ? "太久没有写" : x.on+"，"+ago(x.updated)), workRow = x => { const m = workSay(x); return [JSON.stringify(["k",x.id,verb(x),m,x.step]), ()=>row(verb(x), m, x.kind==="stuck"||x.late?"look":"", ()=>toSheet("see-"+x.id))]; };
/* ---- a question ---- what 大C would take, why, and its weak point with the way round it; every answer is one press, and can be taken back. The one 大C would take is the bright button, never pressed by itself.
   A press in the first moment after the card came is not taken: it was meant for what stood there before (greenfield Pane #2072 does the same) */
const putBack = id => { if (LIVE) return takeBack(id).then(()=>toast("放回来了。"), e=>toast(e.said && !e.unsure ? e.message : "还没收到确认，可能撤了，可能没有。再打开看。")); const d = acted(); delete d[id]; try { keep("demoActs",JSON.stringify(d)); } catch { return toast("没放回来，再按一次。"); } again(); toast("放回来了。"); };
const advice = x => [x.best && x.why && [["大C 建议"+x.best+"："], x.why], x.weak && [["弱点："], x.weak+(x.fix ? "解决："+x.fix : "")]].filter(Boolean).map(([[k],t])=>{ const p = el("p","ad"); p.append(el("b",null,k), t); return p; });
const picks = (x, go) => { const L = x.pick.slice(0,3); if (L.includes(x.best)) L.sort((a,b)=>(b===x.best)-(a===x.best)); return L.map(t=>{ const b = button(t, t===x.best ? "main" : "side", ()=>go(t,b)); return b; }); };
function askCard(x){ const n = el("section","ask"), f = el("div","af"), an = el("div","an"), at = performance.now(), t = byTime(x), req = stamp(), seen = seenOf(x); an.append(el("h3",null,verb(x))); if (t) an.append(el("span","m "+mark(x),t)); n.append(an, ...advice(x));
  if (!x.best && (x.step||x.next)) n.append(el("p","ad",x.step||x.next));
  if ((x.papers||[]).length) f.append(button("看卷","main",()=>toSheet("do-"+x.id)));
  else f.append(...picks(x, async (t,b)=>{ if (performance.now()-at<600 || saving[x.id]) return; saving[x.id] = true; const all = [...f.children], was = b.textContent; all.forEach(k=>k.disabled = true); b.textContent = "在存…";
    try { await save({id:x.id, what:"ok", say:t, seen, req}); delete saving[x.id]; again(); toast("记下了："+t, ()=>putBack(x.id)); }
    catch (e) { delete saving[x.id]; if (e && e.moved) { again(); return toast("没存到。这件刚刚改过，再看一次。"); } all.forEach(k=>k.disabled = false); b.textContent = was; toast("没存到："+(e && e.said ? e.message : "没有网")+"。再按一次就好。"); } }));
  n.append(f); return n; }
/* where it stands: 出好 → 审过 → 你印. Only for what has steps written */
const track = x => steps(x).slice(1);

/* ---- 系统 ---- a lamp for every part. ok = lit, with a ✓; the others say in words what they are, and 没查 is never lit */
const SAYS = { ok:"好", you:"等你", watch:"要看", bad:"坏了", none:"没查" };
const lamps = () => (data.system||[]).slice().sort((a,b)=>(a.order||0)-(b.order||0)).map(x=>{ const l = live(x); return {x, old:l.old, state: x.need && !l.old && l.state!=="bad" ? "you" : l.state}; });
function lamp(state, big){ const n = el("i","lamp "+state+(big?" xl":"")); n.append(state==="ok" ? svg(TICK) : state==="you" ? svg("M12 7.2v5.4l3.4 2") : state==="none" ? svg("M9 9.4a3 3 0 1 1 4.7 2.5c-1.1.7-1.7 1.3-1.7 2.5|M12 17.7v.1") : state==="sent" ? svg("M12 17V7.4|M7.8 11.4L12 7.2l4.2 4.2") : state==="bad" ? svg("M8.4 8.4l7.2 7.2|M15.6 8.4l-7.2 7.2") : svg("M12 7.4v5.4|M12 16.2v.1")); return n; }
function sysSay(){ const L = lamps(); if (!L.length) return { big:"看不到灯", sub:"灯的资料没有来。「今天」的单照样看得到。" }; const c = s => L.filter(r=>r.state===s).length, bad = c("bad"), you = c("you"), look = c("watch"), none = c("none"), t = L.map(r=>r.x.checked).filter(ok).map(Date.parse), last = t.length ? new Date(Math.max(...t)).toISOString() : "";
  const big = bad ? (bad===1 ? L.find(r=>r.state==="bad").x.name+"坏了" : num2(bad)+"样坏了") : you && look ? num2(you+look)+"样要看" : you ? num2(you)+"样等你" : look ? num2(look)+"样要看" : none ? num2(none)+"样没查" : "全部都好";
  const rest = [c("ok") && num2(c("ok"))+"样好", !/没查/.test(big) && none && num2(none)+"样没查"].filter(Boolean).join("，"); return { big, sub: rest+(rest ? "。" : "")+(last ? (dayNo(new Date(last))===dayNo(new Date()) ? "" : short(last)+" ")+clock(last)+" 查的。" : "") }; }
function drawSystem(){
  data.system = data.system||[]; if (WHO!=="Jr") return drawTop(); data.system.forEach(x=>x.id = String(x.id).split("/").pop());
  const L = lamps(), need = L.filter(r=>r.state!=="ok" && r.state!=="none"), good = L.filter(r=>r.state==="ok"), none = L.filter(r=>r.state==="none"), o = {bad:0,you:1,watch:2}; need.sort((a,b)=>o[a.state]-o[b.state]);
  if (window.zhiBar) window.zhiBar.badge(need.length ? need.length+" 样要看" : "", need.length);
  const to = r => r.state==="you" && r.x.go && LIST && LIST.you.some(x=>x.id===r.x.go) ? "do-"+r.x.go : "part-"+r.x.id;   // what waits for a person leads to the act itself
  const what = r => r.state==="you" ? r.x.need : r.x.now, k = r => [r.x.id,r.x.name,r.state,what(r),to(r)];
  const card = (r,i) => [JSON.stringify([...k(r),"card",i]), ()=>{ const b = row(what(r)||r.x.name, r.x.name+" · "+SAYS[r.state], r.state==="you"?"you":"look", ()=>r.x.goto ? Z.go(r.x.goto) : toSheet(to(r)), "lead"); b.insertBefore(lamp(r.state,true), b.querySelector(".rt")); return b; }];
  /* what is good lies together in one quiet card; what waits stands above it */
  fill($("need"), need.map(card)); fill($("none"), none.length ? [[JSON.stringify(["none",...none.map(r=>r.x.name)]), ()=>row(num2(none.length)+"样没查", none.map(r=>r.x.name).join("、"), "", ()=>toSheet("unseen"), "thin")]] : []); $("goodh").hidden = $("noneh").hidden = true;
    fill($("good"), good.length ? [[JSON.stringify(good.map(r=>r.x.name)), ()=>{ const b = el("button","quiet"), t = el("span","qt"), h = el("span","qb"); b.type = "button"; h.setAttribute("aria-hidden","true"); h.append(lamp("ok")); t.append(el("span","tn",(good.length===L.length ? "全部" : num2(good.length)+"样")+"都好"), el("span","tw",good.map(r=>r.x.name).join("、"))); b.append(h, t, svg(CHEV,"chev")); b.onclick = () => toSheet("good"); return b; }]] : []);
  drawTop();
}
function doors(){ if (WHO!=="Jr") return fill($("doors"),[]); const D = [["next","接下来",LIST.mine.length+" 件"],["done","做完",LIST.done.length+" 件"],["rules","规矩",(data.rules||[]).length+" 条"]];
  fill($("doors"), D.map(([id,n,m])=>[id+m, ()=>{ const b = el("button","door"); b.type = "button"; b.append(el("span","n",n), el("span","m",m)); b.onclick = () => toSheet(id); return b; }])); }

/* ---- the sheet ---- one at a time, from below; the phone's Back, a press outside and ✕ all close it. Its name stands in the address (#today/do-x), so Back is Back */
/* the address holds no task's own number, only a tag made from it, so that nothing can be read in the phone's history (小V V-012, 3) */
const tag = id => { let h = 2166136261; for (const c of String(id)) h = Math.imul(h^c.codePointAt(0),16777619); return "t"+(h>>>0).toString(36); }, tasks = () => LIST ? LIST.near.concat(LIST.rest, LIST.work, deskAll()) : [], taskOf = id => LIST && LIST.near.concat(LIST.rest, deskAll()).find(x=>x.id===id);
const real = s => { const les = /^les-(.+)$/.exec(s), go = les && tasks().find(x=>x.lesson===les[1]); if (go) return "do-"+go.id;   // a lesson that waits for her opens where 看到了 is
  const m = /^(do|see)-(.+)$/.exec(s), x = m && tasks().find(x=>tag(x.id)===m[2]); return x ? m[1]+"-"+x.id : s; }, veil = s => { const m = /^(do|see)-(.+)$/.exec(s); return m ? m[1]+"-"+tag(m[2]) : s; };
const sheet = $("sheet"), spot0 = () => { const [v,s] = location.hash.slice(1).split("/"); return { v: v==="sys" && WHO==="Jr" ? "sys" : "today", s: real(plain(s)) }; }, plain = s => { try { return s ? decodeURIComponent(s) : ""; } catch { return ""; } }, depth = () => (history.state && history.state.d)||0; let shownSheet = "", opener = null;   // depth = how many sheets lie over the page; kept with the address itself
/* a sheet that was opened from another place (要印 in 记进度) closes back to that place, not to 今天 */
const cameFrom = () => { const h = history.state||{}, f = h.from; return f && f!=="today" && (h.deep || (!depth() && spot0().s)) ? f : ""; };   // only if it was the sheet itself that he came for, not 今天
function toSheet(s){ opener = document.activeElement; history.pushState({d:depth()+1, from:cameFrom(), deep:!!cameFrom()}, "", "#"+spot0().v+"/"+encodeURIComponent(veil(s))); route(); }
function offSheet(){ if (!Z.at("today") || !spot0().s) return; if (depth() || cameFrom()) history.back(); else location.replace("#"+spot0().v); }
const goHome = () => { if (!Z.at("today") || !spot0().s) return; if (depth() || cameFrom()) history.go(-depth()-(cameFrom() ? 1 : 0)); else location.replace("#"+spot0().v); };
/* new data while a sheet is open: a list is written again, a thing that is gone closes. What is being saved is left alone.
   A task that says something else now (another paper, a new version, other words) is covered at once: what was on the screen cannot be ticked any more, and the new one opens only on a press (小V V-012, 2) */
const seenOf = x => ({ act:x.act||"", papers:x.papers||[], vers:x.vers||[], faces:x.faces||[], names:x.labels||[], words:[verb(x), x.step||x.next||"", x.url||""] }), same2 = (a,b) => JSON.stringify(a)===JSON.stringify(b); let sheetSeen = null;
function freshSheet(){ const s = shownSheet, kind = s.split("-")[0]; if (!s || !sheet.open || Object.keys(saving).length || !$("yes").hidden) return;
  if (kind==="do") { const x = taskOf(s.slice(3)); if (!x) { toast("刚才那件已经不在单上了。"); return goHome(); } if (same2(seenOf(x),sheetSeen)) return;
    sheetSeen = null; sheet.className = ""; $("st").textContent = "这件刚刚改过"; $("sb").replaceChildren(el("p","n","现在是："+verb(x)), el("p",null,"刚才看的是旧的，没有算做完。")); $("sf").replaceChildren(button("看新的","main",()=>{ shownSheet = ""; route(); })); $("sf").hidden = false; $("sb").scrollTop = 0; return; }
  const c = contents(s); if (!c) return goHome(); const y = $("sb").scrollTop; $("st").textContent = c.title; $("sb").replaceChildren(...c.body); $("sf").replaceChildren(...(c.foot||[])); $("sf").hidden = !(c.foot||[]).length; $("sb").scrollTop = y; }
function route(){ if (!data.items || !Z.at("today")) return; const {v,s} = spot0(); if (v!==view) show(v); if (window.zhiBar) window.zhiBar.at(v==="sys"?"sys":"today"); if (s===shownSheet && sheet.open===!!s) return; shownSheet = s;
  if (!s) { if (sheet.open) sheet.close(); if (opener && opener.isConnected) opener.focus({preventScroll:true}); opener = null; return; }
  const c = contents(s); if (!c) return location.replace("#"+v); if (c.foot && $("st").textContent!==c.title && sheet.contains($("toast"))) $("toast").hidden = true; if (/^do-/.test(s)) sheetSeen = seenOf(taskOf(s.slice(3))); if (location.hash!=="#"+v+"/"+encodeURIComponent(veil(s))) history.replaceState(history.state,"","#"+v+"/"+encodeURIComponent(veil(s))); sheet.className = c.full ? "full" : ""; $("st").textContent = c.title; $("sb").replaceChildren(...c.body); $("sf").replaceChildren(...(c.foot||[])); $("sf").hidden = !(c.foot||[]).length; $("sb").scrollTop = 0; if (!sheet.open) sheet.showModal(); $("st").focus({preventScroll:true}); }
addEventListener("hashchange", route); $("sx").onclick = offSheet; sheet.addEventListener("click", e=>{ if (e.target===sheet) offSheet(); }); sheet.addEventListener("close", ()=>{ const t = sheet.querySelector("#toast"); if (t) sheet.after(t); if (shownSheet && spot0().s===shownSheet) offSheet(); });
const lines = (rows, none) => { const u = el("ul","ls"); if (!rows.length) return el("p","none",none||"没有。"); rows.forEach(([t,n,w,c])=>{ const i = el("li"); i.append(el("span","n",n)); const m = [t,w].filter(Boolean); if (m.length) i.append(el("span","m "+(c||""),m.join(" · "))); u.append(i); }); return u; };
const part2 = (h, rows) => rows.length ? [el("h3","sh",h), lines(rows)] : [];
function contents(s){
  const [kind, ...r] = s.split("-"), id = r.join("-"), by = (a,b)=>(a.order||0)-(b.order||0);
  if (s==="desk") return deskSheet(); if (kind==="sent") return sentSheet(id);
  if (kind==="do") { const x = taskOf(id); return x && act(x); }
  if (kind==="see") { const x = LIST.work.find(x=>x.id===id); return x && { title:verb(x), body:[el("p","m"+(x.late?" look":""),workSay(x)), ...steps(x), el("p","m",x.late ? "按了，可是没有人回。去聊天跟大C 讲一声，讲这个名字就可以。" : x.wait ? "按了已经存好。大C 收到了，这里会自己变。" : x.on==="你" ? "这件是你在做。" : "这件是"+x.on+"在做，你先不用做什么。")] }; }
  if (kind==="part") { const l = lamps().find(l=>l.x.id===id); if (!l) return null; const {x,state,old} = l, h = el("div","ph"), known = state!=="none", was = !known && old && x.state!=="none" && x.now && x.now!==SAYS.none;   // 没查 says no hour, only what was seen the last time, if ever
    h.append(lamp(state,true), el("span","n",SAYS[state])); return { title:x.name, body:[h, known && el("p",null, state==="you" ? x.need : x.now), state!=="ok" && el("p",null,x.fix || (state==="you" ? "" : "大C 会去看。要你做的时候，会出现在「今天」。")), x.stop && el("p",null,"停了的话："+x.stop), ok(x.checked) && (state!=="none" ? el("p","m",short(x.checked)+" "+clock(x.checked)+" 查的") : was && el("p","m","上次查到："+x.now+"，"+short(x.checked)+" "+clock(x.checked)))].filter(Boolean) }; }
  if (s==="asks") { const Q = decide(); if (!Q.length) return null; const b = el("div","rowsin"); Q.forEach(x=>b.append(waitRow(x,false)[1]())); return { title:"要你定", body:[b] }; }
  if (s==="more") { const F = LIST.near.concat(LIST.rest).filter(x=>FOLD.includes(x.id)), b = el("div","rowsin"), day = x => mine(x) && (away(x)!=null || x.soon), put = (h,L,make) => { if (!L.length) return; b.append(el("h3","sh",h)); L.forEach(x=>b.append(make(x))); }, w = x => waitRow(x,false)[1](); if (less && OWED.length) b.append(oweRow()[0][1]());
    put("要你做", F.filter(day).sort(byDue), w); put("还没排日子", F.filter(x=>mine(x) && !day(x)), w); put("等妈妈", F.filter(x=>!mine(x)), w); put("正在做", LIST.work, x=>workRow(x)[1]()); const lr = lessonRow(); const shown = t => [...HOME.querySelectorAll("#rest .row,#side .row")].some(n=>n.offsetParent && n.textContent.includes(t)), nw = newsRow(true); if (nw && !shown("新闻")) b.append(nw[1]()); const no = newsOld(); if (no) b.append(no); const so = studyOld(); if (so && !shown("研究 ")) studyRow() ? b.prepend(so) : b.append(so); /* a new one stands first, else a short computer screen hides it (2-Jan); one he has seen goes below */
    if (lr && !shown("这个星期的课")) b.append(lr[1]()); return { title:"另外的", body:[b] }; }
  if (s==="good") { const b = el("div","rowsin"); lamps().filter(r=>r.state==="ok").forEach(r=>{ const w = row(r.x.name, r.x.now, "", ()=>toSheet("part-"+r.x.id), "bd"); w.insertBefore(lamp("ok"), w.firstChild); b.append(w); }); return { title:"好的", body:[b] }; }
  if (s==="unseen") { const b = el("div","rowsin"); lamps().filter(r=>r.state==="none").forEach(r=>{ const w = row(r.x.name, "", "", ()=>toSheet("part-"+r.x.id), "bd"); w.insertBefore(lamp("none"), w.firstChild); b.append(w); }); return { title:"没查", body:[el("p","m","没有看，所以不知道好不好。"), b] }; }
  if (s==="install") return { title:"放上主屏幕", body:[howInstall(), el("p","m","放好以后，从主屏幕打开，再打一次密码。")], foot:[button("知道了","main",()=>{ closeInstall(); offSheet(); fit(); })] };
  if (s==="next") { const G = {a:[],b:[],c:[],d:[]}; LIST.mine.forEach(x=>{ const d = away(x), w = byTime(x); G[d==null ? (x.lane==="jan"?"c":"d") : d<2 ? "a" : d<8 ? "b" : "c"].push([d==null ? "" : d<2 ? w : short(x.due||x.day), verb(x), /大C/.test(x.on) ? "" : x.on]); }); return { title:"接下来", body:[...part2("今天和明天",G.a), ...part2("七天内",G.b), ...part2("以后",G.c), ...part2("还没排日子",G.d), !LIST.mine.length && el("p","none","没有。")].filter(Boolean) }; }
  if (s==="done") { const G = [[],[],[]], t = dayNo(new Date()); LIST.done.forEach(x=>{ const n = t-dayNo(new Date(x.updated)); G[Math.min(2,Math.max(0,n))].push([n>1 ? short(x.updated) : clock(x.updated), "✓ "+(x.title||verb(x)), x.doneBy||""]); }); return { title:"做完", body:[...part2("今天",G[0]), ...part2("昨天",G[1]), ...part2("更早",G[2]), !LIST.done.length && el("p","none","最近十四天没有。")].filter(Boolean) }; }
  if (kind==="news") return newsSheet(id); if (s==="studies") return studyList(); if (kind==="study") return studySheet(id);
  if (s==="lessons") return lessonsSheet(); if (kind==="les") return lessonSheet(id); if (s==="notice") return noticeSheet();
  if (s==="rules") return { title:"规矩", body:data.rules.slice().sort(by).map(r=>{ const d = el("div","rule"); d.append(el("h3","n",r.title), el("p",null,r.text)); const go = outside(r.url); if (go) { const a = el("a",null,r.link||"打开"); a.href = go; a.target = "_blank"; a.rel = "noopener"; d.append(a); } return d; }) };
  return null;
}
const button = (t, cls, go) => { const b = el("button","btn "+cls,t); b.type = "button"; b.onclick = go; return b; };

/* ---- doing it ---- the thing itself, and the one press that finishes it. ✓ comes only after it is saved */
const faces = {};   // the faces that came, for as long as this page is open; by version too, so that a changed paper is asked for again
const opens = u => new Promise(r=>{ const im = new Image(); im.onload = () => r(im.naturalWidth>0); im.onerror = () => r(false); im.src = u; });
async function face(id, n, ver, q){ const k = id+"/"+ver+"/"+n; if (faces[k]) return faces[k]; const u = LIVE && q ? await LINK.call("zhi","deskFace",[q]) : LIVE ? await askFn("big", id+(n>1?"-p"+n:"")) : (n<=({"DEMO-B":9,"DEMO-H":3,"DEMO-J":4}[id]||2) && /^DEMO-[A-Z]\d?$/.test(id) ? "papers/"+id+"-"+n+".jpg" : ""); if (!u || !await opens(u)) return ""; return faces[k] = u; }
/* all faces of all papers of a task, one after the other; answers with what is not there. How many there must be is what the list of papers says, never what happened to come (小V V-012, 2) */
async function gather(x, each){ const no = []; for (let j=0;j<x.papers.length;j++) { const want = +(x.faces||[])[j]||0, name = "「"+((x.labels||[])[j]||x.papers[j])+"」", miss = []; if (!want) { no.push(name+"不知道有几面"); continue; }
  const of1 = i => LIVE && x.desk ? face(x.papers[j], i, x.fv[j][i-1], {id:x.desk.id, n:i, ver:x.fv[j][i-1]}) : face(x.papers[j], i, (x.vers||[])[j]||""), come = [], start = i => { if (i<=want && !come[i]) { come[i] = of1(i); come[i].catch(()=>{}); } };   // two are fetched ahead, so that nobody waits for each one in turn; they are shown in their order
  for (let i=1;i<=want;i++) { start(i); start(i+1); start(i+2); const u = await come[i]; if (u) each(j,i,u); else miss.push(i); } if (miss.length) no.push(miss.length===want ? name+"没有图" : name+"少了第 "+miss.join("、")+" 面"); } return no; }
/* the papers to print, to look at; done() answers what is still wrong with them, or "" */
function showPapers(x, names){ const all = el("div","papers"), figs = x.papers.map((p,i)=>{ const f = el("figure","paper"), g = el("div","faces"); if (names[i]) f.append(el("figcaption",null,names[i])); f.append(g); all.append(f); return g; }), wait = el("p","m","卷在来…"); all.append(wait); let say = "卷还没有全部拿到，等一下。";
  gather(x, (j,i,u)=>{ const b = el("button","fc"), im = el("img"); b.type = "button"; b.setAttribute("aria-label","第 "+i+" 面，按一下放大或缩小"); im.alt = (names[j]||"卷")+"，第 "+i+" 面"; im.src = u; b.append(im); b.onclick = () => { const z = b.classList.toggle("zoom"); if (z) b.scrollLeft = b.scrollWidth*.1; }; figs[j].append(b); })
    .then(no=>{ say = no.length ? no.join("，")+"。先不要印，跟大C 讲一声。" : ""; }, e=>{ say = "卷没拿到："+(e.said ? e.message : "没有网")+"。关掉再开。"; }).then(()=>{ wait.textContent = say; wait.className = "err"; wait.hidden = !say; });
  return { all, wrong:()=>say }; }
function act(x){
  const papers = Array.isArray(x.papers) ? x.papers : [], names = Array.isArray(x.labels) ? x.labels : [], note = el("p","err"); note.setAttribute("role","alert"); note.hidden = true;
  const top = [el("p","m "+mark(x), [byTime(x), whose(x)].filter(Boolean).join(" · "))].filter(n=>n.textContent), seen = seenOf(x), req = stamp();   // req = this one act, the same when it is pressed again after a miss
  const send = async (what, say, btn, pins, last, fine) => { if (saving[x.id]) return; saving[x.id] = true; note.hidden = true; const t = btn.textContent, all = [...$("sf").querySelectorAll("button")]; all.forEach(b=>b.disabled = true); btn.textContent = "在存…";
    try { await save({id:x.id, what, say, pins, last, fine, seen, req}); delete saving[x.id]; finish(x, what); } catch (e) { delete saving[x.id]; if (e && e.moved) return shownSheet==="do-"+x.id ? freshSheet() : toast("没存到："+verb(x)+"。这件刚刚改过，再打开看。"); const lost = LIVE && !(e && e.said && !e.unsure); if (shownSheet!=="do-"+x.id || !btn.isConnected) return toast((lost ? "还没收到确认：" : "没存到：")+verb(x)+"。再打开看。"); all.forEach(b=>b.disabled = false); btn.textContent = t; note.textContent = lost ? "还没收到确认，可能存了，可能没有。再按一次，不会变成两份。" : "没存到："+(e && e.said ? e.message.replace(/。$/,"") : "没有网")+(e && e.said && /已经送/.test(e.message) ? "。" : "。还在这里，再按一次就好。"); note.hidden = false; note.scrollIntoView({block:"nearest"}); freshSheet(); } };
  const main = (t,w) => { const b = button(t,"main",()=>send(w,"",b)); return b; };
  if (Array.isArray(x.stops)) top.push(...track(x));
  if (x.act==="lesson") { const c = lessonSheet(x.lesson); return c && { full:c.full, title:c.title, body:[...c.body, note], foot:[main("看到了","ok")] }; }
  if (x.act==="read") return { title:verb(x), body:[...top, el("p",null,x.step||""), lines((x.made||[]).map(t=>["",t])), el("p","m","要改，在聊天里跟大C 讲。发给家长、花钱、印、删、上线，也只在聊天里问你，这里按了不算。"), note], foot:[main("看好了","ok")] };
  /* one word is enough: the answers are the buttons. With a paper beside it when it is about one (认不出是谁的) */
  if (isPick(x)) { const P = papers.length ? showPapers(x, []) : null; return { full:!!P, title:verb(x), body:[...top, (x.step||x.next) && el("p",null,x.step||x.next), ...advice(x), P && P.all, note].filter(Boolean), foot:picks(x,(t,b)=>send("ok",t,b)) }; }
  if (x.act==="note") return { title:verb(x), body:[...top, el("p",null,x.step||x.next||"全班记完，这件会自己不见。"), note], foot:[button("去记进度","main",()=>Z.go(noteAt(x)))] };
  if (x.act==="look" && papers.length) return review(x, papers, names, top, note, send);
  if (x.act==="print" && papers.length) { const P = showPapers(x, names), pdf = LIVE ? outside(x.pdf) : "outside.html", b = button("印好了","main",()=>{ const w = P.wrong(); if (w) { note.textContent = w; note.hidden = false; note.scrollIntoView({block:"nearest"}); return; } send("ok","",b); }); return { full:true, title:verb(x), body:[...top, el("p",null,x.step||x.next||""), P.all, note], foot:[pdf && button("打开来印","side",()=>window.open(pdf,"_blank","noopener")), b].filter(Boolean) }; }
  const what = el("p",null,x.step||x.next||"还没有写要怎样做，问大C。"), go = outside(x.url);
  if (go) { const ask = el("p","n","做完了吗？"), foot = [button("打开"+(x.link||"那一页"),"main",()=>{ window.open(go,"_blank","noopener"); away1(); })]; ask.hidden = true;
    const away1 = () => { ask.hidden = false; const yes = main("做完了","ok"); $("sf").replaceChildren(button("再打开","side",()=>window.open(go,"_blank","noopener")), yes); };   // it opened outside: nobody here can see whether it is done, so it asks
    return { title:verb(x), body:[...top, what, ask, note], foot }; }
  return { title:verb(x), body:[...top, what, el("p","m","这件不在小知里面做。做好了回来按一下。"), note], foot:[main("做完了","ok")] };
}
/* only our own places may be opened from a row */
const outside = u => { if (typeof u!=="string") return ""; if (!LIVE && u==="outside.html") return u; try { const a = new URL(u); return a.protocol==="https:" && !a.username && !a.port && /^(docs\.google\.com|drive\.google\.com|claude\.ai|jrchan-lab\.github\.io)$/.test(a.hostname) ? a.href : ""; } catch { return ""; } };
/* where a finished act goes. With real data: a function on the Google program that writes one line with who pressed (not made yet), so until then it says so */
const saving = {};   // one at a time for each thing, also when its sheet was closed meanwhile
let PAUSED = false;   // the program holds this person's list back: then nothing may say that all is done
let failOnce = Q.has("fail");
/* kept = written and read back; anything else is told, never ticked (小V V-012, 2) */
function keep(k,v){ let back = null; try { sessionStorage.setItem(k,v); back = sessionStorage.getItem(k); } catch {} if (back!==v) throw Object.assign(new Error("这部手机放不进去"),{said:true}); }
async function save(a){
  if (LIVE && window.LINK && a.id.startsWith("desk-") && LASTD) { const id = a.id.slice(5), q = {id, vers:a.seen.vers[0], what:a.what, say:a.say, last:a.last, fine:a.fine, pins:a.pins, req:a.req}; let r; deskN++; try { r = await LINK.call("zhi","deskSend",[q]); } catch (e) { if (e.said && !e.unsure && /刚刚改过/.test(e.message)) e.moved = true; askDesk(); throw e; } finally { deskN++; }
    if (r.off) throw Object.assign(new Error("这一次撤回过了，再打开送"),{said:true}); LASTD.sent[id] = {req:a.req, by:WHO, at:r.at+"+08:00", what:a.what, vers:q.vers, say:a.say||"", last:a.last||"", fine:a.fine||[], pins:a.pins||[], got:false, word:"等确认"}; return; }
  if (LIVE) throw Object.assign(new Error("真资料还没接上这个按钮"),{said:true});
  await new Promise(r=>setTimeout(r,450)); if (failOnce) { failOnce = false; throw new Error("net"); }
  const d = acted(); if (d[a.id] && d[a.id].req===a.req) return;   // the same press once more: it is already there
  demoTake(); const now = taskOf(a.id); if (!now || !same2(seenOf(now),a.seen)) throw Object.assign(new Error("这件刚刚改过"),{said:true, moved:true});   // as the program will have to: what was looked at must still be what is there
  d[a.id] = {what:a.what, say:a.say, pins:a.pins, last:a.last, fine:a.fine, seen:a.seen, req:a.req, by:WHO, at:new Date().toISOString()}; keep("demoActs", JSON.stringify(d));
}
/* the example is joined up: a paper that was looked at and is fine comes back as one to print, a printed one can be written down in 记进度, and what is written there stands on the pupil's card */
/* 撤回 on the real program: one more line there, and only while 大C has not read it */
function takeBack(id){ const a = acted()[id]; if (!a) return Promise.resolve(); deskN++; return LINK.call("zhi","deskBack",[{req:a.req}]).then(()=>{ deskN++; if (LASTD) delete LASTD.sent[id.slice(5)]; take(joined(LASTV)); }, e=>{ deskN++; const b = LASTD && LASTD.sent[id.slice(5)]; if (!e.said || e.unsure) askDesk(); else if (b && /^大C 已经/.test(e.message)) b.got = true; throw e; }); }
const acted = () => { if (LIVE) return deskActs(); try { return JSON.parse(sget("demoActs"))||{}; } catch { return {}; } };
/* the made-up list with what was pressed here: 可以 / 印好了 = done, 要改 = 大C's turn, never done */
function replay(v){ v.items = v.items.concat(deskNext(v, demoWho)); const d = acted(), good = id => d[id] && d[id].what==="ok"; v.items = v.items.filter(x=>!x.after || good(x.after)); v.items = v.items.map(x=>{ if (x.act==="note" && SAMPLE) { const c = SAMPLE.classes.find(c=>c.id===x.cls), S = SAMPLE.state[SAMPLE.today]||{}, all = c ? c.students : [], got = all.filter(n=>{ const r = S[x.cls+"|"+n]; return r && (r.absent || Object.keys(r.papers).length); }).length, over = c && OWE.over(SAMPLE.today, c, SAMPLE.today); return all.length && got>=all.length ? {...x, state:"done", updated:new Date().toISOString(), doneBy:"全班记完"} : {...x, count:all.length||x.count, ...(got ? {got} : {}), ...(over ? {when:"下课了，还没记"} : {})}; }
  if (x.act==="note") { const day = fmtOf("en-CA",{timeZone:TZ}).format(new Date()), S = new Map(); let L = []; try { L = JSON.parse(sget("demoPress"))||[]; } catch {} L.filter(r=>r.cls===x.cls && r.date===day).forEach(r=>S.set(r.name, r.status!=="清掉")); const got = [...S.values()].filter(Boolean).length; return got>=x.count ? {...x, state:"done", updated:new Date().toISOString(), doneBy:"全班记完"} : got ? {...x, got} : x; }
  const a = d[x.id]; return !a ? x : a.what==="ok" ? {...x, state:"done", updated:a.at, on:a.by, doneBy:a.say ? a.by+"选了"+a.say : a.by+"按的"} : {...x, title:"改："+(x.title||x.do), do:"改："+verb(x), on:"大C", who:"", lane:"own", due:"", dueText:"", act:"", step:"要改："+a.say, updated:a.at}; }); intoDesk(v, demoWho); v.items.push(...deskItem(v, demoWho)); lampsOf(v); v.system.forEach(s=>{ const a = s.go && d[s.go]; if (a && a.what==="ok") { s.need = ""; s.state = "ok"; s.now = "好了"; s.checked = a.at; } }); return v; }
/* 系统 says the same as the other places: 记进度 from what is written down, 拍照收卷 from what was photographed. Before, these two lamps were written by hand and said 都有记 while a class was still missing */
function lampsOf(v){ const S = id => (v.system||[]).find(s=>String(s.id).split("/").pop()===id), now = new Date().toISOString(), p = S("progress"), c = S("scan"), who = v.items.find(x=>x.id==="demo-who" && x.state!=="done"), box = window.BOX ? BOX.list().length : 0;
  if (p && SAMPLE) { const n = ALLOWED.length, o = ALLOWED[0]; p.checked = now; p.state = n ? "watch" : "ok"; p.now = !n ? "都有记" : n>1 ? num2(n)+"班还没记" : (o.d===kl(0) ? "" : "昨天")+o.name.replace("（假的）","")+(o.left===o.of ? "还没记" : "差 "+o.left+" 位"); if (n) p.goto = "days.html?c="+encodeURIComponent(o.c)+"&d="+o.d; }
  if (c && box) { c.checked = now; c.state = "watch"; c.now = box+" 份卷还没送"; c.goto = "scan.html"; } else if (c && who) { c.checked = now; c.need = "认一份卷"; c.go = "demo-who"; } }
/* the classes on the line are those of 记进度, with their real hours, not one 上课 written by hand */
function classTimes(v){ if (!SAMPLE) return v; const T = [], at = t => { const p = String(t).split("–"), m = /(\d+):(\d+)\s*(AM|PM)?/.exec(p[0]), h = m && (m[3] || (/[AP]M/.exec(p[1]||"")||[])[0]); return m ? String(m[1]%12+(h==="PM" ? 12 : 0)).padStart(2,"0")+":"+m[2] : ""; };
  [kl(0), kl(1)].forEach(d=>{ if ((SAMPLE.off||[]).includes(d)) return; const G = {}; SAMPLE.classes.filter(c=>OWE.held(d, c, SAMPLE.off)).forEach(c=>{ const t = at(c.time); if (t) (G[t] = G[t]||[]).push(c); });
    Object.keys(G).forEach(t=>{ const N = G[t].map(c=>c.name.replace("（假的）","")), y = N.every(n=>/年级$/.test(n)), say = N.length===1 ? N[0] : y && N.length<4 ? N.map(n=>n.replace("年级","")).join("、")+"年级" : N.length===2 && !y ? N.join("、") : N.length+" 班"; T.push({id:"class"+d+t, at:t, dates:[d], title:[...say].length>6 ? N.length+" 班" : say, note:N.join("、")+"上课", see:"both"}); }); });
  v.times = v.times.filter(t=>t.id!=="class").concat(T); return v; }
let toastT = 0;
/* over an open sheet it has to stand inside it: what lies outside a modal sheet is seen by nobody and takes no press */
function toast(text, undo){ const t = $("toast"), within = sheet.contains(t); if (sheet.open && !within) sheet.append(t); else if (!sheet.open && within) sheet.after(t); clearTimeout(toastT); t.replaceChildren(el("span",null,text)); if (undo) t.append(button("撤回","undo",()=>{ t.hidden = true; undo(); })); t.hidden = false; toastT = setTimeout(()=>{ t.hidden = true; }, undo ? 8000 : 4000); }
const draftOf = x => JSON.stringify([x.id, x.papers, x.vers]);   // marks belong to one version of a paper
function finish(x, what){ delete drafts[draftOf(x)]; deskKeep();
  const good = what==="ok", after = () => { again(); scrollTo({top:0}); const nx = good && WHO==="Jr" && LIST.you.find(y=>y.after===x.id);
    toast(what==="ok" && acted()[x.id] && acted()[x.id].say ? "记下了："+acted()[x.id].say : x.desk ? x.desk.name+"："+(good ? "可以印" : "要改")+"，存好了。"+(deskWait().length ? "还有 "+deskWait().length+" 份" : "全部送了") : nx ? "做完了。下一步："+verb(nx) : good ? "做完："+verb(x) : "大C 会改，改好再给你看。", ()=>putBack(x.id)); };
  if (shownSheet!=="do-"+x.id) return after();   // gone back meanwhile: nothing is laid over what is open now
  const o = $("yes"); o.className = good ? "" : "sent"; o.replaceChildren(good ? lamp("ok",true) : lamp("sent",true), el("p","big",good ? (Array.isArray(x.pick) ? "记下了" : ({print:"印好了",look:"可以了",read:"看好了",lesson:"看到了"})[x.act] || "做完了") : "交给大C")); o.hidden = false; sheet.append(o);
  setTimeout(()=>{ if (shownSheet==="do-"+x.id) x.desk||x.inDesk ? (depth()>1 ? history.back() : location.replace("#today/desk")) : goHome(); setTimeout(()=>{ o.hidden = true; after(); },60); }, quiet() ? 500 : 1150);
}

function show(v){ view = v; stage.classList.toggle("sys", v==="sys"); document.body.dataset.v = v; $("parts").hidden = v!=="sys"; $("today").hidden = v==="sys"; sky.hidden = v==="sys"; part = null; free = null; sel = "now"; scrollTo({top:0}); if (STOPS.length) { words(); if (v!=="sys") { marks(); labels(); size(); jump(); fit(); } } }

/* ==== 新闻 (JR chose 1甲 2只有我 3甲, 29-Dec; the way it is shown was not liked, so written again 31-Dec with the real posts) ====
   One morning = one file (see gs/news.gs): a first line, at most three 教育 and one 长见识. Only for Jr: 妈妈's answer never holds any news.
   Closed, each one is a headline, one or two sentences and how many sources: that mark stands at the top, because a box about sources further down is not seen (Center for Media Engagement, 321 readers, 2020: 34% and 21% remembered it). A press opens the rest where it stands.
   It has an end, and one press for all of it: 看完了. 急 is never written by hand: it is worked out from the day the thing starts. Only what touches our classes within seven days has it. */
const SOON = 7, NEWS = "demoNews", LATE = 10, daysTo = d => ok(d) ? dayNo(new Date(d+"T12:00:00+08:00"))-dayNo(new Date()) : null;
const pressing = x => { const n = daysTo(x.from); return x.hits===true && n!=null && n>=0 && n<=SOON; };
const mornings = () => (WHO==="Jr" && Array.isArray(data.news) ? data.news : []).filter(m=>m && ok(m.day) && Array.isArray(m.items) && m.items.length).sort((a,b)=>a.day<b.day ? 1 : -1).slice(0,7), items = m => m.items.slice(0,4).sort((a,b)=>pressing(b)-pressing(a));
const told = () => { try { return JSON.parse(sget(NEWS))||{}; } catch { return {}; } }, wrote = t => { try { keep(NEWS, JSON.stringify(t)); return true; } catch (e) { toast("没存到："+e.message+"。再按一次。"); return false; } };
const read1 = m => !!(told().read||{})[m.day], unread = () => { const m = mornings()[0]; return m && !read1(m) ? m : null; }, noon = d => d+"T12:00:00+08:00";
const mDay = m => { const n = daysTo(m.day); return n===0 ? "今天的新闻" : n===-1 ? "昨天的新闻" : short(noon(m.day))+" 的新闻"; }, behind = m => { const n = daysTo(m.day); return n<0 && (n<-1 || +fmtOf("en-GB",{hour:"2-digit",hour12:false,timeZone:"Asia/Kuala_Lumpur"}).format(new Date())>=LATE); };
const starts = x => { const n = daysTo(x.from); return n==null ? "" : n<0 ? "已经开始了" : n===0 ? "今天开始" : n===1 ? "明天开始" : short(noon(x.from))+" 开始"; };
const flag = () => { const n = el("b","ji","急"); n.prepend(svg(TRI)); return n; };
/* how many who do not copy one another. Not written = one: the careful side */
const mark2 = x => { if (x.none) return el("span","mk one","没有来源，是猜的"); const two = x.two===true, n = el("span","mk"+(two ? "" : " one")), d = el("i"); d.setAttribute("aria-hidden","true"); d.append(el("b"), el("b")); n.append(d, el("span",null,two ? "两个来源对过" : "只有一个来源")); return n; };
/* the card on 今天: how many, and the first headline; slim = one line, for a small screen or beside something urgent. What waits for a person has the room first */
function newsRow(slim){ const m = unread(); if (!m) return null; const L = items(m), x = L[0], hot = L.some(pressing), n = mDay(m)+" "+L.length+" 条", k = ["news",slim,n,x.what,hot];
  return [JSON.stringify(k), ()=>{ if (slim) { const b = row(n,"","",()=>toSheet("news"),"thin"); if (hot) b.querySelector(".rt").append(flag()); return b; }
    const b = el("button","quiet news"), t = el("span","qt"), h = el("span","nk"); b.type = "button"; h.append(el("span",null,n)); if (hot) h.append(flag()); t.append(h, el("span","tn",x.what)); b.append(t, svg(CHEV,"chev")); b.onclick = () => toSheet("news"); return b; }]; }
/* read already: it can still be found, under 另外 */
const newsOld = () => { const m = mornings()[0]; return m && !unread() ? row("新闻", behind(m) ? "今天的还没到" : "看过了", "", ()=>toSheet("news"), "thin") : null; };
const wide1 = {};   // which ones are open, for as long as this page is
/* a paper's own address: opened only on a press, and where it leads is written beside its name */
const paper = u => { try { const a = new URL(u); return a.protocol==="https:" && !a.username && !a.password && !a.port && /^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(a.hostname) ? { go:a.href, at:a.hostname.replace(/^www\./,"") } : null; } catch { return null; } };
const nb = t => t.replace(/(\d) (?=[A-Z][a-z]{2}\b)/g,"$1\u00a0");   // 4 Jan stays on one line
const hl = t => { const n = el("span","nh"); n.append(el("mark",null,nb(t))); return n; };   // the line a marker leaves
function story(x){ const s = el("section","nw"), b = el("button","nt"), top = el("span","nk"), more = el("div","nm"), say = (k,t,one) => { if (!t) return; const p = el("p","kv"); p.append(el("span","k",k), el("span",null,t)); if (one) p.lastChild.append(el("small",null,"只有一个来源")); more.append(p); };
  s.dataset.id = x.id; b.type = "button"; more.id = "nm-"+x.id; b.setAttribute("aria-controls",more.id); if (pressing(x)) top.append(flag()); top.append(el("span",null,[x.kind, starts(x), x.years].filter(Boolean).join(" · ")), mark2(x)); const tie = [["跟我们", x.us && x.us+(x.guess ? "这是猜的。" : "")], ["下一步", x.next]], key = typeof x.key==="string" && x.key.trim();
  /* 重点 (JR 1-Jan-2027: 「可能比较多咨询，重点划分出来」): closed = the one sentence, what it is to us, how many sources. What happened, who said it and where stand behind the press. No key written: the headline and the text, as before */
  if (key) { s.classList.add("key"); b.append(top, hl(key)); [["跟我们",x.us,x.guess],["下一步",x.next]].forEach(([k,t,g])=>{ if (!t) return; const p = el("span","nx"); p.append(el("span","k",k+"："), nb(t)); if (g) p.append(el("span","k","（猜的）")); b.append(p); }); const o = el("span","no",x.src && x.src.length ? "细节和原文" : "细节"); o.append(svg(CHEV,"chev")); b.append(o); say("什么事", x.text); }
  else b.append(top, el("span","nh",x.what), el("span","nx",x.text), svg(CHEV,"chev"));
  (x.points||[]).forEach(p=>say(p.k,p.t,p.one)); if (!key) tie.forEach(([k,t])=>say(k,t));
  if (x.word) { const w = el("p","wd"); w.append(el("b",null,"一个词，"+x.word.w), el("span",null,x.word.t)); more.append(w); }
  if (x.two!==true) { say("谁讲的", x.who); say("大C 看", x.view); }
  const L = (x.src||[]).map(o=>[o.n,paper(o.u)]).filter(o=>o[0]); if (L.length) { const u = el("div","srcs"); u.append(el("span","k","原文")); L.forEach(([n,p])=>{ const a = el(p ? "a" : "span","src"); a.append(el("span",null,n), p && p.at!==n.toLowerCase() ? el("small",null,p.at) : ""); if (p) { a.href = p.go; a.target = "_blank"; a.rel = "noopener noreferrer"; } u.append(a); }); more.append(u); }
  if (x.ask) more.append(el("p","aq",x.ask));
  if (x.job) more.append(hand(x));
  const set = o => { wide1[x.id] = o; b.setAttribute("aria-expanded",o); more.hidden = !o; }; b.onclick = () => set(more.hidden); set(!!wide1[x.id]); s.append(b, more); return s; }
/* 交给大C: only where there is something to do */
function hand(x){ const a = told()[x.id], d = el("div","nd"); if (!a) { const f = el("div","nf"); f.append(button("交给大C",pressing(x) ? "main" : "side give",()=>answer(x,"give"))); return f; }
  const w = el("span"); w.append(el("span","n","交给大C"), el("span","m",handSay(x,a))); d.append(lamp("sent"), w); if (Date.now()-Date.parse(a.at)<STEP[0]) d.append(button("撤回","z",()=>answer(x,null))); return d; }
function newsSheet(day){ const M = mornings(), i = day ? M.findIndex(m=>m.day===day) : 0, m = M[i]; if (!m) return null; const L = items(m), old = M[i+1], new1 = i>0, B = [el("p","m",short(noon(m.day))+(ok((m.at||"").slice(0,10)) ? "，"+clock(m.at) : ""))];
  if (!i && behind(m) && LIVE) B.push(el("p","look","今天的还没到。聊天里可能有，去看一看。"));
  B.push(el("p","nl",m.lead)); if (m.fix) { const f = el("p","kv fx"); f.append(el("span","k","改正"), el("span",null,m.fix)); B.push(f); }
  const g = el("div","ng"); L.forEach(x=>g.append(story(x))); B.push(g);
  const e = el("div","ne"); (m.wait||[]).forEach(t=>e.append(el("p","m","还在等："+t))); if ((m.shut||[]).length) e.append(el("p","m","打不开："+m.shut.join("、"))); if (!LIVE) e.append(el("p","m","新闻是真的。测试版要大C 每天放进来，现在有 "+M.length+" 天。"));
  e.append(el("p","m end","就这 "+L.length+" 条。")); if (old) e.append(button("看 "+short(noon(old.day))+" 的","z",()=>toSheet("news-"+old.day))); B.push(e);
  return { title:"新闻", body:B, foot:[!new1 && !read1(m) ? button("看完了","main",()=>{ const t = told(); (t.read = t.read||{})[m.day] = new Date().toISOString(); if (!wrote(t)) return; seen = ""; fit(); goHome(); }) : button(new1 ? "回最新的" : "回今天","main",()=>new1 ? offSheet() : goHome())] }; }

/* ---- 交给大C ---- a pretend answer, so that the way can be seen: 你交 → 大C收到 → 准备好 → 你看.
   "Handed over" and "大C has it" are two different things and are never said as one. ?deaf = nobody answers. */
const STEP = [7000, 16000], HAND = ["你交","大C收到","准备好","你看"], deaf = Q.has("deaf"); let handT = 0;
const howFar = a => { const n = Date.now()-Date.parse(a.at); return deaf ? (n<STEP[0] ? 1 : 9) : n<STEP[0] ? 1 : n<STEP[1] ? 2 : 3; };
const handSay = (x,a) => { const s = howFar(a); return s===1 ? "送出了，大C 还没收到" : s===9 ? "大C 一直没收到，去聊天讲一声" : s===2 ? "大C 收到了，在准备" : "准备好了，在「今天」等你看"; };
function answer(x, what){ if (LIVE) return toast("真资料还没接上这个按钮。"); const t = told(); if (what) t[x.id] = {what, at:new Date().toISOString(), req:stamp()}; else delete t[x.id]; if (wrote(t)) demoTake(); }
/* what was handed over stands in the same list as every other thing, with the same four steps */
function handOver(v){ const t = told(), done = acted(); clearTimeout(handT); let next = 0;
  (Array.isArray(v.news) ? v.news : []).flatMap(m=>m.items||[]).forEach(x=>{ const a = t[x.id]; if (!a || a.what!=="give") return; const id = "news-"+x.id, n = howFar(a), age = Date.now()-Date.parse(a.at); if (done[id] && n!==3) return; STEP.forEach(s=>{ if (age<s) next = Math.min(next||9e9, s-age); });
    const base = {id, title:x.job, do:x.job, stops:HAND, at:Math.min(n===9 ? 1 : n,3), updated:new Date(Date.parse(a.at)+(n===2 ? STEP[0] : n===3 ? STEP[1] : 0)).toISOString()};
    v.items.push(n===3 ? {...base, do:"看"+x.job, lane:"jr", soon:true, order:50, act:"read", made:x.made, step:"从新闻来的："+x.what} : {...base, state:"work", by:"大C", wait:n===2 ? "" : n===9 ? "没收到" : "送出了，还没收到", late:n===9, step:x.next}); });
  if (next) handT = setTimeout(()=>{ if (!Object.keys(saving).length) demoTake(); }, next+60); return v; }

/* ==== 研究 (JR 2-Jan-2027: 「你可以做好像新闻这样我们放入小知给我运作和看」) ====
   One finished piece of research, shown as a morning of news is: the answer in one line, then what there is to choose, then each reason as a card with how many sources. Only for Jr.
   One press chooses, and what was chosen stands among the things to do. 先不选 puts it under 另外, where it can still be found. */
const STUDY = "demoStudy", studies = () => (WHO==="Jr" && Array.isArray(data.studies) ? data.studies : []).filter(s=>s && s.id && s.lead).sort((a,b)=>a.day<b.day ? 1 : -1);
const chose = () => { try { return JSON.parse(sget(STUDY))||{}; } catch { return {}; } }, setStudy = f => { const t = chose(); f(t); try { keep(STUDY, JSON.stringify(t)); return true; } catch (e) { toast("没存到："+e.message+"。再按一次。"); return false; } };
const pickOf = s => { const a = chose()[s.id]; return a && a.pick ? (s.picks||[]).find(p=>p.t===a.pick)||null : null; }, fresh1 = () => studies().filter(s=>!chose()[s.id]);
const studyGo = L => toSheet(L.length===1 ? "study-"+L[0].id : "studies"), studyMeta = s => { const p = pickOf(s); return p ? "选了"+p.t : (s.picks||[]).length ? "还没选" : "看过了"; };
/* on 今天 only while it is new */
function studyRow(){ const L = fresh1(); return L.length ? [JSON.stringify(["study",L.map(s=>s.id)]), ()=>row("研究 "+L.length+" 份", "", "", ()=>studyGo(L), "thin")] : null; }
const studyOld = () => { const L = studies(); return L.length ? row("研究", fresh1().length ? "新的 "+fresh1().length+" 份" : L.length===1 ? studyMeta(L[0]) : L.length+" 份", "", ()=>studyGo(L), "thin") : null; };
const studyList = () => { const b = el("div","rowsin"); studies().forEach(s=>b.append(row(s.name, chose()[s.id] ? studyMeta(s) : "新的", "", ()=>toSheet("study-"+s.id)))); return b.children.length ? { title:"研究", body:[b] } : null; };
function studySheet(id){ const s = studies().find(s=>s.id===id); if (!s) return null; const p = pickOf(s), P = s.picks||[], B = [el("p","m",short(noon(s.day))+"，"+s.name), el("p","nl",s.lead), ...advice(s)];
  if (p) { const d = el("div","nd"), w = el("span"); w.append(el("span","n","选了"+p.t), el("span","m",LIVE ? "" : p.by==="大C" ? "大C 去做，在「今天」看得到" : "放进「今天」要做的事了")); d.append(lamp("ok"), w); if (!((acted()["study-"+s.id]||{}).what)) d.append(button("撤回","z",()=>{ if (setStudy(t=>{ delete t[s.id]; })) demoTake(); })); B.push(d); }
  else if (P.length) { const g = el("div","pk"); g.append(el("h3","sh","选一样")); P.forEach(q=>{ const r = el("p","kv"); r.append(el("span","k",q.t), el("span",null,q.get)); if (q.cost) r.lastChild.append(el("small",null,"但是："+q.cost)); g.append(r); }); B.push(g); }
  if (s.items.length) { const g = el("div","ng"); s.items.forEach(x=>g.append(story(x))); B.push(el("h3","sh","为什么"), g); }
  const e = el("div","ne"), go = s.doc && paper(s.doc); if (go) { const a = el("a","src","看整份"); a.href = go.go; a.target = "_blank"; a.rel = "noopener noreferrer"; e.append(a); } (s.wait||[]).forEach(t=>e.append(el("p","m","还不知道："+t))); if (!LIVE) e.append(el("p","m","假的例子，只是给你看样子。")); B.push(e);
  const done = (t, then) => { if (setStudy(x=>{ x[s.id] = {...t, at:new Date().toISOString()}; })) { seen = ""; then(); } };
  if (!p && P.length) e.append(button("先不选","z",()=>done({}, ()=>{ fit(); goHome(); })));
  return { title:"研究", body:B, foot: p || !P.length ? [button("回今天","main",()=>{ if (!chose()[s.id]) return done({}, ()=>{ fit(); goHome(); }); goHome(); })] : [...picks({pick:P.map(q=>q.t), best:s.best}, t=>LIVE ? toast("在聊天讲一句就可以：「"+s.name+"，选"+t+"」") : done({pick:t}, ()=>{ demoTake(); goHome(); toast("选了"+t+"。要做的事多了一件："+P.find(q=>q.t===t).do); }))] }; }
/* what was chosen stands in the same list as every other thing */
function studyIn(v){ const t = chose(); (Array.isArray(v.studies) ? v.studies : []).forEach(s=>{ const a = t[s.id], p = a && a.pick && (s.picks||[]).find(p=>p.t===a.pick); if (!p) return; const b = {id:"study-"+s.id, title:p.do, do:p.do, lane:"jr", soon:true, order:40, updated:a.at, step:p.first||"", next:"从研究来的："+s.name}; v.items.push(p.by==="大C" ? {...b, state:"work", by:"大C", step:b.next} : b); }); return v; }

/* ==== 这个星期的课 (JR, 29-Dec 3:11 PM:「我们准备课程，妈妈那边有通知，所以需要那个 app 的同步」) ====
   One list of lessons, the same for Jr and 妈妈: what is taught, the stand-in sheet, and how far the paper is. The five steps, the three notices and what stays out are from the 代课 thread's list (4-小知要显示什么, 29-Dec), a proposal, not Jr's words.
   A lesson 妈妈 stands in for becomes one thing for her to look at the moment it is 审过; she presses 看到了 and Jr sees that. A phone's own notice can be missed, so 看到了 is the proof, never the notice.
   One lesson: {id, day, from:"14:30", to, cls, sub, who, was:<who usually teaches>, teach, stop, last, lastOn, bring:[], sheet:<number of the paper>, label, faces, count, by:{ok,print}, printed:{at,by}, at:0-5, seen:<when>}. at = how many of LSTEP are done. */
const LSTEP = ["定了","出好","审过","印好","上完"], OKED = 3, PRINTED = 4, lessons = () => (data.lessons||[]).filter(l=>dayNo(new Date(lAt(l)))>=dayNo(new Date())).sort((a,b)=>(a.day+a.from).localeCompare(b.day+b.from));
const lAt = l => l.day+"T"+l.from+":00+08:00", lName = l => l.cls+l.sub, hhmm = t => clock("2026-01-01T"+t+":00+08:00"), stands = l => !!l.was && l.was!==l.who, lWhen = l => dayName(lAt(l))+" "+hhmm(l.from).replace(/ [AP]M$/, hhmm(l.from).slice(-2)===hhmm(l.to).slice(-2) ? "" : "$&")+"–"+hhmm(l.to);
const dueOf = (l,k) => l.by && l.by[k] ? dayNo(new Date(l.by[k]+"T12:00:00+08:00"))-dayNo(new Date()) : null, late = l => l.at<PRINTED && ((n=>n!=null && n<0)(dueOf(l, l.at<OKED ? "ok" : "print")) || dayNo(new Date(lAt(l)))-dayNo(new Date())<=0);
const byDay = (l,k) => { const n = dueOf(l,k); return n==null ? "" : n<0 ? "迟了" : dayName(l.by[k]+"T12:00:00+08:00")+"前"; };
/* where it stands, in a few words */
const lSay = l => (l.at>=PRINTED ? "印好了" : l.at===OKED ? "审过了，"+byDay(l,"print")+"印" : l.at===2 ? (WHO==="Jr" ? "等你审，" : "Jr 还没审，")+byDay(l,"ok") : "大C 在准备，"+byDay(l,"ok")+"审")+(stands(l) && l.at>=OKED ? "，"+(l.seen ? (WHO==="Jr" ? l.who+"看到了" : "你看过了") : (WHO==="Jr" ? l.who : "你")+"还没看") : "");
const lKind = l => late(l) ? "look" : (WHO==="Jr" ? l.at===2 : stands(l) && l.who===WHO && l.at>=OKED && !l.seen) ? "you" : "";
function lessonSum(){ const L = lessons(); if (!L.length) return null; const mine = L.filter(l=>lKind(l)==="you").length, no = L.filter(l=>l.at<PRINTED).length; return [L.length+" 堂"+(mine ? "，"+mine+" 堂等你"+(WHO==="Jr" ? "审" : "看") : no ? "，"+no+" 堂还没印" : "，都印好了"), L.some(l=>lKind(l)==="look") ? "look" : mine ? "you" : ""]; }
function lessonRow(){ const s = lessonSum(); return s && [JSON.stringify(["les",...s]), ()=>row("这个星期的课", s[0], s[1], ()=>toSheet("lessons"), "thin")]; }
const rowL = l => row(lName(l), lWhen(l)+" · "+lSay(l), lKind(l), ()=>toSheet("les-"+l.id), "les");
/* first the three things one asks at the door of the class: when, what, and where to stop. Then the steps, then the rest, small (JR, 29-Dec: 「几点这些好像不是很明显」) */
const lessonKey = l => { const d = el("div","lk"), put = (k,v,c) => { if (!v) return; const x = el("div",c); const w = el("b"); v = [].concat(v); w.append(v[0]); if (v[1]) w.append(" ", el("span","nw1",v[1])); x.append(el("small",null,k), w); d.append(x); }; const t = lWhen(l), i = t.indexOf(" "); put("几点", [t.slice(0,i), t.slice(i+1)]); put("教什么", l.teach); put("做到这里停", l.stop, "stop"); return d; };
function lessonBody(l){ const d = el("div","lm"), me = n => n===WHO ? "你" : n==="Jr" ? " Jr " : n, kv = (k,v) => { if (v) d.append(el("span",null,k), el("div",null,v)); };
  kv("谁教", (stands(l) ? me(l.who)+"代课，本来"+me(l.was)+"教" : me(l.who)).trim()); kv("上次", l.last && l.last+(l.lastOn ? "，"+short(l.lastOn+"T12:00:00+08:00")+" 记的" : ""));
  kv("纸", l.at<2 ? "还没出好" : l.label+(l.count ? "，"+l.count+" 份" : "")+"，"+(l.at>=PRINTED ? "印好了"+(l.printed ? "，"+dayName(l.printed.at)+" "+clock(l.printed.at)+" "+me(l.printed.by).trimStart()+"按的" : "") : l.at===OKED ? byDay(l,"print")+"印" : "还没审")); kv("要带", (l.bring||[]).join("、")); return d; }
/* a step that is done is filled, one that is not yet is empty; no light on what is still to come: 上完 lit the day before read as finished */
const lTrack = l => { const t = track({stops:LSTEP, at:l.at}); t.forEach(x=>x.querySelectorAll("li").forEach((s,i)=>{ s.className = i<l.at ? "past" : "yet"; s.removeAttribute("aria-current"); })); return t; };
function lessonSheet(id){ const l = lessons().find(l=>l.id===id); if (!l) return null; const pages = l.at>=OKED && l.sheet ? showPapers({papers:[l.sheet], labels:[l.label], faces:[l.faces], vers:[""]}, ["代课纸"]) : null, go = LIST && LIST.near.concat(LIST.rest).find(x=>x.lesson===l.id || (WHO==="Jr" && (x.id===l.look || x.id===l.print)));
  return { full:!!pages, title:lName(l), body:[lessonKey(l), late(l) && el("p","look","迟了：还没"+(l.at<OKED ? "审" : "印")+"。"), ...lTrack(l), lessonBody(l), pages && pages.all].filter(Boolean), foot:go ? [button(verb(go),"main",()=>toSheet("do-"+go.id))] : [] }; }
function lessonsSheet(){ const L = lessons(); if (!L.length) return null; const b = el("div","rowsin"); L.forEach(l=>b.append(rowL(l)));
  return { title:"这个星期的课", body:[b, el("p","m",WHO==="Jr" ? "审过了，妈妈的小知就会出现。纸印好，她那边也会变。" : "Jr 审过了，这里就会变。看了按「看到了」，Jr 就知道。"), row("手机会响吗", "试一下", "", ()=>toSheet("notice"), "thin")] }; }
/* what 妈妈 has to look at: made from the lesson itself, so that it can never say something else than the lesson does */
function lessonIn(v){ const d = acted(), good = id => d[id] && d[id].what==="ok"; (v.lessons||[]).forEach(l=>{ if (l.look && l.at===2 && good(l.look)) l.at = OKED; if (l.print && l.at===OKED && good(l.print)) { l.at = PRINTED; l.printed = {at:d[l.print].at, by:d[l.print].by}; } const s = d["seen-"+l.id]; if (s && s.what==="ok") l.seen = s.at;
    if (WHO1()==="妈妈" && stands(l) && l.who==="妈妈" && l.at>=OKED && !l.seen) v.items.push({id:"seen-"+l.id, title:"看"+lName(l)+"的课", do:"看"+lName(l)+"的课", lane:"jr", on:"妈妈", order:0, due:lAt(l), act:"lesson", lesson:l.id, step:"Jr 审过了。", updated:new Date().toISOString()}); }); return v; }
const WHO1 = () => demoWho || WHO;

/* ---- 手机会不会响 ---- only what this very phone can do. The notice of the example is made by the phone itself, five seconds later; a real one, from one phone to the other, needs a key on the Google side and is not made */
const alone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone===true, isPhoneApple = () => /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform==="MacIntel" && navigator.maxTouchPoints>1);
function noticeSheet(){ const say = el("p","n"), can = "Notification" in window && "serviceWorker" in navigator, p = can ? Notification.permission : "no", b = button("试一下","main",tryNotice);
  say.id = "nsay"; say.textContent = !can ? (isPhoneApple() && !alone() ? "iPhone 要先放上主屏幕，从主屏幕打开，才会响。" : "这部机不会响。") : p==="denied" ? "这部机关掉了小知的通知。去手机的设定，找小知，打开通知。" : "按「试一下」，准小知通知，然后关掉画面等五秒。"+(isPhoneApple() ? "iPhone 关了画面可能不响，要从外面送来的才算。" : "");
  return { title:"手机会响吗", body:[say, el("h3","sh","还没记进度"), el("p","m","晚上 10 点左右，今天有班还没记才响。隔天早上 8 点半左右，还没补才再响一次。都记了就不响。"), el("h3","sh","有新的课"), el("p","m","星期日晚上一次，讲下个星期。换"+(WHO==="Jr" ? "妈妈" : "你")+"代课，马上一次。印好了又改，也一次。"), el("p","m","响的时候不讲学生和哪一班，锁着的画面别人也看得到。"), el("p","m","现在是这部机自己响给你看。"+(WHO==="Jr" ? "你审好，妈妈的手机" : "Jr 审好，你的手机")+"真的会响，那条先用假资料试。"), can && p!=="denied" && row("从外面响一次","大C 送来","",tryOutside,"thin")].filter(Boolean), foot:can && p!=="denied" ? [b] : [] }; }
async function tryNotice(e){ const b = e && e.currentTarget, say = t => { const n = $("nsay"); if (n) n.textContent = t; }; if (b) b.disabled = true;
  try { const p = await Notification.requestPermission(); if (p!=="granted") { say(p==="denied" ? "没有准。要响的话，去手机的设定打开小知的通知。" : "还没有准，再按一次。"); if (b) b.disabled = p==="denied"; return; }
    say("好，现在关掉画面，等五秒。"); const r = await navigator.serviceWorker.ready; await nap(5000); await r.showNotification("小知", {body:"今天有班还没记，打开看。（试一下）", icon:"icons/round2-192.png", badge:"icons/round2-96.png", tag:"mark", data:"#today"}); say("响了吗？没有响，看手机是不是静音，或开了勿扰。"); if (b) b.disabled = false; }
  catch (x) { say("这部机没有响成："+(x && x.message || "不知道为什么")+"。"); if (b) b.disabled = false; } }
/* ---- the same, but from outside: this phone gets an address of its own from its maker's push service; Jr hands it to 大C once and 大C rings it (ring.mjs). TRYKEY = the public half of a throw-away key: only its other half, which is not here, can ring. Android only for now: Apple's service cannot be reached from where 大C works */
const TRYKEY = "BLGglF-_uLH_JFpBqqcyCnttMtcT0THGa5Jht2YHpmDSV5WJuJtDOFJGCaz4doyaGhXv9o-wHYQtLbmBQ7UBTzY";
async function tryOutside(){ const say = t => { const n = $("nsay"); if (n) n.textContent = t; }, f = $("sf");
  try { if (!("PushManager" in window)) return say(isPhoneApple() && !alone() ? "iPhone 要先放上主屏幕，从主屏幕打开。" : "这部机收不到外面的通知。"); if (await Notification.requestPermission()!=="granted") return say("还没有准。去手机的设定打开小知的通知。");
    say("在拿这部手机的地址…"); const r = await navigator.serviceWorker.ready, was = await r.pushManager.getSubscription(); if (was) await was.unsubscribe(); const s = await r.pushManager.subscribe({userVisibleOnly:true, applicationServerKey:TRYKEY});
    if (/apple/.test(new URL(s.endpoint).host)) { await s.unsubscribe(); return say("iPhone 这条，大C 现在还送不到。先用 Android 试。"); }
    say("好了。按「抄地址」，贴给大C，它就响这部手机。"); f.replaceChildren(button("抄地址","main",()=>navigator.clipboard.writeText(s.endpoint).then(()=>say("抄好了。贴给大C，关掉画面等。"),()=>say("抄不到，再按一次。")))); f.hidden = false; }
  catch (x) { say("拿不到地址："+(x && x.message || "不知道为什么")+"。"); } }

/* ==== 审卷 inside 小知 (JR, 28-Dec 10:19 PM; a sample with a made-up paper) ====
   Face by face: 没问题, or a press on the very place; what is wrong is one press more, words only if wanted. One button at the end sends it, with who it was.
   The faces come from the Google program after the password, never from the public page. What is marked is kept in this window only, until it is sent.
   JR, 29-Dec: 「前提是确保不会 sense 不到我们按的地方」. So: a press on the paper always marks, whatever was pressed before; a slow press and a finger that shakes a little count too; the place is where the finger came down; what does not become a mark is said. */
const KINDS = ["问法怪","有错","太难","看不清"], QKINDS = ["问法怪","有错","太难","看不懂"], WHOLE = ["题目","字体","排版","图","空位"], drafts = {}, MOST = 40, RING = 11, SHAKE = 12;   // RING = px, the half of the ring; a press inside a ring means that ring, just outside it is a new place
let slid = 0, slidAt = -1e9; const slide = () => { slid++; slidAt = performance.now(); }; document.addEventListener("scroll", slide, {capture:true,passive:true}); if (window.visualViewport) visualViewport.addEventListener("scroll", slide, {passive:true});
/* a press = down and up again at nearly the same place, with nothing sliding meanwhile. A finger that slides, that stops a page still sliding, or two fingers: no press */
function onPress(pad, hit){ let d = null; const no = () => { d = null; };
  pad.onpointerdown = e => { if (!e.isPrimary || e.button) return no(); const r = pad.getBoundingClientRect(); d = performance.now()-slidAt<80 ? null : { id:e.pointerId, x:e.clientX, y:e.clientY, n:slid, px:(e.clientX-r.left)/r.width*100, py:(e.clientY-r.top)/r.height*100 }; };
  pad.onpointermove = e => { if (d && e.pointerId===d.id && Math.hypot(e.clientX-d.x,e.clientY-d.y)>SHAKE) no(); }; pad.onpointercancel = no; pad.oncontextmenu = e => e.preventDefault();
  pad.onpointerup = e => { const q = d; no(); if (q && q.id===e.pointerId && q.n===slid) hit(q.px, q.py); }; }
/* how dark the paper is, as a small grid, so that a number is put where nothing is printed */
function inkOf(im){ try { const w = 160, h = Math.round(w*im.naturalHeight/im.naturalWidth), c = el("canvas"), x = c.getContext("2d",{willReadFrequently:true}); c.width = w; c.height = h; x.drawImage(im,0,0,w,h); const p = x.getImageData(0,0,w,h).data; return { w, h, at:(l,t,r,b)=>{ let s = 0, n = 0; for (let j=Math.max(0,Math.floor(t*h)); j<Math.min(h,Math.ceil(b*h)); j++) for (let i=Math.max(0,Math.floor(l*w)); i<Math.min(w,Math.ceil(r*w)); i++) { const k = (j*w+i)*4; s += 255-(p[k]+p[k+1]+p[k+2])/3; n++; } return n ? s/n/255 : 1; } }; } catch { return null; } }
/* the number stands beside its ring: of the places around it the one with the least print, off the other rings and numbers, and on the paper */
function beside(p, W, H, wide, ink, taken){ const w = wide, h = 20, X = p.x/100*W, Y = p.y/100*H, hit = (a,b) => Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1])); let best = null;
  [0,10,22].forEach((far,f)=>[[1,-1],[1,0],[1,1],[0,-1],[0,1],[-1,-1],[-1,0],[-1,1]].forEach(([i,j],o)=>{ const d = i&&j ? 7 : RING+2, cx = X+i*(d+far+w/2), cy = Y+j*(d+far+h/2), b = [cx-w/2,cy-h/2,cx+w/2,cy+h/2], out = w*h-hit(b,[0,0,W,H]);
    const s = (ink ? ink.at(b[0]/W,b[1]/H,b[2]/W,b[3]/H) : 0)*6 + taken.reduce((n,t)=>n+hit(b,t),0)/(w*h)*8 + out/(w*h)*20 + f*.25 + o*.01; if (!best || s<best.s) best = { s, b, dx:cx-X, dy:cy-Y }; })); return best; }
function review(x, papers, names, top, note, send){
  const dk = draftOf(x), D = drafts[dk] || (drafts[dk] = { f:{}, say:"" }), list = el("div","rvs"), main = button("可以印","main",()=>go()), all = [];   // all = the faces that are really there
  const lab = el("label","n","还想讲什么？（可不填）"), ta = el("textarea"), tail = el("div","fix"); ta.id = "say"; lab.htmlFor = "say"; ta.rows = 2; ta.maxLength = 500; ta.value = D.say; ta.oninput = () => { D.say = ta.value; count(); }; tail.append(lab, ta);
  const F = k => D.f[k] || (D.f[k] = { ok:false, on:false, pins:[] }), live = k => F(k).ok ? [] : F(k).pins, more = k => { const S = F(k); return S.ok ? [] : [...((S.w||[]).length ? [{ kind:S.w.join("、"), say:"" }] : []), ...Object.entries(S.q||{}).filter(([,q])=>q.k || (q.t||"").trim()).map(([t,q])=>({ q:t, kind:q.k||"", say:(q.t||"").trim() }))]; }, pins = () => all.reduce((n,a)=>n+live(a.k).length+more(a.k).length,0); let loaded = false, lack = "";   // lack = the faces that must be there and are not
  /* the line over the button: always there, so nothing jumps. It speaks of the last mark, and there a wrong one is moved or taken off */
  const tool = el("div","tool"), said = el("span"); said.setAttribute("role","status"); let cur = null, moving = null, off = null;   // cur, moving = {a, p}; off = {a, p, i}, the one just taken off
  const num = p => { let n = 0; for (const a of all) for (const q of live(a.k)) { n++; if (q===p) return n; } return 0; };   // one count through all faces, the same as in what is sent
  function line(t, ...b){ said.textContent = t; tool.replaceChildren(said, ...b); }
  function tell(more){ if (moving) return line("按第 "+num(moving.p)+" 处的新地方", button("不移了","z",()=>{ cur = moving; moving = null; all.forEach(a=>a.draw()); tell(); }));
    if (off) return line("拿掉了", button("放回来","z",()=>{ const o = off; off = null; F(o.a.k).pins.splice(o.i,0,o.p); cur = o; redraw(); }));
    if (cur && num(cur.p)) return line(more || "第 "+num(cur.p)+" 处", button("移动","z",()=>move(cur)), button("拿掉","z",()=>drop(cur)));
    line(more || "哪里要改，就按卷子上哪里"); }
  function redraw(more){ all.forEach(a=>a.draw()); count(); tell(more); }
  function move(m){ moving = m; off = null; redraw(); const n = m.a.ring(m.p); if (n) n.scrollIntoView({block:"center",inline:"center"}); }
  function drop(m){ const L = F(m.a.k).pins, i = L.indexOf(m.p); if (i<0) return; L.splice(i,1); off = { a:m.a, p:m.p, i }; cur = moving = null; redraw(); }
  function hit(a, x, y, W, H){ const S = F(a.k), c = v => +Math.min(100,Math.max(0,v)).toFixed(2); off = null;
    if (moving) { const m = moving, p = m.p, L = F(m.a.k).pins; moving = null; p.x = c(x); p.y = c(y); if (m.a!==a) { L.splice(L.indexOf(p),1); S.ok = false; S.on = true; S.pins.push(p); } cur = { a, p }; return redraw(); }
    const near = live(a.k).map(p=>[Math.hypot((p.x-x)/100*W,(p.y-y)/100*H),p]).filter(q=>q[0]<=RING).sort((q,r)=>q[0]-r[0])[0]; if (near) { cur = { a, p:near[1] }; return redraw("这里已经是第 "+num(near[1])+" 处"); }
    if (S.pins.length>=MOST) { cur = null; return redraw("一面最多 "+MOST+" 处，这一处没有记"); }
    const p = { x:c(x), y:c(y), k:"", t:"" }; S.ok = false; S.on = true; S.pins.push(p); cur = { a, p }; redraw(); }
  function count(){ D.at = Date.now(); deskKeep(); all.forEach(a=>a.tally && a.tally()); const n = pins(); main.textContent = n ? "送出 "+n+" 处要改" : D.say.trim() ? "送出要改的" : "可以印"; }
  function go(){
    const miss = all.find(a=>!F(a.k).ok && !a.was && !F(a.k).pins.length && !more(a.k).length && !(F(a.k).on && D.say.trim())); note.hidden = true;
    if (!loaded) { note.textContent = "卷还没有全部拿到，等一下。一直没来就关掉再开。"; note.hidden = false; tail.append(note); note.scrollIntoView({block:"end"}); return; }
    if (!all.length) { note.textContent = lack; note.hidden = false; tail.append(note); note.scrollIntoView({block:"end"}); return; }
    if (miss) { note.textContent = F(miss.k).on ? miss.name+"：在卷子上按一下要改的地方，"+(x.qs ? "或按下面的字，" : "")+"或在最下面写一句。" : miss.name+"还没看。按「没问题」或「有要改的」。"; note.hidden = false; miss.box.append(note); miss.box.scrollIntoView({block:"end"}); return; }
    let i = 0; const L = all.filter(a=>live(a.k).length+more(a.k).length).map(a=>a.name+"："+[...live(a.k).map(p=>(++i)+" "+[p.k,p.t.trim()].filter(Boolean).join("，")), ...more(a.k).map(m=>[m.q||"整面",m.kind,m.say].filter(Boolean).join("，"))].join("；")); if (D.say.trim()) L.push(D.say.trim());
    tail.append(note); if (lack && !L.length) { note.textContent = lack+"看不全，不能按可以印。"; note.hidden = false; note.scrollIntoView({block:"end"}); return; }
    if (lack) L.push(lack); send(L.length ? "fix" : "ok", L.join("。"), main, all.flatMap(a=>[...live(a.k).map(p=>({ paper:a.p, face:a.i, x:p.x, y:p.y, kind:p.k, say:p.t.trim() })), ...more(a.k).map(m=>({ paper:a.p, face:a.i, ...m }))]), D.say.trim(), all.filter(a=>F(a.k).ok).map(a=>a.i));
  }
  /* the questions of a face: what is wrong with it, its answer, and where it came from with what was changed. Shut until asked for: the paper itself comes first */
  function oneByOne(a, S){
    S.q = S.q||{}; S.w = S.w||[]; const Q = x.qs[0][a.i-1]||[], w = el("div","ks wh"), b = el("div","qs"), open = button("","side oq",()=>{ b.hidden = !b.hidden; open.setAttribute("aria-expanded",!b.hidden); }), mark = () => { S.ok = false; S.on = true; redraw(); };
    w.append(el("span","m","整面")); WHOLE.forEach(t=>{ const c = button(t,"chip",()=>{ const i = S.w.indexOf(t); i<0 ? S.w.push(t) : S.w.splice(i,1); mark(); }); c.dataset.w = t; w.append(c); }); b.hidden = true; open.setAttribute("aria-expanded","false");
    Q.forEach(q=>{ const s = S.q[q.t] = S.q[q.t]||{k:"",t:""}, r = el("div","q1"), c = el("div","ks"), t = el("input"), l = el("div","ql"), out = el("div","ans"); out.hidden = true; let shown = "";
      QKINDS.forEach(k=>{ const n = button(k,"chip",()=>{ s.k = s.k===k ? "" : k; mark(); }); n.dataset.q = q.t; n.dataset.k = k; c.append(n); });
      t.type = "text"; t.maxLength = 200; t.placeholder = "想讲的话"; t.value = s.t; t.setAttribute("aria-label", q.t+"，想讲的话，可不填"); t.oninput = () => { const had = !!s.t.trim(); s.t = t.value; if (!had && s.t.trim()) return mark(); count(); };
      const show = (k,...n) => { shown = shown===k ? "" : k; out.hidden = !shown; out.replaceChildren(...(shown ? n : [])); l.querySelectorAll("button").forEach(z=>z.setAttribute("aria-pressed", z.textContent===shown)); };
      if (q.a) l.append(button("看答案","z",()=>show("看答案", el("p",null,q.a)))); if (q.ref) l.append(button("看原题","z",()=>{ const R = q.ref, L = [el("p",null,(R.none ? "没有原题。" : "原题：")+R.s), R.c && el("p",null,"我们改了："+R.c)].filter(Boolean); if (R.img) face(R.img,1,"",x.desk && {id:x.desk.id, img:R.img}).then(u=>{ if (!u || shown!=="看原题") return; const im = el("img","src"); im.alt = R.s; im.src = u; out.append(im); }); show("看原题", ...L); }));
      const h = el("div","qh"); h.append(el("b",null,q.t), l); r.append(h, out, c, t); b.append(r); });
    a.tally = () => { const n = S.ok ? 0 : Object.values(S.q).filter(q=>q.k || q.t.trim()).length; open.textContent = Q.length+" 题，一题一题看"+(n ? "，讲了 "+n+" 题" : ""); w.hidden = S.ok || !(S.on || S.w.length || S.pins.length); w.querySelectorAll(".chip").forEach(c=>c.setAttribute("aria-pressed", !S.ok && S.w.includes(c.dataset.w))); b.querySelectorAll(".chip").forEach(c=>c.setAttribute("aria-pressed", !S.ok && S.q[c.dataset.q].k===c.dataset.k)); };
    a.tally(); return [w, open, b]; }
  function faceBox(a, src){
    const k = a.k, name = a.name, S = F(k), box = el("section","rv"), h = el("p","rh",name), pic = el("div","fc rf"), pad = el("div","pad"), im = el("img"), bar = el("div","rb"), rows = el("div","rows"), zoom = button("放大","z",()=>{ const z = pic.classList.toggle("zoom"); zoom.textContent = z ? "缩小" : "放大"; place(); }); let ink = null, rings = new Map();
    im.alt = name; im.src = src; im.draggable = false; pad.append(im); pic.append(pad); h.append(zoom);
    const good = button("没问题","pick",()=>{ S.ok = !S.ok; S.on = false; cur = moving = off = null; redraw(); }), bad = button("有要改的","pick",()=>{ S.on = !S.on; S.ok = false; redraw(); });
    onPress(pad, (x,y)=>hit(a, x, y, pad.clientWidth, pad.clientHeight)); a.ring = p => rings.get(p);
    function place(){ const W = pad.clientWidth, H = pad.clientHeight; pad.querySelectorAll(".tag").forEach(n=>n.remove()); if (!W) return; if (!ink && im.naturalWidth) ink = inkOf(im); const L = live(k), taken = L.map(p=>[p.x/100*W-RING,p.y/100*H-RING,p.x/100*W+RING,p.y/100*H+RING]);
      L.forEach(p=>{ const n = num(p), w = n>9 ? 26 : 20, t = el("b","tag",n), q = beside(p,W,H,w,ink,taken); taken.push(q.b); t.style.cssText = `left:${p.x}%;top:${p.y}%;width:${w}px;margin:${q.dy-10}px 0 0 ${q.dx-w/2}px`; pad.append(t); }); }
    a.draw = () => {
      good.setAttribute("aria-pressed", S.ok); bad.setAttribute("aria-pressed", !S.ok && (S.on||S.pins.length>0)); good.replaceChildren(...(S.ok ? [svg(TICK)] : []), "没问题");
      rings.forEach(n=>n.remove()); rings = new Map(); live(k).forEach(p=>{ const n = el("i","pin"+(moving && moving.p===p ? " mv" : cur && cur.p===p ? " cur" : "")); n.style.left = p.x+"%"; n.style.top = p.y+"%"; rings.set(p,n); pad.append(n); }); place();
      rows.replaceChildren(...live(k).map(p=>{ const i = num(p), r = el("div","pr"), c = el("div","ks"), t = el("input"), b = el("div","ph3"), m = { a, p }; KINDS.forEach(k=>{ const b = button(k,"chip",()=>{ p.k = p.k===k ? "" : k; a.draw(); deskKeep(); }); b.setAttribute("aria-pressed", p.k===k); c.append(b); });
        t.type = "text"; t.maxLength = 200; t.placeholder = "想讲的话"; t.value = p.t; t.setAttribute("aria-label", "第 "+i+" 处，想讲的话，可不填"); t.oninput = () => { p.t = t.value; deskKeep(); }; const mv = button("移动","z",()=>move(m)); mv.setAttribute("aria-pressed", !!moving && moving.p===p); b.append(t, mv, button("拿掉","z",()=>drop(m))); const h = el("div","ph2"); h.append(el("b","tag in",i), c); r.append(h, b); return r; })); };
    if (window.ResizeObserver) new ResizeObserver(place).observe(pad); im.onload = place;
    const K = ((x.keys||[])[papers.indexOf(a.p)]||[])[a.i-1]||[], ans = el("div","ans"); ans.hidden = true; K.forEach(t=>ans.append(el("p",null,t))); if (K.length) { const see = button("看答案","z",()=>{ ans.hidden = !ans.hidden; see.textContent = ans.hidden ? "看答案" : "收起答案"; }); h.insertBefore(see, zoom); }   // as on the review page of now: the answers beside the paper, only when asked for
    bar.append(bad, good); box.append(h, ans, pic, bar, rows);
    if (x.fv) { const v = x.fv[0][a.i-1], o = x.okv[0][a.i-1], done = faceDone(S), one = oneByOne(a, S);
      if (o && o!==v) h.firstChild.after(el("span","chg","改过，请再看"));
      box.append(...one); zoom.classList.add("zm"); if (o===v && !done) { a.was = true; box.classList.add("was"); h.firstChild.after(el("span","m","✓ 之前说可以")); const open = button("打开看","z",()=>{ box.classList.remove("was"); open.remove(); place(); }); h.append(open); } }
    a.draw(); return box;
  }
  const wait = el("p","m","卷在来…"); list.append(wait); tell();
  gather(x, (j,i,u)=>{ const k = faceKey(x,j,i), name = (papers.length>1 && names[j] ? names[j]+" " : "")+"第 "+i+" 面", a = { k, name, p:papers[j], i }; all.push(a); a.box = faceBox(a, u); list.insertBefore(a.box, wait); })
    .then(no=>{ loaded = true; lack = no.length ? no.join("，")+"。" : ""; wait.textContent = lack && lack+"跟大C 讲一声。"; if (lack) wait.className = "err"; }, e=>{ wait.textContent = "卷没拿到："+(e.said ? e.message : "没有网")+"。"; }).then(()=>{ wait.hidden = !wait.textContent; count(); });
  return { full:true, title:verb(x), body:[...top, el("p",null,x.step||x.next||""), list, tail, note], foot:[tool, main] };
}

/* ==== iPhone: there is no install button, it goes through 分享. A web app on the Home Screen keeps its own storage, so: first put it there, then type the password in it. ==== */
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform==="MacIntel" && navigator.maxTouchPoints>1), inApp = navigator.standalone===true || matchMedia("(display-mode:standalone)").matches;
const INSTALL = "jrZhiInstall", wantsInstall = () => { if (!IOS || inApp) return false; try { return !localStorage.getItem(INSTALL); } catch { return false; } };
const howInstall = () => { const o = el("ol","how"); [["按右下角的「⋯」，再按「分享」","英文是 Share。有的手机下面直接就有「分享」"],["往下找「添加到主屏幕」","英文是 Add to Home Screen"],["按「添加」","主屏幕会多一个「小知」"]].forEach(([a,b])=>{ const l = el("li"); l.append(el("span","n",a), el("span","m",b)); o.append(l); }); return o; };
const closeInstall = () => { try { localStorage.setItem(INSTALL,"1"); } catch {} const c = $("iphone"); if (c) c.remove(); };
function iphoneCard(){ if (!wantsInstall() || $("iphone")) return; const c = el("section","card"); c.id = "iphone"; c.append(el("h2","n","先把小知放上主屏幕"), howInstall(), el("p","m","放好以后，从主屏幕打开，再打密码。要用 Safari 打开这一页。"), button("知道了","side",closeInstall)); $("door").after(c); }

/* ==== 审题 inside 小知 (JR, 31-Dec 11:13 AM: 「审题也是放进小知」; the example, made-up papers only) ====
   The steps are those of the review page JR and 妈妈 use now (claude.ai): a list of papers, the soonest used on top; face by face; every question with its answer and where it came from; 可以印 or 要改; sent only when it is read back; what was marked is still there after closing. What stays from 小知 is the press on the paper itself (JR, 29-Dec: 「我喜欢那个改卷的」).
   data.desk = one line a paper: {id, name, use, who, note, faces:[{sub, ver, ok, qs:[{t, a, ref:{s, c, img, none}}]}]}. ver = the version of that face; ok = the version of it that was said to be fine before. Only a face that changed has to be looked at again.
   Not with real papers yet: that needs a function on the Google program that gives the list, the faces and the answers after the password, each to the one who may have it. */
const DRAFTS = "zhiDesk";   // what is marked and not sent yet, on this phone only. No paper, no answer, no pupil in it
const deskKeep = () => { try { const o = {}, t = Date.now(); for (const k in drafts) { const d = drafts[k]; if (d.say || Object.values(d.f).some(f=>f.ok || f.on || f.pins.length || hasQ(f) || (f.w||[]).length)) o[k] = {f:d.f, say:d.say, at:d.at||t}; } for (const k in o) if (t-o[k].at>60*864e5) delete o[k]; localStorage.setItem(DRAFTS, JSON.stringify(o)); return localStorage.getItem(DRAFTS)===JSON.stringify(o); } catch { return false; } };
try { Object.assign(drafts, JSON.parse(localStorage.getItem(DRAFTS))||{}); } catch {}
const deskOf = d => ({ id:"desk-"+d.id, desk:d, act:"look", title:"审"+d.name, do:"审"+d.name, step:d.note||"", due:"", papers:[d.id], labels:[d.name], faces:[d.faces.length], vers:[d.faces.map(f=>f.ver).join(".")+(d.tail||"")], qs:[d.faces.map(f=>f.qs||[])], fv:[d.faces.map(f=>f.ver)], okv:[d.faces.map(f=>f.ok||"")] });
const deskAll = () => ((data && data.desk)||[]).map(deskOf), deskMine = (w=WHO) => deskAll().filter(x=>x.desk.who===w), deskSent = x => { const a = acted()[x.id]; return a && a.seen && same2(a.seen.vers, x.vers) ? a : null; }, deskOver = x => dayNo(new Date(x.desk.use+"T12:00:00+08:00")) < dayNo(new Date());
/* waiting = to be used today or later, and not sent. One that was used already waits for nobody */
const deskWait = w => deskMine(w).filter(x=>!deskSent(x) && !deskOver(x)).sort((a,b)=>a.desk.use<b.desk.use ? -1 : 1);
const useDay = x => { const n = dayNo(new Date(x.desk.use+"T12:00:00+08:00"))-dayNo(new Date()); return n===0 ? "今天用" : n===1 ? "明天用" : n<0 ? "用过了" : short(x.desk.use+"T12:00:00+08:00")+" 用"; };
const kl = n => fmtOf("en-CA",{timeZone:TZ}).format(new Date(Date.now()+n*864e5));   // the day in Malaysia, n days on
/* 今天 has one row for all of them. It is made from the list itself, so nobody has to remember to write it or to take it away */
/* sent, and two hours later 大C has not said that it came: then somebody has to say it in the chat */
/* the last word about an answer comes from the program (deskFinal_ in Desk.gs); here it is only shown */
const askOne = a => LIVE && !!a && a.word==="待人工核对", wordOf = a => askOne(a) ? "待人工核对" : a.what==="ok" ? "可以印" : "要改";
const lateOne = a => LIVE && a && !a.got && !askOne(a) && Date.now()-Date.parse(a.at)>2*36e5, deskLate = who => deskMine(who).some(x=>lateOne(deskSent(x)));
function deskItem(v, who){ const was = data.desk; data.desk = v.desk; try { const L = deskWait(who), K = v.items.filter(x=>x.inDesk), n = L.length+K.length, D = L.map(x=>x.desk.use).concat(K.map(x=>String(x.due||x.day||"").slice(0,10)).filter(Boolean)).sort(); const late = LIVE && deskLate(who); if (!n && (late || (LIVE && deskSay && !LASTD))) return [{ id:"desk", act:"desk", title:late ? "催大C 拿审好的卷" : "看审题名单", do:late ? "催大C 拿审好的卷" : "看审题名单", lane:"jr", on:who==="Jr" ? "等你" : "等妈妈", order:9, updated:new Date().toISOString() }]; return n ? [{ id:"desk", act:"desk", title:"审 "+n+" 份卷", do:"审 "+n+" 份卷", lane:"jr", on:who==="Jr" ? "等你" : "等妈妈", day:D[0], left:n, order:D[0]===kl(0) ? 0 : 3, updated:new Date().toISOString() }] : []; } finally { data.desk = was; } }
/* one place for everything that is to be looked at (JR, 31-Dec 7:21 PM: 「把所有东西连起来」): a single paper that stood on 今天 by itself is in the same list, once */
function intoDesk(v, who){ if ((v.desk||[]).length) v.items.forEach(x=>{ if (x.act==="look" && x.state!=="done" && !x.alarm && (x.papers||[]).length && (who!=="Jr" || !/妈妈/.test(x.who||""))) x.inDesk = true; }); return v; }
/* what was sent goes on by itself: 可以印 = one more thing for Jr to print, 要改 = 大C has it. Made from what was sent, so 撤回 takes it away again */
function deskNext(v, who){ if (who!=="Jr") return []; const was = data.desk, o = []; data.desk = v.desk; try { deskAll().forEach(x=>{ const a = deskSent(x), d = x.desk; if (!a || askOne(a) || (deskOver(x) && a.what==="ok") || (LIVE && a.what==="ok")) return; const day = [kl(0), new Date(Date.parse(d.use+"T00:00:00Z")-864e5).toISOString().slice(0,10)].sort()[1];
    o.push(a.what==="ok" ? { id:"dp-"+d.id, after:x.id, act:"print", title:"印"+d.name, do:"印"+d.name, lane:"jr", day, when:useDay(x), step:(d.who==="Jr" ? "审过了" : d.who+"审过了")+"，可以印。", papers:[d.id], labels:[d.name], faces:x.faces, order:1, updated:a.at } : { id:"dc-"+d.id, title:"改"+d.name, do:"改"+d.name, state:"work", by:"大C", on:"大C", step:(LIVE ? a.got ? "大C 收到了。" : "大C 还没来拿。" : "")+"要改："+(a.last||"照记号改"), updated:a.at }); }); return o; } finally { data.desk = was; } }
/* how many faces are still to be looked at: neither said to be fine in this version before, nor marked now */
function deskLeft(x){ const D = drafts[draftOf(x)]; return x.fv[0].filter((v,i)=>v!==x.okv[0][i] && !(D && faceDone(D.f[faceKey(x,0,i+1)]))).length; }
const faceKey = (x,j,i) => x.papers[j]+"/"+i+(x.fv ? "@"+x.fv[j][i-1] : ""), hasQ = S => !!S && Object.values(S.q||{}).some(q=>q.k || (q.t||"").trim()), faceDone = S => !!S && (S.ok || S.pins.length>0 || hasQ(S) || (S.w||[]).length>0);
function deskSheet(){
  const b = el("div","rowsin"), W = deskWait(), S = deskMine().filter(deskSent), O = deskMine().filter(x=>!deskSent(x) && deskOver(x)), H = WHO==="Jr" ? deskAll().filter(x=>x.desk.who!=="Jr" && !deskSent(x) && !deskOver(x)) : [];
  if (LIVE && deskSay) b.append(el("p","err",deskSay)); if (LIVE && LASTD && LASTD.lost) b.append(el("p","err",WHO==="Jr" ? "审题先停："+LASTD.lost+"。没有一份可以印，也送不出。跟大C 讲一声。" : "审题先停，先不要审。跟 Jr 讲一声。")); else if (LIVE && LASTD) (LASTD.ask||[]).forEach(x=>b.append(el("p","err",x.name+" 先不要印，要核对："+x.why+"。跟大C 讲一声。"))); if (LIVE && LASTD && LASTD.quiet) b.append(el("p","err",LASTD.quiet+"，审好的卷大C 拿不到。跟大C 讲一声。"));
  const put = (h,L,make) => { if (L.length) b.append(el("h3","sh",h), ...L.map(make)); }, go = x => () => toSheet("do-"+x.id);
  const wait = x => { const n = x.faces[0], k = deskLeft(x), c = x.okv[0].some((o,i)=>o && o!==x.fv[0][i]); return row(x.desk.name, (deskOver(x) ? "" : useDay(x)+" · ")+(k===0 ? "看完了，还没送" : k<n ? "还有 "+k+" 面" : n+" 面")+(c ? "，有改过" : ""), /今天|明天/.test(useDay(x)) ? "you" : "", go(x)); };
  /* the single ones of 今天 stand among them, by the day they are needed */
  const K = LIST ? LIST.near.concat(LIST.rest).filter(x=>x.inDesk) : [], one = x => row(verb(x).replace(/^[审看]/,""), [byTime(x)||(ok(x.due) ? dayName(x.due) : "有空"), (x.faces||[])[0] ? x.faces[0]+" 面" : ""].filter(Boolean).join(" · "), mark(x), go(x)), dayOf = x => x.desk ? x.desk.use : String(x.due||x.day||"9").slice(0,10), A = W.concat(K).sort((a,b)=>dayOf(a)<dayOf(b) ? -1 : dayOf(a)>dayOf(b) ? 1 : 0);
  put(A.length ? "等你审" : "", A, x=>x.desk ? wait(x) : one(x)); if (!A.length) b.append(el("p","none",LIVE && !LASTD ? "还不知道有没有卷要审。" : "没有卷等你审。"));
  put("审好了", S, x=>{ const a = deskSent(x); return row(x.desk.name, (acted()["dp-"+x.desk.id] ? "印好了" : wordOf(a))+"，"+clock(a.at)+" 送的"+(LIVE && !askOne(a) ? a.got ? "，大C 收到了" : lateOne(a) ? "，大C 还没拿" : "" : ""), lateOne(a) || askOne(a) ? "look" : "", ()=>toSheet("sent-"+x.desk.id)); });
  if (H.length) b.append(el("h3","sh","等妈妈"), lines(H.map(x=>["",x.desk.name,useDay(x)])));
  put("用过了，有空才看", O, wait);
  if (S.length) b.append(el("div","gap"));   // room for the line with 撤回, so that it covers no row
  return { title:"审题", body:[b] };
}
/* the words big C reads: the same form as the review page of now, so that nothing has to be learnt anew */
function deskText(x, a){ const F = {}; (a.pins||[]).forEach(p=>(F[p.face] = F[p.face]||[]).push(p)); const out = ["审卷："+x.desk.name+"（"+x.desk.id+"）· "+a.by+" · "+short(a.at)+" "+clock(a.at), "结果："+wordOf(a)+(LIVE && !a.got && !askOne(a) ? "（小知还没确认）" : "")];
  x.desk.faces.forEach((f,i)=>{ const h = "第 "+(i+1)+" 面（"+f.sub+" · 版本 "+f.ver+"）", L = F[i+1]||[]; if (!L.length) return out.push(h+"："+((a.fine||[]).includes(i+1) ? "✓ 没问题" : f.ok===f.ver ? "✓ 之前说可以" : a.what==="ok" ? "✓ 没问题" : "没有讲要改")); out.push(h); L.forEach(p=>out.push("  "+(p.q ? p.q : p.x==null ? "整面" : "卷子上，从左 "+Math.round(p.x)+"%，从上 "+Math.round(p.y)+"%")+"　"+[p.kind,p.say].filter(Boolean).join("："))); });
  if (a.last) out.push("还想讲的："+a.last); return out.join("\n"); }
function sentSheet(id){ const x = deskAll().find(x=>x.desk.id===id), a = x && deskSent(x); if (!a) return null; const t = deskText(x,a), pre = el("pre","out",t), say = el("p","m",askOne(a) ? a.why+"。先不要印，跟大C 讲一声。" : LIVE && a.got ? "大C 收到了。" : lateOne(a) ? "存好了，不过大C 两个多小时还没来拿。按「复制」，贴在聊天里。" : "存好了。大C 每小时来看一次。等不及，就按「复制」，贴在聊天里。"); say.setAttribute("role","status");
  const copy = button("复制","main",()=>navigator.clipboard.writeText(t).then(()=>{ say.textContent = "复制好了，去聊天贴上。"; }, ()=>{ const r = document.createRange(); r.selectNodeContents(pre); const s = getSelection(); s.removeAllRanges(); s.addRange(r); say.textContent = "这部机不给复制。字已经选好，长按再按复制。"; }));
  return { title:x.desk.name+"："+wordOf(a), body:[say, pre], foot:[button("再审一次","side",()=>{ if (LIVE) return takeBack(x.id).then(()=>location.replace("#today/"+encodeURIComponent("do-"+tag(x.id))), e=>{ say.textContent = e.said ? e.message : "没有网，再按一次。"; }); const d = acted(); delete d[x.id]; try { keep("demoActs",JSON.stringify(d)); } catch { return toast("没放回来，再按一次。"); } again(); location.replace("#today/"+encodeURIComponent("do-"+tag(x.id))); }), copy] }; }

/* ---- where the data comes from ----
   One Google Sheet, only ever added to; the Google program puts the lines together and answers this person's lists at once.
   Nothing private is kept on the phone, only the password (as the other phone pages do): no net = the page opens and shows no list.
   What is on the screen is always the server's answer to the password that is saved NOW. No EXEC address = the made-up example. */
const PIN = window.LINK ? "zhiOpen" : "jrScanPin", MINE = "jrProgressMe", MARK = "jrLockMark", EVERY = 2*6e4, STALE = (window.LINK && LINK.look ? 5 : 30)*6e4;   // MARK changes at every lock, so that every window hears of it
let pin = "", seal = "", gotAt = 0, busy = false, turn = 0, isShut = false;
const store = { ok:true, get(k){ try { return localStorage.getItem(k) || ""; } catch { this.ok = false; return ""; } }, set(k,v){ try { localStorage.setItem(k,v); } catch { this.ok = false; } }, del(k){ try { localStorage.removeItem(k); } catch {} } };
const NAMES = ["system","times","now","items","day","rules"], NONET = "没连上网，看不到单。连上了会自己出来。";
/* Shut: first the screen, then everything this window remembers. The new start asks the server again, for whoever is signed in by then. */
function leave(text){ if (isShut) return; isShut = true; turn++; pin = ""; document.documentElement.hidden = true; try { sessionStorage.setItem("say", text||""); history.replaceState(null,"",location.pathname+location.search); } catch {} location.reload(); }
/* Still the same person as when this answer was asked for? Another window may have locked, or somebody else signed in there. */
/* 只看: how old may a screen be? Counted with two clocks, for the one of the phone can be set back */
let tickAt = 0, dayAt = ""; const old = () => gotAt && (Date.now()-gotAt>STALE || (window.LINK && LINK.look && (performance.now()-tickAt>STALE || Date.now()<gotAt-6e4))), klDay = () => new Date(Date.now()+288e5).toISOString().slice(0,10);
/* 只看: a name is on the screen only while the program says that it may be. The page goes out of sight: covered at once. Back again, or a new day: first the small question (LINK.still), then the cover goes. No answer: it stays, and says so (小V V-045, second round) */
const VEIL = window.LINK && LINK.look ? (()=>{ const v = document.createElement("div"); v.id = "veil"; v.setAttribute("role","status"); v.append(document.createElement("p"), Object.assign(document.createElement("button"),{type:"button",textContent:"再试"})); document.body.append(v); v.lastChild.onclick = () => uncover(); return v; })() : null; let vturn = 0;
function cover(t, retry){ vturn++; document.documentElement.classList.add("veil"); VEIL.firstChild.textContent = t||""; VEIL.lastChild.hidden = !retry; }
async function uncover(){ if (isShut || document.hidden) return; if (!pin) return document.documentElement.classList.remove("veil"); if (!same() || old()) return leave(""); cover("看一下还开着没有…"); const me = vturn;
  try { await LINK.still(); if (isShut || me!==vturn) return; dayAt = klDay(); document.documentElement.classList.remove("veil"); if (!gotAt ? !busy : Date.now()-gotAt>20000) refresh(); }
  catch (e) { if (isShut || me!==vturn) return; if (e.said) return leave(e.message); cover("没连上网，不知道还开着没有，所以先不给看。连上了会自己出来。", true); } }
const veiled = () => !!VEIL && document.documentElement.classList.contains("veil");
const same = () => !store.ok || (store.get(PIN)===pin && store.get(MARK)===seal);
function take(v){
  if (!v || !/^(Jr|妈妈)$/.test(v.who) || NAMES.some(n=>!Array.isArray(v[n]))) throw new Error("看不懂");
  WHO = v.who; window.zhiBar.person(WHO); $("app").classList.remove("load"); $("door").hidden = true; $("lock").hidden = false; $("sysgo").hidden = WHO!=="Jr" || !!(window.LINK && !LINK.has("zhi")); if ($("iphone")) $("iphone").remove();
  NAMES.forEach(n => data[n] = v[n].filter(x=>x && typeof x==="object" && x.id)); data.board = v.meta && v.meta.board || null; data.desk = Array.isArray(v.desk) ? v.desk.filter(d=>d && d.id && Array.isArray(d.faces) && d.faces.length && ok(String(d.use)+"T12:00:00+08:00")) : []; data.lessons = Array.isArray(v.lessons) ? v.lessons.filter(x=>x && x.id && /^20\d\d-\d\d-\d\d$/.test(x.day||"") && x.from && x.to) : []; data.news = WHO==="Jr" && Array.isArray(v.news) ? v.news : []; data.studies = WHO==="Jr" && Array.isArray(v.studies) ? v.studies : [];
  [...data.now, ...data.items].forEach(x=>{ if (!/^20\d\d-\d\d-\d\d$/.test(x.day||"")) delete x.day; });
  data.times.forEach(t=>{ if (t.part==="class") delete t.part; });   // the drawing knows a class by its having no part
  const bad = v.bad||[], b = $("badrows"); b.hidden = !(v.paused || bad.length);
  b.textContent = v.paused ? "有一行资料看不懂，先不给看。跟 Jr 讲一声。" : "表里有 "+v.badCount+" 行要修："+bad.slice(0,5).map(x=>"第 "+x.row+" 行"+(x.id ? "（"+x.group+" "+x.id+"）" : "")+x.why).join("；")+"。修好以前，妈妈看不到"+(bad.some(x=>!x.id) ? "单" : "那几件")+"。叫大C 修。";
  PAUSED = !!v.paused; drawList(); drawSystem(); drawCheck(); route(); fit(); freshSheet();
}
function door(text){ iphoneCard(); $("dooroff").hidden = !(window.LINK && gotAt); $("app").classList.remove("load"); $("msg").hidden = !text; $("msg").textContent = text || ""; $("door").hidden = false; }
/* the line on top: how fresh this is. While it asks, only this small lamp glows; the page below stays as it is */
function foot(late){ const f = $("fresh"), at = new Date(gotAt), t = gotAt ? (dayNo(at)===dayNo(new Date()) ? "" : short(at.toISOString())+" ")+clock(at.toISOString()) : ""; f.hidden = !gotAt; f.className = late ? "late" : "";
  const say = late ? "没更新到，这是 "+t+" 的" : t+" 更新"; if (!f.children.length) f.append(el("i"), el("span")); if (f.lastChild.textContent!==say) f.lastChild.textContent = say; f.setAttribute("aria-label", say+"。按一下再更新"); }
const glow = on => { if (gotAt) $("fresh").classList.toggle("busy", on); };
async function call(fn, ...args){
  const c = new AbortController(), t = setTimeout(()=>c.abort(), 25000);
  try { const r = await fetch(EXEC, {method:"POST", redirect:"follow", signal:c.signal, body:JSON.stringify({fn, args})}); const o = JSON.parse(await r.text()); if (!o.ok) { const e = new Error(o.error); e.said = true; throw e; } return o.result; }
  finally { clearTimeout(t); }
}
/* two programs, one door (link.js): whoever takes the password opens; whoever refused is named, here and in its own places. Only 记进度 there = an empty list, filled from the classes themselves (joined) */
let LASTZ = null, LASTV = null, RECST = "";   // RECST: is 记进度 still being asked (wait), or did it give no answer (gone)
async function askBoth(typed){ const P = LINK.open(typed||""); let R;
  /* opened again: 今天 does not wait for 记进度, which takes about five seconds; its classes come in when they are there */
  const later = !typed && P.length>1; RECST = "wait"; if (later) { R = [await P[0]]; P[1].then(r=>{ if (isShut) return; RECST = r.st; if (r.st==="no") { store.set(MARK, stamp()); return leave(r.s.name+"的密码换过了，再打一次。"); } if (gotAt) { shutLine(LINK.shut(), r.st==="ok" ? "" : LINK.tell([r])); if (r.st==="ok") askOwed(); else words(); } }); }
  else { R = await Promise.all(P); const c = R.find(r=>r.s.k==="rec"); RECST = c ? c.st : ""; } const good = R.filter(r=>r.st==="ok"), no = R.filter(r=>r.st==="no"), z = good.find(r=>r.s.k==="zhi"), say = LINK.tell(R); if (LINK.twins()) { LINK.off("zhi"); LASTZ = null; const t = "小知和记进度用了同一个密码，小知先不开。跟大C 讲一声。"; if (typed) { store.del(MINE); throw Object.assign(new Error(t),{said:true, door:true, say:t}); } throw Object.assign(new Error(t),{said:true, moved:t}); }
  if (z) { LASTZ = z.v; if (store.get(MINE) && store.get(MINE)!==z.v.who) { try { sessionStorage.removeItem("zhiMarks"); } catch {} store.del("zhiDesk"); } store.set(MINE, z.v.who); }   // kept with the password: who presses is known before 小知 has answered
  if (good.length) store.del("zhiLocked");
  if (!typed && no.length) throw Object.assign(new Error("换过了"),{said:true, moved:no.map(r=>r.s.name).join("、")+"的密码换过了，再打一次。"});   // what that side gave must go off the screen
  if (!good.length && (typed || !gotAt || !R.length)) throw Object.assign(new Error(say||NONET),{said:!!say, door:!!typed, say});
  if (!good.length) throw new Error("net");
  const left = LINK.shut(), v = LINK.isOpen("zhi") && LASTZ || {who:await whoIs(), bare:true, meta:{}, ...Object.fromEntries(NAMES.map(n=>[n,[]]))}; LINK.who = v.who; shutLine(left, R.some(r=>r.st!=="ok") ? say : ""); return v; }
/* only 记进度 there: its one password says nothing about who holds the phone, so that is asked once, as 记进度 does */
function whoIs(){ const me = store.get(MINE); if (/^(Jr|妈妈)$/.test(me)) return me; return new Promise(ok=>{ $("app").classList.remove("load"); $("door").hidden = true; $("msg").hidden = true; const w = $("whom"); w.hidden = false; w.querySelectorAll("[data-me]").forEach(b=>b.onclick = ()=>{ store.set(MINE,b.dataset.me); w.hidden = true; ok(b.dataset.me); }); }); }
function shutLine(left, say){ const b = $("shut"); b.hidden = !left.length && !say; b.replaceChildren(el("span",null,left.length ? say || left.join("、")+"还没开。" : say)); if (left.length) b.append(button("打"+left.join("、")+"的密码","side",()=>{ $("doorl").textContent = left.join("、")+"的密码"; door(""); $("pin").focus(); })); }
const ask = (p, typed) => window.LINK ? askBoth(typed && p) : call("board",p), askFn = (fn,...a) => window.LINK ? LINK.call("zhi",fn,a) : call(fn,pin,...a), again = () => LIVE ? refresh() : demoTake();
async function refresh(tried){
  if (isShut || (busy && !tried)) return; const me = ++turn, pin0 = store.get(PIN), mark0 = store.get(MARK); busy = true;
  if (!tried && !same()) return leave("");
  glow(true); try { const v = await ask(tried||pin, !!tried); if (isShut || me!==turn) return;
    if (store.ok && (store.get(PIN)!==pin0 || store.get(MARK)!==mark0)) return leave("");   // somebody locked or signed in while we waited: this answer is nobody's
    if (gotAt && v.who!==WHO) return leave("");   // the saved password is another person's now: nothing of the last one stays
    if (tried) { pin = window.LINK ? pin||stamp() : tried; store.set(PIN,pin); seal = mark0; } $("lock").hidden = false;
    try { LASTV = v; take(joined(v)); if (RECST!=="wait") askOwed(); askDesk(); } catch (x) { console.warn(x); ["wait","rest","side","doors"].forEach(k=>$(k).replaceChildren()); $("app").classList.remove("load"); $("msg").hidden = false; $("msg").textContent = "资料有一格怪怪的，画不出来。叫大C 看。"; }
    gotAt = Date.now(); tickAt = performance.now(); dayAt = klDay(); foot(false); }
  catch (e) { if (isShut || me!==turn) return; if (window.LINK && !e.said && tried) $("door").hidden = false;
    if (e.moved) { store.set(MARK, stamp()); return leave(e.moved); } if (e.door) return door(e.say);
    if (e.said && e.message==="密码不对。") { if (tried) door("密码不对。"); else { if (store.get(PIN)===pin) { store.del(PIN); store.set(MARK, stamp()); } leave("密码换过了，再打一次。"); } }
    else if (gotAt) { if (e.said || old()) leave(""); else foot(true); }   // Google answers and says no: that is not a lost net
    else { $("app").classList.remove("load"); if (!tried) $("lock").hidden = false; $("msg").hidden = false; $("msg").textContent = e.said ? "没拿到："+e.message : tried ? "没连上网。连上了再打一次密码。" : NONET; if (tried) $("door").hidden = false; } }
  finally { if (me===turn) { busy = false; glow(false); } }
}
const stamp = () => Date.now().toString(36)+Math.random().toString(36).slice(2);
/* Back on the screen, or time to look again: first whether this window may still show what it shows, then the server. */
function look(soon){ if (isShut || !pin || document.hidden) return; if (!same() || old()) return leave(""); if (veiled()) return uncover(); if (!soon || Date.now()-gotAt>20000) refresh(); }
async function start(){
  store.del("jrOverviewLast");   // the first test version kept a copy here
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(()=>{});
  addEventListener("pagehide", ()=>{ document.documentElement.hidden = true; }); addEventListener("pageshow", e=>{ if (e.persisted) leave(""); });   // the Back button must not bring an old screen back
  $("fresh").onclick = () => LIVE ? look() : demoAgain();
  if (!LIVE) return demo();
  addEventListener("storage", e=>{ if (e.key===null || e.key===MARK || (e.key===PIN && e.newValue!==pin)) if (pin || busy) leave(""); });
  addEventListener("online", ()=>look()); document.addEventListener("visibilitychange", ()=>{ if (!VEIL || !pin) return look(true); if (document.hidden) cover(); else uncover(); }); setInterval(look, EVERY); setInterval(()=>{ if (!gotAt) look(); else if (old()) leave(""); else if (VEIL && !document.hidden && (veiled() ? !VEIL.lastChild.hidden : klDay()!==dayAt)) uncover(); }, 1e4);   // no list yet: try more often, for the browser does not always say that the net is back; too old: shut within ten seconds, not at the next question
  $("door").onsubmit = e => { e.preventDefault(); const p = $("pin").value.trim(); if (!p) return; $("pin").value = ""; $("msg").hidden = false; $("msg").textContent = "在开…"; busy = false; refresh(p); };
  $("dooroff").onclick = () => { $("door").hidden = true; $("msg").hidden = true; fit(); };
  $("lock").onclick = lockNow;
  if (window.LINK) { LINK.sides.some(s=>s.pin) ? store.get(PIN)||store.set(PIN,stamp()) : store.del(PIN); $("doorl").textContent = "密码"; }
  if (window.LINK) LINK.onHalt(t=>{ store.set(MARK, stamp()); leave(t); }); if (isShut) return;
  pin = store.get(PIN); seal = store.get(MARK); let say = ""; try { say = sessionStorage.getItem("say")||""; sessionStorage.removeItem("say"); } catch {}
  if (!pin) return door(say); $("app").classList.add("load"); $("msg").hidden = true; if (window.LINK && LINK.look && document.hidden) return; refresh();   // 只看 in the background reads nothing: it asks when he is back (visibilitychange)
}
let sureLock = 0;
function lockNow(){ const left = window.LINK ? MARKS.list().length+Object.values(drafts).filter(d=>d.say || Object.values(d.f).some(f=>f.pins.length || hasQ(f) || (f.w||[]).length)).length : 0;
  if (left && Date.now()-sureLock>8000) { sureLock = Date.now(); return toast("还有 "+left+" 样没有送出，锁上就不见了。真的要锁，再按一次。"); }
  if (window.LINK) { LINK.off(); store.set("zhiLocked","1"); store.del(MINE); } store.del(PIN); store.set(MARK, stamp()); leave(""); }
/* the example is written for one day; move it to today so that it always looks alive */
function shift(v, who){ const d = dayNo(new Date())-dayNo(new Date(v.base+"T12:00:00+08:00")), f = s => s.replace(/20\d\d-\d\d-\d\d/g, x=>new Date(Date.parse(x+"T00:00:00Z")+d*864e5).toISOString().slice(0,10)); const o = JSON.parse(f(JSON.stringify(v[who]))); o.now.forEach(x=>{ if (x.state==="work") x.updated = new Date(Date.now()-3e5).toISOString(); }); const late = x => { for (const k of ["checked","updated"]) if (Date.parse(x[k])>Date.now()) x[k] = new Date(Date.parse(x[k])-864e5).toISOString(); }; ["now","items","system"].forEach(g=>(o[g]||[]).forEach(late)); if (v[who].news) o.news = JSON.parse(JSON.stringify(v[who].news));   /* the news is real: its days are never moved */    // looked at just after midnight: what was checked at 12:30 AM was yesterday's
  return o; }
/* ---- the example ---- nobody's password, nothing asked for but the made-up list. The waiting is put on, so that it looks as it will with the real one */
let DEMO = null, demoWho = ""; const nap = n => new Promise(r=>setTimeout(r,n));
async function demo(){
  DEMO = await fetch("demo.json",{cache:"no-cache"}).then(r=>r.json()).catch(()=>null); if (!DEMO) { $("msg").hidden = false; $("msg").textContent = NONET; 
    /* asked again, never by loading the page anew: he may be on another place with a number half typed or photos not saved yet */
    await new Promise(r=>{ setTimeout(r, 8000); addEventListener("online", r, { once:true }); }); return demo(); } $("msg").hidden = true;
  window.ZHI = { data:DEMO, draw:demoTake,
    /* where the thing itself is, for the other places: the paper to print, the one nobody knows. "" = there is none any more */
    find:(act,p)=>{ const x = LIST && LIST.near.concat(LIST.rest).find(x=>act==="who" ? x.id==="demo-who" : x.act===act && !x.alarm && (x.papers||[]).includes(p)); return x ? "/do-"+tag(x.id) : ""; } };   // only here, with the made-up list: the tests change it, as a new line in the sheet would
  $("lock").textContent = "换人"; $("lock").onclick = () => { ["demoWho","demoUrgent","zhiBadge","zhiAlarm"].forEach(k=>sset(k,null)); location.replace("./"); }; document.addEventListener("visibilitychange", ()=>{ if (!document.hidden && demoWho && Date.now()-gotAt>20000) demoAgain(); });
  HOME.querySelectorAll("[data-try]").forEach(b=>b.onclick = () => { sset("demoUrgent", b.dataset.hot||null); demoIn(b.dataset.try); });
  if (Q.has("u")) sset("demoUrgent", Q.get("u")||null); const w = Q.get("who")||sget("demoWho"); if (/^(Jr|妈妈)$/.test(w)) demoIn(w); else { $("try").hidden = false; iphoneCard(); const n = $("fresh0"); n.hidden = !(sget("demoActs")||sget("demoPress")||sget("demoNews")); n.onclick = () => { ["demoActs","demoPress","demoNews","demoWhoIs","zhiMarks","zhiPick"].forEach(k=>sset(k,null)); try { localStorage.removeItem(DRAFTS); } catch {} Object.keys(drafts).forEach(k=>delete drafts[k]); n.hidden = true; }; }
}
async function demoIn(w){ demoWho = w; setTimeout(Z.warm, 700); sset("demoWho",w); window.zhiBar.person(w); $("try").hidden = true; $("app").classList.add("load"); await Promise.all([nap(Q.has("still") ? 0 : 450), askOwed()]); demoTake(); }
let seen = "";
function demoTake(back){ askOwed(); let v = shift(DEMO, demoWho); if (!sget("demoUrgent")) v.items = v.items.filter(x=>!x.alarm); v = classTimes(replay(lessonIn(handOver(studyIn(v))))); const k = [JSON.stringify(v).replace(/:\d\d\.\d+Z/g,"Z"), innerWidth, innerHeight, new Date().getHours()*60+new Date().getMinutes()].join(); if (back && k===seen) return true; seen = k; take(v); gotAt = Date.now(); foot(false); if (window.zhiList) window.zhiList(); }
async function demoAgain(){ if (busy) return; busy = true; glow(true); await nap(900); glow(false); busy = false; if (Q.has("off")) foot(true); else demoTake(); }
/* an entrance is played once: its class goes when he leaves, or the headline and the line would fade in again at every return */
/* back within the same minute and nothing changed: what stands there is still right, so nothing is drawn again (demoTake says so) */
/* 今天 is one of five places on one page (zhi.js). Coming back it asks again, so that what was done in another place is already in the list; going away, the sheet closes and the lamp rests */
if (window.BOX) { const news = () => { seen = ""; if (LIST && HOME.isConnected) !LIVE && demoWho && gotAt && !Object.keys(saving).length ? demoTake() : view!=="sys" && fit(); };  /* the lamp of 拍照收卷 counts them too */ BOX.on(news); addEventListener("offline", news); addEventListener("online", news); }
Z.page("today", () => ({ show(){ if (LIVE) { owedNow(); look(true); } else if (demoWho && gotAt && demoTake(true)) { route(); return go(); } route(); if (shown) { size(); labels(); jump(); go(); } fit(); }, move(){ route(); },
  hide(){ for (const k of ["turn","wake","fresh","lit"]) for (const n of [HOME,...HOME.querySelectorAll("."+k)]) n.classList.remove(k); if (sheet.open) { shownSheet = ""; sheet.close(); } } }));

start();
setInterval(()=>{ if (HOME.isConnected) { drawSystem(); drawList(); drawCheck(); } else seen = ""; }, 6e5);
document.addEventListener("visibilitychange",()=>{ if (!document.hidden) { drawSystem(); drawList(); drawCheck(); } });

}
