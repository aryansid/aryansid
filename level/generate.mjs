import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const USER = process.env.GH_USER || "aryansid";
const HERE = new URL(".", import.meta.url);

// ---------- data ----------
async function loadCalendar(){
  if (process.argv[2]) return JSON.parse(readFileSync(process.argv[2], "utf8"));
  const query = `query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}}}`;
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {Authorization: `bearer ${process.env.GITHUB_TOKEN}`, "Content-Type": "application/json", "User-Agent": "commit-climb"},
    body: JSON.stringify({query, variables: {login: USER}})
  });
  if (!res.ok) throw new Error(`GitHub API ${res.status}: ${await res.text()}`);
  const json = await res.json();
  if (json.errors) throw new Error(JSON.stringify(json.errors));
  return json;
}

const data = await loadCalendar();
const weeks = Array.isArray(data) ? data.map(([date,count])=>({date,count})) : data.data.user.contributionsCollection.contributionCalendar.weeks.map(w => ({date: w.contributionDays[0].date, count: w.contributionDays.reduce((a, d) => a + d.contributionCount, 0)}));
const total = weeks.reduce((a,w)=>a+w.count,0);
console.log(`${USER}: ${total} contributions over ${weeks.length} weeks, max week ${Math.max(...weeks.map(w => w.count))}`);


const esc = s => String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;");
// ---------- bio card: the README text, set in Space Mono (GitHub can't change README fonts) ----------
const MONO = ["Regular", "Bold"].map(w => readFileSync(new URL(`SpaceMono-${w}-latin.woff2`, HERE)).toString("base64"));
const BIO = [
  // each paragraph: lines of [text, bold?] runs
  [[["I research agents and reinforcement learning to build real-world"]],
   [["evaluations at the "], ["Stanford AI Lab", 1], [", under "], ["John Yang", 1], [" (SWE-bench)."]]],
  [[["I also love to build consumer products that feel like "], ["magic", 1], ["."]]]
];
function buildBio(theme){
  const fg = theme === "night" ? "#e6edf3" : "#1f2328";
  const COIN = [".oooo.", "oYYYyo", "oYWYyo", "oYWYyo", "oYWYyo", "oYWYyo", "oYYyyo", ".oooo."];
  const C = {o: "#3a2408", Y: "#ffcf3f", y: "#e08d1a", W: "#fff6cc"};
  const coin = (x, y) => COIN.flatMap((row, r) => [...row].map((ch, c) => ch === "." ? "" : `<rect x="${x + c * 2.5}" y="${y + r * 2.5}" width="2.5" height="2.5" fill="${C[ch]}"/>`)).join("");
  const PAD_TOP = 40, PAD_BOTTOM = 36;          // breathing room; GitHub strips <br> spacing
  let body = "", y = PAD_TOP + 24;
  BIO.forEach(par => {
    body += coin(2, y - 18);
    par.forEach(line => {
      body += `<text x="36" y="${y}">${line.map(([t, b]) => b ? `<tspan font-weight="700">${esc(t)}</tspan>` : esc(t)).join("")}</text>`;
      y += 36;
    });
    y += 18;
  });
  const h = y - 36 - 18 + 10 + PAD_BOTTOM;
  const alt = BIO.map(p => p.map(l => l.map(r => r[0]).join("")).join(" ")).join(" ");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 ${h}" width="1200" height="${h}" role="img" aria-label="${esc(alt)}">` +
    `<style>@font-face{font-family:"SM";src:url(data:font/woff2;base64,${MONO[0]}) format("woff2");font-weight:400}` +
    `@font-face{font-family:"SM";src:url(data:font/woff2;base64,${MONO[1]}) format("woff2");font-weight:700}` +
    `text{font:400 24px "SM",ui-monospace,monospace;fill:${fg}}rect{shape-rendering:crispEdges}</style>${body}</svg>`;
}



// Hand-drawn sprite layers. The anchor is the point between the boots.
// Each row is a pixel scanline. The palettes share the same ink and clothing.
const paint = {k:'#0c0921', b:'#151635', c:'#364475', n:'#153696', d:'#265ee1', a:'#80caff',
 t:'#bd4e30', s:'#ff9a52', p:'#ffcf86', f:'#fff1be', w:'#ffffff',
 r:'#99232a', o:'#f04e09', y:'#ff9412', l:'#ffce49'}
function sprite(rows,x,y,pal=paint) {
 const inks={}
 rows.trim().split('/').forEach((line,j)=>{
  let i=0
  for (const run of line.matchAll(/(.)\1*/g)){
    const w=run[0].length, k=run[1]
    if(k!=='.') inks[k]=(inks[k]||'')+'M'+(i+x)+' '+(j+y)+'h'+w+'v1h-'+w+'Z'
    i+=w
  }
 })
 return Object.entries(inks).map(([key,d])=>path(d,pal[key])).join('')
}
// Three-quarter face. The calm final pose has reflected blue edges, like the supplied portrait.
const face = '....kkkkkkk../..kksssspppk./.kppkspkkppk./.kpsspwwwkkk./.kstkspwwkbk./..kktspffppk./....ktspppssk/....kttspkkk./.....kksspk../.......kkk...'
const hair = [
'..........kk....../.........kck....../...kkkk.kcbk....../....kcbkkbbk..k.../.....kbbbbbkkck.../.kkkkkbbbbbbbk..../..kcbbbbbbbbkkk.../...kkbbbkbbbkck.../kkkkbbbkbbkkk..kk./.kkbbbkkbk..kkk.../...kkbk.k....k..../..kkk.............',
'...........k....../.......k..khk..k../.......khkhlk.kh../...k..khlhllkkhk../...khkkhlhwlkhhk../....khlhlllhlhlk../.kk.khllllhlllk.k./..khllhlwllhllkhk./...khlllhllhllhk../kkkkhlllhhllhlk.../..khlhlhhkhllkk.../...khhkhkk.khk..../..kkhkkk....kk..../...kk.............',
'..........kk....../.........khk....../...kkkk.khbk....../....khbkkbbk..k.../.....kbbbbbkkhk.../.kkkkkbbbbbbbk..../..khbbbbbbbbkkk.../...kkbbbkbbbkhlk../kkkhbbbkbbkkk..kk./.kkhbbkkbk..kkk.../...kkhk.k....k..../..kkk.............']
const colors=[{}, {h:'#f78004',l:'#ffdd21'}, {h:'#087bb9',l:'#19ecff'}, {h:'#9adbff',l:'#5572cf',b:'#151933',k:'#0c0933'}]
function head(form){
 const up=form===1||form===2
 return sprite(face,-5,-6,form===3?{...paint,b:'#7edcff'}:paint)+sprite(hair[up?1:form===3?2:0],-10,up?-15:-13,{...paint,...colors[form]})+sprite('kk.../.kkk./.wwbk/.wwbk',1,-5,{...paint,b:form===3?'#83bdff':'#11112e'})
}
const shirt='...kkkkkkk.../..kddnpstnk../.kdannnsnnnk./knnddnnddnkkk/kdnnnnndnnnkk/kbbnnnnnbnbk./.kbnnnnbbnk../..kkbbbnbkk../..koyrooryk../..kddnnnnnk../...kkkkkkk...'
const arm='..kkk../.kppsk./.ksstk./kpssk../ksttk../knndk../kddnk../kppsk../kpssk../.kkk...'
const fist='..kkk../.kpppk./kpppssk/ksssssk/.kttkk./..kk...'
const pants='..kkkkkkkk.../.klyyooyyok../klyyookyyook./kyyoorkkoyyk./kyook...koyk./kork.....krk./.kk.......k..'
const leg='..kkkk./.kyyyok/klyyook/kyyoork/koorrk./.krrrk./.knndk./.kdnok./.kndkkk/.kndnnnk/.kkkkkkk'
const stride='....kkkk../...klyyook/..klyyyook/.kyyyookk./kyoorrk.../knrrkk..../kndk....../kdnk....../kook....../.knnk...../..kkk.....'
const front='..kkkk..../.kyyyok.../..klyyok../..klyyoork/...kyoorkk/....krrdnk/.....kndok/......kdok/.......knnk/........kkk'
const tuck='....kkkkkk../..kkyyyyook./.kyyyllyyok./kyyoyyyork../koorkrrkk.../.kk.knndk.../....kndok.../....kdnndkk./.....kknnnnk/.......kkkk.'
const rear='.......kkkk/.....kkyyook/kk..kyyooork/kdkkoyyorrk./knddorrkkk../.kndnkk...../..kkk.......'
const forearm='....kkkk../..kkppssk./.kyssppsk./kssktsskk./ktkndkk.../.kdndk..../..kkk.....'
const swing='......kkkk/....kkppsk/..kksppssk/kdppsttkk./knnstkk.../kdnkk...../kk........'
const foot='..kkkk../.kyyyok./klyyook./kyoorrk./.koorrk./..krrk../..knnk../..kdokk./..knnnnk/..kkkkkk'
// Keep the head above the same forward shoulder through all stages of the
// jump. The toe lands directly under the hips before the knee folds.
const bentBoot='..kkkkk../.kyyyook./klyyyoork/koyrrkkk./.krrdk.../.kndnkk../.knnnnnk./.kkkkkkk.'
const trailing='......kkkk/.....kyyook/...kkyyoork/..kyyorrkk./.korrkkk.../kdnnk....../kndok....../.knnk....../..kkk......'
const outArm='..kkkk..../.kpssk..../.ksstkk.../..kttdnkk./...kndppsk/....kksstk/......kkk.'
function fighter(form,pose){
 const run=typeof pose==='number',low=pose==='brace'
 const phase=run?pose%4:0
 const stages={
  // Head, torso, compression, far leg, near leg, near arm
  plant:[2,1,1,[trailing,-10,-11],[foot,-2,-10],[forearm,-5,-17]],
  bend: [2,1,3,[bentBoot,-7,-8],[bentBoot,-1,-8],[forearm,-5,-15]],
  push: [2,1,2,[stride,-9,-11],[bentBoot,-1,-8],[swing,-9,-15]],
  lift: [2,1,0,[stride,-9,-11],[tuck,-1,-11],[swing,-10,-17]],
  air:  [2,1,0,[trailing,-11,-11],[tuck,-1,-12],[swing,-11,-17]],
  float:[2,1,0,[rear,-12,-11],[tuck,0,-13],[swing,-11,-17]],
  fall: [2,1,0,[trailing,-11,-11],[tuck,0,-12],[swing,-10,-17]],
  reach:[2,1,0,[trailing,-11,-11],[foot,-1,-10],[forearm,-5,-17]]
 }
 if(stages[pose]){
  const [hx,tx,dy,far,near,armPose]=stages[pose]
  return sprite(outArm,2,-18+dy)+sprite(...far)+sprite(...near)+
    (pose==='bend'||pose==='push'?'':sprite(pants,-6,-11+dy))+sprite(shirt,-6+tx,-20+dy)+
    sprite(...armPose)+at(hx,-22+dy,head(form))
 }
 const dy=low?3:run?[0,1,0,-1][phase]:0
 let legs
 if(run)legs=[
  sprite(stride,-10,-11)+sprite(front,-1,-11),
  sprite(leg,-4,-11)+sprite(rear,-11,-10),
  sprite(front,-3,-11)+sprite(stride,-9,-11),
  sprite(foot,-4,-10)+sprite(tuck,-1,-12)
 ][phase]
 else legs=sprite(leg,-7,-11)+sprite(leg,1,-11)
 const backArm=run?sprite(swing,1,-17+dy):sprite(arm,4,-18+dy)
 const body=sprite(shirt,run?-5:-6,-20+dy)
 const nearArm=run?(phase>=2?sprite(forearm,-4,-17+dy):sprite(swing,-11,-17+dy)):
 low?sprite(fist,-8,-13):sprite(arm,-7,-18+dy)
 return backArm+legs+sprite(pants,-6,-11+dy)+body+nearArm+
 at(run?2:low?1:0,-22+dy,head(form))
}

// Native coordinates are 480 by 180. A week occupies eight pixels in a normal year.
const N=weeks.length, top=Math.max(...weeks.map(w=>w.count)), best=weeks.findIndex(w=>w.count===top)
const end=N-1, pitch=Math.floor(432/N), startX=(480-(N-1)*pitch)/2, X=i=>startX+i*pitch
const heights=weeks.map(({count})=>count?150-Math.round((count-1)*24/Math.max(1,top-1))*3:166)
const peak=top?best:Math.round(end*.8)
const Y=i=>heights[i]??150
const A=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const f=n=>+n.toFixed(3), round=Math.round
let seed=34209
const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
const int=n=>Math.floor(random()*n)
const rect=(x,y,w,h,c,rest='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" ${rest}/>`
const path=(d,c,rest='')=>`<path d="${d}" fill="${c}" ${rest}/>`
const layer=(s,rest='')=>`<g ${rest}>${s}</g>`
const at=(x,y,s,k=1)=>layer(s,`transform="translate(${x} ${y}) scale(${k})"`)
const ref=(id,x=0,y=0)=>`<use href="#${id}" x="${x}" y="${y}"/>`
const def=(name,s)=>layer(s,'id="'+name+'"')
const data64=file=>readFileSync(new URL(file,HERE)).toString('base64')
const glow=(x,y,r,id='halo')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id})"/>`
const font=(s,x,y,z,c='#fff',anchor='start')=>`<text text-anchor="${anchor}" font-size="${z}" x="${x}" y="${y}" fill="${c}">${s}</text>`
const label=(s,x,y,z,c='#fff',anchor='start')=>font(s,x+.5,y+1,z,'#071132',anchor)+font(s,x,y,z,c,anchor)
const spriteDefs=A(4,k=>['idle','plant','bend','push','lift','air','float','fall','reach','brace',0,1,2,3].map(p=>def('p'+k+'_'+p,fighter(k,p))).join(''))
// Dark split basalt with ochre seams, bright turf and little hanging vines.
function cliff(i){
 const y=Y(i), h=166-y, w=pitch
 if(!h)return ''
 let ink={}
 function r(x,t,b,l,c){
   b=Math.min(w-x,b);l=Math.min(h-t,l)
   if(b<=0||l<=0)return
   ink[c]=(ink[c]||'')+`M${x} ${t}h${b}v${l}h-${b}Z`
 }
 r(0,0,w,h,'#191633')
 const lit=Y(i-1)>y
 for(let j=4;j<h;j+=8){
   r(0,j,w-1,8,'#322242')
   r(1,j,5,7,'#50304a')
   r(1,j,3,4+int(3),'#804252')
   r(2,j,1,2+int(4),'#bd6253')
   r(4,j+int(3),2,2,'#693a4c')
   r(5,j+4,2,2,'#231c3d')
   r(6,j+3,1,1,'#8a4752')
   r(0,j,1,8,'#191633')
   if(lit&&j<Y(i-1)-y){
     r(0,j,1,7,'#dc815b');r(1,j+1,1,4,'#ffbd74')
   }
   if(int(2))r(2,j+4,2,1,'#452542')
 }
 r(0,0,w,1,'#ecff9b');r(0,1,w,2,'#67de60');r(0,3,w,1,'#1c9159')
 for(let n=0;n<4;n++){
  let a=int(w); r(a,1,1,1,'#b9f557');r(a,3,1,1+int(4),'#175747')
 }
 r(0,1,1,2,'#329354')
 if(i%3!==1)r(1+int(5),-1,1,1,'#c6fa6c')
 if(i%4===0)r(3,-2,1,2,'#77d553')
 let s=Object.entries(ink).map(([c,d])=>path(d,c)).join('')
 // Keep highlights above deeper stone layers, independent of path ordering.
 s+=rect(0,4,w,1,'#132744')+rect(0,0,w,1,'#ddff8c')
 for(let n=0;n<2;n++){
   const x=1+int(w-2),l=1+int(5)
   s+=rect(x,3,1,l,'#135447')+rect(x,3,1,Math.ceil(l/2),'#26975a')
 }
 return at(X(i)-w/2,y,s)
}
const ground=A(N,cliff)
const months=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC']
let monthStrip=rect(0,166,480,14,'#08142b')+rect(0,166,480,1,'#334669')
for(let i=0;i<N;){
 const m=+weeks[i].date.slice(5,7)
 let j=i+1
 while(j<N&&+weeks[j].date.slice(5,7)===m)j++
 const x=(X(i)+X(j-1))/2
 monthStrip+=font(months[m-1],x,176,4.4,'#bed9e9','middle')
 if(i)monthStrip+=rect(X(i)-pitch/2,167,1,2,'#607787')
 i=j
}
const land=`<image href="data:image/webp;base64,${data64('namek.webp')}" x="-3" y="-1" width="486" height="168" preserveAspectRatio="none"/>`
const atmosphere=rect(0,0,480,63,'url(#skyfade)')+rect(0,92,480,74,'url(#deep)')
const defs=`<defs>
<style>@font-face{font-family:pixel;src:url(data:font/woff2;base64,${data64('PressStart2P-latin.woff2')}) format('woff2')}text{font-family:pixel,monospace}path,rect{shape-rendering:crispEdges}</style>
<linearGradient id="skyfade" x2="0" y2="1"><stop stop-color="#051133" stop-opacity=".79"/><stop offset="1" stop-color="#042441" stop-opacity="0"/></linearGradient>
<linearGradient id="deep" x2="0" y2="1"><stop stop-color="#043454" stop-opacity="0"/><stop offset=".74" stop-color="#054366" stop-opacity=".46"/><stop offset="1" stop-color="#071836" stop-opacity=".95"/></linearGradient>
<radialGradient id="halo"><stop stop-color="#fff"/><stop offset=".34" stop-color="#99f8ff" stop-opacity=".74"/><stop offset="1" stop-color="#576bff" stop-opacity="0"/></radialGradient>
<radialGradient id="heat"><stop stop-color="#ffed74"/><stop offset="1" stop-color="#ff9324" stop-opacity="0"/></radialGradient>
<filter id="eclipse" color-interpolation-filters="sRGB"><feColorMatrix values=".24 .12 .16 0 0 .12 .27 .24 0 0 .24 .20 .42 0 .10 0 0 0 1 0"/></filter>
${spriteDefs}${def('planet',land+atmosphere)+def('rocks',ground)}
</defs>`
const info=
 label(total.toLocaleString('en-US'),463,22,9.6,'#ffe384','end')+label('CONTRIBUTIONS',463,33,4.6,'#d2faff','end')
function ball(n){
 let s=sprite('...kkkkk.../..kyyyylk../.kyflllyok./kywfyylyyok/kyllyyylyok/kyyyyyyyyok/koyyyyyyyok/kooyyyyyork/.kooooorrk./..krrrrrk../...kkkkk...',-5,-5)
 const pts=[[],[[0,0]],[[-1,-1],[1,1]],[[0,-2],[-2,1],[2,1]],[[-1,-1],[1,-1],[-1,1],[1,1]],[[-2,-1],[2,-1],[0,0],[-1,2],[1,2]],[[-1,-2],[1,-2],[-2,0],[2,0],[-1,2],[1,2]]]
 for(const [x,y] of pts[Math.min(6,n)])s+=rect(x,y,1,1,'#a1121e')
 if(n===7)s+=rect(0,0,1,1,'#a1121e')
 return s
}
const frame=body=>`<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="540" viewBox="0 0 480 180" role="img" aria-label="${total} contributions in ${N} weeks. Each column is one week. Goku collects seven Dragon Balls and reaches Ultra Instinct in the highest week of ${top} contributions.">${defs}${body}</svg>`
mkdirSync("dist",{recursive:true})
const save=(file,s)=>writeFileSync('dist/'+file,s)

// Build the course from the calendar. Start on the other shore in years with a very early maximum.
const direction=peak<end/2?-1:1
let origin=direction===1?0:end
while(origin!==peak&&!weeks[origin].count)origin+=direction
if(Math.abs(peak-origin)<7)origin=direction===1?0:end
const gx=i=>X(i), gy=i=>Y(i)===166?149:Y(i)
const distance=Math.abs(peak-origin)
const leave=.9, arrival=10.8, shift=12.04, hold=15.12, hover=9, T=16
// Plan from the peak back to the start. Prefer running, and land on the
// shoulder of a hill rather than jumping straight into its next riser.
const spans=[], plan=new Map([[peak,{cost:0}]])
for(let i=peak-direction;i!==origin-direction;i-=direction){
 if(i!==origin&&Y(i)===166)continue
 let best
 for(let k=1;k<=Math.abs(peak-i);k++){
  const j=i+direction*k, next=plan.get(j)
  if(!next)continue
  const delta=gy(j)-gy(i), step=Math.abs(delta)
  const jump=k>1||step>3||Y(i)===166||Y(j)===166
  const base=jump?10+1.45*Math.min(k,7)+.27*step:0
  let rise=base
  if(jump)for(let q=i+direction;q!==j;q+=direction){
   if(Y(q)===166)continue
   for(const edge of [-.5,.5]){
    const u=(q+edge-i)/(j-i)
    rise=Math.max(rise,(gy(i)+delta*u-Y(q)+2.5)/(4*u*(1-u)))
   }
  }
  const cost=next.cost+(jump?3.4+.4*(k-4)**2+.3*(rise-base)+.005*step+.4*Number(Y(i+direction)!==166&&Math.abs(Y(i+direction)-Y(i))<=3)+.6*Number(!!next.rise):.12)
  if(!best||cost<best.cost-1e-6)best={i,j,rise,cost}
  if(k>=7)break
 }
 plan.set(i,best)
}
for(let i=origin;i!==peak;){
 const q=plan.get(i)
 spans.push({...q,x0:X(i),x1:X(q.j)})
 i=q.j
}
// A short contact interval connects consecutive flights. Leave the torso
// moving forward while the boots compress and push off on the same tile.
for(let k=spans.length-1;k>0;k--){
 const l=spans[k-1],r=spans[k]
 if(l.rise&&r.rise){
  const drift=Math.min(.85,.065*Math.abs(l.x1-l.x0),.065*Math.abs(r.x1-r.x0))
  l.x1-=direction*drift
  r.x0+=direction*drift
  spans.splice(k,0,{i:l.j,j:r.i,x0:l.x1,x1:r.x0,contact:true,rise:0})
 }
}
for(const s of spans){
 const dx=Math.abs(s.x1-s.x0),dy=gy(s.j)-gy(s.i)
 if(s.rise){
  for(let q=s.i+direction;q!==s.j;q+=direction){
   if(Y(q)===166)continue
   for(const edge of [-.5,.5]){
    const u=(X(q+edge)-s.x0)/(s.x1-s.x0)
    s.rise=Math.max(s.rise,(gy(s.i)+dy*u-Y(q)+1.8)/(4*u*(1-u)))
   }
  }
  // T = sqrt(8h/g) keeps acceleration consistent for short and long jumps.
  s.rise=Math.min(s.rise,Math.min(gy(s.i),gy(s.j))-37)
  s.duration=Math.sqrt(8*s.rise/217)
 }else s.duration=s.contact?.16:dx/38
}
const timing=(arrival-leave)/spans.reduce((a,s)=>a+s.duration,0)
let cursor=leave
for(const s of spans){
 s.a=cursor
 s.b=cursor+=s.duration*timing
 s.speed=(s.x1-s.x0)/(s.b-s.a)
}
spans.at(-1).b=arrival
const smooth=u=>u*u*(3-2*u)
function sample(t){
 if(t<leave)return {x:X(origin),y:gy(origin),pose:'idle'}
 if(t>=arrival){
  // Ease upward to a fixed pose. Only opacity changes during the loop reset.
  const lift=hover*Math.sin(Math.PI/2*Math.min(1,Math.max(0,(t-shift)/.96)))
  return {x:X(peak),y:gy(peak)-lift,pose:t<arrival+.045?'plant':t<shift-.08?'brace':'idle'}
 }
 const k=spans.findIndex(s=>t<s.b),s=spans[k],prev=spans[k-1],next=spans[k+1]
 const u=(t-s.a)/(s.b-s.a)
 let x=s.x0+(s.x1-s.x0)*u
 if(s.rise){
  const dy=gy(s.j)-gy(s.i)
  const y=gy(s.i)+dy*u-4*s.rise*u*(1-u)
  const apex=.5-dy/(8*s.rise)
  const pose=u<apex*.35?'lift':u<apex*.81?'air':u<apex+(1-apex)*.33?'float':u<apex+(1-apex)*.74?'fall':'reach'
  return {x,y,pose}
 }
 // Hermite easing matches horizontal velocity at both sides of contact.
 const v0=prev?Math.min(2,prev.speed/s.speed):0,v1=next?Math.min(2,next.speed/s.speed):0
 x=s.x0+(s.x1-s.x0)*(smooth(u)+u*(1-u)*(v0*(1-u)-v1*u))
 const y=gy(s.i)+(gy(s.j)-gy(s.i))*smooth(u)
 let pose=Math.floor(Math.abs(x-X(origin))/3.4)%4
 if(s.contact)pose=u<.21?'plant':u<.72?'bend':'push'
 else if(prev?.rise&&t-s.a<.115)pose=t-s.a<.04?'plant':'bend'
 else if(next?.rise&&s.b-t<.115)pose=s.b-t>.05?'bend':'push'
 return {x,y,pose}
}
// Find a local apex near each seventh of the route, with breathing room before the final ascent.
const pickups=Array.from({length:7},(_,i)=>{
 let t0=leave+(.105+.132*i)*(arrival-leave)
 let t=t0,score=sample(t).y
 for(let j=-11;j<=11;j++){
   let v=t0+j/30,q=sample(v).y+Math.abs(j)*.15
   if(q<score){t=v;score=q}
 }
 const pt=sample(t)
 return {x:round(pt.x+direction*8),y:round(pt.y-14),t:f(t)}
})
function tween(key,frames,mode='linear',dur=T){
 const transform=key==='translate'||key==='scale'
 let rows=frames.slice()
 if(rows[0][0]>0)rows.unshift([0,rows[0][1]])
 if(rows.at(-1)[0]<dur)rows.push([dur,rows.at(-1)[1]])
 for(let i=1;i<rows.length;i++)if(rows[i][0]<=rows[i-1][0])throw new Error('Invalid key times '+JSON.stringify(rows.slice(i-1,i+1)))
 return `<${transform?'animateTransform attributeName="transform" type="'+key+'"':'animate attributeName="'+key+'"'} dur="${dur}s" repeatCount="indefinite" calcMode="${mode}" keyTimes="${rows.map(([t])=>(t/dur).toFixed(6)).join(';')}" values="${rows.map(r=>r[1]).join(';')}"/>`
}
const fade=(...frames)=>tween('opacity',frames)
const motion=(...frames)=>tween('translate',frames)
const loop=(key,dur,...values)=>tween(key,values.map((v,i)=>[i/(values.length-1)*dur,v]),'linear',dur)
const show=(a,b,s)=>layer(tween('opacity',[[0,0],[a,1],[b,0]],'discrete')+s,'opacity="0"')
const spark=(x,y,col='#fff')=>at(x,y,rect(-2,0,5,1,col)+rect(0,-2,1,5,col))
const stagger=(s,d)=>s.replaceAll(' dur=', ' begin="-'+f(d)+'s" dur=')
const softStars=A(58,i=>{
 const x=int(476)+2,y=int(43)+35
 if(x>176&&x<305&&y<61)return ""
 return layer(stagger(loop('opacity',f(1.3+random()*3),.15,1,.15),i*.39)+(i%14?rect(x,y,.72,.72,'#fff'):spark(x,y,'#adfff9')))
})
const water=A(36,i=>{
 let x=int(460),y=130+int(33)
 return layer(stagger(loop('opacity',f(.9+random()*2.5),0,.7,0),i*.29)+loop('translate',f(2+random()*3),'0 0','5 0','0 0')+rect(x,y,int(6)+1,.5,'#caffed'))
})
const shooting=A(3,i=>{
 let t=1.6+i*4.7,x=315-i*27
 return layer(fade([0,0],[t,0],[t+.19,1],[t+.56,0])+motion([t,'0 0'],[t+.59,'-95 30'])+
 A(18,j=>rect(x+2*j,40-Math.floor(j*.65),2,1,'#bafff9','opacity="'+f(1-j/18)+'"'))+spark(x,40))
})
const eclipse=fade([0,0],[arrival-.16,0],[arrival+.65,.93],[shift,1],[hold,1],[15.93,0])
const world=def('world',ref('planet')+water+ref('rocks')+layer(eclipse+layer(ref('planet')+ref('rocks'),'filter="url(#eclipse)"'),'opacity="0"')+softStars+shooting)
const formAt=t=>t>=shift?3:t>=pickups[4].t?2:t>=pickups[2].t?1:0
const points=[],poses=[]
// Interpolate position at the display refresh rate. Switch only the drawings
// discretely. Include exact contacts and the top of the ascent.
const times=new Set(Array.from({length:T*60+1},(_,j)=>f(j/60)))
for(const s of spans)times.add(f(s.a))
for(const t of [shift,shift+.96,...pickups.map(p=>p.t)])times.add(t)
for(const t of [...times].sort((a,b)=>a-b)){
 const p=sample(t),active=formAt(t)
 const id='p'+active+'_'+p.pose
 if(poses.at(-1)?.[1]!==id)poses.push([t,id])
 points.push([t,f(p.x)+' '+f(p.y)])
}
const track=tween('translate',points,'linear')
const poseLayer=[...new Set(poses.map(p=>p[1]))].map(id=>{
 const keys=poses.map(([t,k])=>[t,k===id?1:0]).filter((item,i,arr)=>i===0||arr[i-1][1]!==item[1])
 return layer(tween('opacity',keys,'discrete')+ref(id),'opacity="'+keys[0][1]+'"')
}).join('')
const hudX=i=>240+(i-3)*13
const socket=sprite('..kkkkk../.kbbbbbk./kbcbbbbbk/kbbbbbbbk/kbbbbbbbk/kbbbbbbbk/kbbbbbbbk/.kbbbbbk./..kkkkk..',-4,-4)
const hud=A(7,i=>{
 const t=pickups[i].t
 return at(hudX(i),19,socket+layer(fade([0,0],[t+.3,0],[t+.35,1],[hold,1],[15.56,0])+at(0,0,ball(i+1),.81))+
 layer(fade([0,0],[t+.29,0],[t+.35,1],[t+.62,0])+glow(0,0,11,'heat')))
})
function burst(x,y,t,size,color){
 return at(x,y,layer(fade([0,0],[t-.045,0],[t,1],[t+.26,.84],[t+.4,0])+
 A(12,i=>{
 const a=i*Math.PI/6,w=f(Math.cos(a)*size),h=f(Math.sin(a)*size)
 return layer(motion([t,'0 0'],[t+.26,w+' '+h],[t+.4,f(w*1.16)+' '+f(h*1.16)])+(i%3?rect(0,0,1.5,1.5,color):spark(0,0,color)))
 })))
}
const loot=pickups.map(({x,y,t},i)=>
 layer(fade([0,1],[t-.035,1],[t+.035,0],[15.61,0],[15.94,1])+at(x,y,
 layer(loop('translate',1.35+i*.13,'0 -1','0 1','0 -1')+glow(0,0,11,'heat')+ball(i+1)+
 layer(loop('opacity',1.1+i*.22,0,1,0)+spark(5,-5,'#ffffbc')))))+
 burst(x,y,t,12,'#fff9a6')+
 layer(fade([0,0],[t,0],[t+.05,1],[t+.34,1],[t+.38,0])+
 motion([t,x+' '+y],[t+.16,round((hudX(i)+x)/2)+' '+round(y*.38)],[t+.35,hudX(i)+' 19'])+glow(0,0,7,'heat')+spark(0,0))
).join('')
const footer=monthStrip
const dust=spans.filter(s=>s.rise).map(s=>at(s.x1,gy(s.j)-2,layer(fade([0,0],[s.b,0],[s.b+.032,.83],[s.b+.24,0])+
 A(7,j=>layer(motion([s.b,'0 0'],[s.b+.29,(j-3)*4+' '+(-int(7))])+rect(0,0,3,1.5,'#f6ffcb')))))).join('')


function aura(type){
 const [shine,mid,hot]=[['#fff985','#ff8e14','heat'],['#adffff','#17e3ff','halo'],['#ffffff','#9cb7ff','halo']][type-1]
 const flakes=A(24,j=>{
 const d=f(.33+random()*.53),x=(j%2?1:-1)*(5+int(12)),h=14+int(30)
 return at(x,0,layer(stagger(loop('opacity',d,0,.86,.87,0)+loop('translate',d,'0 0',int(5)-2+' -'+h),j*.133)+rect(0,0,1,1+int(4),j%3?shine:mid)))
 })
 const flame=A(3,j=>{
 const outline='M-5 1H5L11 -5L13 -15L11 -13L14 -29L9 -23L10 -35L5 -30L4 -38L1 -35L-2 -43L-6 -30L-10 -36L-9 -24L-14 -28L-11 -16L-14 -20L-11 -6Z'
 return layer(loop('scale',.27+.067*j,(1.24-j*.15)+' .97',(1.1-j*.15)+' 1.08',(1.24-j*.15)+' .97')+
 path(outline,j===0?mid:shine,'opacity="'+(j?.54:.6)+'"'))
 })
 return glow(0,-18,29,hot)+flame+flakes
}
const presence=layer(fade([0,0],[pickups[2].t-.05,0],[pickups[2].t,1],[pickups[2].t+.46,.36],[pickups[4].t-.03,.4],[pickups[4].t,0])+aura(1))+
 layer(fade([0,0],[pickups[4].t-.02,0],[pickups[4].t,1],[pickups[4].t+.45,.48],[arrival,.48],[arrival+.45,0])+aura(2))+
 layer(fade([0,0],[shift-.26,0],[shift+.02,1],[13.1,.92],[14.15,1],[hold,.96],[15.61,.72])+aura(3))
const px=X(peak),py=gy(peak)
const routeBody=layer(track+layer(presence+poseLayer,`transform="scale(${.86*direction} .86)"`))
const actor=layer(fade([0,1],[hold,1],[15.59,0])+routeBody,'id="fighter"')
const shards=A(19,j=>{
 const x=px+(j%2===1?-1:1)*(10+int(27)),y=py+int(16),t=arrival+int(40)*.015,h=12+int(41)
 return at(x,y,layer(fade([0,0],[t,0],[t+.16,1],[14.96,.85],[15.5,0])+
 motion([t,'0 0'],[shift,'0 -'+round(h*.73)],[13.18,'0 -'+h],[15.5,(x-px)*.22+' -'+(h+12)])+
 at(0,0,sprite('.aak./accbk/kbbbk/.kkk.',-2,-2),.42+random()*.73)))
})
const quake=motion([0,'0 0'],[arrival,'0 0'],...Array.from({length:16},(_,i)=>[arrival+.12+i*.063,(i%2?'0 1':'0 -1')]),[shift-.1,'0 0'],[shift,'0 0'],[shift+.04,'-2 1'],[shift+.12,'0 0'])
const impact=at(px,py-19,layer(fade([0,0],[shift-.16,0],[shift,.95],[shift+.37,0])+
 glow(0,0,73)+layer(tween('scale',[[shift-.1,'.1'],[shift+.4,'1.5']])+
 '<circle r="40" stroke="#f0ffff" stroke-width="1.4" fill="none"/><ellipse rx="66" ry="12" fill="none" stroke="#cbffff" stroke-width="1"/>')))
const ki=at(px,py-20,layer(fade([0,0],[arrival+.18,0],[shift-.04,.9],[shift+.12,0])+A(20,j=>{
 const a=Math.PI*j/10,x=f(Math.cos(a)*41),y=f(Math.sin(a)*38)
 return layer(loop('translate',f(.36+random()*.47),x+' '+y,'0 0')+rect(0,0,1.5,1.5,'white'))
})))
const stage=layer(quake+ref('world')+loot+dust+shards+ki+impact+actor+
 burst(px,py-18,shift,47,'#ffffff'))
// Leave the hovering fighter clear if a future peak sits under the caption.
const captionX=Math.abs(px-240)<74?(px<240?336:144):240
const badge=label('ULTRA INSTINCT',captionX,45,7.2,'#e1fbff','middle')
const stats=label('+'+top+'   WEEK '+String(peak+1).padStart(2,'0'),captionX,56,4.5,'#a3dcff','middle')
const announce=layer(fade([0,0],[shift-.08,0],[shift+.22,1],[hold,1],[15.55,0])+
 motion([shift-.1,'0 4'],[shift+.24,'0 0'])+badge+stats)
const shadow=layer(fade([0,0],[15.67,0],[15.99,1],[16,1])+at(X(origin),gy(origin),layer(ref('p0_idle'),'transform="scale('+direction+' 1)"'),.86),'opacity="0"')
const full=frame(world+stage+footer+info+hud+announce+shadow)
const still=frame(ref('planet')+ref('rocks')+A(7,i=>at(pickups[i].x,pickups[i].y,ball(i+1)))+
 at(X(origin),gy(origin),layer(ref('p0_idle'),'transform="scale('+direction+' 1)"'),.86)+info+monthStrip)
save('run.svg',full)
save('still.svg',still)
for(const theme of ['day','night'])save('bio-'+theme+'.svg',buildBio(theme))
console.log('Peak',peak+1,px,py, 'Route',spans.length,'Pickups',pickups)

