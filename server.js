// Grandma's Revenge: The Ugliest Sweater Agent
// Hack-mas 2026 — runs on a Fly.io Sprite, uses the Sprites GitHub connector
// (gateway authenticates by Sprite identity; no GitHub token inside this Sprite)
// Zero npm dependencies. Node built-in http only. English only.
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const PORT=process.env.PORT||8080;
const DATA=path.join(__dirname,'gallery.json');
let gallery=[]; try{gallery=JSON.parse(fs.readFileSync(DATA,'utf8'))}catch(e){}
let visitors=13337+gallery.length*7;
const hits=new Map();
function save(){try{fs.writeFileSync(DATA,JSON.stringify(gallery,null,2))}catch(e){}}
function esc(s){return String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function hash(s){let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
function rng(seed){let a=seed;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const PALETTES=[['#ff00ff','#00ff00','#ffff00','#ff6600','#00ffff'],['#8b0000','#adff2f','#ff1493','#ffd700','#4b0082'],['#00ced1','#ff4500','#7fff00','#ff00ff','#f0e68c'],['#556b2f','#ff69b4','#00bfff','#ffa500','#9400d3']];
const MOTIFS=['reindeer','pineapple','skull','santa','snowman','llama','pizza','cactus','penguin','banana'];
const SLOGANS=['I LOST A BET','GRANDMA MADE ME','FASHION CRIME SCENE','DO NOT FEED THE SWEATER','CERTIFIED EYE SORE','KNITTED WITH SPITE','WINNER WINNER CHICKEN DINNER','HELP I AM STUCK IN THIS SWEATER'];
const ROASTS=['Your taste called. It wants a refund.','Even the moths refused this one.','This sweater has its own warning label.','Grandma knitted this during an earthquake. With love.','Fashion police have been notified. Twice.','Wear it and the Christmas tree will apologize.','It is not ugly. It is aggressively memorable.'];
function fallback(name,vibe,gh){
  // Live GitHub data (when the connector answers) seeds the design, so the
  // account Grandma snooped genuinely changes the sweater she knits.
  const ghSeed=gh?(gh.login+gh.publicRepos+(gh.repos||[]).join(',')):'';
  const r=rng(hash(name+vibe+ghSeed+Date.now()%100000));
  const pick=a=>a[Math.floor(r()*a.length)];
  return {title:pick(['The Eye-Waterer','Grandma Strikes Back','The Glorious Disaster','The Conversation Killer','The Holiday Hazard'])+' for '+name,
    colors:pick(PALETTES),motifs:[pick(MOTIFS),pick(MOTIFS),pick(MOTIFS)],
    slogan:pick(SLOGANS),score:87+Math.floor(r()*13),roast:pick(ROASTS),source:'fallback'};
}
// ---- Sprites GitHub connector (genuine, visible use) ----
// Discovered live from the gateway list; the known gateway for this Sprite is
// only a fallback. The gateway attaches the OAuth credential outside the
// Sprite and authenticates by Sprite identity — no token lives in this code
// or on this disk. Read-only use: Grandma snoops the account, she does not
// write to anyone's repos. Private repo names are NEVER shown.
const GH_GATEWAY_FALLBACK=process.env.GITHUB_GATEWAY||'http://sprite.internal/v1/gateway/github/JW6B1_uvFb8sGbZoV24VHg';
let ghCache=null; // {at, data}
async function fetchJSON(url,ms=6000){
  const ctl=new AbortController();const t=setTimeout(()=>ctl.abort(),ms);
  try{const r=await fetch(url,{signal:ctl.signal,headers:{Accept:'application/vnd.github+json','User-Agent':'grandmas-revenge-sweater-agent'}});
    if(!r.ok)return null;return await r.json().catch(()=>null);}catch(e){return null}finally{clearTimeout(t)}
}
async function githubGateway(){
  const list=await fetchJSON('http://sprite.internal/v1/gateway/list',4000);
  const conns=(list&&list.connections)||[];
  const gh=conns.find(c=>String(c.provider||'').toLowerCase()==='github');
  return (gh&&gh.gateway_base_url)||GH_GATEWAY_FALLBACK;
}
async function githubViaConnector(force=false){
  if(!force&&ghCache&&Date.now()-ghCache.at<120000)return ghCache.data;
  const gw=(await githubGateway()).replace(/\/$/,'');
  const user=await fetchJSON(gw+'/user');
  if(!user||!user.login)return null;
  const repos=await fetchJSON(gw+'/user/repos?per_page=100&sort=updated');
  const publicRepos=Array.isArray(repos)?repos.filter(r=>r&&r.private===false):[];
  const data={login:String(user.login),htmlUrl:String(user.html_url||('https://github.com/'+user.login)),
    avatarUrl:String(user.avatar_url||''),publicRepos:Number(user.public_repos)||publicRepos.length,
    followers:Number(user.followers)||0,
    repos:publicRepos.slice(0,5).map(r=>String(r.name)),
    latestRepo:publicRepos.length?String(publicRepos[0].name):null,
    fetchedAt:new Date().toISOString(),via:'Sprites GitHub connector'};
  ghCache={at:Date.now(),data};
  return data;
}
function githubBox(gh){
  if(!gh)return '<p><small>GitHub connector unreachable — Grandma knitted from pure spite instead.</small></p>';
  const repos=gh.repos&&gh.repos.length?gh.repos.map(esc).join(', '):'none public yet (suspicious)';
  return `<div style="border:4px dashed #00ff00;padding:10px;margin:12px auto;max-width:560px;background:#111">
  <p style="margin:4px">🕵️ <b>Grandma snooped GitHub live</b> via the Sprites GitHub connector<br>
  ${gh.avatarUrl?`<img src="${esc(gh.avatarUrl)}" alt="" width="48" height="48" style="border:3px ridge #ff00ff;vertical-align:middle">`:''}
  <a href="${esc(gh.htmlUrl)}">@${esc(gh.login)}</a> · ${gh.publicRepos} public repos · ${gh.followers} followers<br>
  Public repos she judged: ${repos}<br>
  <small>Fetched ${esc(gh.fetchedAt)} through the Sprites gateway — no GitHub token inside this Sprite. Private repos are never shown.</small></p></div>`;
}

function sanitize(j,name){
  const fb=fallback(name,'x');
  const colors=(Array.isArray(j.colors)?j.colors:[]).filter(c=>/^#[0-9a-f]{6}$/i.test(c)).slice(0,5);
  return {title:String(j.title||fb.title).slice(0,80),colors:colors.length===5?colors:fb.colors,
    motifs:(Array.isArray(j.motifs)?j.motifs:fb.motifs).filter(m=>MOTIFS.includes(String(m).toLowerCase())).slice(0,3).concat(fb.motifs).slice(0,3),
    slogan:String(j.slogan||fb.slogan).slice(0,42).toUpperCase(),
    score:Math.max(85,Math.min(100,Number(j.score)||fb.score)),
    roast:String(j.roast||fb.roast).slice(0,180),source:j.source||'connector'};
}
const EMOJI={reindeer:'🦌',pineapple:'🍍',skull:'💀',santa:'🎅',snowman:'⛄',llama:'🦙',pizza:'🍕',cactus:'🌵',penguin:'🐧',banana:'🍌'};
function sweaterSVG(s){
  const [a,b,c,d,e]=s.colors;
  const uid=('u'+(s.id||hash(s.title+s.slogan+s.colors.join('')).toString(36))).replace(/[^a-z0-9]/gi,'');
  // One connected sweater silhouette: crew neckline, shoulders, two sleeves
  // sewn into the body (right sleeve knitted far too long, on purpose), hem.
  const outline='M205 78 L150 92 L64 280 L114 302 L150 208 L150 436 L350 436 L350 208 L388 354 L442 332 L352 92 L295 78 Q250 120 205 78 Z';
  // Horizontal knit stripes across the whole garment, clipped to the silhouette
  // so body and sleeves read as one piece of clothing. Slight row wobble = tacky.
  let stripes='';
  for(let i=0;i<13;i++){const y=70+i*30,wob=(i%3-1)*3;
    stripes+=`<rect x="40" y="${y+wob}" width="420" height="31" fill="${s.colors[i%5]}"/>`;}
  // Ribbing ticks for hem + cuffs (drawn inside the clip, never floating)
  let hemRibs='';for(let x=158;x<350;x+=12)hemRibs+=`<line x1="${x}" y1="404" x2="${x}" y2="436" stroke="rgba(0,0,0,.35)" stroke-width="3"/>`;
  const sloganSize=s.slogan.length<=22?19:(s.slogan.length<=32?16:13);
  // Motifs are sewn on wherever Grandma felt like it: seeded per sweater
  // (stable for a saved sweater, different every new knit), scattered over
  // body and both sleeves at random position / rotation / size. Everything
  // is drawn inside the garment clip, so nothing can float off the sweater.
  const mr=rng(hash('motifs:'+(s.id||s.title+s.slogan+s.colors.join(''))));
  const spot=()=>{
    const zone=mr();
    if(zone<0.62){ // body (avoid collar, slogan band and hem)
      return {x:175+mr()*150,y:150+mr()*175};
    }else if(zone<0.81){ // left sleeve, along its diagonal centreline
      const t=mr();return {x:150-62*t+(mr()-0.5)*22,y:130+140*t+(mr()-0.5)*22};
    } // right (extra-long) sleeve
    const t=mr();return {x:352+58*t+(mr()-0.5)*22,y:130+190*t+(mr()-0.5)*22};
  };
  const motifText=(m,big)=>{
    const p=spot(),size=Math.round((big?44:26)+mr()*(big?34:20)),rot=Math.round(mr()*80-40);
    return `<text x="${p.x.toFixed(1)}" y="${p.y.toFixed(1)}" text-anchor="middle" dominant-baseline="central" font-size="${size}" transform="rotate(${rot} ${p.x.toFixed(1)} ${p.y.toFixed(1)})">${EMOJI[m]||'⭐'}</text>`;
  };
  const motifs=s.motifs.map(m=>motifText(m,true)).join('')
    +s.motifs.map(m=>motifText(m,false)).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 560" role="img" aria-label="Ugly sweater">
  <defs>
    <clipPath id="clip${uid}"><path d="${outline}"/></clipPath>
    <pattern id="stitch${uid}" width="14" height="12" patternUnits="userSpaceOnUse">
      <path d="M2 2 L7 9 L12 2" fill="none" stroke="rgba(0,0,0,.28)" stroke-width="2"/>
    </pattern>
  </defs>
  <!-- no background/border strip: transparent around the sweater -->
  <ellipse cx="250" cy="452" rx="175" ry="15" fill="rgba(0,0,0,.25)"/>
  <g clip-path="url(#clip${uid})">
    ${stripes}
    <rect x="40" y="60" width="420" height="390" fill="url(#stitch${uid})"/>
    <!-- motifs sewn on at random, all over the sweater -->
    ${motifs}
    <!-- slogan band -->
    <rect x="150" y="338" width="200" height="44" fill="${a}"/>
    <text x="250" y="366" text-anchor="middle" textLength="${Math.min(186,s.slogan.length*sloganSize*0.62)}" lengthAdjust="spacingAndGlyphs" font-family="Comic Sans MS,cursive" font-weight="bold" font-size="${sloganSize}" fill="#fff" stroke="#000" stroke-width="0.6">${esc(s.slogan)}</text>
    <!-- ribbed hem -->
    <rect x="150" y="402" width="200" height="36" fill="${d}"/>${hemRibs}
    <!-- ribbed cuffs at the sleeve ends -->
    <path d="M64 280 L114 302 L126 274 L78 252 Z" fill="${b}"/>
    <path d="M388 354 L442 332 L428 302 L376 324 Z" fill="${c}"/>
    <!-- crew-neck collar following the neckline curve -->
    <path d="M205 78 Q250 120 295 78" fill="none" stroke="${d}" stroke-width="20"/>
    <path d="M205 78 Q250 120 295 78" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="20" stroke-dasharray="4 7"/>
  </g>
  <path d="${outline}" fill="none" stroke="#1a1a1a" stroke-width="5" stroke-linejoin="round"/>
  <text x="250" y="500" text-anchor="middle" font-family="Comic Sans MS,cursive" font-weight="bold" font-size="20" fill="#ffff00" stroke="#000" stroke-width="0.8">Ugliness: ${s.score}/100</text>
  <text x="250" y="528" text-anchor="middle" font-family="Comic Sans MS,cursive" font-size="16" fill="#ffff00" stroke="#000" stroke-width="0.6">★ Grandma approved · one sleeve longer, obviously ★</text></svg>`;
}
function page(body){
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Grandma's Revenge — The Ugliest Sweater Agent</title>
  <style>body{font-family:"Comic Sans MS","Comic Sans",cursive;background:repeating-linear-gradient(45deg,#3b1d00 0 40px,#5c2e00 40px 80px);color:#ffff00;text-align:center;margin:0;padding:16px;cursor:crosshair}
  h1{font-size:clamp(28px,7vw,56px);color:#ff00ff;text-shadow:3px 3px #00ff00,-3px -3px #00ffff;margin:8px}
  .blink{animation:blink 0.7s steps(2) infinite;color:#00ff00;font-weight:bold}@keyframes blink{50%{opacity:0}}
  marquee{background:#ff00ff;color:#fff;font-weight:bold;padding:6px;border:4px dashed #ffff00}
  .box{background:#000080;border:6px ridge #ffd700;max-width:760px;margin:16px auto;padding:18px;color:#fff;box-shadow:12px 12px 0 #ff00ff}
  input{font-family:inherit;font-size:18px;padding:10px;width:min(90%,340px);margin:6px;background:#ffffcc;border:4px inset #ff6600}
  button{font-family:inherit;font-size:22px;font-weight:bold;background:linear-gradient(#00ff00,#008000);color:#fff;border:5px outset #ffff00;padding:12px 22px;cursor:pointer}
  button:active{border-style:inset}.card{display:inline-block;background:#000080;color:#fff;border:5px ridge #ff00ff;margin:10px;padding:0 0 10px;width:min(88vw,300px);vertical-align:top;overflow:hidden}
  .card svg,.box svg{display:block;width:100%;height:auto;background:transparent;border:0;margin:0 auto}.box svg{max-width:500px}a{color:#00ffff}.counter{background:#000;color:#0f0;font-family:monospace;padding:4px 10px;border:2px inset #888}
  .glitter{position:fixed;pointer-events:none;font-size:18px;animation:fall 1s forwards}@keyframes fall{to{transform:translateY(50px) rotate(180deg);opacity:0}}
  footer{color:#ffb6c1;font-size:14px}</style></head><body>
  <marquee>★ WINNER WINNER ★ GRANDMA IS KNITTING ★ NO REFUNDS ★ EYE PROTECTION RECOMMENDED ★</marquee>
  <h1>🧶 Grandma's Revenge 🧶</h1><p class="blink">!!! THE UGLIEST SWEATER AGENT !!!</p>
  <p>You are visitor <span class="counter">${String(visitors).padStart(8,'0')}</span></p>
  ${body}
  <footer><p>Best viewed at 800x600 · Built during Hack-mas on a Fly.io Sprite · <a href="/connected">Connector proof</a> · <a href="/gallery">Hall of Shame</a></p>
  <p>Sign my guestbook: Grandma reads every entry and judges you silently.</p></footer>
  <script>document.addEventListener('mousemove',e=>{if(Math.random()>0.6)return;const s=document.createElement('span');s.className='glitter';s.textContent='✨';s.style.left=e.clientX+'px';s.style.top=e.clientY+'px';document.body.appendChild(s);setTimeout(()=>s.remove(),1000)});</script>
  </body></html>`;
}
function home(msg=''){
  return page(`<div class="box"><h2>Tell Grandma who to punish:</h2>${msg}
  <form method="POST" action="/knit"><input name="name" maxlength="40" required placeholder="Your name"><br>
  <input name="vibe" maxlength="80" required placeholder="Vibe: office party, in-laws visit..."><br>
  <button type="submit">KNIT IT, GRANDMA!</button></form>
  <p>Grandma remembers every monstrosity. ${gallery.length} sweaters already in the Hall of Shame.</p></div>`);
}
function resultPage(s){
  return page(`<div class="box"><h2>${esc(s.title)}</h2>${sweaterSVG(s)}
  <p><b>Ugliness score: ${s.score}/100</b></p><p>“${esc(s.roast)}” — Grandma</p>
  ${githubBox(s.github)}
  <p><small>Brain: ${s.github?'knitted on this Sprite, seeded by live GitHub data from the Sprites GitHub connector':'Grandma offline — emergency knitting mode'}</small></p>
  <p><a href="/sweater/${s.id}.svg" download>Download this crime (SVG)</a> · <a href="/">Knit another</a> · <a href="/gallery">Hall of Shame</a></p></div>`);
}
function galleryPage(){
  const cards=[...gallery].reverse().slice(0,60).map(s=>`<div class="card">${sweaterSVG(s)}<h3>${esc(s.title)}</h3>
  <p>${s.score}/100 · ${esc(s.roast)}</p>${s.github?`<p><small>🕵️ GitHub-snooped: @${esc(s.github.login)} · ${s.github.publicRepos} public repos</small></p>`:''}<form method="POST" action="/vote/${s.id}"><button>👎 Make it uglier (${s.votes||0})</button></form></div>`).join('');
  return page(`<h2>🏆 Hall of Shame 🏆</h2>${cards||'<div class="box">No sweaters yet. Grandma is warming up her needles.</div>'}`);
}
const server=http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://x');visitors++;
  const send=(code,type,body)=>{res.writeHead(code,{'Content-Type':type});res.end(body)};
  if(req.method==='GET'&&url.pathname==='/')return send(200,'text/html',home());
  if(req.method==='GET'&&url.pathname==='/gallery')return send(200,'text/html',galleryPage());
  if(req.method==='GET'&&url.pathname==='/health')return send(200,'application/json',JSON.stringify({ok:true,sweaters:gallery.length,githubConnector:ghCache?{login:ghCache.data.login,fetchedAt:ghCache.data.fetchedAt}:null}));
  if(req.method==='GET'&&url.pathname.startsWith('/sweater/')){
    const id=url.pathname.split('/')[2].replace('.svg','');const s=gallery.find(g=>g.id===id);
    return s?send(200,'image/svg+xml',sweaterSVG(s)):send(404,'text/plain','Grandma lost that sweater. Lucky you.');}
  if(req.method==='GET'&&url.pathname==='/connected'){
    const list=await fetchJSON('http://sprite.internal/v1/gateway/list',4000);
    const conns=((list&&list.connections)||[]).map(c=>({provider:c.provider,account:c.display_name}));
    const gh=await githubViaConnector(true);
    const proof=gh?`<p>✅ <b>Live proof:</b> this Sprite just called the GitHub API through the Sprites gateway and got @${esc(gh.login)} — ${gh.publicRepos} public repos, ${gh.followers} followers.</p>
    ${githubBox(gh)}`
      :'<p>❌ GitHub connector did not answer just now (expected when running locally, not on a Sprite).</p>';
    return send(200,'text/html',page(`<div class="box"><h2>Connector proof</h2>
    <p>This agent runs on a Fly.io Sprite and uses the <b>Sprites GitHub connector</b> on every knit: Grandma fetches the connected GitHub account and its public repos live, seeds the sweater design with that data, and shows it on the result page. The OAuth credential stays outside the Sprite — there is no GitHub token in this code or on this disk. Private repos are never displayed.</p>
    <p>Connected providers on this Sprite: ${conns.length?conns.map(c=>esc(c.provider)+' ('+esc(c.account||'')+')').join(', '):'none reported'}</p>
    ${proof}<p><a href="/">Back to Grandma</a></p></div>`));}
  if(req.method==='POST'&&(url.pathname==='/knit'||url.pathname.startsWith('/vote/'))){
    const ip=req.socket.remoteAddress||'x';const now=Date.now();
    const arr=(hits.get(ip)||[]).filter(t=>now-t<60000);arr.push(now);hits.set(ip,arr);
    if(arr.length>20)return send(429,'text/html',home('<p>Slow down! Grandma needs tea.</p>'));
    let body='';req.on('data',c=>{body+=c;if(body.length>4096)req.destroy()});
    req.on('end',async()=>{
      if(url.pathname.startsWith('/vote/')){
        const s=gallery.find(g=>g.id===url.pathname.split('/')[2]);
        if(s){s.votes=(s.votes||0)+1;s.score=Math.min(100,s.score+1);save();}
        res.writeHead(303,{Location:'/gallery'});return res.end();}
      const p=new URLSearchParams(body);
      const name=(p.get('name')||'Victim').slice(0,40),vibe=(p.get('vibe')||'holiday party').slice(0,80);
      const gh=await githubViaConnector();
      const design=fallback(name,vibe,gh);
      if(gh){design.source='github-connector';
        design.roast+=' Grandma checked @'+gh.login+' on GitHub first. The repos did not help.';}
      const s={id:crypto.randomBytes(4).toString('hex'),name,vibe,...design,github:gh,votes:0,at:new Date().toISOString()};
      gallery.push(s);if(gallery.length>500)gallery=gallery.slice(-500);save();
      send(200,'text/html',resultPage(s));
    });return;}
  send(404,'text/html',page('<div class="box"><h2>404 — Grandma knitted this page wrong.</h2><p><a href="/">Go home</a></p></div>'));
});
server.listen(PORT,()=>console.log(`Grandma's Revenge knitting on port ${PORT}`));
