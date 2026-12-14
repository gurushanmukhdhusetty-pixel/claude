/* Scenes used only by the Tarang explainer (film.html?v=tar).
   tri: tribute opener · som: built by SoM students · fin: Cinematy × Tarang end card. */

/* ═══ T1. TRIBUTE ═════════════════════════════════════════════════════════ */
DEF('tri',14,{bg:'ink',
 build(r,S,st){
  const L=[['Every film you’ve ever <i>loved…</i>',0,2],['…started with <i>someone.</i>',2,4],['Someone wrote it <i>at 3 a.m.</i>',4,6],
   ['Someone waited hours <i>for the light.</i>',6,8],['Someone cut it <i>forty times.</i>',8,10],['It takes a hundred <i>people.</i>',10,14]];
  st.bg=C(r,`left:0;width:${W}px;top:300px;text-align:center;font-family:GM;font-size:420px;line-height:1;color:#121212;letter-spacing:-.02em;white-space:nowrap`);
  st.glow=C(r,'left:560px;top:0;width:800px;height:800px;border-radius:50%;background:radial-gradient(circle,rgba(255,244,228,.20),rgba(255,244,228,0) 62%);opacity:0');
  st.k=C(r,`left:0;width:${W}px;top:350px;text-align:center;font-family:GM;font-size:24px;letter-spacing:.3em;color:#8A8A8A;white-space:pre`);
  st.dots=[];for(let i=0;i<100;i++){const x=960+((i%25)-12)*36,y=716+Math.floor(i/25)*36;st.dots.push(C(r,`left:${x-5}px;top:${y-5}px;width:10px;height:10px;border-radius:50%;background:#fff;opacity:0`))}
  st.L=L.map(([h,a,b])=>({el:centerTX(r,h,470,116,HALO),a,b}));
  L.forEach(([h,a])=>BLOOMS.push({t:S.t0+S.b(a),a:.12,k:8}));
 },
 update(lt,S,st,t){
  let idx=-1;st.L.forEach(({el,a,b},i)=>{const s=S.b(a),e=S.b(b);if(lt>=s-.05)idx=i;
   if(lt<s-.05||lt>=e){op(el,0);return}txReset(el);txIn(el,lt,s,.42,.012);if(lt>=e-.14)txOut(el,lt,e-.14,.14,0)});
  const L=idx>=0?st.L[idx]:null,ls=L?lt-S.b(L.a):0,ld=L?S.b(L.b)-S.b(L.a):1,u=cl(ls/ld);
  setTxt(st.bg,'');setTxt(st.k,'');op(st.glow,0);op(st.k,1);
  // ...started with someone: the red dot appears
  if(idx===1){const e=tw(lt,S.b(3),.4,'back2');if(lt>=S.b(3))DOT(960,690,12*cl(e),1,.8)}
  if(idx===2){setTxt(st.bg,'03:00');const sl='INT. HOSTEL ROOM — NIGHT';setTxt(st.k,sl.slice(0,Math.floor(cl(ls/(ld*.7))*sl.length)))}
  if(idx===3){const f=Math.floor(ls*24),fr=(8+f)%24,sec=12+Math.floor((8+f)/24);st.k.innerHTML=`<span style="color:${RED}">●</span> REC   00:04:${String(sec).padStart(2,'0')}:${String(fr).padStart(2,'0')}`;st.k._t=null;
   op(st.glow,ez.o3(u)*1.2);tf(st.glow,`translateY(${lerp(560,40,ez.o3(u))}px)`)}
  if(idx===4){const n=1+Math.floor(ez.o2(cl(u*1.25))*39);setTxt(st.bg,'v'+n);setTxt(st.k,'TIMELINE · FINAL_v'+n)}
  if(idx===5){const n=Math.floor(ez.o2(cl(ls/S.x(2.5)))*100);setTxt(st.k,'CREW · '+String(n).padStart(3,'0'))}
  const fo=tw(lt,S.b(13.4),S.x(.6),'i2');
  st.dots.forEach((d,i)=>{if(idx<5){op(d,0);return}const s=S.b(10)+.1+i/100*S.x(2.4),e=tw(lt,s,.3,'back');op(d,lt<s?0:cl(e*2)*(1-fo)*.9);tf(d,`scale(${lerp(.2,1,cl(e))})`)});
  if(idx===5)op(st.k,1-fo);
 }});

/* ═══ T2. BUILT BY STUDENTS OF SoM ════════════════════════════════════════ */
DEF('som',8,{bg:'clear',
 build(r,S,st){
  st.k=C(r,`left:0;width:${W}px;top:270px;text-align:center;font-family:GM;font-size:22px;letter-spacing:.32em;color:#B3B3B3;white-space:nowrap;opacity:0`,'MADE RIGHT HERE');
  st.t1=centerTX(r,'Built by <i>students.</i>',340,170,HALO);
  st.t2=centerTX(r,'From the School of <i>Management.</i>',560,104,HALO);
  st.u=C(r,`left:0;width:${W}px;top:770px;text-align:center;font-family:GM;font-size:26px;letter-spacing:.24em;color:#fff;white-space:nowrap;opacity:0`,`<span style="color:${RED}">●</span>&nbsp; CINEMATY.IN · JOIN THE WAITLIST`);
  FT.push({t:S.t0,d:S.x(1.6),to:'cityDim',e:'expo',stag:S.x(.3),ord:1,burst:700});
  BLOOMS.push({t:S.t0,a:.35,k:6});BLOOMS.push({t:S.t0+S.b(2),a:.18,k:8});
  ck(0,.01,{x:0,y:0,z:0,rx:0,ry:0,rz:0},'lin');ck(0,8,{z:-180,ry:.05},'sine');
 },
 update(lt,S,st,t){
  rise(st.k,lt,S.b(0),.5,12);txIn(st.t1,lt,S.b(0)+.04,.55,.026);txIn(st.t2,lt,S.b(2),.55,.02);rise(st.u,lt,S.b(4),.5,14);
  if(lt>=S.b(7.4)){const d=S.b(8)-S.b(7.4);fadeOut(st.k,lt,S.b(7.4),d);txOut(st.t1,lt,S.b(7.4),d,0);txOut(st.t2,lt,S.b(7.5),d*.85,0);fadeOut(st.u,lt,S.b(7.4),d)}
 }});

/* ═══ T3. CINEMATY × TARANG · BOLLY / TOLLY FILM TRIVIA ═══════════════════ */
DEF('fin',12,{bg:'clear',
 build(r,S,st){
  st.lg=C(r,`left:${960-150}px;top:96px;width:300px;height:165px;color:#fff;opacity:0`,LOGO);
  st.h1=centerTX(r,'Cinematy × Tarang',296,120,HALO);st.h1.chars.forEach(c=>{if(c.textContent==='×'){c.style.color=RED;c.style.fontStyle='italic'}});
  st.p=C(r,`left:0;width:${W}px;top:478px;text-align:center;font-family:GM;font-size:24px;letter-spacing:.5em;color:#B3B3B3;white-space:nowrap;opacity:0`,'PRESENTING');
  st.h2=centerTX(r,'Bolly / Tolly',540,168,HALO);
  st.h3=centerTX(r,'<i>Film Trivia.</i>',712,168,HALO);
  FT.push({t:S.t0,d:S.x(1.2),to:'cityDim',e:'expo',stag:0,ord:1,burst:1000});
  BLOOMS.push({t:S.t0,a:.55,k:5});BLOOMS.push({t:S.t0+S.b(3),a:.3,k:6});BLOOMS.push({t:S.t0+S.b(4),a:.45,k:5});
  ck(0,.01,{x:0,y:0,z:-60,rx:0,ry:0,rz:0},'lin');ck(0,12,{z:160},'sine');
  fk(5,'cityDim',3,'io');
 },
 update(lt,S,st,t){
  const e=tw(lt,0,.8,'o4');op(st.lg,cl(e*1.3));tf(st.lg,`scale(${lerp(1.3,1,e)})`);st.lg.style.filter=e<1?`blur(${(1-e)*12}px)`:'none';
  txIn(st.h1,lt,S.b(0)+.04,.55,.022);
  rise(st.p,lt,S.b(2),.5,10);
  txIn(st.h2,lt,S.b(3),.5,.02,1.2);
  txIn(st.h3,lt,S.b(4),.5,.022,1.2);
 }});
