/* Scenes for film.html. Each scene is authored in beats (125 BPM grid) and
   re-timed by mkS() for other music grids. update(lt,S,st,t): lt = seconds
   from the scene's first beat, S.b(x) = local time of authored beat x.      */

const C=(p,css='',html='')=>E(p,'div','a',css,html);
function centerTX(p,html,top,size,css=''){return TX(p,html,`left:0;width:${W}px;text-align:center;top:${top}px;font-size:${size}px;${css}`)}
const HALO='text-shadow:0 0 30px #000,0 0 70px rgba(0,0,0,.9)';
function strips(root,lt,s,d,n=9,e0='o4'){const e=tw(lt,s,d,e0);if(lt<s){root.style.webkitMaskImage=root.style.maskImage='linear-gradient(#0000,#0000)';return}
 if(e>=1){root.style.webkitMaskImage=root.style.maskImage='none';return}const h=H/n,w=(e*h).toFixed(2);
 root.style.webkitMaskImage=root.style.maskImage=`repeating-linear-gradient(to bottom,#000 0,#000 ${w}px,transparent ${w}px,transparent ${h}px)`}
function iris(root,lt,s,d,x,y,e0='io'){const e=tw(lt,s,d,e0);root.style.clipPath=e>=1?'none':`circle(${(e*2300).toFixed(1)}px at ${x}px ${y}px)`}
function setMB(id,v){document.getElementById(id).setAttribute('stdDeviation',v)}

/* ═══ 1. YOU ═══════════════════════════════════════════════════════════════ */
DEF('you',16,{
 build(r,S,st){
  st.t1=centerTX(r,'This is <i>you.</i>',600,100,HALO);
  st.t2=centerTX(r,'And this is <i>everyone else.</i>',600,100,HALO);
  st.rings=[0,1].map(()=>C(r,'width:0;height:0;border-radius:50%;border:1.5px solid rgba(255,255,255,.55);opacity:0'));
  // dots arrive in batches, on the riff hits
  SEED=new Float32Array(NP);const b=S.b;
  for(let i=0;i<NP;i++){let beat;
   if(i<4)beat=8+i;else if(i<40)beat=12;else if(i<330)beat=13;else if(i<1200)beat=14;else beat=15;
   SEED[i]=S.t0+b(beat)+(i<4?0:pr(i,4)*S.x(.55))}
  FT.push({t:S.t0-.5,d:.01,to:'seed',e:'lin',stag:0,ord:0});
  CAMK.push({t:-1,d:.01,z:640,e:'lin'});
  ck(1,15,{z:-190},'io2');
 },
 update(lt,S,st,t){
  const c=camAt(t);const p=proj(0,0,0,{},c);
  const e=tw(lt,0,.55,'back2');DOT(p.x,p.y,6.2*p.k*e,lt<0?0:1,lerp(1.4,.8,tw(lt,0,6,'io')));
  st.rings.forEach((rg,j)=>{const s=S.b(j?4:0),u=cl((lt-s)/1.6);if(lt<s||u>=1){op(rg,0);return}const R=lerp(10,j?420:300,ez.o3(u));
   rg.style.left=(p.x-R)+'px';rg.style.top=(p.y-R)+'px';rg.style.width=rg.style.height=2*R+'px';op(rg,.7*(1-u))});
  txIn(st.t1,lt,S.b(2),.7,.03);if(lt>=S.b(7))txOut(st.t1,lt,S.b(7),.4);
  txIn(st.t2,lt,S.b(12),.6,.022);if(lt>=S.b(15.5))txOut(st.t2,lt,S.b(15.5),.3);
 }});

/* ═══ 2. SAME CITY, NEVER MET ═════════════════════════════════════════════ */
const LBL=[['DOP','Gachibowli',[-780,-330,100]],['Editor','Ameerpet',[-120,-400,0]],['Writer','Kukatpally',[700,-350,120]],['Actor','Old City',[-650,40,-60]],
 ['Sound','Madhapur',[820,40,40]],['Gaffer','Secunderabad',[-420,390,80]],['Colorist','Banjara Hills',[260,330,-40]],['Director','Tolichowki',[790,410,160]]];
LBL.forEach((l,i)=>{CITY[(4+i)*3]=l[2][0];CITY[(4+i)*3+1]=l[2][1];CITY[(4+i)*3+2]=l[2][2]});
DEF('same',16,{
 build(r,S,st){
  st.L=LBL.map(([a,b])=>{const g=C(r,'left:0;top:0;opacity:0');
   g.ring=C(g,'left:-13px;top:-13px;width:26px;height:26px;border-radius:50%;border:1.5px solid rgba(255,255,255,.8)');
   g.line=C(g,'left:10px;top:-1px;height:1.5px;width:0;background:rgba(255,255,255,.65);transform-origin:0 50%;transform:rotate(-38deg)');
   g.txt=C(g,'left:48px;top:-58px;font-family:GM;font-size:17px;letter-spacing:.2em;color:#fff;white-space:nowrap',`${a.toUpperCase()} <span style="color:#8A8A8A">· ${b.toUpperCase()}</span>`);return g});
  st.h1=centerTX(r,'Same city.',360,170,HALO);st.h2=centerTX(r,'<i>Never met.</i>',540,170,HALO);
  ck(0,12,{x:150,ry:.09,z:-330,rz:.012},'sine');
  ck(12,4,{x:0,ry:0,z:-60,rz:0},'io');
  fk(12,'core',3.5,'i3',{swirl:7.5,stag:.25,ord:1});
 },
 update(lt,S,st,t){
  const c=camAt(t);
  st.L.forEach((g,i)=>{const s=S.b(i),idx=4+i;ppos(idx,t,keyAt(t),P0);const p=proj(P0.x,P0.y,P0.z,{},c);
   const e=tw(lt,s,.5,'o4'),out=tw(lt,S.b(8+i*.25),.4,'i2');
   if(lt<s||out>=1){op(g,0);return}op(g,e*(1-out));tf(g,`translate(${p.x}px,${p.y}px)`);
   g.line.style.width=(e*46)+'px';tf(g.ring,`scale(${lerp(2.2,1,e)})`);op(g.txt,tw(lt,s+.08,.35,'o3'))});
  const p=proj(0,0,0,{},c);const charge=tw(lt,S.b(12),S.x(4),'i3');DOT(p.x,p.y,6.2*p.k*(1+charge*1.2),1,.8+charge*1.6);
  txIn(st.h1,lt,S.b(8),.6,.03);txIn(st.h2,lt,S.b(10),.6,.03);
  if(lt>=S.b(12)){txOut(st.h1,lt,S.b(12),.45,0);txOut(st.h2,lt,S.b(12.25),.45,0)}
 }});

/* ═══ 3. THE DROP: LOGO ═══════════════════════════════════════════════════ */
DEF('logo',8,{
 build(r,S,st){
  st.lg=C(r,`left:${960-330}px;top:${470-182}px;width:660px;height:363px;color:#fff;opacity:0`,LOGO);
  st.sh=C(r,'width:0;height:0;border-radius:50%;border:2.5px solid #fff;opacity:0');
  st.line=centerTX(r,"Where Hyderabad’s films <i>begin.</i>",770,72);
  FT.push({t:S.t0,d:S.x(1.9),to:'orbit',e:'expo',stag:0,ord:0,burst:1100});
  BLOOMS.push({t:S.t0,a:.62,k:5.5});
  ck(0,6,{z:90,ry:-.05},'sine');ck(6,2,{z:0,ry:0},'io');
  fk(6,'bar',1.9,'io',{stag:.35,ord:2});
 },
 update(lt,S,st,t){
  if(lt<S.b(6))SPLITZ=0;
  const u=cl(lt/1.0);if(u<1){const R=lerp(20,1500,ez.o3(u));st.sh.style.left=(960-R)+'px';st.sh.style.top=(540-R)+'px';st.sh.style.width=st.sh.style.height=2*R+'px';op(st.sh,(1-u)*.9)}else op(st.sh,0);
  const e=tw(lt,.1,.9,'o4');op(st.lg,cl(e*1.3));tf(st.lg,`scale(${lerp(1.35,1,e)})`);st.lg.style.filter=e<1?`blur(${(1-e)*16}px)`:'none';
  txIn(st.line,lt,S.b(2),.6,.022);
  if(lt>=S.b(6)){const o=tw(lt,S.b(6),S.x(1.2),'i2');op(st.lg,1-o);tf(st.lg,`scale(${1-o*.12})`);st.lg.style.filter=`blur(${o*10}px)`;txOut(st.line,lt,S.b(6),.35)}
 }});

/* ═══ 4. DISCOVER ═════════════════════════════════════════════════════════ */
const PEOPLE=[['Sana Ruksar','SR','Gachibowli',['Gimbal','FX3'],6],['Kartik Pallavarapu','KP','Kondapur',['Gimbal','Anamorphic'],4],['Divya Kodali','DK','Madhapur',['Ronin','Primes'],3],
 ['Imran Siddiqui','IS','Nanakramguda',['Gimbal','Drone'],5],['Pranav Yelamanchili','PY','Kokapet',['Gimbal','Lights'],2]];
const CARDX=i=>162+i*324,CARDY=496,CW=300,CH=410;
tgtForm('discT',PEOPLE.map((_,i)=>[CARDX(i)+CW/2,CARDY+CH/2]),3.2);
DEF('disc',8,{
 build(r,S,st){
  st.hd=HEAD(r,'Discover','Find anyone. By craft, kit, or <i>street.</i>',140,84,78);
  st.bar=C(r,'left:400px;top:298px;width:1120px;height:92px;border-radius:46px;background:#121212;border:1.5px solid #4A4A4A;opacity:0');
  C(st.bar,'left:34px;top:30px;color:#8A8A8A',ICON.search);
  st.q=C(st.bar,'left:88px;top:24px;font-family:Geist;font-size:32px;color:#fff;white-space:nowrap');
  st.car=C(st.bar,'top:24px;width:3px;height:42px;background:#fff');
  st.chips=['Craft · DOP','Kit · Gimbal','Area · Gachibowli'].map((s,i)=>C(r,`left:${592+i*250}px;top:416px;opacity:0`,`<span class="pill g" style="height:38px;font-size:14px;color:#B3B3B3;border-color:#4A4A4A">${s}</span>`));
  st.cards=PEOPLE.map(([n,ini,area,kit,cr],i)=>{const c=C(r,`left:${CARDX(i)}px;top:${CARDY}px;width:${CW}px;height:${CH}px`);c.className='a dc';c.style.opacity=0;
   AV(c,ini,88,'left:30px;top:30px');
   C(c,'left:30px;top:140px;font-family:Geist;font-weight:600;font-size:27px;white-space:nowrap',n);
   C(c,'left:30px;top:178px;font-family:Geist;font-size:21px;color:#8A8A8A;white-space:nowrap',`DOP · ${area}`);
   C(c,'left:30px;top:222px;display:flex;gap:8px',kit.map(k=>`<span class="pill g" style="height:32px;font-size:12px;padding:0 12px;color:#B3B3B3;border-color:#4A4A4A">${k}</span>`).join(''));
   C(c,'left:30px;top:280px;font-family:Geist;font-size:20px;color:#D1D1D1;display:flex;gap:8px;align-items:center',`${ICON.check(18)} ${cr} verified credits`);
   c.btn=C(c,'left:30px;top:326px;width:240px;height:54px;border-radius:27px;border:1.5px solid #fff;font-family:Geist;font-weight:500;font-size:21px;display:flex;align-items:center;justify-content:center;gap:8px','Connect');
   c.inner=[...c.children];return c});
  fk(.5,'cityDim',1.6,'io');
  fk(3,'discT',1.1,'expo',{stag:.6,ord:2});
  fk(5.2,'cityDim',1.2,'io');
  ck(0,.01,{x:0,y:0,z:0,rx:0,ry:0,rz:0},'lin');
 },
 update(lt,S,st,t){
  headIn(st.hd,lt,S.b(.2));
  const eb=tw(lt,0,.45,'o3');op(st.bar,eb);tf(st.bar,`scaleX(${lerp(.92,1,eb)})`);
  const Q='DOP · near Gachibowli · has a gimbal',n=Math.floor(cl((lt-S.b(.25))/S.x(2))*Q.length);setTxt(st.q,Q.slice(0,n));
  st.car.style.left=(88+st.q.offsetWidth+4)+'px';op(st.car,(Math.floor(lt*3.2)%2||n<Q.length)?1:0);
  st.chips.forEach((c,i)=>popIn(c,lt,S.b(2.5)+i*S.x(.2),.4,.6));
  st.cards.forEach((c,i)=>{const s=S.b(3.5)+i*S.x(.25),e=tw(lt,s,.55,'o4');
   if(lt<s){op(c,0);return}op(c,1);const ins=(1-e);
   c.style.clipPath=`inset(${ins*(CH/2-12)}px ${ins*(CW/2-12)}px round ${lerp(12,24,e)}px)`;
   const ci=tw(lt,s+.18,.4,'o3');c.inner.forEach(x=>op(x,ci));tf(c,`translateY(${(1-e)*20}px)`)});
  // the red dot arrives and presses Connect on the first card
  const bx=CARDX(0)+30+120,by=CARDY+326+27;
  const s0=S.b(5.25),s1=S.b(6);
  if(lt>=s0){const u=cl((lt-s0)/(s1-s0)),e=ez.io(u);const x=lerp(-40,bx,e),y=lerp(760,by,e)-Math.sin(Math.PI*e)*220;
   const st2=tw(lt,s1+.05,.35,'back');const fx=lerp(x,CARDX(0)+30+44,st2),fr=lt<s1?13:lerp(13*(1+.35*Math.exp(-(lt-s1)*14)),7,st2);
   DOT(fx,y,fr,lt>S.b(7.4)?1-tw(lt,S.b(7.4),.25):1,lerp(.9,.35,st2))}
  const btn=st.cards[0].btn;if(lt>=s1){btn.style.background='#fff';btn.style.color='#000';setTxt(btn,'Requested');btn.style.paddingLeft='18px'}else{btn.style.background='none';btn.style.color='#fff';setTxt(btn,'Connect')}
  if(lt>=S.b(7)){const o=tw(lt,S.b(7),S.x(1),'i3');st.cards.forEach((c,i)=>{if(i)tf(c,`translateY(${o*700}px) rotate(${(i-2)*o*6}deg)`)});headOut(st.hd,lt,S.b(7));op(st.bar,1-o);st.chips.forEach(c=>op(c,1-o))}
 }});

/* ═══ 5. VERIFIED CREDITS (paper) ═════════════════════════════════════════ */
DEF('cred',8,{bg:'paper',pre:.6,
 build(r,S,st){
  st.hd=HEAD(r,'Profiles','Every credit, <i>verified.</i>',140,84,92);
  st.av=C(r,'left:140px;top:330px;width:220px;height:220px;border-radius:50%;background:#000;color:#fff;font-family:GM;font-size:64px;letter-spacing:.04em;display:flex;align-items:center;justify-content:center','SR');
  st.nm=TX(r,'Sana Ruksar','left:140px;top:584px;font-size:84px');
  st.mt=C(r,'left:144px;top:684px;font-family:Geist;font-size:28px;color:#6B6B6B','Cinematographer · Gachibowli');
  st.idv=C(r,'left:144px;top:742px',`<span class="pill b" style="height:38px;font-size:13px">${ICON.check(15)} ID verified</span>`);
  st.end=C(r,'left:144px;top:812px;height:48px;display:flex;align-items:center');
  st.ends=['AS','KP','DK','IS','PY','MR'].map((s,i)=>{const a=E(st.end,'div','av',`width:48px;height:48px;font-size:14px;background:#000;color:#fff;border:3px solid #fff;margin-left:${i?-12:0}px`,s);return a});
  st.endT=E(st.end,'div','',`margin-left:16px;font-family:Geist;font-size:22px;color:#4A4A4A;white-space:nowrap`,'Endorsed by 6 directors');
  st.list=C(r,'left:820px;top:300px;width:960px;height:640px');st.list.className='a lc';
  C(st.list,'left:44px;top:38px;font-family:GM;font-size:16px;letter-spacing:.22em;color:#6B6B6B','CREDITS · 4');
  const F=[['Sodium Nights','DOP','2026'],['Chai Before Sunrise','DOP','2025'],['Night Bus to Nampally','Second unit DOP','2025'],['Brass & Beatbox','Camera operator','2024']];
  st.rows=F.map(([f,ro,y],i)=>{const g=C(st.list,`left:44px;top:${96+i*132}px;width:872px;height:116px`);
   if(i)C(g,'left:0;top:-8px;width:872px;height:1px;background:#E8E8E8');
   const ps=C(g,'left:0;top:8px;width:72px;height:100px;border-radius:8px;background:#000;overflow:hidden');
   C(ps,'left:8px;top:58px;font-family:IS;font-size:15px;line-height:1;color:#fff;width:56px;white-space:normal',f.split(' ').slice(0,2).join(' '));
   C(ps,`left:${18+i*6}px;top:14px;width:${30-i*4}px;height:${30-i*4}px;border-radius:50%;border:1.5px solid #fff`);
   C(g,'left:100px;top:22px;font-family:Geist;font-weight:600;font-size:30px;white-space:nowrap',f);
   C(g,'left:100px;top:66px;font-family:Geist;font-size:22px;color:#6B6B6B;white-space:nowrap',`${ro} · ${y}`);
   g.pend=C(g,'right:0;top:36px',`<span class="pill g" style="height:42px">Pending</span>`);
   g.ver=C(g,'right:0;top:36px;opacity:0',`<span class="pill b" style="height:42px;font-size:15px">${ICON.check(16)} Verified</span>`);
   return g});
 },
 update(lt,S,st,t){VIG=.35;
  const pr0=-S.x(.6);const er=tw(lt,pr0,S.x(.6),'io');
  // circle reveal from the card the dot just pressed
  const root=st.av.parentNode;root.style.clipPath=er>=1?'none':`circle(${(er*2300).toFixed(1)}px at ${CARDX(0)+CW/2}px ${CARDY+CH/2}px)`;
  headIn(st.hd,lt,S.b(0));
  rise(st.av,lt,S.b(.25),.6,30,.85);txIn(st.nm,lt,S.b(.5),.55,.025);rise(st.mt,lt,S.b(.75),.5,20);rise(st.idv,lt,S.b(1),.5,16);
  rise(st.list,lt,S.b(.5),.7,60);
  st.rows.forEach((g,i)=>{rise(g,lt,S.b(1)+i*S.x(.25),.5,24);const s=S.b(3+i*.5);const e=tw(lt,s,.42,'back2');
   op(g.ver,lt<s?0:cl(e*2));tf(g.ver,`scale(${lerp(1.7,1,cl(e))}) rotate(${(1-cl(e))*-8}deg)`);op(g.pend,lt<s?1:0)});
  st.ends.forEach((a,i)=>popIn(a,lt,S.b(5.5)+i*S.x(.12),.4,.3));rise(st.endT,lt,S.b(6.1),.4,10);
  if(lt>=S.b(7.4)){const o=tw(lt,S.b(7.4),S.x(.6),'i3');tf(root,`scale(${1-o*.06})`);op(root,1-o*.0)}else tf(root,'none');
 }});

/* ═══ 6. CREWING BOARD ════════════════════════════════════════════════════ */
const ROLES=[['DOP','Short film · 3-day shoot','Paid','₹4,000 / day',1],['Editor','Music video','Collab · Split','Revenue share',0],['Sound recordist','Night shoot','Deferred','Paid on release',0],
 ['Lead actor, 20s','Short film · Telugu','Unpaid · Portfolio','Credit + footage',0],['Gaffer','Ad film · 1 day','Paid','₹3,500 / day',0],['Writer','Web series pilot','Paid','₹15,000 flat',0]];
DEF('crew',8,{bg:'ink',pre:.5,
 build(r,S,st){
  st.hd=HEAD(r,'Crewing board','Find work. Find <i>crew.</i>',140,84,92);
  st.plane=C(r,'left:440px;top:300px;width:1380px;height:680px;transform-style:preserve-3d');
  st.cards=ROLES.map(([ro,pj,te,pay,dl],i)=>{const x=(i%3)*464,y=Math.floor(i/3)*336;const c=C(st.plane,`left:${x}px;top:${y}px;width:432px;height:306px`);c.className='a dc';
   C(c,'left:32px;top:30px;font-family:GM;font-size:14px;letter-spacing:.22em;color:#8A8A8A','OPEN ROLE');
   C(c,'left:32px;top:62px;font-family:Geist;font-weight:600;font-size:34px;white-space:nowrap',ro);
   C(c,'left:32px;top:110px;font-family:Geist;font-size:21px;color:#8A8A8A;white-space:nowrap',pj);
   C(c,'left:32px;top:166px;width:368px;height:1px;background:#2B2B2B');
   c.term=C(c,'left:32px;top:190px',`<span class="pill" style="height:40px;color:#fff;border-color:#4A4A4A">${te}</span>`);
   C(c,'left:32px;top:248px;font-family:Geist;font-weight:500;font-size:22px;color:#D1D1D1;white-space:nowrap',pay);
   if(dl)c.dl=C(c,'right:28px;top:24px;opacity:0','<span class="pill r" style="height:34px;font-size:12px">Closes in 2 days</span>');
   return c});
  gk(0,.35,.6);
 },
 update(lt,S,st,t){
  strips(st.plane.parentNode,lt,-S.x(.5),S.x(.5),10);
  headIn(st.hd,lt,S.b(0));
  tf(st.plane,`perspective(1800px) rotateX(${lerp(24,14,tw(lt,0,S.x(8),'o2'))}deg) rotateZ(-2.5deg)`);
  st.cards.forEach((c,i)=>{const s=S.b(.5+i*.5);const e=tw(lt,s,.5,'back');op(c,lt<s?0:cl(e*2));tf(c,`translateY(${(1-e)*-160}px) translateZ(${(1-cl(e))*120}px)`);
   if(c.dl){const d=tw(lt,S.b(3.5),.4,'back2');op(c.dl,lt<S.b(3.5)?0:cl(d*2));tf(c.dl,`scale(${lerp(1.6,1,cl(d))})`)}
   const k=[0,3,2,1,4,5].indexOf(i),hs=S.b(4+k*.5),on=lt>=hs&&lt<hs+S.x(.5)+.12;const sp=c.term.firstChild;
   sp.style.background=on?'#fff':'none';sp.style.color=on?'#000':'#fff';sp.style.borderColor=on?'#fff':'#4A4A4A'});
  if(lt>=S.b(7)){const o=tw(lt,S.b(7),S.x(1),'i3');op(st.plane,1-o);st.plane.style.transform+=` scale(${1+o*.5})`;headOut(st.hd,lt,S.b(7))}
 }});

/* ═══ 7. TERMS BEFORE TITLES ══════════════════════════════════════════════ */
DEF('terms',8,{bg:'ink',
 build(r,S,st){
  st.w=['Paid','Deferred','Portfolio','Split'].map(s=>C(r,`left:0;top:390px;width:${W}px;text-align:center;font-family:GM;font-weight:500;font-size:250px;line-height:300px;letter-spacing:.02em;text-transform:uppercase;opacity:0`,s));
  st.h=centerTX(r,'Terms before <i>titles.</i>',350,180);
  st.sub=C(r,`left:0;width:${W}px;top:620px;text-align:center;font-family:GM;font-size:22px;letter-spacing:.24em;color:#8A8A8A;opacity:0`,'Paid · Deferred · Unpaid / Portfolio · Collab / Split');
  st.s2=C(r,`left:0;width:${W}px;top:672px;text-align:center;font-family:Geist;font-size:32px;color:#B3B3B3;opacity:0`,'Every role shows its terms up front.');
 },
 update(lt,S,st,t){
  let k=-1;for(let j=0;j<4;j++)if(lt>=S.b(j)-.02)k=j;if(lt>=S.b(4)-.02)k=4;
  const paper=k===0||k===2;st.w[0].parentNode.style.background=paper?'#fff':'#000';VIG=paper?.3:1;
  st.w.forEach((w,j)=>{if(j!==k){op(w,0);return}const u=cl((lt-S.b(j))/.22),e=ez.o4(u);op(w,1);w.style.color=paper?'#000':'#fff';
   tf(w,`scale(${lerp(1.16,1,e)})`);w.style.letterSpacing=`${lerp(.16,.02,e)}em`;w.style.filter=u<1?`blur(${(1-e)*6}px)`:'none'});
  if(k===4){txIn(st.h,lt,S.b(4),.55,.025);rise(st.sub,lt,S.b(5),.5,14);rise(st.s2,lt,S.b(5.5),.5,14)}else{op(st.h,0);op(st.sub,0);op(st.s2,0)}
  if(k===4)op(st.h,1);
  if(lt>=S.b(7.5)){txOut(st.h,lt,S.b(7.5),.3);fadeOut(st.sub,lt,S.b(7.5));fadeOut(st.s2,lt,S.b(7.5))}
 }});

/* ═══ 8. INBOX ════════════════════════════════════════════════════════════ */
const THREADS=[['Night Bus to Nampally','NB','Divya: call sheet is up','2m'],['Sana Ruksar','SR','Sending the LUTs tonight','14m'],['Kartik Pallavarapu','KP','Saw your short. Free on the 14th?','now'],
 ['Imran Siddiqui','IS','Drone permit came through','1h'],['Rooftop Shorts Night','RS','See you Friday','3h'],['Meghana Rao','MR','Audition tapes are in','5h']];
DEF('inbox',8,{bg:'ink',
 build(r,S,st){
  st.hd=HEAD(r,'Inbox','Every conversation, <i>one inbox.</i>',140,84,84);
  st.win=C(r,'left:140px;top:272px;width:1640px;height:716px;overflow:hidden');st.win.className='a dc';
  C(st.win,'left:560px;top:0;width:1px;height:716px;background:#2B2B2B');
  C(st.win,'left:36px;top:30px;font-family:GM;font-size:15px;letter-spacing:.22em;color:#8A8A8A','MESSAGES');
  st.th=THREADS.map(([n,ini,sn,tm],i)=>{const g=C(st.win,`left:0;top:0;width:560px;height:100px`);
   AV(g,ini,56,'left:32px;top:22px');C(g,'left:106px;top:22px;font-family:Geist;font-weight:600;font-size:23px;white-space:nowrap',n);
   g.sn=C(g,'left:106px;top:56px;font-family:Geist;font-size:19px;color:#8A8A8A;white-space:nowrap;width:330px;overflow:hidden;text-overflow:ellipsis',sn);
   C(g,'right:30px;top:24px;font-family:GM;font-size:13px;color:#8A8A8A;letter-spacing:.1em',tm.toUpperCase());
   C(g,'left:32px;top:99px;width:496px;height:1px;background:#1E1E1E');return g});
  st.hl=C(st.win,'left:0;top:0;width:560px;height:100px;background:#1C1C1C;opacity:0');st.win.insertBefore(st.hl,st.th[0]);
  // conversation
  AV(st.win,'KP',56,'left:600px;top:26px');
  C(st.win,'left:674px;top:28px;font-family:Geist;font-weight:600;font-size:24px','Kartik Pallavarapu');
  C(st.win,'left:674px;top:60px;font-family:Geist;font-size:18px;color:#8A8A8A','DOP · Kondapur');
  C(st.win,'left:561px;top:110px;width:1079px;height:1px;background:#2B2B2B');
  const M=[[0,'Saw your short. Free on the 14th?'],[1,'Yes! Sending the script tonight.'],[0,'Tank Bund at 5 a.m.? Soft light.'],[1,'Bringing chai for the whole crew.']];
  st.msg=M.map(([me,s],i)=>{const b=C(st.win,`top:${170+i*118}px;${me?'right:40px;background:#fff;color:#000':'left:600px;background:#2B2B2B;color:#fff'};padding:20px 28px;border-radius:28px;${me?'border-bottom-right-radius:8px':'border-bottom-left-radius:8px'};font-family:Geist;font-size:26px;white-space:nowrap`,s);b.me=me;return b});
 },
 update(lt,S,st,t){
  headIn(st.hd,lt,S.b(0));
  const ew=tw(lt,S.b(.1),.8,'o4');op(st.win,cl(ew*1.5));tf(st.win,`perspective(1600px) translateY(${(1-ew)*120}px) rotateX(${(1-ew)*14}deg)`);
  // thread order: Kartik's new message pops him to the top
  const mv=tw(lt,S.b(1),.5,'io');
  st.th.forEach((g,i)=>{const pos=i===2?lerp(2,0,mv):(i<2?i+mv:i);const s=S.b(.3)+i*S.x(.08),e=tw(lt,s,.45,'o4');
   op(g,lt<s?0:e);tf(g,`translateY(${110+pos*100+(1-e)*24}px)`)});
  op(st.hl,lt>=S.b(1)?.9:0);tf(st.hl,`translateY(${110+lerp(2,0,mv)*100}px)`);
  // the dot is the unread badge on Kartik's thread
  const bs=S.b(1.5),be=tw(lt,bs,.4,'back2');
  if(lt>=bs&&lt<S.b(7.6))DOT(140+498,272+110+lerp(2,0,mv)*100+66,14*cl(be),1-tw(lt,S.b(7.2),.25),.5,'2');
  st.msg.forEach((b,i)=>{const s=S.b(2.5+i);const e=tw(lt,s,.5,'back');op(b,lt<s?0:cl(e*2));tf(b,`translateY(${(1-e)*40}px) scale(${lerp(.85,1,cl(e))})`);b.style.transformOrigin=b.me?'100% 100%':'0 100%'});
  if(lt>=S.b(7)){const o=tw(lt,S.b(7),S.x(1),'i3');tf(st.win,`perspective(1600px) translateY(${o*900}px) rotateX(${-o*20}deg)`);headOut(st.hd,lt,S.b(7))}
 }});

/* ═══ 9. PROJECTS ═════════════════════════════════════════════════════════ */
const SLOTS=[['DOP','Sana Ruksar','SR',330,330],['Sound','Syed Arif Qadri','AQ',330,560],['Lead actor','Ananya Sripada','AS',330,790],
 ['Editor','Kartik Pallavarapu','KP',1590,330],['Gaffer','Divya Kodali','DK',1590,560],['Art','Imran Siddiqui','IS',1590,790]];
tgtForm('projT',SLOTS.map(s=>[s[3],s[4]]),3.4);
ORD[3]=new Float32Array(NP);for(let i=0;i<6;i++)ORD[3][i]=i/5;
DEF('proj',16,{
 build(r,S,st){
  st.hd=HEAD(r,'Projects','Build it with a <i>team.</i>',140,84,92);
  st.svg=E(r,'svg','a','left:0;top:0;width:1920px;height:1080px;overflow:visible');st.svg.setAttribute('viewBox','0 0 1920 1080');
  st.lines=SLOTS.map(s=>{const l=document.createElementNS('http://www.w3.org/2000/svg','line');l.setAttribute('x1',960);l.setAttribute('y1',560);l.setAttribute('x2',s[3]);l.setAttribute('y2',s[4]);
   l.setAttribute('stroke','rgba(255,255,255,.4)');l.setAttribute('stroke-width','1.5');const L=Math.hypot(s[3]-960,s[4]-560);l.setAttribute('stroke-dasharray',L);l.setAttribute('stroke-dashoffset',L);l.L=L;st.svg.appendChild(l);return l});
  st.card=C(r,'left:700px;top:372px;width:520px;height:376px');st.card.className='a dc';
  C(st.card,'left:36px;top:32px;font-family:GM;font-size:14px;letter-spacing:.22em;color:#8A8A8A','SHORT FILM · TELUGU · 18 MIN');
  C(st.card,'left:34px;top:64px;font-family:IS;font-size:60px;line-height:1.02;width:460px;white-space:normal','Night Bus to <i style="font-style:italic">Nampally</i>');
  st.stage=C(st.card,'left:36px;top:214px','<span class="pill w" style="height:38px;font-size:13px">Pre-production</span>');
  C(st.card,'left:36px;top:280px;width:448px;height:1px;background:#2B2B2B');
  C(st.card,'left:80px;top:304px;font-family:Geist;font-size:22px;color:#D1D1D1','You · <span style="color:#8A8A8A">Director</span>');
  st.slots=SLOTS.map(([ro,nm,ini,x,y],i)=>{const g=C(r,`left:${x}px;top:${y}px;width:0;height:0`);
   g.ring=C(g,'left:-52px;top:-52px;width:104px;height:104px;border-radius:50%;border:2px dashed #4A4A4A');
   g.av=C(g,'left:-52px;top:-52px;width:104px;height:104px;border-radius:50%;background:#fff;color:#000;font-family:GM;font-size:30px;display:flex;align-items:center;justify-content:center;opacity:0',ini);
   const left=x<960;g.lab=C(g,`${left?'right:76px':'left:76px'};top:-40px;text-align:${left?'right':'left'};white-space:nowrap`,
    `<div style="font-family:GM;font-size:15px;letter-spacing:.22em;color:#8A8A8A">${ro.toUpperCase()}</div><div class="nm" style="font-family:Geist;font-weight:600;font-size:26px;margin-top:8px;color:#4A4A4A">Open role</div>`);
   g.nm=g.lab.querySelector('.nm');g.nmTxt=nm;return g});
  st.track=C(r,'left:360px;top:948px;width:1200px;height:60px');
  st.track.line=C(st.track,'left:0;top:9px;width:1200px;height:2px;background:#2B2B2B');
  st.track.fill=C(st.track,'left:0;top:9px;width:0;height:2px;background:#fff');
  st.stages=['Development','Pre-production','Shooting','Post','Screening'].map((s,i)=>{const g=C(st.track,`left:${i*300}px;top:0`);C(g,'left:-10px;top:0;width:20px;height:20px;border-radius:50%;background:#000;border:2px solid #4A4A4A');
   g.t=C(g,'left:-100px;top:34px;width:200px;text-align:center;font-family:GM;font-size:14px;letter-spacing:.18em;color:#6B6B6B',s.toUpperCase());g.d=g.firstChild;return g});
  gk(0,.4,.6);
  fk(4,'projT',.95,'expo',{stag:5,ord:3});
  fk(13,'const',3,'io');
  gk(13,1,2);
 },
 update(lt,S,st,t){
  headIn(st.hd,lt,S.b(0));
  const ec=tw(lt,S.b(.3),.7,'o4');op(st.card,cl(ec*1.4));tf(st.card,`translateY(${(1-ec)*40}px) scale(${lerp(.94,1,ec)})`);
  // the red dot is you, the director
  if(lt>=S.b(.8)&&lt<S.b(15)){const e=tw(lt,S.b(.8),.45,'back2');const fo=tw(lt,S.b(13.2),S.x(1.6),'io');
   DOT(lerp(758,960,fo),lerp(318+372-4,540,fo),11*cl(e)*(1-fo*.45),1,.7)}
  st.slots.forEach((g,i)=>{const s=S.b(1+i*.15);const e=tw(lt,s,.5,'back');op(g,lt<s?0:cl(e*2));tf(g,`scale(${lerp(.4,1,cl(e))})`);
   const f=S.b(5+i),ef=tw(lt,f-.06,.4,'back2');op(g.av,lt<f-.06?0:cl(ef*2));tf(g.av,`scale(${lerp(.2,1,cl(ef))})`);
   op(g.ring,lt<f?1:0);g.nm.textContent=lt<f?'Open role':g.nmTxt;g.nm.style.color=lt<f?'#4A4A4A':'#fff';
   const L=st.lines[i];L.setAttribute('stroke-dashoffset',L.L*(1-tw(lt,S.b(10)+i*S.x(.12),.6,'io')));
   if(lt>=S.b(13)){const o=tw(lt,S.b(13),S.x(1.4),'io');op(g.lab,1-o);op(g.av,(1-o)*(lt<f-.06?0:1));op(g.ring,0);L.style.opacity=1-o}});
  // production stage
  const p1=tw(lt,S.b(3),.6,'io'),p2=tw(lt,S.b(12),.6,'io');const pos=p1+p2;
  rise(st.track,lt,S.b(2),.5,20);st.track.fill.style.width=(pos*300)+'px';
  st.stages.forEach((g,i)=>{const on=pos>=i-.02;g.d.style.background=on?'#fff':'#000';g.d.style.borderColor=on?'#fff':'#4A4A4A';g.t.style.color=Math.abs(pos-i)<.5?'#fff':'#6B6B6B'});
  setTxt(st.stage.firstChild,pos>1.5?'Shooting':pos>.5?'Pre-production':'Development');
  if(lt>=S.b(13)){const o=tw(lt,S.b(13),S.x(1.4),'io');op(st.card,1-o);op(st.track,1-o);headOut(st.hd,lt,S.b(13))}
 }});

/* ═══ 10. BREAKDOWN: STRANGERS → CREW ═════════════════════════════════════ */
DEF('brk',16,{
 build(r,S,st){
  st.t1=centerTX(r,'Last month, <i>strangers.</i>',800,112,HALO);
  st.t2=centerTX(r,'Tonight, a <i>crew.</i>',800,112,HALO);
  ck(0,12,{ry:.62,z:-160,rx:-.1,y:-30},'sine');
  ck(12,4,{ry:0,z:0,rx:0,x:0,y:0},'io');
  fk(13,'map',3,'io',{stag:.7,ord:0});
 },
 update(lt,S,st,t){
  const c=camAt(t);const p=proj(0,0,0,{},c);
  const fo=tw(lt,S.b(13),S.x(2.4),'io');DOT(p.x,p.y,9*p.k*(1-fo),1-fo,.9);
  const a=.55*tw(lt,0,S.x(2),'io')*(1-tw(lt,S.b(12),S.x(1.5),'io'));
  if(a>0)LINES=[[0,1,a],[1,2,a],[2,3,a],[3,4,a],[4,5,a],[5,0,a],[0,-1,a*.6],[2,-1,a*.6],[4,-1,a*.6],[1,-1,a*.35],[3,-1,a*.35],[5,-1,a*.35]];
  txIn(st.t1,lt,S.b(1),.8,.035);if(lt>=S.b(6.5))txOut(st.t1,lt,S.b(6.5),.6,0);
  txIn(st.t2,lt,S.b(8.5),.8,.035);if(lt>=S.b(13))txOut(st.t2,lt,S.b(13),.5,0);
 }});

/* ═══ 11. RESOURCES MAP ═══════════════════════════════════════════════════ */
const PINS=[['Camera rental','Ameerpet',-110,170],['Post house','Jubilee Hills',-380,70],['Location','Golconda Fort',-660,-40],['Permit help','Old City',110,-290],['Dubbing studio','Kondapur',-640,290],['Lights & grip','Secunderabad',280,330]];
DEF('map',8,{
 build(r,S,st){
  st.hd=HEAD(r,'Resources','Gear, post, locations, <i>permits.</i>',140,84,84);
  st.pins=PINS.map(([cat,area])=>{const g=C(r,'left:0;top:0;opacity:0');g.pin=C(g,'left:-17px;top:-44px',ICON.pin);
   g.card=C(g,'left:28px;top:-74px;padding:12px 18px;border-radius:16px;background:rgba(18,18,18,.92);border:1px solid #2B2B2B;white-space:nowrap',
    `<div style="font-family:GM;font-size:13px;letter-spacing:.2em;color:#8A8A8A">${cat.toUpperCase()}</div><div style="font-family:Geist;font-weight:500;font-size:22px;margin-top:4px">${area}</div>`);return g});
  st.leg=C(r,'left:140px;top:972px;display:flex;gap:12px');
  st.legs=['Equipment','Post-production','Locations','Permits'].map(s=>E(st.leg,'span','pill g',`height:40px;color:#8A8A8A;border-color:#2B2B2B`,s));
  ck(0,8,{z:-90,y:-20},'sine');
  fk(7,'off',1.2,'io',{stag:.4,ord:2});
 },
 update(lt,S,st,t){
  headIn(st.hd,lt,S.b(0));
  const c=camAt(t);const o={};
  st.pins.forEach((g,i)=>{const s=S.b(1+i*.5);mapW(PINS[i][2],PINS[i][3],t,o);const p=proj(o.x,o.y,o.z,{},c);
   const e=tw(lt,s,.55,'back');if(lt<s){op(g,0);return}op(g,cl(e*2)*(1-tw(lt,S.b(7),.35)));
   tf(g,`translate(${p.x}px,${p.y}px)`);tf(g.pin,`translateY(${(1-cl(e))*-60}px) scale(${lerp(.6,1,cl(e))})`);
   const ec=tw(lt,s+.12,.4,'o4');op(g.card,ec);tf(g.card,`translateX(${(1-ec)*-16}px)`)});
  st.legs.forEach((l,i)=>{const on=lt>=S.b(4+i*.75)&&lt<S.b(4+i*.75)+S.x(.75);l.style.background=on?'#fff':'none';l.style.color=on?'#000':'#8A8A8A';l.style.borderColor=on?'#fff':'#2B2B2B'});
  rise(st.leg,lt,S.b(3.5),.5,16);
  if(lt>=S.b(7)){headOut(st.hd,lt,S.b(7));fadeOut(st.leg,lt,S.b(7))}
 }});

/* ═══ 12. ROOMS (paper) ═══════════════════════════════════════════════════ */
const ROOMS=[['Screenwriting','2,140 members',['Loglines that land','The second-act slump','Writing dialogue in Telugu']],
 ['Cinematography','1,240 members',null],['Editing','1,870 members',['J-cuts vs L-cuts','Proxy workflows','Cutting a trailer']],
 ['Sound design','960 members',['Foley on zero budget','Room tone, always','Mixing for phones']],['Acting','2,310 members',['Self-tape setups','Audition monologues','Working with first-time directors']]];
const LIVEMSG=[['AS','Practical lights over big lights. Every time.'],['KP','Never trust a cloud at golden hour.'],['DK','Who has a gimbal for Sunday?'],['IS','Record room tone. Thank me later.']];
DEF('rooms',8,{bg:'paper',pre:.5,
 build(r,S,st){
  st.hd=HEAD(r,'Rooms','Talk <i>shop.</i>',140,84,120);
  st.track=C(r,'left:0;top:318px;width:3000px;height:600px');
  st.tiles=ROOMS.map(([n,m,tp],i)=>{const g=C(st.track,`left:${i*480}px;top:0;width:440px;height:560px`);g.className='a lc';
   C(g,'left:36px;top:36px;font-family:IS;font-size:54px;line-height:1',n);
   C(g,'left:38px;top:106px;font-family:GM;font-size:14px;letter-spacing:.2em;color:#6B6B6B',m.toUpperCase());
   if(tp){tp.forEach((s,j)=>{C(g,`left:38px;top:${190+j*64}px;width:364px;height:1px;background:#E8E8E8`);C(g,`left:38px;top:${206+j*64}px;font-family:Geist;font-size:22px;color:#4A4A4A;white-space:nowrap`,s)})}
   else{g.live=C(g,'left:38px;top:142px;font-family:GM;font-size:14px;letter-spacing:.2em;color:#000;padding-left:22px','LIVE · 46 LISTENING');
    g.msgs=LIVEMSG.map(([ini,s],j)=>{const m=C(g,`left:36px;top:${200+j*84}px;width:370px;height:72px;opacity:0`);
     E(m,'div','av a',`left:0;top:4px;width:40px;height:40px;font-size:12px;background:#000;color:#fff`,ini);
     C(m,'left:54px;top:4px;width:316px;font-family:Geist;font-size:21px;line-height:1.3;color:#000;white-space:normal',s);return m})}
   return g});
 },
 update(lt,S,st,t){VIG=.3;
  const root=st.track.parentNode;const er=tw(lt,-S.x(.5),S.x(.5),'io');root.style.clipPath=er>=1?'none':`inset(${(1-er)*100}% 0 0 0)`;
  headIn(st.hd,lt,S.b(0));
  let c=3;c-=tw(lt,S.b(1),.42,'o4');c-=tw(lt,S.b(2),.42,'o4');
  const tx=960-(c*480+220);tf(st.track,`translateX(${tx}px)`);
  st.tiles.forEach((g,i)=>{const d=Math.abs(i-c);const s=lerp(1.06,.94,cl(d));tf(g,`scale(${s})`);g.style.borderColor=d<.5?'#000':'#E8E8E8';op(g,lerp(1,.55,cl(d-.2)));
   const e=tw(lt,S.b(.1)+i*S.x(.1),.6,'o4');g.style.marginTop=((1-e)*80)+'px';if(e<=0)op(g,0)});
  const L=st.tiles[1];
  if(lt>=S.b(2.6)){const e=tw(lt,S.b(2.6),.45,'back2');const x=tx+480+220+(38+8-220)*1.06,y=318+(142+9-280)*1.06+280;
   DOT(x,y,7*cl(e),1,.4+.3*Math.sin(lt*6));op(L.live,1)}else op(L.live,0);
  L.msgs.forEach((m,j)=>rise(m,lt,S.b(3.5+j),.5,20));
  if(lt>=S.b(7.5)){headOut(st.hd,lt,S.b(7.5))}
 }});

/* ═══ 13. MENTORSHIP ══════════════════════════════════════════════════════ */
DEF('ment',8,{bg:'ink',
 build(r,S,st){
  st.hd=HEAD(r,'Mentorship','Learn from people who’ve <i>done it.</i>',140,84,84);
  st.card=C(r,'left:140px;top:290px;width:860px;height:650px');st.card.className='a dc';
  C(st.card,'left:48px;top:48px;width:180px;height:180px;border-radius:50%;background:#fff;color:#000;font-family:GM;font-size:52px;display:flex;align-items:center;justify-content:center','RV');
  C(st.card,'left:262px;top:66px;font-family:IS;font-size:76px;line-height:1','R. Vasudev');
  C(st.card,'left:266px;top:160px;font-family:Geist;font-size:24px;color:#8A8A8A;white-space:nowrap','Cinematographer · 26 years · 31 features');
  C(st.card,'left:48px;top:276px;display:flex;gap:10px',['Lighting','Night shoots','Low budget'].map(s=>`<span class="pill g" style="color:#D1D1D1;border-color:#4A4A4A">${s}</span>`).join(''));
  C(st.card,'left:48px;top:354px;width:764px;height:1px;background:#2B2B2B');
  st.q=TX(st.card,'“Bring your shot list.<br><i>And your questions.</i>”','left:48px;top:394px;font-size:52px;line-height:1.12;white-space:nowrap');
  C(st.card,'left:48px;top:570px;font-family:Geist;font-size:22px;color:#8A8A8A','Mentored 40+ student films');
  st.k=C(r,'left:1084px;top:300px;font-family:GM;font-size:16px;letter-spacing:.22em;color:#8A8A8A','OPEN SLOTS');
  st.slots=['Sat · 11:00 AM','Sat · 4:00 PM','Sun · 10:30 AM'].map((s,i)=>C(r,`left:1080px;top:${346+i*104}px;width:700px;height:84px;border-radius:20px;border:1.5px solid #2B2B2B;font-family:Geist;font-size:27px;display:flex;align-items:center;padding-left:34px;color:#D1D1D1`,s));
  st.btn=C(r,'left:1080px;top:700px;width:700px;height:92px;border-radius:46px;background:#fff;color:#000;font-family:Geist;font-weight:500;font-size:28px;display:flex;align-items:center;justify-content:center','Request a session');
  st.toast=C(r,'left:1080px;top:820px;width:700px;font-family:Geist;font-size:22px;color:#B3B3B3;text-align:center;opacity:0','R. Vasudev accepted. See you Saturday.');
 },
 update(lt,S,st,t){
  headIn(st.hd,lt,S.b(0));
  const e=rise(st.card,lt,S.b(.3),.7,50,.97);txIn(st.q,lt,S.b(1.2),.5,.018);
  rise(st.k,lt,S.b(1),.5,10);st.slots.forEach((s,i)=>{rise(s,lt,S.b(1.25)+i*S.x(.25),.5,20);const on=i===1&&lt>=S.b(3.5);s.style.background=on?'#fff':'none';s.style.color=on?'#000':'#D1D1D1';s.style.borderColor=on?'#fff':'#2B2B2B'});
  rise(st.btn,lt,S.b(2.25),.5,20);
  const s0=S.b(4.25),s1=S.b(5);
  if(lt>=s0&&lt<S.b(7.6)){const u=ez.io(cl((lt-s0)/(s1-s0)));let x=lerp(1990,1430,u),y=lerp(560,746,u)-Math.sin(Math.PI*u)*160;
   const st2=tw(lt,s1+.04,.4,'back');x=lerp(x,1190,st2);DOT(x,y,lerp(14,8,st2),1-tw(lt,S.b(7.2),.3),lerp(.9,.35,st2))}
  setTxt(st.btn,lt<s1?'Request a session':lt<S.b(6.5)?'Request sent':'Accepted ✓');
  if(lt>=s1){const k=Math.exp(-(lt-s1)*10);tf(st.btn,`scale(${1-.04*k})`)}
  const et=tw(lt,S.b(6.5),.5,'o4');op(st.toast,et);
  if(lt>=S.b(7.4)){const o=tw(lt,S.b(7.4),S.x(.6),'i3');headOut(st.hd,lt,S.b(7.4));op(st.card.parentNode,1-o*.0);tf(st.card,`perspective(1400px) rotateY(${o*-35}deg) translateX(${-o*300}px)`);op(st.card,1-o)}
 }});

/* ═══ 14. FEED (3D wall) ══════════════════════════════════════════════════ */
const POSTS=[['Production update','Ananya Sripada','AS','Day 3 of 5 on Sodium Nights. We got the rain shot.','rain'],
 ['Poll','Kartik Pallavarapu','KP','Best time to shoot in the Old City?','poll:5 a.m.:64:Never:36'],
 ['Discussion','Sana Ruksar','SR','What’s your go-to lens for close-ups?',''],
 ['Project announcement','Divya Kodali','DK','Chai Before Sunrise is casting. Two leads, 20s.','sun'],
 ['Production update','Imran Siddiqui','IS','Wrapped. 14 hours, 2 locations, 1 very tired crew.',''],
 ['Discussion','Syed Arif Qadri','AQ','Lav or boom for a walk-and-talk?',''],
 ['Poll','Meghana Rao','MR','Night shoots: chai or coffee?','poll:Chai:81:Coffee:19'],
 ['Project announcement','Pranav Yelamanchili','PY','Brass & Beatbox needs a sound designer.','wave'],
 ['Production update','Ananya Sripada','AS','Picture lock on Night Bus to Nampally.','bus'],
 ['Discussion','Kartik Pallavarapu','KP','Shot a whole short on a phone. Ask me anything.','']];
function media(p,kind){const m=C(p,'left:28px;width:344px;height:150px;border-radius:14px;background:#1A1A1A;overflow:hidden;position:relative;margin-top:14px');m.style.position='relative';
 if(kind==='rain')for(let i=0;i<26;i++)C(m,`left:${(i*37)%344}px;top:${(i*53)%150-40}px;width:1.5px;height:46px;background:rgba(255,255,255,.28);transform:rotate(12deg)`);
 if(kind==='sun'){C(m,'left:0;top:104px;width:344px;height:1.5px;background:#6B6B6B');C(m,'left:132px;top:44px;width:80px;height:80px;border-radius:50%;border:1.5px solid #B3B3B3')}
 if(kind==='wave')for(let i=0;i<40;i++){const h=10+Math.abs(Math.sin(i*.7)*Math.cos(i*.23))*90;C(m,`left:${12+i*8}px;top:${75-h/2}px;width:4px;height:${h}px;border-radius:2px;background:#6B6B6B`)}
 if(kind==='bus')for(let i=0;i<5;i++)C(m,`left:${24+i*62}px;top:40px;width:50px;height:60px;border-radius:6px;border:1.5px solid #8A8A8A`);
 return m}
DEF('feed',8,{bg:'ink',
 build(r,S,st){
  st.wrap=C(r,'left:0;top:0;width:1920px;height:1080px;perspective:1500px');
  st.wall=C(st.wrap,'left:-260px;top:-260px;width:2440px;height:1900px;transform-origin:50% 40%');
  st.cols=[0,1,2,3,4].map(ci=>{const col=C(st.wall,`left:${ci*470}px;top:0;width:410px`);let y=0;col.cards=[];
   for(let k=0;k<7;k++){const P=POSTS[(ci*3+k*2)%POSTS.length];const c=E(col,'div','dc',`position:absolute;left:0;top:${y}px;width:410px;padding:26px 0 24px`);
    C(c,'left:28px;top:24px;position:relative;font-family:GM;font-size:13px;letter-spacing:.2em;color:#8A8A8A',P[0].toUpperCase()).style.position='relative';
    const au=E(c,'div','row','margin:14px 28px 0;gap:12px');E(au,'div','av',`width:38px;height:38px;font-size:12px;background:#2B2B2B;color:#fff`,P[2]);E(au,'div','',`font-family:Geist;font-weight:600;font-size:20px;white-space:nowrap`,P[1]);
    E(c,'div','',`margin:14px 28px 0;font-family:Geist;font-size:24px;line-height:1.32;color:#fff`,P[3]);
    if(P[4].startsWith('poll')){const q=P[4].split(':');[[q[1],+q[2]],[q[3],+q[4]]].forEach(([a,v])=>{const b=E(c,'div','',`position:relative;margin:12px 28px 0;height:48px;border-radius:12px;border:1px solid #2B2B2B;overflow:hidden`);
      E(b,'div','',`position:absolute;left:0;top:0;bottom:0;width:${v}%;background:#2B2B2B`);E(b,'div','',`position:absolute;left:16px;top:11px;font-family:Geist;font-size:19px`,a);E(b,'div','',`position:absolute;right:16px;top:12px;font-family:GM;font-size:15px;color:#B3B3B3`,v+'%')})}
    else if(P[4])media(c,P[4]);
    E(c,'div','',`margin:16px 28px 0;font-family:GM;font-size:13px;letter-spacing:.14em;color:#6B6B6B;white-space:nowrap`,`LIKE ${20+(k*17+ci*7)%60} · APPRECIATE ${4+(k*5+ci)%14} · COLLAB ${1+(k+ci*2)%7}`);
    col.cards.push(c);y+=[300,380,250,420,330,280,360][(k+ci)%7]+28}
   col.H=y;return col});
  st.burst=[0,1,2,3].map(i=>{const b=C(st.wall,`left:${[470*1+60,470*2+80,470*3+40,470*0+90][i]}px;top:${[520,760,640,980][i]}px;opacity:0`,'<span class="pill w" style="height:40px">+ Collab</span>');return b});
  st.fade=C(r,'left:0;top:0;width:1920px;height:1080px;background:linear-gradient(to top,#000 0%,rgba(0,0,0,.9) 26%,rgba(0,0,0,0) 58%)');
  st.hd=HEAD(r,'Feed','Your city’s film set, in one <i>feed.</i>',140,826,92);
 },
 update(lt,S,st,t){
  const ew=tw(lt,0,.9,'o4');tf(st.wall,`rotateX(${lerp(48,30,ew)}deg) rotateZ(-11deg) scale(1.12)`);op(st.wall,cl(ew*1.4));
  const acc=tw(lt,S.b(6.5),S.x(1.5),'i3');
  st.cols.forEach((col,ci)=>{const sp=[38,52,44,58,41][ci];let y=-(lt*sp+ci*90)-acc*acc*1800;tf(col,`translateY(${y}px)`)});
  st.burst.forEach((b,i)=>{const s=S.b(2+i);const e=tw(lt,s,.45,'back2');op(b,lt<s?0:cl(e*2)*(1-tw(lt,s+S.x(1.4),.3)));
   const col=st.cols[[1,2,3,0][i]];const y=-(lt*[38,52,44,58,41][[1,2,3,0][i]]+[1,2,3,0][i]*90)-acc*acc*1800;tf(b,`translateY(${y-(1-cl(e))*30}px) scale(${lerp(.5,1,cl(e))})`)});
  const mb=acc*28;setMB('mbyg',`0 ${mb.toFixed(1)}`);st.wall.style.filter=mb>.5?'url(#mby)':'none';
  headIn(st.hd,lt,S.b(.5));if(lt>=S.b(7))headOut(st.hd,lt,S.b(7));
  if(lt>=S.b(7.3))op(st.wrap,1-tw(lt,S.b(7.3),S.x(.7),'io'));else op(st.wrap,1);
 }});

/* ═══ 15. CHORUS 2 DROP: PUT IT ON SCREEN ═════════════════════════════════ */
DEF('screen',8,{
 build(r,S,st){
  st.h=centerTX(r,'Put it on <i>screen.</i>',372,176,HALO);
  st.k=C(r,`left:0;width:${W}px;top:304px;text-align:center;font-family:GM;font-size:18px;letter-spacing:.3em;color:#B3B3B3;opacity:0`,'SCREENING ROOM · FESTIVALS · EVENTS');
  FT.push({t:S.t0,d:S.x(1.4),to:'screen',e:'expo',stag:S.x(.35),ord:0,burst:900});
  BLOOMS.push({t:S.t0,a:.5,k:5});
  ck(0,.01,{x:0,y:0,z:-60,rx:0,ry:0,rz:0},'lin');ck(0,8,{z:110},'sine');
  fk(6.5,'off',1.3,'io',{stag:.5,ord:2});
 },
 update(lt,S,st,t){
  txIn(st.h,lt,S.b(.25),.6,.028);rise(st.k,lt,S.b(1),.5,10);
  if(lt>=S.b(6.5)){txOut(st.h,lt,S.b(6.5),.4,0);fadeOut(st.k,lt,S.b(6.5))}
 }});

/* ═══ 16. SCREENING ROOM ══════════════════════════════════════════════════ */
function poster(p,i){const P=[['Sodium Nights','#000'],['Chai Before Sunrise','#fff'],['Brass & Beatbox','#000'],['Night Bus to Nampally','#fff'],['The Last Auto','#000'],['Monsoon Static','#fff'],['Rooftop, 4 A.M.','#000']][i];
 const dark=P[1]==='#000',fg=dark?'#fff':'#000',mu=dark?'rgba(255,255,255,.55)':'rgba(0,0,0,.55)';
 const g=C(p,`left:-165px;top:-245px;width:330px;height:490px;border-radius:10px;overflow:hidden;background:${P[1]};${dark?'border:1px solid #2B2B2B':''};box-shadow:0 40px 80px -20px rgba(0,0,0,.8)`);
 const art=C(g,'left:0;top:0;width:330px;height:300px');
 if(i===0){C(art,'left:196px;top:46px;width:84px;height:84px;border-radius:50%;border:1.5px solid #fff');for(let k=0;k<5;k++)C(art,`left:${30+k*60}px;top:${190-k*8}px;width:2px;height:${110+k*8}px;background:rgba(255,255,255,.35)`)}
 if(i===1){C(art,'left:0;top:220px;width:330px;height:1.5px;background:#000');C(art,'left:105px;top:160px;width:120px;height:120px;border-radius:50%;border:1.5px solid #000;clip-path:inset(0 0 50% 0)')}
 if(i===2)C(art,'left:0;top:-30px;width:330px;text-align:center;font-family:IS;font-style:italic;font-size:330px;line-height:1;color:#fff','&amp;');
 if(i===3)for(let k=0;k<4;k++)C(art,`left:${28+k*72}px;top:96px;width:60px;height:86px;border-radius:8px;border:1.5px solid #000`);
 if(i===4)for(let k=0;k<3;k++)C(art,`left:${[56,186,120][k]}px;top:${[150,150,110][k]}px;width:84px;height:84px;border-radius:50%;border:1.5px solid #fff`);
 if(i===5)for(let k=0;k<34;k++)C(art,`left:${(k*29)%330}px;top:${(k*71)%260}px;width:1.5px;height:40px;background:rgba(0,0,0,.5)`);
 if(i===6){C(art,'left:120px;top:120px;width:90px;height:110px;border:1.5px solid #fff;border-radius:6px');C(art,'left:40px;top:230px;width:250px;height:1.5px;background:#fff')}
 C(g,`left:26px;top:318px;width:280px;font-family:IS;font-size:46px;line-height:1;color:${fg};white-space:normal`,P[0].replace('&','&amp;'));
 C(g,`left:28px;top:446px;font-family:GM;font-size:10px;letter-spacing:.22em;color:${mu}`,'A HYDERABAD SHORT · 2026');
 return g}
DEF('scr',8,{bg:'ink',
 build(r,S,st){
  st.hd=HEAD(r,'Screening room','Now <i>showing.</i>',140,84,92);
  st.stage=C(r,'left:960px;top:610px;width:0;height:0;perspective:1600px;transform-style:preserve-3d');
  st.P=[0,1,2,3,4,5,6].map(i=>{const h=C(st.stage,'left:0;top:0;width:0;height:0;transform-style:preserve-3d');poster(h,i);return h});
  st.cap=C(r,`left:0;width:${W}px;top:888px;text-align:center;opacity:0`,'<span class="pill w" style="height:44px;font-size:15px">▶&nbsp; Watch · 18 min</span>');
  st.lau=C(r,`left:0;width:${W}px;top:952px;text-align:center;font-family:GM;font-size:15px;letter-spacing:.24em;color:#8A8A8A;opacity:0`,'OFFICIAL SELECTION · DECCAN LANTERN SHORTS');
 },
 update(lt,S,st,t){
  headIn(st.hd,lt,S.b(0));
  let c=0;for(let k=1;k<=3;k++)c+=tw(lt,S.b(k),.42,'o4');
  const zin=tw(lt,S.b(7),S.x(1),'i3');
  st.P.forEach((h,i)=>{const d=i-c,ad=Math.abs(d),sg=Math.sign(d);const x=sg*(ad<1?ad*330:330+(ad-1)*210);const ry=-sg*Math.min(ad,1)*52,z=-Math.min(ad,1)*240-Math.max(0,ad-1)*80;
   const e=tw(lt,S.b(.2)+i*S.x(.08),.7,'o4');const sc=(ad<1?lerp(1.08,1,ad):1)*(i===3?1+zin*5:1);
   tf(h,`translateX(${x+(1-e)*300}px) translateZ(${z}px) rotateY(${ry}deg) scale(${sc})`);op(h,cl(e*1.5)*(i===3?1:1-zin));h.style.zIndex=100-Math.round(ad*10)});
  rise(st.cap,lt,S.b(4.5),.5,14);rise(st.lau,lt,S.b(5),.5,10);
  if(lt>=S.b(7)){headOut(st.hd,lt,S.b(7));op(st.cap,1-zin*3);op(st.lau,1-zin*3)}
 }});

/* ═══ 17. FESTIVALS (paper) ═══════════════════════════════════════════════ */
const FESTS=[['Deccan Lantern Shorts','Under 20 min · Hyderabad','3 days left'],['Monsoon Reel Fest','Student shorts · Pune','12 days'],['Two Rivers Student Films','Any genre · Online','27 days'],['First Light Film Days','Debut films · Kochi','41 days']];
DEF('fest',8,{bg:'paper',
 build(r,S,st){
  st.hd=HEAD(r,'Festivals','Never miss a <i>deadline.</i>',140,84,92);
  st.rows=FESTS.map(([n,m,d],i)=>{const g=C(r,`left:140px;top:${300+i*150}px;width:760px;height:130px`);
   C(g,'left:0;top:0;width:760px;height:1px;background:#E8E8E8');
   C(g,'left:0;top:28px;font-family:Geist;font-weight:600;font-size:30px;white-space:nowrap',n);
   C(g,'left:0;top:74px;font-family:Geist;font-size:22px;color:#6B6B6B;white-space:nowrap',m);
   g.p=C(g,'right:0;top:42px',i===0?`<span class="pill r" style="height:44px;font-size:14px">${d}</span>`:`<span class="pill g" style="height:44px;font-size:14px">${d}</span>`);return g});
  st.cols=['Submitted','In review','Selected'].map((s,i)=>{const g=C(r,`left:${1000+i*270}px;top:300px;width:250px;height:620px;border-radius:20px;background:#F0F0F0`);
   C(g,'left:22px;top:22px;font-family:GM;font-size:14px;letter-spacing:.2em;color:#6B6B6B',s.toUpperCase());return g});
  const mini=(p,t,f,y)=>{const c=C(p,`left:14px;top:${y}px;width:222px;height:104px;border-radius:14px;background:#fff;border:1px solid #E8E8E8`);C(c,'left:16px;top:16px;font-family:Geist;font-weight:600;font-size:18px;white-space:nowrap',t);C(c,'left:16px;top:46px;font-family:Geist;font-size:15px;color:#6B6B6B;white-space:nowrap',f);return c};
  mini(st.cols[0],'Sodium Nights','Monsoon Reel Fest',190);mini(st.cols[1],'Brass & Beatbox','Two Rivers',70);mini(st.cols[2],'The Last Auto','First Light',190);
  st.hero=C(r,'left:0;top:0;width:222px;height:118px;border-radius:14px;background:#000;color:#fff;box-shadow:0 30px 60px -20px rgba(0,0,0,.45)');
  C(st.hero,'left:16px;top:16px;font-family:Geist;font-weight:600;font-size:18px;white-space:nowrap','Night Bus to Nampally');
  C(st.hero,'left:16px;top:46px;font-family:Geist;font-size:15px;color:#B3B3B3;white-space:nowrap','Deccan Lantern Shorts');
  st.stamp=C(st.hero,'left:16px;top:76px;font-family:GM;font-size:12px;letter-spacing:.2em;opacity:0','✓ SELECTED');
 },
 update(lt,S,st,t){VIG=.3;
  headIn(st.hd,lt,S.b(0));
  st.rows.forEach((g,i)=>rise(g,lt,S.b(.4)+i*S.x(.25),.5,24));
  st.cols.forEach((g,i)=>rise(g,lt,S.b(.6)+i*S.x(.2),.6,30));
  // the dot lands on the first deadline, then the pill grows out of it
  const pl=st.rows[0].p.firstChild;const ds=S.b(1.5),de=S.b(2.25);
  if(lt>=ds&&lt<de+.3){const u=ez.io(cl((lt-ds)/(de-ds)));DOT(lerp(980,900-60,u),lerp(-40,300+42+22,u)-Math.sin(Math.PI*u)*80,lerp(14,10,u),1,.6)}
  const pe=tw(lt,de,.35,'o4');pl.style.clipPath=lt<de?'circle(0 at 85% 50%)':`circle(${pe*120}% at 85% 50%)`;
  // the hero card moves through the tracker
  const p1=tw(lt,S.b(3.5),.55,'io'),p2=tw(lt,S.b(5),.55,'io');const col=p1+p2;
  const x=1014+col*270,y=300+70+(col<1?0:col<2?(col-1)*120:120)+(lerp(0,1,p1)<1?0:0);const arc=Math.sin(Math.PI*(col%1))*-50;
  const eh=tw(lt,S.b(1),.5,'o4');op(st.hero,eh);tf(st.hero,`translate(${x}px,${y+arc+(1-eh)*30}px) rotate(${Math.sin(Math.PI*(col%1))*-4}deg)`);
  const es=tw(lt,S.b(6),.4,'back2');op(st.stamp,lt<S.b(6)?0:cl(es*2));
  if(lt>=S.b(7.5))headOut(st.hd,lt,S.b(7.5));
 }});

/* ═══ 18. EVENTS ══════════════════════════════════════════════════════════ */
const EVS=[[0,4,'Screening'],[1,1,'Meetup'],[1,5,'Workshop'],[2,2,'Gear demo'],[2,4,'Screening'],[3,0,'Meetup'],[3,6,'Workshop'],[4,3,'Screening'],[0,1,'Workshop'],[4,5,'Meetup']];
DEF('events',8,{bg:'ink',
 build(r,S,st){
  st.hd=HEAD(r,'Events','Screenings, meetups, <i>workshops.</i>',140,84,84);
  st.cal=C(r,'left:140px;top:300px;width:860px;height:640px');
  ['MON','TUE','WED','THU','FRI','SAT','SUN'].forEach((d,i)=>C(st.cal,`left:${i*123}px;top:0;font-family:GM;font-size:14px;letter-spacing:.2em;color:#6B6B6B`,d));
  st.cells=[];for(let rw=0;rw<5;rw++)for(let c=0;c<7;c++){const g=C(st.cal,`left:${c*123}px;top:${36+rw*120}px;width:117px;height:112px;border-radius:14px;border:1px solid #1E1E1E`);
   C(g,'left:12px;top:10px;font-family:GM;font-size:14px;color:#6B6B6B',String(rw*7+c+1));st.cells.push(g)}
  st.ev=EVS.map(([rw,c,l],i)=>{const g=C(st.cal,`left:${c*123+8}px;top:${36+rw*120+62}px;width:101px;height:34px;border-radius:10px;background:${i===4?'#fff':'#2B2B2B'};color:${i===4?'#000':'#D1D1D1'};font-family:GM;font-size:10.5px;letter-spacing:.1em;display:flex;align-items:center;justify-content:center;text-transform:uppercase`,l);return g});
  st.card=C(r,'left:1080px;top:290px;width:700px;height:650px');st.card.className='a dc';
  C(st.card,'left:44px;top:44px;font-family:GM;font-size:15px;letter-spacing:.22em;color:#8A8A8A','SCREENING · FRIDAY · 7 PM');
  C(st.card,'left:42px;top:84px;font-family:IS;font-size:72px;line-height:1','Rooftop Shorts Night');
  C(st.card,'left:44px;top:176px;font-family:Geist;font-size:24px;color:#8A8A8A','The Courtyard · Banjara Hills');
  C(st.card,'left:44px;top:236px;width:612px;font-family:Geist;font-size:25px;line-height:1.4;color:#D1D1D1;white-space:normal','Six student shorts, one rooftop, unlimited chai.');
  const av=C(st.card,'left:44px;top:340px;height:48px;display:flex;align-items:center');['AS','KP','SR','DK','IS'].forEach((s,i)=>E(av,'div','av',`width:48px;height:48px;font-size:13px;background:#2B2B2B;color:#fff;border:3px solid #121212;margin-left:${i?-12:0}px`,s));
  E(av,'div','',`margin-left:16px;font-family:Geist;font-size:22px;color:#B3B3B3;white-space:nowrap`,'64 going');
  st.btn=C(st.card,'left:44px;top:448px;width:612px;height:88px;border-radius:44px;background:#fff;color:#000;font-family:Geist;font-weight:500;font-size:28px;display:flex;align-items:center;justify-content:center','RSVP');
  st.add=C(st.card,'left:44px;top:556px;width:612px;height:60px;border-radius:30px;border:1.5px solid #4A4A4A;font-family:Geist;font-size:22px;color:#D1D1D1;display:flex;align-items:center;justify-content:center;opacity:0','Add to calendar');
 },
 update(lt,S,st,t){
  headIn(st.hd,lt,S.b(0));
  st.cells.forEach((g,i)=>{const e=tw(lt,S.b(.2)+i*.008,.4,'o3');op(g,e)});
  st.ev.forEach((g,i)=>{const s=S.b(.75+i*.25);const e=tw(lt,s,.4,'back');op(g,lt<s?0:cl(e*2));tf(g,`translateY(${(1-cl(e))*-24}px) scale(${lerp(.6,1,cl(e))})`)});
  const ec=rise(st.card,lt,S.b(3),.6,40,.97);
  const s0=S.b(4.4),s1=S.b(5);
  if(lt>=s0&&lt<S.b(7.6)){const u=ez.io(cl((lt-s0)/(s1-s0)));let x=lerp(1990,1430,u),y=lerp(1100,782,u)-Math.sin(Math.PI*u)*120;const st2=tw(lt,s1+.04,.4,'back');x=lerp(x,1194,st2);
   DOT(x,y,lerp(14,8,st2),1-tw(lt,S.b(7.2),.3),lerp(.9,.35,st2))}
  setTxt(st.btn,lt<s1?'RSVP':'You’re going ✓');if(lt>=s1){const k=Math.exp(-(lt-s1)*10);tf(st.btn,`scale(${1-.04*k})`)}
  rise(st.add,lt,S.b(6),.45,12);
  if(lt>=S.b(7.4)){const o=tw(lt,S.b(7.4),S.x(.6),'i3');headOut(st.hd,lt,S.b(7.4));op(st.cal,1-o);tf(st.card,`translateY(${o*-40}px)`);op(st.card,1-o)}
 }});

/* ═══ 19. TAGGED · CONFIRMED · CREDITED (paper) ═══════════════════════════ */
DEF('notif',8,{bg:'paper',pre:.5,
 build(r,S,st){
  st.w=['Tagged.','Confirmed.','<i>Credited.</i>'].map(s=>TX(r,s,'left:140px;top:96px;font-size:120px'));
  let x=140;st.w.forEach(w=>{w.style.left=x+'px';x+=w.offsetWidth+34});
  st.bg=[0,1,2].map(i=>{const g=C(r,`left:${760+i*0}px;top:${380-i*0}px;width:1020px;height:200px`);g.className='a lc';return g});
  ['Sana Ruksar endorsed your directing','Rooftop Shorts Night starts in an hour','Divya Kodali applied to Gaffer'].forEach((s,i)=>{const g=st.bg[i];C(g,'left:110px;top:36px;font-family:Geist;font-size:24px;color:#6B6B6B;white-space:nowrap',s);C(g,'left:40px;top:34px;color:#B3B3B3',ICON.bell)});
  st.n=C(r,'left:760px;top:330px;width:1020px;height:300px');st.n.className='a lc';
  st.bell=C(st.n,'left:40px;top:44px;color:#000',ICON.bell);
  st.v1=C(st.n,'left:0;top:0;width:1020px;height:300px');
  C(st.v1,'left:100px;top:40px;width:860px;font-family:Geist;font-size:30px;line-height:1.35;white-space:normal','<b style="font-weight:600">Kartik Pallavarapu</b> tagged you as <b style="font-weight:600">Writer</b> on <b style="font-weight:600">Chai Before Sunrise</b>');
  st.ok=C(st.v1,'left:100px;top:178px;width:200px;height:72px;border-radius:36px;background:#000;color:#fff;font-family:Geist;font-weight:500;font-size:24px;display:flex;align-items:center;justify-content:center','Confirm');
  C(st.v1,'left:320px;top:178px;width:180px;height:72px;border-radius:36px;border:1.5px solid #D1D1D1;color:#4A4A4A;font-family:Geist;font-weight:500;font-size:24px;display:flex;align-items:center;justify-content:center','Not me');
  st.v2=C(st.n,'left:0;top:0;width:1020px;height:300px;opacity:0');
  const ps=C(st.v2,'left:44px;top:46px;width:150px;height:208px;border-radius:12px;background:#fff;border:1.5px solid #000;overflow:hidden');
  C(ps,'left:0;top:138px;width:150px;height:1.5px;background:#000');C(ps,'left:43px;top:94px;width:64px;height:64px;border-radius:50%;border:1.5px solid #000;clip-path:inset(0 0 32px 0)');
  C(ps,'left:12px;top:150px;width:126px;font-family:IS;font-size:20px;line-height:1;white-space:normal','Chai Before Sunrise');
  C(st.v2,'left:228px;top:60px;font-family:GM;font-size:15px;letter-spacing:.22em;color:#6B6B6B','NEW CREDIT');
  C(st.v2,'left:226px;top:94px;font-family:IS;font-size:64px;line-height:1','Chai Before Sunrise');
  C(st.v2,'left:228px;top:172px;font-family:Geist;font-size:26px;color:#4A4A4A','Writer · 2026');
  st.ver=C(st.v2,'left:228px;top:222px;opacity:0',`<span class="pill b" style="height:44px;font-size:15px">${ICON.check(16)} Verified</span>`);
 },
 update(lt,S,st,t){VIG=.3;
  const root=st.n.parentNode;const er=tw(lt,-S.x(.5),S.x(.5),'io');root.style.clipPath=er>=1?'none':`inset(0 0 0 ${(1-er)*100}%)`;
  txIn(st.w[0],lt,S.b(.5),.5,.03);txIn(st.w[1],lt,S.b(2.5),.5,.03);txIn(st.w[2],lt,S.b(4.5),.5,.03);
  st.bg.forEach((g,i)=>{const e=tw(lt,S.b(.2)+i*S.x(.15),.6,'o4');op(g,cl(e)*(.5-i*.12));tf(g,`translate(${(i+1)*26}px,${(i+1)*-34+(1-e)*40}px) scale(${1-(i+1)*.04})`)});
  const en=rise(st.n,lt,S.b(.4),.6,40,.97);
  // unread dot on the bell, then the dot presses Confirm
  const s1=S.b(2.5);
  if(lt>=S.b(.9)&&lt<s1+.4){const e=tw(lt,S.b(.9),.4,'back2');const u=ez.io(cl((lt-S.b(2))/(s1-S.b(2))));
   DOT(lerp(760+40+27,860+100,u),lerp(330+44+5,330+178+36,u)-Math.sin(Math.PI*u)*90,lerp(9*cl(e),12,u),1-tw(lt,s1+.1,.25),.5)}
  const sw=tw(lt,s1+.05,.45,'io');op(st.v1,1-sw);op(st.v2,sw);op(st.bell,1-sw);
  if(lt>=s1&&lt<s1+.3)st.ok.style.background='#4A4A4A';else st.ok.style.background='#000';
  const ev=tw(lt,S.b(4.5),.42,'back2');op(st.ver,lt<S.b(4.5)?0:cl(ev*2));tf(st.ver,`scale(${lerp(1.7,1,cl(ev))}) rotate(${(1-cl(ev))*-8}deg)`);
  if(lt>=S.b(7.4)){const o=tw(lt,S.b(7.4),S.x(.6),'i3');st.w.forEach(w=>txOut(w,lt,S.b(7.4),.3));tf(st.n,`translateY(${-o*40}px)`);op(st.n,1-o);st.bg.forEach(g=>op(g,0))}
 }});

/* ═══ 20. CREATE ANYTHING ═════════════════════════════════════════════════ */
const MAKE=[['Post','Share a production update.','<svg viewBox="0 0 48 48" width="56" height="56" fill="none" stroke="#fff" stroke-width="2"><path d="M8 10h32v22H20l-8 7v-7H8z" stroke-linejoin="round"/></svg>'],
 ['Project','Start a film. Add open roles.','<svg viewBox="0 0 48 48" width="56" height="56" fill="none" stroke="#fff" stroke-width="2"><rect x="7" y="18" width="34" height="22" rx="2"/><path d="M7 18l4-9 32-0-4 9M15 9l4 9M25 9l4 9M35 9l4 9"/></svg>'],
 ['Opportunity','Hire a crew. Terms up front.','<svg viewBox="0 0 48 48" width="56" height="56" fill="none" stroke="#fff" stroke-width="2"><rect x="7" y="15" width="34" height="25" rx="3"/><path d="M18 15v-5h12v5M7 25h34"/></svg>'],
 ['Event','Host a screening or meetup.','<svg viewBox="0 0 48 48" width="56" height="56" fill="none" stroke="#fff" stroke-width="2"><rect x="7" y="11" width="34" height="30" rx="3"/><path d="M7 19h34M16 7v8M32 7v8"/></svg>']];
DEF('create',8,{bg:'ink',
 build(r,S,st){
  st.hd=HEAD(r,'Create','Create <i>anything.</i>',140,84,110);
  st.plus=C(r,'left:890px;top:530px;width:140px;height:140px;border-radius:50%;background:#fff;color:#000;display:flex;align-items:center;justify-content:center',ICON.plus);
  st.tiles=MAKE.map(([n,d,ic],i)=>{const g=C(r,`left:${120+i*430}px;top:430px;width:390px;height:400px`);g.className='a dc';
   C(g,'left:36px;top:36px',ic);C(g,'left:36px;top:150px;font-family:IS;font-size:64px;line-height:1',n);
   C(g,'left:38px;top:236px;width:320px;font-family:Geist;font-size:24px;line-height:1.35;color:#8A8A8A;white-space:normal',d);
   g.ar=C(g,'right:36px;bottom:30px;font-family:Geist;font-size:34px;color:#4A4A4A','→');return g});
 },
 update(lt,S,st,t){
  headIn(st.hd,lt,S.b(0));
  const ep=popIn(st.plus,lt,S.b(.5),.45,.3);const pr0=S.b(1.5);
  if(lt>=pr0){const k=tw(lt,pr0,.5,'i3');tf(st.plus,`scale(${lerp(1,0,k)}) rotate(${k*90}deg)`);op(st.plus,1-k)}
  st.tiles.forEach((g,i)=>{const s=S.b(2+i*.5);const e=tw(lt,s,.6,'o4');const cx=120+i*430+195,cy=630;
   if(lt<s){op(g,0);return}op(g,cl(e*1.6));tf(g,`translate(${(1-e)*(960-cx)}px,${(1-e)*(600-cy)}px) scale(${lerp(.2,1,e)}) rotate(${(1-e)*(i-1.5)*-12}deg)`);
   const on=lt>=S.b(5+i*.5)&&lt<S.b(5+i*.5)+S.x(.5)+.1;g.style.borderColor=on?'#fff':'#2B2B2B';g.ar.style.color=on?'#fff':'#4A4A4A'});
  if(lt>=S.b(7.3)){const o=tw(lt,S.b(7.3),S.x(.7),'i3');headOut(st.hd,lt,S.b(7.3));st.tiles.forEach((g,i)=>{tf(g,`translate(${(i-1.5)*o*500}px,${-o*80}px) scale(${1+o*1.4})`);op(g,1-o)})}
 }});

/* ═══ 21. THE PROMISE ═════════════════════════════════════════════════════ */
DEF('promise',16,{
 build(r,S,st){
  st.l=[['Find your <i>crew.</i>',.25,3.6],['Make your <i>film.</i>',4.25,7.6],['Put it on <i>screen.</i>',8.25,11.6]].map(([h,a,b])=>({el:centerTX(r,h,860,120,HALO),a,b}));
  st.q=centerTX(r,'What if the whole city was <i>one crew?</i>',850,112,HALO);
  FT.push({t:S.t0,d:S.x(1.3),to:'people',e:'expo',stag:S.x(.3),ord:1,burst:500});
  fk(4,'camera',1.2,'expo',{stag:.25,ord:2});fk(8,'play',1.2,'expo',{stag:.25,ord:1});
  fk(12,'city',1.6,'io',{swirl:2.5,stag:.3,ord:0});fk(15,'core',.92,'i3',{swirl:6,stag:.04,ord:1});
  BLOOMS.push({t:S.t0,a:.32,k:6},{t:S.t0+S.b(4),a:.22,k:6},{t:S.t0+S.b(8),a:.22,k:6});
  ck(0,.01,{x:0,y:90,z:0,rx:0,ry:0,rz:0},'lin');ck(0,12,{z:80},'sine');ck(12,3.5,{y:0,z:-120,rz:.05},'io');ck(15,1,{z:0,rz:0},'i3');
  gk(0,1,.01);
 },
 update(lt,S,st,t){
  st.l.forEach(({el,a,b})=>{if(lt<S.b(a)-.05){op(el,0);return}txReset(el);txIn(el,lt,S.b(a),.5,.025);if(lt>=S.b(b))txOut(el,lt,S.b(b),.3)});
  txIn(st.q,lt,S.b(12.25),.6,.022);if(lt>=S.b(15))txOut(st.q,lt,S.b(15),.35,0);
  const c=camAt(t);
  if(lt<S.b(3.8)){const p=proj(0,0,0,{},c);DOT(p.x,p.y,9*p.k*tw(lt,S.b(.3),.4,'back'),1,.8)}
  else if(lt<S.b(7.8)){const e=tw(lt,S.b(4.6),.35,'back2');const p=proj(150,-118,0,{},c);DOT(p.x,p.y,9*p.k*cl(e),1,.4+.3*(Math.floor((lt-S.b(4.6))/.24)%2))}
  else if(lt>=S.b(11.8)){const p=proj(0,0,0,{},c);const ch=tw(lt,S.b(15),S.x(1),'i3');DOT(p.x,p.y,(8+ch*10)*p.k*tw(lt,S.b(11.8),.4,'back'),1,.8+ch*1.6)}
 }});

/* ═══ 22. OUTRO: WHERE HYDERABAD'S FILMS BEGIN ════════════════════════════ */
DEF('outro',16,{
 build(r,S,st){
  st.lg=C(r,`left:${960-360}px;top:${450-198}px;width:720px;height:396px;color:#fff`,LOGO);
  st.line=centerTX(r,'Where Hyderabad’s films <i>begin.</i>',770,76);
  st.tag=centerTX(r,'Find your <i>crew.</i>',380,230,HALO);
  FT.push({t:S.t0,d:S.x(1.8),to:'ring',e:'expo',stag:0,ord:0,burst:1300});
  BLOOMS.push({t:S.t0,a:.6,k:5});
  ck(0,.01,{x:0,y:0,z:-80,rx:0,ry:0,rz:0},'lin');ck(0,8,{z:40},'sine');ck(8,7,{z:960},'i3');
  fk(14,'off',1.6,'io');
 },
 update(lt,S,st,t){
  const e=tw(lt,.05,.9,'o4');st.lg.style.clipPath=`inset(0 ${(1-e)*50}% 0 ${(1-e)*50}%)`;op(st.lg,lt<0?0:1);tf(st.lg,`scale(${lerp(1.12,1,e)})`);st.lg.style.filter=e<1?`blur(${(1-e)*8}px)`:'none';
  txIn(st.line,lt,S.b(2),.6,.022);
  if(lt>=S.b(7.5)){const o=tw(lt,S.b(7.5),S.x(.8),'i2');op(st.lg,1-o);st.lg.style.filter=`blur(${o*12}px)`;txOut(st.line,lt,S.b(7.5),.4,0)}
  if(lt>=S.b(8.25)-.05){txReset(st.tag);txIn(st.tag,lt,S.b(8.25),.7,.035);if(lt>=S.b(13.5))txOut(st.tag,lt,S.b(13.5),.5,0)}else op(st.tag,0);
  if(lt>=S.b(14)){const e2=tw(lt,S.b(14),.45,'back2');DOT(960,540,14*cl(e2)*(1+tw(lt,S.b(15.3),S.x(.7),'i3')*.6),1,1)}
 }});

/* ═══ 23. END CARD (paper) ════════════════════════════════════════════════ */
DEF('end',16,{bg:'paper',pre:.5,
 build(r,S,st){
  st.lg=C(r,`left:${960-300}px;top:150px;width:600px;height:330px;color:#000;opacity:0`,LOGO);
  st.h=centerTX(r,'Join the waitlist <i>now.</i>',546,124);
  st.u=C(r,'left:0;top:736px;font-family:GM;font-size:54px;letter-spacing:.06em;color:#000;white-space:nowrap');st.u.textContent='cinematy.in';
  const w=st.u.offsetWidth;st.ux=960-(w+48)/2+48;st.u.style.left=st.ux+'px';st.u.textContent='';
  st.cs=centerTX(r,'<i>Coming soon.</i>',852,64,'color:#6B6B6B');
 },
 update(lt,S,st,t){VIG=.25;
  const root=st.h.parentNode;iris(root,lt,-S.x(.5),S.x(.5),960,540,'io');
  const el=tw(lt,S.b(.25),.9,'o4');op(st.lg,el);tf(st.lg,`translateY(${(1-el)*24}px)`);st.lg.style.filter=el<1?`blur(${(1-el)*6}px)`:'none';
  txIn(st.h,lt,S.b(1),.6,.025);
  const s0=S.b(2.2),s1=S.b(3);const dx=st.ux-30,dy=736+34;
  if(lt>=s0){const u=ez.io(cl((lt-s0)/(s1-s0)));const x=lerp(1990,dx,u),y=lerp(120,dy,u)-Math.sin(Math.PI*u)*140;const sq=lt>s1?Math.exp(-(lt-s1)*8)*Math.sin((lt-s1)*26):0;
   DOT(x,y,lerp(16,13,u)*(1+.3*sq),1,lt>s1?.35+.15*Math.sin((lt-s1)*4):.8)}
  const n=Math.floor(cl((lt-S.b(3.1))/S.x(1.2))*11);setTxt(st.u,'cinematy.in'.slice(0,n));
  txIn(st.cs,lt,S.b(5),.7,.03);
 }});
