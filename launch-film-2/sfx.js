/* Sound cues per scene, in that scene's local beats (same clock as the visuals).
   d = duration in beats; off = extra offset in beats that is not snapped to the grid. */
const R=(n,f)=>Array.from({length:n},(_,i)=>f(i));
window.SFXMAP={
 you:[[0,'dot',{g:-4}],[4,'ripple'],...R(4,i=>[8+i,'glint',{g:-10+i}]),...R(4,i=>[12+i,'shimmer',{n:[6,14,28,48][i],g:-14+i*2}])],
 same:[...R(8,i=>[i,'tick',{g:-16}]),[12,'suck',{d:4,g:-6}]],
 logo:[[0,'impact',{big:1}],[0,'shock'],[6,'whoosh',{d:1.5,g:-12}]],
 disc:[[.25,'type',{d:2,n:30,g:-20}],...R(3,i=>[2.5,'tick',{off:i*.2,g:-14}]),...R(5,i=>[3.5,'blip',{off:i*.25,g:-15,p:i}]),[5.25,'swish',{d:.75,g:-16}],[6,'click'],[7,'whoosh',{d:1,g:-13}]],
 cred:[[-.6,'whoosh',{d:.6,g:-12}],...R(4,i=>[3+i*.5,'stamp',{g:-8}])],
 crew:[[-.5,'shutter',{d:.5,g:-13}],...R(6,i=>[.5+i*.5,'thud',{g:-14}]),[3.5,'pop',{g:-12}],[7,'whoosh',{d:1,g:-12}]],
 terms:[...R(4,i=>[i,'slam',{g:-6,p:i}]),[4,'swish',{d:.5,g:-16}]],
 inbox:[[0,'whoosh',{d:.4,g:-14}],[1,'swish',{d:.4,g:-16}],[1.5,'badge',{g:-9}],...R(4,i=>[2.5+i,'msg',{g:-10,p:i%2}]),[7,'whoosh',{d:1,g:-12}]],
 proj:[[.3,'whoosh',{d:.5,g:-14}],[3,'tick',{g:-12}],...R(6,i=>[5+i,'slot',{g:-11,p:i}]),[10,'shimmer',{n:20,g:-16}],[12,'tick',{g:-12}],[13,'swell',{d:3,g:-12}]],
 brk:[[1,'glint',{g:-12}],[8.5,'glint',{g:-10}],[13,'whoosh',{d:2.5,g:-13}]],
 map:[...R(6,i=>[1+i*.5,'pin',{g:-12,p:i}]),...R(4,i=>[4+i*.75,'tick',{g:-17}]),[7,'whoosh',{d:1,g:-13}]],
 rooms:[[-.5,'whoosh',{d:.5,g:-12}],[1,'swish',{d:.4,g:-15}],[2,'swish',{d:.4,g:-15}],[2.6,'badge',{g:-11}],...R(4,i=>[3.5+i,'msg',{g:-13,p:(i+1)%2}]),[7.5,'whoosh',{d:.5,g:-14}]],
 ment:[[.3,'whoosh',{d:.5,g:-14}],[3.5,'tick',{g:-12}],[4.25,'swish',{d:.75,g:-16}],[5,'click'],[6.5,'confirm',{g:-11}],[7.4,'whoosh',{d:.6,g:-12}]],
 feed:[[0,'whoosh',{d:.8,g:-12}],...R(4,i=>[2+i,'pop',{g:-14,p:i}]),[6.5,'riser',{d:1.5,g:-7}]],
 screen:[[0,'impact',{big:1}],[0,'shock']],
 scr:[[.2,'whoosh',{d:.6,g:-14}],...R(3,i=>[1+i,'swish',{d:.42,g:-13}]),[4.5,'tick',{g:-14}],[7,'riser',{d:1,g:-11}]],
 fest:[[1.5,'swish',{d:.75,g:-16}],[2.25,'badge',{g:-9}],[3.5,'swish',{d:.5,g:-14}],[5,'swish',{d:.5,g:-14}],[6,'stamp',{g:-7}]],
 events:[...R(10,i=>[.75+i*.25,'tick',{g:-20}]),[3,'whoosh',{d:.5,g:-14}],[4.4,'swish',{d:.6,g:-16}],[5,'click'],[5,'confirm',{g:-12,off:.25}],[7.4,'whoosh',{d:.6,g:-12}]],
 notif:[[-.5,'whoosh',{d:.5,g:-12}],[.5,'word',{g:-11}],[.9,'badge',{g:-11}],[2.5,'click'],[2.5,'word',{g:-11}],[4.5,'stamp',{g:-7}],[4.5,'word',{g:-12}],[7.4,'whoosh',{d:.6,g:-12}]],
 create:[[.5,'pop',{g:-9,p:2}],[1.5,'suck',{d:.5,g:-12}],[2,'burst',{g:-9}],...R(4,i=>[5+i*.5,'tick',{g:-15}]),[7.3,'whoosh',{d:.7,g:-11}]],
 promise:[[0,'impact',{big:0}],[4,'impact',{big:0}],[8,'impact',{big:0}],[4.6,'rec',{g:-12}],[12,'whoosh',{d:3,g:-11}],[15,'suck',{d:1,g:-5}]],
 outro:[[0,'impact',{big:1}],[0,'shock'],[8,'riser',{d:6,g:-12,soft:1}],[14,'dot',{g:-6}]],
 end:[[-.5,'whoosh',{d:.5,g:-12}],[2.2,'swish',{d:.8,g:-14}],[3,'land',{g:-6}],[3.1,'type',{d:1.2,n:11,g:-16}]]};
