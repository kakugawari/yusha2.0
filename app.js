{
const $=s=>document.querySelector(s);
const cv=$('#cv'),c=cv.getContext('2d');
const VW=352,TS=32;
function resize(){const r=cv.getBoundingClientRect(),d=Math.min(3,devicePixelRatio||1);if(r.width<1||r.height<1)return; // 大きさが一瞬 0 で渡ることがある (落とし穴の表)
cv.width=Math.round(r.width*d);cv.height=Math.round(r.height*d);}
addEventListener('resize',resize);
const rnd=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

/* ---------- サウンド ---------- */
let AC=null;
function ac(){if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(e){}}if(AC&&AC.state==='suspended')AC.resume();return AC}
function tone(f,d,type='square',v=.08,at=0){const a=ac();if(!a)return;const t=a.currentTime+at,o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.setValueAtTime(f,t);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+d+.02)}
function seq(notes,step=.1,type='square',v=.07){notes.forEach((n,i)=>{if(n)tone(n,step*1.6,type,v,i*step)})}
const SE={
 cur:()=>tone(880,.05,'square',.04),
 hit:()=>{tone(220,.08,'sawtooth',.1);tone(110,.12,'square',.08,.04)},
 crit:()=>seq([880,1320,1760,660],.05,'sawtooth',.08),
 hurt:()=>{tone(90,.2,'sawtooth',.12);tone(60,.25,'square',.08,.05)},
 enc:()=>seq([523,494,523,494,523,659,784],.06),
 win:()=>seq([523,659,784,1047,0,784,1047],.11,'square',.07),
 lv:()=>seq([392,523,659,784,659,784,1047],.12,'triangle',.12),
 spell:()=>seq([1200,1500,1800,2100,2400],.04,'triangle',.08),
 heal:()=>seq([784,988,1175,1568],.08,'triangle',.1),
 fire:()=>{for(let i=0;i<6;i++)tone(300-i*30,.1,'sawtooth',.06,i*.04)},
 ice:()=>seq([2093,1760,2349,1976,2637],.04,'triangle',.07),
 run:()=>seq([600,500,400,300],.05),
 inn:()=>seq([523,659,784,659,784,1047],.2,'triangle',.1),
 buy:()=>seq([988,1319],.07),
 equip:()=>seq([660,880,1320],.06,'triangle',.09),
 join:()=>seq([523,659,784,1047,784,1047,1319],.1,'triangle',.1),
 boss:()=>seq([131,0,131,123,117,110],.14,'sawtooth',.1),
 dead:()=>seq([392,370,349,330,311,294],.2,'triangle',.1),
 step:()=>tone(160,.03,'triangle',.03)
};

/* ---------- マップ ---------- */
const MAP=[
"^^^^^^^^^^^^^^^^^^^^^^^^^^^^",
"^........~~.......^^^^^^^^^^",
"^..ff....~~.......^^^..C.^^^",
"^.fff....~~......^^^.....^^^",
"^..ff....~~......^^..fff..^^",
"^.......~~.......^^..fff...^",
"^.......~~..fff..^^.......^^",
"^.......=...ffff.^^^^.^^^^^^",
"^......~~....ff...^^^..^^^^^",
"^......~~...........ff....^^",
"^.T....~~.........ffff.....^",
"^......~~..........ff......^",
"^.....~~......~~...........^",
"^.ff..~~.....~~~~....fff...^",
"^.fff.~~.....~~~~...ffff...^",
"^..f..~~......~~.....ff..V.^",
"^.....~~....D..............^",
"^^^^^^^^^^^^^^^^^^^^^^^^^^^^"];
const CAVE=[
"####################",
"#E.....#......#...c#",
"####.#.#.####.#.####",
"#....#...#....#....#",
"#.####.###.######.##",
"#.#c...#...........#",
"#.#######.#####.##.#",
"#.........#c..#....#",
"#######.###.#.####.#",
"#.......#...#......#",
"#.#####.#.##########",
"#.#c..#........B..S#",
"#.....##############",
"####################"];
const ISLE=[
"~~~~~~~~~~~~~~~~~~",
"~~~~~~^^^^^~~~~~~~",
"~~~~^^^.X.^^^~~~~~",
"~~~^^..f..f.^^~~~~",
"~~~^..ff...c..^~~~",
"~~^..........f.^~~",
"~~^.ff..~~.....^~~",
"~~^....~~~..ff.^~~",
"~~~.c...~...f..~~~",
"~~~..W.......c.~~~",
"~~~~...ff....~~~~~",
"~~~~~..S...~~~~~~~",
"~~~~~~~~~~~~~~~~~~",
"~~~~~~~~~~~~~~~~~~"];
const AREAS={world:{m:MAP,out:'~'},cave:{m:CAVE,out:'#'},isle:{m:ISLE,out:'~'}};
const tileIn=(a,x,y)=>{const m=AREAS[a].m;return(x<0||y<0||y>=m.length||x>=m[0].length)?AREAS[a].out:m[y][x]};
const tile=(x,y)=>tileIn(P?P.area||'world':'world',x,y);
const pass=t=>!'^~#'.includes(t);
const POS={};
MAP.forEach((r,y)=>[...r].forEach((t,x)=>{if('TVCD'.includes(t))POS[t]={x,y}}));
ISLE.forEach((r,y)=>[...r].forEach((t,x)=>{if('WS'.includes(t))POS['i'+t]={x,y}}));
const Z1=new Set();
{const q=[[POS.T.x,POS.T.y]];Z1.add(POS.T.x+','+POS.T.y);while(q.length){const[x,y]=q.shift();for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy,t=tileIn('world',nx,ny),k=nx+','+ny;if(!Z1.has(k)&&pass(t)&&t!=='='){Z1.add(k);q.push([nx,ny])}}}}
const zoneAt=(x,y)=>P.area==='cave'?'cave':P.area==='isle'?5:Z1.has(x+','+y)?1:(y<=8&&x>=17?3:2);
const CHESTS=[
 {k:'c1',area:'cave',x:18,y:1,it:{who:'hero',w:7}},
 {k:'c2',area:'cave',x:3,y:5,it:{ore:2}},
 {k:'c3',area:'cave',x:11,y:7,it:{gold:200}},
 {k:'c4',area:'cave',x:3,y:11,it:{herb:3}},
 {k:'i1',area:'isle',x:11,y:4,it:{who:'gou',w:5}},
 {k:'i2',area:'isle',x:4,y:8,it:{who:'lili',w:4}},
 {k:'i3',area:'isle',x:13,y:9,it:{who:'sora',w:4}}];
const chestAt=(x,y)=>CHESTS.find(q=>q.area===P.area&&q.x===x&&q.y===y);

/* ---------- キャラクター(人間) ---------- */
const CH={
 hero:{name:'ゆうしゃ',job:'ゆうしゃ',col:'#2f4fae',sz:1,b:{hp:15,mp:4,str:5,vit:3,agi:5},g:{hp:[4,7],mp:[2,3],str:[2,3],vit:[1,2],agi:[1,2]},w0:0,tw:2},
 gou:{name:'ゴウ',job:'せんし',col:'#c0392b',sz:1.12,b:{hp:22,mp:0,str:8,vit:5,agi:3},g:{hp:[6,8],mp:[0,0],str:[2,4],vit:[2,3],agi:[0,1]},w0:1,tw:3},
 lili:{name:'リリ',job:'まほうつかい',col:'#7a4fc8',sz:.95,b:{hp:12,mp:9,str:3,vit:2,agi:6},g:{hp:[3,5],mp:[3,4],str:[1,1],vit:[1,1],agi:[1,2]},w0:1,tw:1},
 sora:{name:'ソラ',job:'そうりょ',col:'#eef0fa',sz:.97,b:{hp:16,mp:10,str:4,vit:4,agi:4},g:{hp:[4,6],mp:[3,4],str:[1,2],vit:[1,2],agi:[1,1]},w0:1,tw:1}
};
const ROBE=id=>id==='lili'||id==='sora';
// ぶき:k=見た目、fx=きりつけの色、el=ぞくせい、mag=まほうの つよさ
const WPN={
 hero:[{n:'すで',a:0,p:0,k:'none',fx:'#fff'},
  {n:'こんぼう',a:4,p:30,k:'club',fx:'#fff',d:'かたい きの こんぼう'},
  {n:'どうのつるぎ',a:10,p:120,k:'copper',fx:'#ffd2a6',d:'あかがね いろの みじかい けん'},
  {n:'はがねのつるぎ',a:20,p:450,k:'steel',fx:'#ffffff',d:'ピカピカの はがねの けん'},
  {n:'ほのおのつるぎ',a:25,p:800,k:'flame',fx:'#ff8a3a',el:'fire',d:'ふると ほのおが ふきだす！'},
  {n:'こおりのつるぎ',a:25,p:800,k:'ice',fx:'#bfeeff',el:'ice',d:'てきを こおらせる ことがある'},
  {n:'ひかりのつるぎ',a:34,p:1400,k:'light',fx:'#fff6a0',el:'light',d:'かがやく でんせつの けん'},
  {n:'かみなりのつるぎ',a:30,p:0,rare:1,k:'thunder',fx:'#fff36a',el:'bolt',d:'いなずまが はしる レアな けん'},
  {n:'にじのつるぎ',a:46,p:0,rare:1,k:'rainbow',fx:'#ffb3f0',el:'rainbow',d:'にじいろに かがやく さいきょうの けん'}],
 gou:[{n:'すで',a:0,p:0,k:'none',fx:'#fff'},
  {n:'いしのおの',a:5,p:40,k:'stoneaxe',fx:'#fff',d:'いしを ひもで しばった おの'},
  {n:'てつのおの',a:14,p:220,k:'ironaxe',fx:'#ffffff',d:'ずっしり おもい てつの おの'},
  {n:'ほのおのおの',a:24,p:750,k:'fireaxe',fx:'#ff8a3a',el:'fire',d:'もえる おの。ほのおが でる！'},
  {n:'おうごんのおの',a:32,p:1300,k:'goldaxe',fx:'#ffe27a',el:'light',d:'きんいろに かがやく おの'},
  {n:'だいちのおの',a:40,p:0,rare:1,k:'earthaxe',fx:'#b5e06a',el:'quake',d:'だいちを ゆらす レアな おの'}],
 lili:[{n:'すで',a:0,p:0,k:'none',fx:'#fff',mag:1},
  {n:'きのつえ',a:2,p:20,k:'woodstaff',fx:'#fff',mag:1,d:'ふつうの きの つえ'},
  {n:'まどうしのつえ',a:5,p:260,k:'orbstaff',fx:'#9fe6ff',mag:1.3,d:'まほうが 1.3ばい つよくなる'},
  {n:'ほしのつえ',a:9,p:900,k:'starstaff',fx:'#ffe27a',mag:1.6,d:'まほうが 1.6ばい つよくなる'},
  {n:'にじのつえ',a:12,p:0,rare:1,k:'rainbowstaff',fx:'#ffb3f0',mag:2,d:'まほうが 2ばい！ レアな つえ'}],
 sora:[{n:'すで',a:0,p:0,k:'none',fx:'#fff',heal:1},
  {n:'ひのきのぼう',a:3,p:15,k:'stick',fx:'#fff',heal:1,d:'かるい きの ぼう'},
  {n:'てつのメイス',a:10,p:280,k:'mace',fx:'#ffffff',heal:1.15,d:'かいふくが すこし つよくなる'},
  {n:'ぎんのメイス',a:18,p:700,k:'silvermace',fx:'#dff4ff',heal:1.3,d:'かいふくが 1.3ばい'},
  {n:'せいなるつえ',a:16,p:0,rare:1,k:'holy',fx:'#fff6a0',heal:1.6,d:'かいふく 1.6ばい！ レアな つえ'}]
};
const ARMORS=[{n:'ふだんぎ',d:0,p:0},{n:'ぬののふく',d:3,p:20,col:'#d9cfb4'},{n:'かわのよろい',d:8,p:100,col:'#a8743f'},{n:'てつのよろい',d:16,p:400,col:'#9aa3b5'},{n:'ひかりのよろい',d:26,p:1100,col:'#fff1b8'}];
const HELMS=[{n:'なし',d:0,p:0},{n:'かわのぼうし',d:2,p:40},{n:'てつのかぶと',d:6,p:320},{n:'ひかりのかぶと',d:12,p:1000}];
const SHIELDS=[{n:'なし',d:0,p:0},{n:'かわのたて',d:3,p:60},{n:'てつのたて',d:8,p:360},{n:'ひかりのたて',d:14,p:1100}];
const GEAR={a:{L:ARMORS,t:'よろい'},h:{L:HELMS,t:'かぶと'},s:{L:SHIELDS,t:'たて'}};
const plusOf=(o,j=o.w)=>(o.up&&o.up[j])||0;
const wAtk=(o,j=o.w)=>WPN[o.id][j].a+plusOf(o,j)*4;
const wName=(o,j=o.w)=>WPN[o.id][j].n+(plusOf(o,j)?'+'+plusOf(o,j):'');
const gearDef=o=>ARMORS[o.a].d+HELMS[o.h||0].d+SHIELDS[o.s||0].d;
const SMITH=[null,{ore:1,g:80},{ore:2,g:200},{ore:3,g:450}];
const SP={
 hero:[{n:'いやしのひかり',lv:2,mp:3,k:'heal'},{n:'ひばな',lv:3,mp:2,k:'atk',min:9,max:13,fx:'fire'},{n:'ほしのいのり',lv:11,mp:8,k:'full'},{n:'りゅうせいぐん',lv:15,mp:10,k:'atk',min:75,max:92,fx:'star'}],
 gou:[],
 lili:[{n:'ひばな',lv:1,mp:2,k:'atk',min:10,max:14,fx:'fire'},{n:'つららおとし',lv:5,mp:3,k:'atk',min:15,max:21,fx:'ice',stun:.35},{n:'いかずち',lv:8,mp:5,k:'atk',min:30,max:38,fx:'bolt'},{n:'ほのおのうず',lv:12,mp:8,k:'atk',min:55,max:68,fx:'fire'}],
 sora:[{n:'いやしのひかり',lv:1,mp:3,k:'heal'},{n:'まもりのいのり',lv:4,mp:4,k:'guard'},{n:'いやしのかぜ',lv:7,mp:7,k:'healall'},{n:'よみがえり',lv:10,mp:10,k:'revive'}]
};
const isHealSp=s=>['heal','full','healall','revive'].includes(s.k);
const NEED=[0,0,6,18,38,68,110,165,240,330,440,580,750,950,1200,1500,1850,2250,2700,3200,3800];
function makeHuman(id,lv){const C=CH[id],o={id,lv,exp:NEED[lv]};
 for(const k of['hp','mp','str','vit','agi']){const[a,b]=C.g[k];o[k]=C.b[k]+Math.floor((a+b)/2*(lv-1))}
 o.mhp=o.hp;o.mmp=o.mp;o.w=C.w0;o.a=0;o.h=0;o.s=0;o.up={};o.own=C.w0?[0,C.w0]:[0];return o}

/* ---------- モンスター ---------- */
const EN={
 poteri:{name:'ぽてりん',hp:7,atk:6,def:2,agi:3,exp:2,g:3},
 chupi:{name:'ちゅぴ',hp:5,atk:7,def:1,agi:9,exp:3,g:3},
 moku:{name:'もくもく',hp:10,atk:7,def:4,agi:4,exp:4,g:5,sp:{r:.2,t:'からだを ふくらませて たいあたり！',min:4,max:7}},
 homu:{name:'ほむぎつね',hp:20,atk:19,def:7,agi:10,exp:12,g:12,sp:{r:.3,t:'ひのこを ふいた！',min:7,max:11,fx:'fire'}},
 kurage:{name:'くらげっち',hp:18,atk:17,def:6,agi:7,exp:11,g:11,sp:{r:.25,t:'しびれる しょくしゅで ペチン！',min:6,max:10}},
 iwa:{name:'いわごろん',hp:30,atk:21,def:16,agi:2,exp:16,g:16},
 munya:{name:'ムーニャ',hp:48,atk:40,def:13,agi:22,exp:30,g:32,sp:{r:.3,t:'つばさで かぜを おこした！',min:12,max:18,all:true}},
 kujira:{name:'そらくじら',hp:66,atk:42,def:15,agi:6,exp:36,g:38,sp:{r:.25,t:'しおを ふきかけた！',min:12,max:18,all:true}},
 moriguma:{name:'モリグマ',hp:90,atk:18,def:8,agi:4,exp:40,g:60,sc:1.1,big:true,sp:{r:.3,t:'じめんを ドシンと たたいた！',min:5,max:9,all:true}},
 raigaru:{name:'ライガル',hp:260,atk:40,def:16,agi:16,exp:140,g:300,sc:1.05,big:true,sp:{r:.3,t:'かみなりを おとした！',min:13,max:19,all:true,fx:'bolt'}},
 boss:{name:'ノクタール',hp:520,atk:64,def:22,agi:18,exp:0,g:0,sc:.9,big:true,sp:{r:.3,t:'くらやみの ほのおを はいた！',min:22,max:30,fx:'fire',all:true}},
 koumori:{name:'こうもりん',hp:16,atk:16,def:5,agi:14,exp:10,g:10,sp:{r:.25,t:'ちょうおんぱを だした！',min:5,max:9,all:true}},
 oyaiwa:{name:'おやぶんいわ',art:'iwa',crown:-58,hp:200,atk:30,def:20,agi:3,exp:90,g:200,sc:1.25,big:true,sp:{r:.3,t:'いわを ゴロゴロ ころがした！',min:9,max:14,all:true}},
 chibidora:{name:'チビドラ',art:'dora',hp:95,atk:62,def:24,agi:14,exp:70,g:70,sc:.75,sp:{r:.3,t:'ちいさな ブレスを はいた！',min:20,max:28,fx:'fire',all:true}},
 dora:{name:'シードラ',art:'dora',crown:-62,hp:900,atk:85,def:30,agi:20,exp:600,g:1000,sc:1.05,big:true,sp:{r:.35,t:'うずまく みずの ブレス！',min:30,max:40,fx:'ice',all:true}}
};
const artOf=id=>EN[id].art||id;
const ZONE={1:['poteri','chupi','moku'],2:['homu','kurage','iwa'],3:['munya','kujira'],cave:['koumori','iwa','kurage'],5:['chibidora','kujira','munya']};
const ZUKAN=['poteri','chupi','moku','homu','kurage','iwa','koumori','munya','kujira','chibidora','moriguma','oyaiwa','raigaru','boss','dora'];
const ZD={poteri:'あたまの はっぱで ひなたぼっこ。\nおこると ころがって くる。',chupi:'とても はやい ことり。\nなかまに すると 2かい こうげき。',moku:'もこもこの くも。\nもりの なかに よく いる。',homu:'しっぽの ほのおが じまん。\nさむい ひは みんなが あつまる。',kurage:'ふわふわ ういている。\nさわると ビリッと する。',iwa:'じっと していると\nただの いわに しか みえない。',koumori:'どうくつに すむ こうもり。\nくらい ところが だいすき。',munya:'よるの そらを とぶ ねこ。\nおでこの つきが ひかる。',kujira:'そらを およぐ くじら。\nしおで みんなを なおす。',chibidora:'みなみの しまの こどもの りゅう。\nちいさいけど とても つよい！',moriguma:'はしを まもっていた クマ。\nほんとうは やさしい。',oyaiwa:'どうくつの ぬし。\nいわごろんたちの おやぶん。',raigaru:'かみなりを あやつる けもの。\nまおうの けらい だった。',boss:'くらやみの まおう。\nちいさな ゆうしゃに やぶれた。',dora:'しまを まもる りゅうの おう。\nかったら でんせつの ゆうしゃ！'};
const GUARDS=[
 {id:'moriguma',x:8,y:7,zone:1,area:'world',lv:4,
  hi:['おおきな クマが はしを ふさいでいる！','モリグマ「ここは おれの はしだ！\nとおりたければ ちからを みせろ！」'],
  ok:'はしを わたれるように なった！\nひがしには「みずべの むら」が あるらしい。'},
 {id:'raigaru',x:21,y:7,zone:3,area:'world',lv:8,
  hi:['バチバチと かみなりの おとが する……','ライガル「まおうさまの しろへは\nいかせないぞ！ ガルルル！」'],
  ok:'やまみちが ひらいた！\nこの さきに まおうの しろが ある。'},
 {id:'oyaiwa',x:15,y:11,zone:'cave',area:'cave',lv:7,
  hi:['おおきな いわが みちを ふさいでいる……','おやぶんいわ「この おくの こどもは\nおれさまの もんだ！ ゴロゴロ！」'],
  ok:'おくへ すすめる ように なった！\nだれかの こえが きこえる……'},
 {id:'dora',x:8,y:2,zone:5,area:'isle',lv:18,
  hi:['ゴゴゴ……　しまが ふるえている！','シードラ「まおうを たおした ゆうしゃか。\nこの しまの ちからを ためしてやろう！」'],
  ok:'シードラ「みごとだ……\nおまえたちこそ でんせつの ゆうしゃだ！」'}];
const guardAt=(x,y)=>GUARDS.find(g=>g.area===P.area&&g.x===x&&g.y===y&&!P.mb[g.id]);
const PALS={
 poteri:{hp:14,atk:6,def:4,agi:4,gr:[5,2,2,1],sk:{n:'いやしのはっぱ',k:'heal',b:12,m:2.5},d:'みんなの きずを なおしてくれる'},
 chupi:{hp:11,atk:7,def:2,agi:10,gr:[4,3,1,2],sk:{n:'つつきれんだ',k:'multi'},d:'すばやく 2かい こうげき'},
 moku:{hp:18,atk:6,def:6,agi:3,gr:[6,2,2,1],sk:{n:'もこもこたいあたり',k:'power',mul:1.6},d:'からだが じょうぶ'},
 homu:{hp:13,atk:8,def:3,agi:7,gr:[4,3,1,2],sk:{n:'ひのこ',k:'mag',b:6,m:2.2,fx:'fire'},d:'ほのおで こうげき'},
 kurage:{hp:13,atk:6,def:4,agi:6,gr:[4,2,1,1],sk:{n:'しびれしょくしゅ',k:'stun',b:4,m:1.6,fx:'bolt'},d:'てきを しびれさせる'},
 iwa:{hp:22,atk:7,def:9,agi:1,gr:[7,2,3,0],sk:{n:'いわおとし',k:'power',mul:1.8},d:'とても かたい'},
 munya:{hp:15,atk:9,def:4,agi:12,gr:[5,3,1,2],sk:{n:'かぜのつばさ',k:'mag',b:8,m:2.5,fx:'bolt'},d:'かぜで こうげき'},
 kujira:{hp:26,atk:8,def:5,agi:2,gr:[8,3,2,0],sk:{n:'しおのシャワー',k:'healall',b:8,m:1.6},d:'みんなを まとめて なおす'},
 koumori:{hp:14,atk:8,def:3,agi:11,gr:[4,3,1,2],sk:{n:'ちょうおんぱ',k:'stun',b:5,m:1.6,fx:'bolt'},d:'てきを しびれさせる'},
 chibidora:{hp:30,atk:14,def:8,agi:8,gr:[8,4,2,1],sk:{n:'ドラゴンブレス',k:'mag',b:14,m:3,fx:'fire'},d:'ブレスが とても つよい'}
};
const JOIN={1:[1,4,.3],2:[4,9,.22],3:[8,14,.15],cave:[5,10,.2],5:[12,18,.12]};
const PARTYMAX=5;
const palSlots=()=>PARTYMAX-P.party.length;
function makePal(id,zone,lvAt){const b=PALS[id],[mn,mx]=JOIN[zone]||[1,20],lv=lvAt||Math.max(mn,Math.min(mx,H().lv)),g=b.gr,k=lv-1,mhp=b.hp+g[0]*k;
 return{id,lv,exp:NEED[lv],hp:mhp,mhp,atk:b.atk+g[1]*k,def:b.def+g[2]*k,agi:b.agi+g[3]*k}}

/* ---------- まち ---------- */
const TOWNS={
 T:{name:'はじまりの まち',w:{hero:[1,2,3],gou:[1,2],lili:[1,2],sora:[1,2]},a:[1,2,3],h:[1],s:[1],join:'gou'},
 V:{name:'みずべの むら',w:{hero:[3,4,5,6],gou:[2,3,4],lili:[2,3],sora:[2,3]},a:[2,3,4],h:[1,2],s:[1,2],join:'lili'},
 W:{name:'みなみの しま',w:{hero:[4,5,6],gou:[3,4],lili:[3],sora:[3]},a:[3,4],h:[2,3],s:[2,3],join:null}};
const CAPW={hero:[2,3,5,6,6],gou:[1,2,3,4,4],lili:[1,2,3,3,3],sora:[1,2,3,3,3]},CAP={a:[1,2,3,4,4],h:[1,1,2,3,3],s:[1,2,2,3,3]};
const STAGES=[{goal:'はしを ふさぐ モリグマを たおそう！',lv:4},{goal:'やまみちの ライガルを たおそう！',lv:8},{goal:'まおう ノクタールを たおそう！',lv:12},{goal:'みずべの むらから ふねに のって\nみなみの しまの シードラを たおそう！',lv:18},{goal:'ぜんぶ クリア！ ずかんを うめよう！',lv:20}];
const stageNo=()=>P.mb.dora?4:P.boss?3:P.mb.raigaru?2:P.mb.moriguma?1:0;
const has=id=>P.party.some(o=>o.id===id);
function recW(o,list){const cap=CAPW[o.id][stageNo()],cur=wAtk(o);let best=0;
 (list||WPN[o.id].map((_,i)=>i)).forEach(i=>{const w=WPN[o.id][i];if(i>0&&!w.rare&&i<=cap&&!o.own.includes(i)&&w.a>cur)best=i});return best}
function recG(o,k,list){if(k==='h'&&o.id==='lili')return 0;const cap=CAP[k][stageNo()];let best=0;(list||[1,2,3,4]).forEach(i=>{if(i<GEAR[k].L.length&&i<=cap&&i>(o[k]||0))best=i});return best}
const recA=(o,TW)=>['a','h','s'].some(k=>recG(o,k,TW[k]));
const recHerb=()=>P.herb<5;
function goalText(){const s=STAGES[stageNo()];let g=s.goal;
 if(stageNo()===0&&!has('gou'))g='まちの さかばで なかまを さがそう！\nそして '+g;
 if(stageNo()===1&&!has('lili'))g='ひがしの みずべの むらへ いこう！\nそして '+g;
 else if(stageNo()>=1&&!has('sora'))g+='\n(みなみの どうくつに だれかが いるらしい)';
 const r=[];P.party.forEach(o=>{const w=recW(o);if(w)r.push(`${CH[o.id].name}→${WPN[o.id][w].n}`)});
 return `つぎの もくひょう：\n${g}\nめやす Lv ${s.lv}（いま Lv ${H().lv}）`+(r.length?`\nおすすめ：${r.slice(0,2).join('、')}`:'');}

/* ---------- なかまの かいわ ---------- */
const TALK={
 gou:{st:['ゴウ「モリグマか。ちからくらべなら まけないぜ！」','ゴウ「おれの おの、かじやで ピカピカに しようぜ！」','ゴウ「まおうなんか、おれの おので いちげきだ！」','ゴウ「しまの りゅう…… わくわく するなあ！」','ゴウ「おまえと たびが できて よかったぜ」'],
  any:['ゴウ「はらへったなあ。やどやの めし、うまいんだよな」','ゴウ「たてを もつと、かっこいいだろ？」','ゴウ「あぶなく なったら おれの うしろに かくれろ！」'],cave:'ゴウ「くらいな……。お、おれは こわくなんか ないぞ！」'},
 lili:{st:['リリ「……まだ あってないよね？」','リリ「みずべの むらは わたしの ふるさと なんだ」','リリ「まおうの しろ、すこし こわいけど がんばる！」','リリ「しまには めずらしい つえが あるかも！」','リリ「ずかん、ぜんぶ うめちゃおうよ！」'],
  any:['リリ「つえを かえると まほうも かわるんだよ」','リリ「ゆうしゃの けんに ほのおを のせる わざ、ためしてみる？」','リリ「おなか すいた……。ゴウ、おやつ ある？」'],cave:'リリ「こうもり きらい〜！ はやく でよう！」'},
 sora:{st:['ソラ「……」','ソラ「たすけてくれて ありがとう。ぼくが みんなを まもるよ」','ソラ「けがを したら すぐ いってね」','ソラ「うみの むこうから つよい ちからを かんじる……」','ソラ「せかいが へいわに なって よかった」'],
  any:['ソラ「まもりのいのりで みんなの ダメージを へらせるよ」','ソラ「メイスは かいふくを つよく してくれるんだ」','ソラ「ゆうしゃと いっしょに いのれば ひかりの わざが でるよ」'],cave:'ソラ「ここで まいごに なってたんだ……。もう だいじょうぶ」'}};
/* ---------- なかまの きずな ---------- */
// P.bond[id]: いっしょに かつと +1・れんけいで +1。♥ は 8・25・60 で ふえる。♥3 で あたらしい れんけいわざ
const BOND=[8,25,60];
const heart=id=>{const b=(P.bond&&P.bond[id])||0;return b>=BOND[2]?3:b>=BOND[1]?2:b>=BOND[0]?1:0};
const hearts=id=>'♥'.repeat(heart(id))+'♡'.repeat(3-heart(id));
const BOND_TALK={
 gou:['ゴウ「おまえ、なかなか やるじゃねえか」','ゴウ「せなかは まかせたぜ、あいぼう！」','ゴウ「おまえと なら どんな やつにも まけねえ。\nふたりの ちからを ぜんぶ ぶつけようぜ！」'],
 lili:['リリ「いっしょに いると あんしん する」','リリ「ねえ、まほうけんの れんしゅう しようよ！」','リリ「ほしの ちからを けんに のせられそう……\nいっしょに やってみよう！」'],
 sora:['ソラ「きみの となりは あたたかいね」','ソラ「ぼく、もう こわくないよ。きみが いるから」','ソラ「ぼくの いのりに つばさが はえた みたい……\nみんなを まもる ひかりだよ」']};
const COMBO3={gou:'ギガントスラッシュ',lili:'ほしふるまほうけん',sora:'せいなるつばさ'};
async function addBond(id,n){
 if(!BOND_TALK[id])return;
 const h0=heart(id);P.bond[id]=(P.bond[id]||0)+n;const h1=heart(id);
 if(h1>h0){SE.join();await say(`${CH[id].name}との きずなが ふかまった！ ${hearts(id)}`);await say(BOND_TALK[id][h1-1]);
  if(h1===3){SE.spell();await say(`あたらしい れんけいわざ\n「${COMBO3[id]}」を つかえるように なった！`)}}
}

/* ---------- まえの ぼうけんの きろく ---------- */
// おなじ ばしょ (kakugawari.github.io) の だい1だんの きろくを よむ。まおうを たおしていたら 1かいだけ おくりもの
const OLDKEY='chiisana-yuusha-v1';
function oldSave(){try{const s=localStorage.getItem(OLDKEY);return s?JSON.parse(s):null}catch(e){return null}}
async function legacyGift(){
 if(P.legacy)return;
 const o=oldSave();if(!o||!o.boss)return;
 P.legacy=o.star?2:1;
 const cand=[...(o.pals||[]),...(o.box||[])].filter(q=>q&&PALS[q.id]).sort((a,b)=>(b.lv||0)-(a.lv||0));
 const id=cand.length?cand[0].id:'poteri';
 const p=makePal(id,1,Math.max(3,Math.min(10,H().lv+2)));p.old=1;
 SE.spell();
 await say('……ふしぎな ひかりが ゆうしゃを つつんだ。');
 await say('まえの ぼうけんの きおくが よみがえる！\n(「ちいさなゆうしゃ」の きろくを みつけた)');
 SE.join();
 if(P.pals.length<palSlots())P.pals.push(p);else P.box.push(p);
 await say(`まえの たびの なかま ${EN[id].name}が\nおいかけてきた！「また いっしょに いこう！」`);
 if(P.box.includes(p))await say('(パーティが いっぱいなので\nまちの ぼくじょうで まっている)');
 P.gold+=300;await say('まおうを たおした あかしとして\n300ゴールドを もらった！');
 if(o.star){P.ore+=3;SE.buy();await say('ほしの ゆうしゃの ひかりが\nぎんのかけら 3こに なった！')}
 updStat();save();
}

/* ---------- とうぎじょう (みずべの むら) ---------- */
// かちぬき。あいだで かいふくしない。まけても なにも うしなわない
// つよさ (2 つめの 数 = 何ばい) は arena-sim.js で 決めた: ひらいた ころの Lv で 上手に たたかうと 7〜8 わり かてる、Lv が 2 あがると 9 わり いじょう
const ARENA=[
 {n:'ブロンズ',ok:()=>true,zone:2,f:[['homu',7],['kurage',7],['iwa',7]],first:[2,200],again:60},
 {n:'シルバー',ok:()=>P.mb.raigaru,zone:3,f:[['munya',7.8],['kujira',7.8],['koumori',12]],first:[3,500],again:150},
 {n:'ゴールド',ok:()=>P.boss,zone:5,f:[['chibidora',4.75],['munya',7.13],['kujira',7.13],['oyaiwa',4.75]],first:[4,1000],again:300},
 {n:'チャンピオン',ok:()=>P.mb.dora,zone:5,f:[['chibidora',3.2],['raigaru',2.8],['oyaiwa',3],['dora',2]],first:[6,3000],again:600}];
const arenaStar=()=>ARENA.some(r=>r.ok()&&!P.arena[r.n]);
async function arena(){
 await say('とうぎじょうへ ようこそ！\nかちぬけば ぎんのかけらが もらえるぞ。');
 while(true){
  const rs=ARENA.filter(r=>r.ok());
  show('どの ランクに ちょうせんする？\n(はじめに みんな げんきに なる。\n あいだでは かいふくしない)');
  const k=await choose([...rs.map(r=>({t:(P.arena[r.n]?'👑':'')+r.n,s:r.f.length+'せん'})),'もどる'],{withMsg:true});
  if(k>=rs.length)return;
  const r=rs[k];hideMsg();fullHeal();updStat();
  let ok=true;
  for(let i=0;i<r.f.length;i++){
   await say(`${r.n} ${i+1}せんめ！`);
   const res=await battle(r.f[i][0],r.zone,{mul:r.f[i][1]});
   curTown='V';
   if(res!=='win'){ok=false;break}
  }
  fullHeal();updStat();
  if(!ok){await say('ざんねん！ また ちょうせん してね。\n(みんな げんきに なった)');continue}
  SE.lv();
  if(!P.arena[r.n]){P.arena[r.n]=1;const[o,g]=r.first;P.ore+=o;P.gold+=g;
   await say(`${r.n}ランク ゆうしょう！ おめでとう！\nぎんのかけら ${o}こ と ${g}ゴールド！`);
   if(r.n==='チャンピオン')await say('きみたちは とうぎじょうの\nチャンピオンだ！');}
  else{P.gold+=r.again;await say(`${r.n}ランク ゆうしょう！\n${r.again}ゴールド！`)}
  updStat();save();
 }
}

function talkLine(o){const t=TALK[o.id];if(!t)return'';if(P.area==='cave'&&Math.random()<.5)return t.cave;return Math.random()<.5?t.st[stageNo()]:t.any[rnd(0,t.any.length-1)]}

/* ---------- セーブ ---------- */
const SKEY='chiisana-yuusha2-v1';
let P;
const H=()=>P.party[0];
function newP(){P={party:[makeHuman('hero',1)],gold:40,herb:2,ore:0,x:POS.T.x+1,y:POS.T.y,dir:2,boss:false,pals:[],box:[],mb:{},home:'T',area:'world',chest:{},seen:{},beat:{},bond:{gou:0,lili:0,sora:0},arena:{}};resetTrail()}
function fixP(){P.bond=Object.assign({gou:0,lili:0,sora:0},P.bond||{});P.arena=P.arena||{};P.ore=P.ore||0;P.area=P.area||'world';P.chest=P.chest||{};P.seen=P.seen||{};P.beat=P.beat||{};P.pals=P.pals||[];P.box=P.box||[];P.mb=P.mb||{};P.party.forEach(o=>{o.h=o.h||0;o.s=o.s||0;o.up=o.up||{}})}
function save(){try{localStorage.setItem(SKEY,JSON.stringify(P))}catch(e){}}
function load(){try{const s=localStorage.getItem(SKEY);return s?JSON.parse(s):null}catch(e){return null}}
const members=()=>[...P.party.map(o=>({name:CH[o.id].name,o,human:true,hero:o.id==='hero'})),...P.pals.map(p=>({name:EN[p.id].name,o:p}))];
const atkOf=m=>m.human?m.o.str+wAtk(m.o):m.o.atk;
const defOf=m=>m.human?m.o.vit+gearDef(m.o):m.o.def;
const allDown=()=>members().every(m=>m.o.hp<=0);
const followers=()=>[...P.party.slice(1),...P.pals];
let trail=[];
function resetTrail(){trail=[0,1,2,3].map(()=>({x:P.x,y:P.y}))}

/* ---------- ウィンドウ ---------- */
const goldEl=$('#gold'),msgEl=$('#msg'),mt=$('#mt'),nx=$('#nx'),menuEl=$('#menu'),statEl=$('#stat');
let tapRes=null,typing=null;
function show(text){msgEl.style.display='block';mt.textContent=text;nx.style.display='none'}
function hideMsg(){msgEl.style.display='none'}
function say(text){
 held=-1;holdLock=true;
 return new Promise(res=>{
  msgEl.style.display='block';nx.style.display='none';
  let i=0;mt.textContent='';
  clearInterval(typing);
  const done=()=>{clearInterval(typing);typing=null;mt.textContent=text;nx.style.display='inline';tapRes=()=>{tapRes=null;SE.cur();res()}};
  typing=setInterval(()=>{i++;mt.textContent=text.slice(0,i);if(i>=text.length)done()},26);
  tapRes=()=>done();
 });
}
function advance(){if(tapRes)tapRes()}
let menuSel=0,menuItems=[],menuRes=null,menuT=0,menuOnSel=null;
function choose(opts,{cols=1,withMsg=false,small=false,onSel=null}={}){
 held=-1;holdLock=true;
 return new Promise(res=>{
  menuEl.className='win'+(cols===1?' one':cols===3?' three':'')+(withMsg?' withmsg':'')+(small?' sm':'');
  menuEl.style.display='grid';
  menuItems=opts;menuSel=0;menuT=performance.now();menuOnSel=onSel;
  menuEl.innerHTML='';
  opts.forEach((o,i)=>{
   const b=document.createElement('button');
   b.textContent=typeof o==='string'?o:o.t;
   if(o.s){const s=document.createElement('small');s.textContent=o.s;b.appendChild(s)}
   if(o.off)b.classList.add('off');
   b.addEventListener('click',e=>{e.stopPropagation();if(performance.now()-menuT<180)return;pick(i)});
   menuEl.appendChild(b);
  });
  hl();
  menuRes=res;
 });
}
function hl(){[...menuEl.children].forEach((b,i)=>b.classList.toggle('sel',i===menuSel))}
function pick(i){if(!menuRes)return;const r=menuRes;menuRes=null;menuOnSel=null;menuEl.style.display='none';SE.cur();r(i)}
function menuMove(d){if(!menuRes)return;const cols=menuEl.classList.contains('one')?1:menuEl.classList.contains('three')?3:2,n=menuItems.length;
 if(d===0)menuSel=(menuSel-cols+n)%n;else if(d===2)menuSel=(menuSel+cols)%n;else if(d===1&&cols>1)menuSel=(menuSel+1)%n;else if(d===3&&cols>1)menuSel=(menuSel-1+n)%n;SE.cur();hl();if(menuOnSel)menuOnSel(menuSel)}
function updStat(){
 statEl.innerHTML='';
 const ms=state==='battle'?members():[members()[0]];
 statEl.style.gridTemplateColumns=`repeat(${ms.length},minmax(0,1fr))`;
 statEl.classList.toggle('party',ms.length>1);
 ms.forEach(m=>{
  const col=document.createElement('div');col.className='col'+(m.o.hp<=0?' down':m.o.hp<=m.o.mhp/4?' low':'');
  const one=ms.length===1;
  const lines=[one?`${m.name} Lv${m.o.lv}`:m.name,`HP ${m.o.hp}${one?'／'+m.o.mhp:''}`];
  if(m.human)lines.push(m.o.mmp?`MP ${m.o.mp}${one?'／'+m.o.mmp:''}`:`Lv ${m.o.lv}`);else lines.push(`Lv ${m.o.lv}`);
  if(state==='field')lines.push(`G  ${P.gold}`);
  lines.forEach(l=>{const d=document.createElement('div');d.textContent=l;col.appendChild(d)});
  statEl.appendChild(col);
 });
}

/* ---------- 描画ヘルパー ---------- */
const OL='#2b2340',SKIN='#f6cfa6';
function ell(x,y,rx,ry,r=0){c.beginPath();c.ellipse(x,y,rx,ry,r,0,Math.PI*2)}
function fs(fill,lw=4){c.fillStyle=fill;c.fill();if(lw){c.lineWidth=lw;c.strokeStyle=OL;c.lineJoin='round';c.stroke()}}
function poly(pts){c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath()}
function rr(x,y,w,h,r){c.beginPath();c.roundRect(x,y,w,h,r)}
function star(x,y,r,n=5){const p=[];for(let i=0;i<n*2;i++){const a=-Math.PI/2+i*Math.PI/n,rr2=i%2?r*.45:r;p.push([x+Math.cos(a)*rr2,y+Math.sin(a)*rr2])}poly(p)}
function eye(x,y,r,col=OL){ell(x,y,r*.8,r);c.fillStyle=col;c.fill();ell(x-r*.25,y-r*.4,r*.32,r*.36);c.fillStyle='#fff';c.fill();ell(x+r*.25,y+r*.38,r*.15,r*.15);c.fill()}
function cheek(x,y,r){ell(x,y,r,r*.6);c.fillStyle='rgba(255,110,140,.55)';c.fill()}
function smile(x,y,w){c.beginPath();c.arc(x,y,w,.15*Math.PI,.85*Math.PI);c.lineWidth=3.5;c.strokeStyle=OL;c.lineCap='round';c.stroke()}
function shine(x,y,rx,ry){ell(x,y,rx,ry,-.5);c.fillStyle='rgba(255,255,255,.5)';c.fill()}
function mirror(f){f(1);c.save();c.scale(-1,1);f(-1);c.restore()}

/* ---------- ぶきの え(にぎりが 0,0 で うえむき) ---------- */
function sword(len,blade,edge,guard,gw,grip){
 c.fillStyle=grip;c.fillRect(-1,0,2,4.2);ell(0,4.8,1.6,1.6);c.fillStyle=guard;c.fill();
 poly([[-1.8,-1],[1.8,-1],[1.8,-len+2.6],[0,-len],[-1.8,-len+2.6]]);c.fillStyle=blade;c.fill();c.lineWidth=.8;c.strokeStyle=OL;c.stroke();
 c.beginPath();c.moveTo(-.6,-2);c.lineTo(-.6,-len+2.8);c.lineWidth=.8;c.strokeStyle=edge;c.stroke();
 rr(-gw/2,-2,gw,2.4,1);c.fillStyle=guard;c.fill();c.lineWidth=.7;c.strokeStyle=OL;c.stroke();
}
function flames(top,bot,T,n=3){for(let i=0;i<n;i++){const k=((T*1.6+i/n)%1),y=bot+(top-bot)*k;c.globalAlpha=1-k*.6;
 ell(Math.sin(T*9+i*2)*1.6+(i%2?2:-2),y,1.6*(1-k*.5),2.6*(1-k*.5));c.fillStyle=i%2?'#ffcf3a':'#ff5b36';c.fill()}c.globalAlpha=1}
function sparkles(top,T,col='#fff',n=3){for(let i=0;i<n;i++){const ph=(T*1.3+i*.37)%1;if(ph>.5)continue;const s=Math.sin(ph*Math.PI*2)*2;
 const x=Math.sin(i*2.3)*4,y=top+i*5;c.fillStyle=col;star(x,y,s+.4,4);c.fill()}}
function axe(hcol,head,edge){
 c.fillStyle=hcol;rr(-1.1,-18,2.2,23,1);c.fill();c.lineWidth=.6;c.strokeStyle=OL;c.stroke();
 poly([[.6,-17.5],[6.5,-21],[8.5,-15],[6.5,-9],[.6,-12.5]]);c.fillStyle=head;c.fill();c.lineWidth=.8;c.strokeStyle=OL;c.stroke();
 c.beginPath();c.moveTo(6.5,-20.4);c.quadraticCurveTo(9,-15,6.5,-9.6);c.lineWidth=1.2;c.strokeStyle=edge;c.stroke();
}
function staff(col){c.fillStyle=col;rr(-1,-18,2,23,1);c.fill();c.lineWidth=.6;c.strokeStyle=OL;c.stroke()}
function drawWpn(k,T){
 c.lineJoin='round';c.lineCap='round';
 if(k==='club'){c.fillStyle='#7a4a22';c.fillRect(-1,-4,2,8);ell(0,-10,3.3,7);c.fillStyle='#a8743f';c.fill();c.lineWidth=.8;c.strokeStyle=OL;c.stroke();ell(-1,-12,.9,1.2);c.fillStyle='#6b4420';c.fill();ell(1.2,-8,.8,1);c.fill()}
 else if(k==='copper')sword(14,'#e0995a','#ffd9b3','#8c5a2b',7,'#5a3a1a');
 else if(k==='steel'){sword(17,'#e6edf7','#ffffff','#3d6fd6',9,'#2b2340');ell(0,-.8,1,1);c.fillStyle='#ff5b6b';c.fill()}
 else if(k==='flame'){sword(17,'#ff6a3a','#ffe14a','#8c1c1c',9,'#3a1a1a');flames(-19,-3,T,4)}
 else if(k==='ice'){sword(17,'#bfeeff','#ffffff','#5fb8e8',10,'#2a4f7a');poly([[-5,-1],[-6.5,-4],[-3.5,-2]]);c.fillStyle='#e8fbff';c.fill();poly([[5,-1],[6.5,-4],[3.5,-2]]);c.fill();sparkles(-16,T,'#ffffff',3)}
 else if(k==='light'){c.save();c.shadowColor='#ffe27a';c.shadowBlur=7;sword(20,'#fffbe6','#ffffff','#ffcf3a',8,'#7a5a1a');c.restore();
  mirror(()=>{poly([[3,-2],[8,-5],[6.5,-1.2]]);c.fillStyle='#ffcf3a';c.fill();c.lineWidth=.6;c.strokeStyle=OL;c.stroke()});sparkles(-18,T,'#fff6a0',3)}
 else if(k==='stoneaxe'){axe('#8c5a2b','#9a95a8','#c4c0d4');c.strokeStyle='#e6cf98';c.lineWidth=.9;c.beginPath();c.moveTo(-1.4,-15.5);c.lineTo(1.4,-13.5);c.moveTo(-1.4,-13.5);c.lineTo(1.4,-11.5);c.stroke()}
 else if(k==='ironaxe')axe('#5a3a1a','#b8c0cc','#ffffff');
 else if(k==='fireaxe'){axe('#3a1a1a','#e8502e','#ffcf3a');flames(-24,-12,T,3)}
 else if(k==='goldaxe'){c.save();c.shadowColor='#ffe27a';c.shadowBlur=6;axe('#7a5a1a','#ffcf3a','#fff6c8');c.restore();sparkles(-20,T,'#fff6a0',2)}
 else if(k==='woodstaff'){staff('#9a6a3e');c.beginPath();c.arc(1.6,-18.5,2.4,Math.PI*.9,Math.PI*2.4);c.lineWidth=2;c.strokeStyle='#7a4a22';c.stroke()}
 else if(k==='orbstaff'){staff('#5a3a7a');c.beginPath();c.moveTo(-2.6,-17);c.quadraticCurveTo(-3,-22,0,-24.5);c.moveTo(2.6,-17);c.quadraticCurveTo(3,-22,0,-24.5);c.lineWidth=1;c.strokeStyle='#c9a85c';c.stroke();
  c.save();c.shadowColor='#5fd0ff';c.shadowBlur=6+Math.sin(T*4)*3;ell(0,-20.5,3,3);c.fillStyle='#5fd0ff';c.fill();c.restore();ell(-1,-21.5,1,.8);c.fillStyle='#fff';c.fill()}
 else if(k==='thunder'){sword(18,'#fff36a','#ffffff','#2a4fa8',9,'#1a1a3a');c.strokeStyle='#3d6fd6';c.lineWidth=.9;c.beginPath();c.moveTo(0,-3);c.lineTo(-1,-7);c.lineTo(1,-9);c.lineTo(-1,-13);c.lineTo(.5,-16);c.stroke();
  if(Math.floor(T*6)%3===0){c.strokeStyle='#fff6a0';c.lineWidth=.8;c.beginPath();c.moveTo(2,-15);c.lineTo(5,-17);c.lineTo(3.5,-18);c.lineTo(6.5,-21);c.stroke()}}
 else if(k==='rainbow'){c.save();c.shadowColor='#ffb3f0';c.shadowBlur=8;const g=c.createLinearGradient(0,0,0,-22);['#ff5b6b','#ffb13b','#ffe14a','#5be07a','#5fb8ff','#a77bff'].forEach((col,i)=>g.addColorStop(i/5,col));sword(22,g,'#ffffff','#ffffff',11,'#7a5a9a');c.restore();sparkles(-20,T,'#ffffff',4)}
 else if(k==='earthaxe'){axe('#5a3a1a','#7bc35a','#e8ffd0');ell(4.5,-15,1.6,1.6);c.fillStyle='#a8743f';c.fill();ell(0,-19.5,2.2,1.6);c.fillStyle='#5fb043';c.fill()}
 else if(k==='rainbowstaff'){staff('#ffffff');c.save();c.shadowColor='#ffb3f0';c.shadowBlur=9;const g=c.createLinearGradient(-3,-24,3,-18);g.addColorStop(0,'#ff8ad8');g.addColorStop(.5,'#ffe14a');g.addColorStop(1,'#5fb8ff');ell(0,-21,3.6,3.6);c.fillStyle=g;c.fill();c.restore();c.beginPath();c.arc(0,-21,5.5,Math.PI*.9+T,Math.PI*1.6+T);c.lineWidth=.8;c.strokeStyle='#fff';c.stroke();sparkles(-26,T,'#ffffff',3)}
 else if(k==='stick'){c.fillStyle='#c99a62';rr(-1.2,-16,2.4,21,1.2);c.fill();c.lineWidth=.6;c.strokeStyle=OL;c.stroke()}
 else if(k==='mace'||k==='silvermace'){const col=k==='mace'?'#9aa3b5':'#e6f2ff';c.fillStyle='#5a3a1a';c.fillRect(-1,-12,2,16);ell(0,-15,4,4);c.fillStyle=col;c.fill();c.lineWidth=.8;c.strokeStyle=OL;c.stroke();for(let i=0;i<6;i++){const a=i/6*Math.PI*2;poly([[Math.cos(a)*3.5,-15+Math.sin(a)*3.5],[Math.cos(a+.25)*6,-15+Math.sin(a+.25)*6],[Math.cos(a+.5)*3.5,-15+Math.sin(a+.5)*3.5]]);c.fillStyle=col;c.fill()}if(k==='silvermace')sparkles(-20,T,'#dff4ff',2)}
 else if(k==='holy'){staff('#fff6dc');c.save();c.shadowColor='#fff6a0';c.shadowBlur=9;c.beginPath();c.arc(0,-21,4.2,0,Math.PI*2);c.lineWidth=1.6;c.strokeStyle='#ffcf3a';c.stroke();ell(0,-21,1.8,1.8);c.fillStyle='#bfeeff';c.fill();c.restore();sparkles(-27,T,'#fff6a0',3)}
 else if(k==='starstaff'){staff('#efe6c8');c.save();c.shadowColor='#ffe27a';c.shadowBlur=8;c.translate(0,-21.5);c.rotate(Math.sin(T*2)*.2);star(0,0,5);c.fillStyle='#ffe14a';c.fill();c.lineWidth=.8;c.strokeStyle=OL;c.stroke();c.restore();sparkles(-26,T,'#fff6a0',3)}
}

/* ---------- 人間キャラの え(あしもとが 0,0) ---------- */
function drawHelm(h,dir){
 if(!h)return;
 if(h===1){c.beginPath();c.ellipse(0,-28.5,10,6.5,0,Math.PI,0);c.closePath();c.fillStyle='#a8743f';c.fill();c.lineWidth=.9;c.strokeStyle=OL;c.stroke();
  ell(dir===1?4:0,-28.5,dir===1?8:11.5,2);c.fillStyle='#8c5a2b';c.fill();c.stroke();ell(-2,-33,1.4,1);c.fillStyle='#d9a86a';c.fill();return}
 const met=h===2?'#b8c0cc':'#ffd23f',dk=h===2?'#7d8596':'#d69a1a';
 if(h===3){c.save();c.shadowColor='#ffe27a';c.shadowBlur=6}
 c.beginPath();c.ellipse(0,-28,10.4,8,0,Math.PI,0);c.lineTo(10.4,-26);c.lineTo(-10.4,-26);c.closePath();c.fillStyle=met;c.fill();c.lineWidth=.9;c.strokeStyle=OL;c.stroke();
 if(h===3)c.restore();
 c.fillStyle=dk;c.fillRect(-10.4,-27.5,20.8,1.8);
 if(dir!==0){c.fillStyle=dk;c.fillRect(dir===1?5:-1,-27,2,4)}
 if(h===2){mirror(()=>{poly([[8,-31],[13,-38],[11,-30]]);c.fillStyle='#fff3dc';c.fill();c.lineWidth=.7;c.strokeStyle=OL;c.stroke()})}
 else{mirror(()=>{poly([[9,-30],[16,-36],[15,-32],[18,-31],[11,-28]]);c.fillStyle='#ffffff';c.fill();c.lineWidth=.7;c.strokeStyle=OL;c.stroke()});ell(0,-34,1.6,1.6);c.fillStyle='#5fb8ff';c.fill()}
}
function drawShield(s){
 if(!s)return;
 if(s===1){ell(0,0,5,5.6);c.fillStyle='#a8743f';c.fill();c.lineWidth=1;c.strokeStyle=OL;c.stroke();ell(0,0,3.4,4);c.lineWidth=.8;c.strokeStyle='#6b4420';c.stroke();ell(0,0,1.2,1.2);c.fillStyle='#d9d3e8';c.fill();return}
 const met=s===2?'#b8c0cc':'#ffe9a0',dk=s===2?'#4c7be2':'#ffcf3a';
 if(s===3){c.save();c.shadowColor='#ffe27a';c.shadowBlur=7}
 c.beginPath();c.moveTo(-5.5,-6);c.lineTo(5.5,-6);c.lineTo(5.5,0);c.quadraticCurveTo(5,5,0,8);c.quadraticCurveTo(-5,5,-5.5,0);c.closePath();c.fillStyle=met;c.fill();c.lineWidth=1;c.strokeStyle=OL;c.stroke();
 if(s===3)c.restore();
 c.fillStyle=dk;c.fillRect(-1,-5,2,11);c.fillRect(-4.5,-3,9,2);
 if(s===3){ell(0,-2,1.8,1.8);c.fillStyle='#ff5b8a';c.fill()}
}
// o={id,w,a,h,s,up}  dir:0うえ 1みぎ 2した 3ひだり  swing:-1 か 0〜1  cast:0/1
function drawPerson(o,opt={}){
 const dir=opt.dir??2;
 if(dir===3){c.save();c.scale(-1,1);drawPerson(o,{...opt,dir:1});c.restore();return}
 const C=CH[o.id],T=opt.T||0,step=opt.moving?Math.sin(T*16):0,wp=WPN[o.id][o.w]||WPN[o.id][0];
 const body=o.a?ARMORS[o.a].col:C.col,plus=plusOf(o);
 c.save();c.scale(C.sz,C.sz);
 ell(0,0,9,3);c.fillStyle='rgba(0,0,0,.22)';c.fill();
 const hand=dir===1?[4.5,-12]:dir===2?[8.5,-12]:[-8.5,-12];
 let ang=dir===0?-.35:.35;
 if(opt.swing>=0)ang=-1.5+opt.swing*3.1;else if(opt.cast)ang=-.1;
 const weapon=()=>{if(wp.k==='none')return;c.save();c.translate(hand[0],hand[1]);c.rotate(ang);if(o.id==='gou'&&opt.swing<0&&!opt.cast)c.rotate(.15);
  if(plus){c.shadowColor=['','rgba(255,255,255,.95)','#6fd0ff','#ffd23f'][plus];c.shadowBlur=3+plus*3}
  drawWpn(wp.k,T);c.restore();
  if(plus===3){c.save();c.translate(hand[0],hand[1]);c.rotate(ang);sparkles(-22,T*1.4,'#ffe27a',3);c.restore()}};
 const fist=()=>{ell(hand[0],hand[1],2.3,2.3);c.fillStyle=SKIN;c.fill();c.lineWidth=.7;c.strokeStyle=OL;c.stroke()};
 const shieldAt=(x,y)=>{if(!o.s)return;c.save();c.translate(x,y);drawShield(o.s);c.restore()};
 if(dir===0){weapon();fist()}
 if(dir===1)shieldAt(-6,-12);
 // あし
 const l1=step>0?step*2:0,l2=step<0?-step*2:0;
 c.fillStyle='#4a2f1d';
 if(ROBE(o.id)){c.fillRect(-4,-5-l1,3,5);c.fillRect(1,-5-l2,3,5)}
 else{rr(-5,-8-l1,4,8,1.5);c.fill();rr(1,-8-l2,4,8,1.5);c.fill()}
 // からだ
 if(ROBE(o.id)){poly([[-6,-18],[6,-18],[9,-3],[-9,-3]]);c.fillStyle=body;c.fill();c.lineWidth=1;c.strokeStyle=OL;c.stroke();
  if(o.id==='sora'&&!o.a){c.fillStyle='#3f8fd6';c.fillRect(-4,-18,2.4,14);c.fillRect(1.6,-18,2.4,14);c.fillStyle='#ffcf3a';c.fillRect(-4,-6,2.4,1.4);c.fillRect(1.6,-6,2.4,1.4)}}
 else{rr(-7,-18.5,14,12,4);c.fillStyle=body;c.fill();c.lineWidth=1;c.strokeStyle=OL;c.stroke()}
 // よろいの もよう
 if(o.a===0&&o.id!=='sora'){c.fillStyle=o.id==='hero'?'#d6455a':o.id==='gou'?'#5a3a1a':'#ffcf3a';c.fillRect(-7,-10,14,1.8)}
 if(o.a===1){c.fillStyle='#8c6a3a';c.fillRect(-7,-10,14,1.6);c.fillStyle='#b9ab8a';c.fillRect(-2,-18,4,2)}
 if(o.a===2){c.fillStyle='#5a3a1a';c.fillRect(-7,-10.2,14,2);c.fillStyle='#ffcf3a';c.fillRect(-1.2,-10.4,2.4,2.4);c.strokeStyle='#d9a86a';c.lineWidth=.6;c.beginPath();c.moveTo(-4,-17);c.lineTo(-4,-11);c.moveTo(4,-17);c.lineTo(4,-11);c.stroke()}
 if(o.a===3){mirror(()=>{ell(6.5,-16.5,3.6,3);c.fillStyle='#c7cfdc';c.fill();c.lineWidth=.8;c.strokeStyle=OL;c.stroke()});c.strokeStyle='#6d7488';c.lineWidth=.8;c.beginPath();c.moveTo(-4,-13);c.quadraticCurveTo(0,-11,4,-13);c.stroke()}
 if(o.a===4){c.save();c.shadowColor='#ffe27a';c.shadowBlur=5;rr(-5.5,-17,11,9,3);c.lineWidth=1.3;c.strokeStyle='#ffcf3a';c.stroke();c.restore();mirror(()=>{ell(6.5,-16.5,3.4,2.8);c.fillStyle='#ffcf3a';c.fill();c.lineWidth=.7;c.strokeStyle=OL;c.stroke()});ell(0,-13,1.6,1.6);c.fillStyle='#ff5b8a';c.fill()}
 // あたま
 ell(0,-25,9,8);c.fillStyle=SKIN;c.fill();c.lineWidth=1;c.strokeStyle=OL;c.stroke();
 const helm=o.h&&o.id!=='lili';
 if(o.id==='hero'){
  c.fillStyle='#7a3f1c';
  if(dir===0){ell(0,-26,9.6,8);c.fill()}
  else{c.beginPath();c.ellipse(0,-28,9.6,6,0,Math.PI,0);c.fill();if(!helm){poly([[-8,-29],[-11,-34],[-4,-32]]);c.fill();poly([[-2,-33],[1,-37],[3,-33]]);c.fill();poly([[5,-32],[10,-34],[8,-28]]);c.fill()}}
  if(!helm){c.fillStyle='#d6455a';c.fillRect(-9,-28,18,2)}
 }else if(o.id==='gou'){
  c.fillStyle='#e0702e';
  if(dir===0){ell(0,-26,9.6,8);c.fill()}
  else{c.beginPath();c.ellipse(0,-28,9.6,5.5,0,Math.PI,0);c.fill();if(!helm)for(let i=-2;i<=2;i++){poly([[i*3.6-2.4,-31],[i*4.2,-38+Math.abs(i)],[i*3.6+2.4,-31]]);c.fill()}
   c.fillStyle='#a8461e';c.fillRect(dir===1?1:-6,-24.5-4,dir===1?6:4,1.6);if(dir!==1)c.fillRect(2,-28.5,4,1.6)}
 }else if(o.id==='sora'){
  c.fillStyle='#3a2a1a';
  if(dir===0){ell(0,-25,9.6,8.5);c.fill()}else{c.beginPath();c.ellipse(0,-27,9.6,5.5,0,Math.PI,0);c.fill();ell(dir===1?-7:-8.5,-24,2.4,4);c.fill();if(dir===2){ell(8.5,-24,2.4,4);c.fill()}}
  if(!helm){c.beginPath();c.moveTo(-7.5,-30);c.quadraticCurveTo(-7,-38,0,-40);c.quadraticCurveTo(7,-38,7.5,-30);c.closePath();c.fillStyle='#3f8fd6';c.fill();c.lineWidth=.8;c.strokeStyle=OL;c.stroke();c.fillStyle='#ffcf3a';c.fillRect(-7.5,-31.5,15,2);ell(0,-35,1.6,1.6);c.fill()}
 }else{
  c.fillStyle='#f6d36b';
  if(dir===0){ell(0,-23,9.6,9);c.fill()}else{ell(-8,-21,3.2,6.5);c.fill();if(dir===2){ell(8,-21,3.2,6.5);c.fill()}c.beginPath();c.ellipse(0,-27,9.4,5,0,Math.PI,0);c.fill()}
  ell(0,-30.5,13,3.4);c.fillStyle='#5a3399';c.fill();c.lineWidth=.8;c.strokeStyle=OL;c.stroke();
  c.beginPath();c.moveTo(-7,-31);c.lineTo(7,-31);c.quadraticCurveTo(4,-38,2,-42);c.quadraticCurveTo(6,-45,9,-44);c.quadraticCurveTo(2,-48,-1,-44);c.closePath();c.fillStyle='#6a3fb0';c.fill();c.stroke();
  c.fillStyle='#ffcf3a';c.fillRect(-6.5,-33.5,13,2);
 }
 if(helm)drawHelm(o.h,dir);
 if(dir===2){c.fillStyle=OL;rr(-4.6,-25.5,2.2,3.4,1);c.fill();rr(2.4,-25.5,2.2,3.4,1);c.fill();ell(-5.5,-21.5,2,1.2);c.fillStyle='rgba(255,110,140,.5)';c.fill();ell(5.5,-21.5,2,1.2);c.fill()}
 else if(dir===1){c.fillStyle=OL;rr(3.4,-25.5,2.2,3.4,1);c.fill();ell(4.5,-21.5,2,1.2);c.fillStyle='rgba(255,110,140,.5)';c.fill()}
 if(dir===2)shieldAt(-8.5,-11);
 if(dir===0)shieldAt(0,-13);
 if(dir!==0){weapon();fist()}
 if(opt.cast){sparkles(hand[1]-20,T*2,'#fff6a0',3)}
 c.restore();
}
/* ---------- モンスター ---------- */
const MON={
 poteri(t){
  mirror(()=>{ell(22,52,15,8);fs('#5aa63a')});
  ell(0,10,52,46);fs('#a3e374');shine(-22,-14,14,8);
  c.beginPath();c.moveTo(0,-34);c.quadraticCurveTo(3,-48,0,-56);c.lineWidth=9;c.strokeStyle=OL;c.stroke();c.lineWidth=4;c.strokeStyle='#3f8a2a';c.stroke();
  const sw=Math.sin(t*3)*.12;
  c.save();c.translate(0,-56);c.rotate(sw);
  mirror(()=>{c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(14,-26,34,-12);c.quadraticCurveTo(18,4,0,0);fs('#5fc44a',3.5)});
  c.restore();
  eye(-17,4,9);eye(17,4,9);cheek(-33,18,7);cheek(33,18,7);smile(0,14,8);
 },
 chupi(t){
  const f=Math.sin(t*10)*.25;
  c.save();c.translate(-44,12);c.rotate(.5+f);ell(0,0,13,22);fs('#68b9ef');c.restore();
  c.save();c.translate(44,12);c.rotate(-.5-f);ell(0,0,13,22);fs('#68b9ef');c.restore();
  mirror(()=>{c.beginPath();c.moveTo(12,50);c.lineTo(12,60);c.moveTo(12,60);c.lineTo(4,64);c.moveTo(12,60);c.lineTo(20,64);c.lineWidth=4;c.strokeStyle='#ff9d2e';c.lineCap='round';c.stroke()});
  ell(0,6,48,48);fs('#94d6ff');
  ell(0,22,30,25);c.fillStyle='#effaff';c.fill();
  shine(-22,-18,12,7);
  c.beginPath();c.moveTo(-4,-40);c.quadraticCurveTo(-10,-62,4,-60);c.quadraticCurveTo(-2,-52,6,-42);fs('#94d6ff',3.5);
  eye(-17,-6,9);eye(17,-6,9);cheek(-31,10,6);cheek(31,10,6);
  poly([[-9,6],[9,6],[0,18]]);fs('#ffb13b',3);
 },
 moku(t){
  const Q=[[-32,4,25],[32,4,25],[0,-22,30],[-18,26,23],[18,26,23],[-22,-14,20],[22,-14,20],[0,8,34]];
  Q.forEach(([x,y,r])=>{ell(x,y,r,r);c.lineWidth=9;c.strokeStyle=OL;c.stroke()});
  Q.forEach(([x,y,r])=>{ell(x,y,r,r);c.fillStyle='#f6f2ff';c.fill()});
  shine(-28,-14,10,6);
  mirror(()=>{c.beginPath();c.arc(26,-30,9,Math.PI*.9,Math.PI*2.3);c.lineWidth=5;c.strokeStyle='#c9a85c';c.lineCap='round';c.stroke()});
  ell(0,10,24,20);fs('#b9a6ea',3.5);
  eye(-9,7,5.5);eye(9,7,5.5);cheek(-15,17,4);cheek(15,17,4);
  mirror(()=>{ell(14,50,8,6);fs('#b9a6ea',3)});
 },
 homu(t){
  const s=Math.sin(t*4)*4;
  c.beginPath();c.moveTo(20,36);c.quadraticCurveTo(66,40,56,-4+s);c.quadraticCurveTo(50,20,22,22);fs('#ffa04a');
  const fl=1+Math.sin(t*12)*.08;
  c.save();c.translate(56,-8+s);c.scale(fl,fl);
  c.beginPath();c.moveTo(-12,6);c.quadraticCurveTo(-14,-14,0,-30);c.quadraticCurveTo(4,-16,12,-20);c.quadraticCurveTo(18,0,8,10);c.quadraticCurveTo(0,14,-12,6);fs('#ff5b36',3.5);
  c.beginPath();c.moveTo(-5,5);c.quadraticCurveTo(-6,-8,1,-16);c.quadraticCurveTo(8,-4,5,6);c.closePath();c.fillStyle='#ffe14a';c.fill();
  c.restore();
  mirror(()=>{ell(16,54,9,7);fs('#ffa04a',3.5)});
  ell(0,32,30,24);fs('#ffa04a');ell(0,38,16,14);c.fillStyle='#fff1d6';c.fill();
  mirror(()=>{poly([[36,-20],[30,-62],[8,-38]]);fs('#ffa04a');poly([[30,-26],[27,-50],[15,-38]]);c.fillStyle='#fff1d6';c.fill()});
  ell(0,-10,40,33);fs('#ffa04a');shine(-20,-28,11,6);
  ell(0,6,19,12);c.fillStyle='#fff1d6';c.fill();
  ell(0,-1,4.5,3.5);c.fillStyle=OL;c.fill();
  eye(-16,-14,8);eye(16,-14,8);cheek(-30,0,6);cheek(30,0,6);smile(0,4,5);
 },
 kurage(t){
  for(let i=-3;i<=3;i++){
   const x0=i*12;c.beginPath();c.moveTo(x0,20);
   for(let k=1;k<=4;k++){c.lineTo(x0+Math.sin(t*4+i+k)*5,20+k*11)}
   c.lineCap='round';c.lineJoin='round';c.lineWidth=12;c.strokeStyle=OL;c.stroke();c.lineWidth=6;c.strokeStyle='#f7a6d6';c.stroke();
  }
  c.beginPath();c.moveTo(-52,22);c.bezierCurveTo(-56,-58,56,-58,52,22);c.quadraticCurveTo(0,36,-52,22);fs('#ffc8ea');
  [[-30,-18,6],[28,-24,5],[6,-36,4]].forEach(([x,y,r])=>{ell(x,y,r,r);c.fillStyle='#ff9fd2';c.fill()});
  shine(-24,-26,12,7);
  eye(-16,0,8);eye(16,0,8);cheek(-30,12,6);cheek(30,12,6);smile(0,9,6);
 },
 iwa(t){
  mirror(()=>{ell(58,20,13,11);fs('#8f8aa3')});
  poly([[-50,44],[-58,4],[-36,-36],[0,-50],[38,-40],[58,-2],[50,44]]);fs('#aaa6bd');
  poly([[-36,-36],[0,-50],[38,-40],[14,-28],[-14,-30]]);c.fillStyle='#c4c0d4';c.fill();
  c.beginPath();c.moveTo(-40,30);c.lineTo(-28,20);c.lineTo(-30,8);c.moveTo(34,34);c.lineTo(26,22);c.lineWidth=3;c.strokeStyle='#6d6884';c.stroke();
  c.beginPath();c.moveTo(-12,-46);c.quadraticCurveTo(0,-62,16,-46);c.closePath();fs('#7bc35a',3);
  eye(-17,0,8);eye(17,0,8);
  mirror(()=>{c.beginPath();c.moveTo(8,-14);c.lineTo(26,-10);c.lineWidth=4;c.strokeStyle=OL;c.lineCap='round';c.stroke()});
  c.beginPath();c.moveTo(-6,20);c.lineTo(6,20);c.lineWidth=4;c.stroke();
 },
 munya(t){
  const f=Math.sin(t*8)*.2;
  mirror(()=>{c.save();c.translate(30,0);c.rotate(-f);c.beginPath();c.moveTo(0,-6);c.lineTo(50,-34);c.lineTo(46,0);c.lineTo(36,-4);c.lineTo(32,18);c.lineTo(20,10);c.lineTo(0,18);c.closePath();fs('#5a3e8f');c.restore()});
  mirror(()=>{poly([[34,-14],[30,-56],[6,-34]]);fs('#8a64c8');poly([[28,-22],[26,-46],[14,-34]]);c.fillStyle='#ffb3d9';c.fill()});
  ell(0,8,42,40);fs('#8a64c8');shine(-20,-12,11,6);
  ell(0,28,22,16);c.fillStyle='#c7b0ef';c.fill();
  c.beginPath();c.arc(0,-20,9,Math.PI*.15,Math.PI*1.85);c.arc(4,-20,7,Math.PI*1.75,Math.PI*.25,true);c.closePath();c.fillStyle='#ffe27a';c.fill();
  eye(-16,2,9,'#2b2340');eye(16,2,9,'#2b2340');
  mirror(()=>{poly([[5,17],[10,17],[7.5,24]]);c.fillStyle='#fff';c.fill()});
  cheek(-30,16,6);cheek(30,16,6);
 },
 kujira(t){
  c.save();c.translate(52,-4);c.rotate(Math.sin(t*3)*.15);
  c.beginPath();c.moveTo(-6,10);c.quadraticCurveTo(12,0,14,-24);c.quadraticCurveTo(22,-10,34,-26);c.quadraticCurveTo(30,6,4,22);c.closePath();fs('#4f9be6');c.restore();
  ell(-4,12,62,40);fs('#5fadf2');
  c.save();ell(-4,12,62,40);c.clip();ell(-8,46,52,24);c.fillStyle='#e8f6ff';c.fill();
  for(let i=0;i<4;i++){c.beginPath();c.moveTo(-40+i*14,30);c.lineTo(-36+i*14,44);c.lineWidth=2;c.strokeStyle='#b9dcf6';c.stroke()}c.restore();
  ell(-4,12,62,40);c.lineWidth=4;c.strokeStyle=OL;c.stroke();
  shine(-26,-12,14,7);
  ell(-14,40,13,7,.5);fs('#4f9be6',3.5);
  eye(-38,6,9);cheek(-46,20,6);smile(-48,16,7);
  const s=(t*2)%1;
  [[-10,-34],[-18,-42],[-2,-44]].forEach(([x,y])=>{ell(x,y-s*8,5,6);fs('#bfe6ff',2.5)});
 },
 moriguma(t){
  mirror(()=>{ell(36,-46,15,15);fs('#9a6a3e');ell(36,-46,8,8);c.fillStyle='#ecc196';c.fill()});
  mirror(()=>{c.save();c.translate(54,22);c.rotate(-.3+Math.sin(t*3)*.08);ell(0,0,15,22);fs('#8a5c32');c.restore()});
  mirror(()=>{ell(26,60,17,10);fs('#8a5c32')});
  ell(0,10,56,54);fs('#a8743f');shine(-26,-24,14,8);
  ell(0,30,34,28);c.fillStyle='#ecc89e';c.fill();
  c.beginPath();c.moveTo(0,18);c.quadraticCurveTo(-14,30,0,46);c.quadraticCurveTo(14,30,0,18);fs('#6fbf4a',3);
  ell(0,-2,19,13);c.fillStyle='#f4dcbc';c.fill();
  ell(0,-8,7,5);c.fillStyle=OL;c.fill();
  smile(0,-2,6);
  eye(-19,-18,8);eye(19,-18,8);
  mirror(()=>{c.beginPath();c.moveTo(10,-32);c.lineTo(28,-28);c.lineWidth=4;c.strokeStyle=OL;c.lineCap='round';c.stroke()});
  cheek(-34,-4,6);cheek(34,-4,6);
  ell(-20,-56,5,9);fs('#fff2e0',3);
  c.beginPath();c.ellipse(-20,-62,15,10,0,Math.PI,0);c.closePath();fs('#e2574c',3.5);
  [[-26,-66],[-14,-64]].forEach(([x,y])=>{ell(x,y,2.5,2.5);c.fillStyle='#fff';c.fill()});
 },
 raigaru(t){
  const fl=Math.floor(t*8)%2;
  poly([[24,30],[60,14],[48,8],[74,-22],[50,-16],[58,-42],[34,-4],[46,-2],[20,20]]);fs('#fff36a');
  mirror(()=>{ell(22,58,14,9);fs('#f5b800')});
  ell(0,26,40,34);fs('#ffcf2a');
  ell(0,34,22,22);c.fillStyle='#fff8e0';c.fill();
  mirror(()=>{c.beginPath();c.moveTo(38,16);c.lineTo(28,20);c.moveTo(39,30);c.lineTo(28,32);c.lineWidth=4;c.strokeStyle=OL;c.lineCap='round';c.stroke()});
  mirror(()=>{poly([[42,-36],[36,-74],[12,-54]]);fs('#ffcf2a');poly([[36,-44],[33,-64],[20,-52]]);c.fillStyle='#ffb3c8';c.fill()});
  ell(0,-22,48,38);fs('#ffcf2a');shine(-24,-42,12,7);
  c.beginPath();c.moveTo(-8,-58);c.lineTo(-4,-46);c.moveTo(0,-60);c.lineTo(0,-46);c.moveTo(8,-58);c.lineTo(4,-46);c.lineWidth=4;c.strokeStyle=OL;c.lineCap='round';c.stroke();
  mirror(()=>{c.beginPath();c.moveTo(34,-16);c.lineTo(48,-20);c.moveTo(34,-6);c.lineTo(48,-4);c.lineWidth=4;c.stroke()});
  ell(0,-6,19,12);c.fillStyle='#fff8e0';c.fill();
  poly([[-5,-12],[5,-12],[0,-6]]);c.fillStyle=OL;c.fill();
  mirror(()=>{poly([[5,0],[10,0],[7.5,7]]);c.fillStyle='#fff';c.fill()});
  eye(-19,-26,9,'#2a4fa8');eye(19,-26,9,'#2a4fa8');
  mirror(()=>{c.beginPath();c.moveTo(8,-40);c.lineTo(30,-36);c.lineWidth=4.5;c.strokeStyle=OL;c.lineCap='round';c.stroke()});
  if(fl){c.strokeStyle='#fff36a';c.lineWidth=3;[[-66,-30],[64,-60],[-58,40]].forEach(([x,y])=>{c.beginPath();c.moveTo(x,y);c.lineTo(x+8,y+8);c.lineTo(x+2,y+10);c.lineTo(x+10,y+20);c.stroke()})}
 },
 koumori(t){
  const f=Math.sin(t*14)*.35;
  mirror(()=>{c.save();c.translate(24,-4);c.rotate(-f);c.beginPath();c.moveTo(0,-10);c.quadraticCurveTo(30,-40,58,-18);c.quadraticCurveTo(50,-10,52,0);c.quadraticCurveTo(42,-6,38,6);c.quadraticCurveTo(28,0,24,12);c.quadraticCurveTo(12,4,0,10);c.closePath();fs('#4a3a7a');c.restore()});
  mirror(()=>{poly([[14,-24],[26,-58],[30,-20]]);fs('#6b5aa8');poly([[18,-28],[25,-48],[26,-26]]);c.fillStyle='#ffb3d9';c.fill()});
  ell(0,4,34,32);fs('#6b5aa8');shine(-14,-12,9,5);
  ell(0,16,20,14);c.fillStyle='#b9a6ea';c.fill();
  eye(-12,0,7,'#c8173d');eye(12,0,7,'#c8173d');
  mirror(()=>{poly([[3,14],[8,14],[5.5,21]]);c.fillStyle='#fff';c.fill()});
  smile(0,10,7);
 },
 dora(t){
  const s=Math.sin(t*3)*4;
  c.beginPath();c.moveTo(30,40);c.quadraticCurveTo(80,50,74,10+s);c.quadraticCurveTo(64,30,34,24);fs('#2fa89a');
  poly([[74,10+s],[88,0+s],[80,18+s]]);fs('#7fe0d0',3);
  mirror(()=>{c.save();c.translate(38,8);c.rotate(-.3+Math.sin(t*4)*.15);c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(26,-34,48,-26);c.quadraticCurveTo(36,-14,40,0);c.quadraticCurveTo(24,-6,0,12);c.closePath();fs('#7fe0d0');c.restore()});
  mirror(()=>{ell(22,62,14,9);fs('#2fa89a')});
  ell(0,32,44,34);fs('#3fc0b0');ell(0,40,26,24);c.fillStyle='#e8fff4';c.fill();
  for(let i=0;i<3;i++){c.beginPath();c.moveTo(-16,28+i*10);c.quadraticCurveTo(0,32+i*10,16,28+i*10);c.lineWidth=2;c.strokeStyle='#b9ead8';c.stroke()}
  mirror(()=>{poly([[16,-46],[22,-74],[30,-42]]);fs('#ffe9a8',3.5)});
  mirror(()=>{poly([[34,-30],[52,-38],[40,-18]]);fs('#7fe0d0',3.5)});
  ell(0,-22,40,32);fs('#3fc0b0');shine(-20,-38,11,6);
  ell(0,-6,22,14);c.fillStyle='#bff2e6';c.fill();
  mirror(()=>{ell(7,-10,2.5,2);c.fillStyle=OL;c.fill()});
  eye(-17,-26,8.5);eye(17,-26,8.5);cheek(-30,-12,6);cheek(30,-12,6);smile(0,-2,6);
 },
 boss(t){
  const f=Math.sin(t*2)*.08;
  mirror(()=>{c.save();c.translate(36,-10);c.rotate(-f);c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(40,-70,90,-56);c.quadraticCurveTo(78,-36,86,-20);c.quadraticCurveTo(66,-24,64,-2);c.quadraticCurveTo(44,-10,38,14);c.quadraticCurveTo(20,4,0,20);c.closePath();fs('#3a2560');c.restore()});
  mirror(()=>{ell(26,62,16,10);fs('#5a359c')});
  ell(0,24,58,50);fs('#6a3fb0');
  ell(0,36,34,34);c.fillStyle='#e3c8ff';c.fill();
  for(let i=0;i<3;i++){c.beginPath();c.moveTo(-22,22+i*14);c.quadraticCurveTo(0,28+i*14,22,22+i*14);c.lineWidth=2.5;c.strokeStyle='#bf9fe6';c.stroke()}
  mirror(()=>{ell(54,22,12,14);fs('#6a3fb0')});
  mirror(()=>{c.beginPath();c.moveTo(22,-62);c.quadraticCurveTo(46,-80,40,-104);c.quadraticCurveTo(56,-84,34,-54);c.closePath();fs('#ffe9a8')});
  ell(0,-40,46,36);fs('#6a3fb0');shine(-22,-58,12,6);
  poly([[-20,-74],[-22,-92],[-10,-82],[0,-96],[10,-82],[22,-92],[20,-74]]);fs('#ffcf3a',3.5);
  ell(0,-84,3.5,3.5);c.fillStyle='#ff3b6b';c.fill();
  ell(0,-24,24,14);c.fillStyle='#8d63d1';c.fill();
  eye(-18,-44,10,'#c8173d');eye(18,-44,10,'#c8173d');
  mirror(()=>{c.beginPath();c.moveTo(6,-60);c.lineTo(28,-54);c.lineWidth=4.5;c.strokeStyle=OL;c.lineCap='round';c.stroke()});
  c.beginPath();c.moveTo(-14,-22);c.quadraticCurveTo(0,-12,14,-22);c.lineWidth=3.5;c.stroke();
  mirror(()=>{poly([[6,-19],[12,-19],[9,-11]]);c.fillStyle='#fff';c.fill()});
 }
};

function drawMon(id,t){MON[artOf(id)](t);const cy=EN[id].crown;if(cy){poly([[-18,cy+12],[-20,cy-6],[-9,cy+2],[0,cy-10],[9,cy+2],[20,cy-6],[18,cy+12]]);fs('#ffcf3a',3);ell(0,cy+3,3,3);c.fillStyle='#ff3b6b';c.fill()}}

/* ---------- フィールド描画 ---------- */
function hash(x,y){let h=x*374761393+y*668265263;h=(h^(h>>13))*1274126177;return ((h^(h>>16))>>>0)/4294967295}
function drawGrass(px,py,x,y){c.fillStyle='#78c955';c.fillRect(px,py,TS,TS);
 if(hash(x,y)>.45){c.fillStyle='#5fb043';const a=hash(y,x)*20+4,b=hash(x+7,y)*20+6;c.fillRect(px+a,py+b,2,5);c.fillRect(px+a+4,py+b+1,2,4)}}
function drawChest(px,py,open){c.fillStyle='#8c5a2b';rr(px+6,py+12,20,15,3);c.fill();c.lineWidth=1.5;c.strokeStyle=OL;c.stroke();
 if(open){c.fillStyle='#5a3a1a';rr(px+6,py+5,20,8,3);c.fill();c.stroke();c.fillStyle='#2b1a0a';c.fillRect(px+8,py+13,16,3)}
 else{c.fillStyle='#a8743f';rr(px+6,py+8,20,8,4);c.fill();c.stroke();c.fillStyle='#ffcf3a';c.fillRect(px+14,py+13,4,6);c.fillRect(px+6,py+15,20,2)}}
function drawTile(t,x,y,px,py,T){
 if(P.area==='cave'){
  if(t==='#'){c.fillStyle='#3a2e28';c.fillRect(px,py,TS,TS);c.fillStyle='#4f4038';c.fillRect(px+2,py+2,13,12);c.fillRect(px+17,py+16,13,13);c.fillStyle='#2a201c';c.fillRect(px,py+TS-3,TS,3);return}
  c.fillStyle='#6e5d50';c.fillRect(px,py,TS,TS);if(hash(x,y)>.6){c.fillStyle='#5e4f44';ell(px+10+hash(y,x)*12,py+12+hash(x,y)*10,3,2);c.fill()}
  if(t==='E'){c.fillStyle='#c99a62';c.fillRect(px+9,py+2,3,28);c.fillRect(px+20,py+2,3,28);for(let i=0;i<4;i++)c.fillRect(px+9,py+5+i*7,14,2);const g=c.createRadialGradient(px+16,py+4,2,px+16,py+4,20);g.addColorStop(0,'rgba(255,250,210,.7)');g.addColorStop(1,'rgba(255,250,210,0)');c.fillStyle=g;c.fillRect(px-4,py-4,40,30)}
  if(t==='c'){const q=chestAt(x,y);drawChest(px,py,q&&P.chest[q.k])}
  return}
 if(t==='~'||t==='='){c.fillStyle='#3f95e0';c.fillRect(px,py,TS,TS);
  c.strokeStyle='rgba(255,255,255,.55)';c.lineWidth=2;const o=Math.sin(T*2+x+y)*3;c.beginPath();c.moveTo(px+5+o,py+10);c.quadraticCurveTo(px+9+o,py+7,px+13+o,py+10);c.moveTo(px+17-o,py+22);c.quadraticCurveTo(px+21-o,py+19,px+25-o,py+22);c.stroke();
  if(t==='='){c.fillStyle='#b5793e';c.fillRect(px,py+3,TS,TS-6);c.fillStyle='#8c5a2b';for(let i=0;i<4;i++)c.fillRect(px+i*8+7,py+3,2,TS-6);c.fillStyle='#6b4420';c.fillRect(px,py+3,TS,3);c.fillRect(px,py+TS-6,TS,3)}
  return}
 drawGrass(px,py,x,y);
 if(t==='f'){c.fillStyle='#6b4a2a';c.fillRect(px+14,py+20,4,9);ell(px+16,py+15,12,12);c.fillStyle='#2f8a3a';c.fill();ell(px+12,py+11,5,4);c.fillStyle='#4fae4f';c.fill()}
 else if(t==='^'){poly([[px+2,py+30],[px+16,py+3],[px+30,py+30]]);c.fillStyle='#9a7c5c';c.fill();poly([[px+16,py+3],[px+30,py+30],[px+20,py+30]]);c.fillStyle='#7b5f44';c.fill();poly([[px+11,py+13],[px+16,py+3],[px+21,py+13],[px+16,py+11]]);c.fillStyle='#fff';c.fill()}
 else if(t==='T'){[[3,12,'#e2574c'],[17,6,'#4c7be2']].forEach(([ox,oy,col])=>{c.fillStyle='#fff3dc';c.fillRect(px+ox,py+oy+7,12,10);poly([[px+ox-2,py+oy+8],[px+ox+6,py+oy],[px+ox+14,py+oy+8]]);c.fillStyle=col;c.fill();c.fillStyle='#6b4420';c.fillRect(px+ox+4,py+oy+11,4,6)})}
 else if(t==='V'){ell(px+16,py+24,9,4);c.fillStyle='#3f95e0';c.fill();c.strokeStyle='#cfd6e6';c.lineWidth=2;c.stroke();
  [[2,4,'#4cb0c8'],[18,2,'#5fc4a0']].forEach(([ox,oy,col])=>{c.fillStyle='#fff8ec';c.fillRect(px+ox,py+oy+7,11,9);poly([[px+ox-2,py+oy+8],[px+ox+5.5,py+oy+1],[px+ox+13,py+oy+8]]);c.fillStyle=col;c.fill()})}
 else if(t==='D'){poly([[px+2,py+30],[px+16,py+4],[px+30,py+30]]);c.fillStyle='#9a7c5c';c.fill();ell(px+16,py+24,8,7);c.fillStyle='#1a1410';c.fill()}
 else if(t==='c'){const q=chestAt(x,y);drawChest(px,py,q&&P.chest[q.k])}
 else if(t==='W'){[[2,8,'#e8a33a'],[17,4,'#5fc4a0']].forEach(([ox,oy,col])=>{c.fillStyle='#f6e2b8';c.fillRect(px+ox,py+oy+8,12,10);poly([[px+ox-3,py+oy+9],[px+ox+6,py+oy],[px+ox+15,py+oy+9]]);c.fillStyle=col;c.fill()});c.fillStyle='#6b4420';c.fillRect(px+26,py+10,2,18);ell(px+27,py+9,6,3);c.fillStyle='#3f9a4a';c.fill()}
 else if(t==='S'){c.fillStyle='#b5793e';c.fillRect(px+4,py+8,24,24);c.fillStyle='#8c5a2b';for(let i=0;i<3;i++)c.fillRect(px+4,py+12+i*7,24,2);c.fillStyle='#fff';poly([[px+16,py-2],[px+16,py+10],[px+26,py+9]]);c.fill();c.fillStyle='#6b4420';c.fillRect(px+15,py-2,2,12)}
 else if(t==='C'){const dark=!P.boss;c.fillStyle=dark?'#5b5470':'#d9d3e8';c.fillRect(px+4,py+10,24,20);c.fillRect(px+2,py+4,7,26);c.fillRect(px+23,py+4,7,26);c.fillStyle=dark?'#2b2340':'#7b6f99';c.fillRect(px+13,py+20,6,10);
  poly([[px+16,py-6],[px+16,py+4],[px+24,py-1]]);c.fillStyle=dark?'#9b3fd0':'#ffcf3a';c.fill()}
}
let mv=null;
function drawField(T){
 let cx=P.x,cy=P.y;
 if(mv){const k=mv.t;cx=mv.fx+(mv.tx-mv.fx)*k;cy=mv.fy+(mv.ty-mv.fy)*k}
 const ox=VW/2-TS/2-cx*TS, oy=VW/2-TS/2-cy*TS;
 const x0=Math.floor(cx)-6,y0=Math.floor(cy)-6;
 for(let y=y0;y<=y0+12;y++)for(let x=x0;x<=x0+12;x++)drawTile(tile(x,y),x,y,Math.round(ox+x*TS),Math.round(oy+y*TS),T);
 if(P.area==='cave'&&!has('sora')){c.save();c.translate(ox+18*TS+16,oy+11*TS+28);drawPerson({id:'sora',w:0,a:0,h:0,s:0,up:{}},{dir:3,T});c.restore()}
 for(const g of GUARDS){if(P.mb[g.id]||g.area!==P.area)continue;const sx=ox+g.x*TS+16,sy=oy+g.y*TS+16;
  c.save();c.translate(sx,sy);ell(0,13,13,4);c.fillStyle='rgba(0,0,0,.25)';c.fill();
  c.translate(0,-2+Math.sin(T*3)*1.5);c.scale(.26,.26);drawMon(g.id,T);c.restore();
  if(Math.floor(T*2)%2){c.fillStyle='#fff';c.strokeStyle=OL;c.lineWidth=3;c.font='900 14px sans-serif';c.textAlign='center';c.strokeText('!',sx+14,sy-12);c.fillText('!',sx+14,sy-12)}}
 const fl=followers();
 for(let i=fl.length-1;i>=0;i--){
  let a=trail[i]||P,px=a.x,py=a.y;
  if(mv){const b=i===0?mv.from:trail[i-1];px=a.x+(b.x-a.x)*mv.t;py=a.y+(b.y-a.y)*mv.t}
  const nxt=i===0?{x:P.x,y:P.y}:trail[i-1];const dx=nxt.x-a.x,dy=nxt.y-a.y;
  const d=dx>0?1:dx<0?3:dy<0?0:2;
  const f=fl[i],sx=ox+px*TS+16,sy=oy+py*TS+28;
  c.save();c.translate(sx,sy);
  if(f.hp<=0)c.globalAlpha=.45;
  if(CH[f.id])drawPerson(f,{dir:(dx||dy)?d:P.dir,T,moving:!!mv});
  else{ell(0,0,9,3);c.fillStyle='rgba(0,0,0,.2)';c.fill();c.translate(0,-11-Math.abs(Math.sin(T*(mv?16:4)+i))*2);c.scale(.2,.2);drawMon(f.id,T+i)}
  c.restore();
 }
 c.save();c.translate(VW/2,VW/2+12);drawPerson(H(),{dir:P.dir,T,moving:!!mv});c.restore();
 if(P.area==='cave'){const g=c.createRadialGradient(VW/2,VW/2,60,VW/2,VW/2,190);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.92)');c.fillStyle=g;c.fillRect(0,0,VW,VW)}
}

/* ---------- まちの 絵 ---------- */
function drawTown(T){
 const v=curTown!=='T';
 let g=c.createLinearGradient(0,0,0,VW);g.addColorStop(0,v?'#7fd3e6':'#8fd0ff');g.addColorStop(.55,'#e8fbff');c.fillStyle=g;c.fillRect(0,0,VW,VW);
 c.fillStyle=v?'#bfe3a0':'#9edb7a';c.fillRect(0,150,VW,210);
 c.fillStyle='#e9d9b4';poly([[140,360],[212,360],[196,150],[156,150]]);c.fill();
 [[30,70,v?'#4cb0c8':'#e2574c'],[110,56,v?'#5fc4a0':'#4c7be2'],[240,64,v?'#4cb0c8':'#f0a33a'],[300,80,v?'#5fc4a0':'#e2574c']].forEach(([x,y,col],i)=>{
  c.fillStyle='#fff6e6';rr(x-26,y+28,52,52,4);c.fill();c.lineWidth=2;c.strokeStyle=OL;c.stroke();
  poly([[x-34,y+32],[x,y],[x+34,y+32]]);c.fillStyle=col;c.fill();c.stroke();
  c.fillStyle='#6b4420';rr(x-7,y+56,14,24,3);c.fill();c.fillStyle='#ffe27a';c.fillRect(x+12,y+42,9,9);c.fillRect(x-21,y+42,9,9)});
 if(v){ell(176,186,30,10);c.fillStyle='#3f95e0';c.fill();c.lineWidth=3;c.strokeStyle='#cfd6e6';c.stroke();c.fillStyle='#bfeeff';c.fillRect(174,166+Math.sin(T*6)*2,4,16)}
 const ms=members();ms.forEach((m,i)=>{const x=VW/2+(i-(ms.length-1)/2)*44,y=226;c.save();c.translate(x,y);
  if(m.human){c.scale(1.5,1.5);drawPerson(m.o,{dir:2,T})}else{ell(0,0,12,4);c.fillStyle='rgba(0,0,0,.2)';c.fill();c.translate(0,-16+Math.sin(T*3+i)*2);c.scale(.26,.26);drawMon(m.o.id,T+i)}c.restore()});
}
// そうびの おためし(上に おおきく うつす)
let preview=null;
function drawPreview(T){
 if(!preview)return;
 c.save();
 rr(VW/2-86,6,172,110,14);c.fillStyle='rgba(16,12,36,.9)';c.fill();c.lineWidth=3;c.strokeStyle='#fff';c.stroke();
 const g=c.createRadialGradient(VW/2,70,4,VW/2,70,70);g.addColorStop(0,'rgba(255,240,180,.35)');g.addColorStop(1,'rgba(255,240,180,0)');c.fillStyle=g;c.fillRect(VW/2-84,8,168,106);
 c.translate(VW/2-6,104);c.scale(2.3,2.3);drawPerson(preview,{dir:2,T});
 c.restore();
}

/* ---------- バトル描画 ---------- */
let B=null;
const EX=238;
function memPos(i){return[[130,152],[76,166],[134,192],[80,210],[130,232]][i]||[80,232]}
function drawBattle(T,dt){
 const z=B.zone,EY=B.e.sc?178:166;
 const sky=z===4?['#1a0f2e','#4a2270']:z==='cave'?['#1a1410','#3a2e28']:z===5?['#3fa0e0','#bff2ff']:z===3?['#ff9e6b','#7a5ec9']:z===2?['#8fd0ff','#d8f1ff']:['#9fe0ff','#e8fbff'];
 let sx=0,sy=0;if(B.shake>0){sx=(Math.random()-.5)*B.shake;sy=(Math.random()-.5)*B.shake;B.shake*=.85;if(B.shake<.5)B.shake=0}
 c.save();c.translate(sx,sy);
 let g=c.createLinearGradient(0,0,0,VW);g.addColorStop(0,sky[0]);g.addColorStop(.62,sky[1]);c.fillStyle=g;c.fillRect(-10,-10,VW+20,VW+20);
 if(z!==4&&z!=='cave'){c.fillStyle='rgba(255,255,255,.8)';[[60,50],[270,80]].forEach(([x,y],i)=>{const xx=(x+T*6*(i+1))%(VW+80)-40;ell(xx,y,26,10);c.fill();ell(xx+18,y-6,18,10);c.fill()})}
 else if(z===4){for(let i=0;i<30;i++){c.fillStyle=`rgba(255,255,255,${.3+.3*Math.sin(T*2+i)})`;c.fillRect(hash(i,1)*VW,hash(1,i)*160,2,2)}}
 if(z==='cave'){c.fillStyle='#2a201c';for(let i=0;i<6;i++){poly([[i*64-10,0],[i*64+22,0],[i*64+6,30+hash(i,4)*30]]);c.fill()}}
 c.fillStyle=z===4?'#2a1846':z==='cave'?'#4f4038':z===5?'#e8d49a':z===3?'#5e8a4a':'#6fc24e';c.fillRect(-10,150,VW+20,220);
 c.fillStyle=z===4?'#3a2560':z==='cave'?'#6e5d50':z===5?'#f4e4b4':z===3?'#77a35c':'#85d462';ell(EX,EY+56,96,20);c.fill();ell(86,190,74,44);c.fill();
 const e=B.e;
 if(e.alpha>0){
  const s=(e.sc||1)*.8*(1+(e.pop||0));
  const bob=Math.sin(T*3)*4,br=1+Math.sin(T*3)*.025;
  c.save();c.globalAlpha=e.alpha;
  ell(EX,EY+56,56*s,11);c.fillStyle='rgba(0,0,0,.22)';c.fill();
  const visible=!(e.flash>0&&Math.floor(e.flash*20)%2===0);
  if(e.stun>0)c.filter='saturate(.4) brightness(1.15)';
  if(visible){c.translate(EX-(e.pop||0)*80,EY+bob);c.scale(s*br,s/br);drawMon(e.id,e.stun>0?0:T)}
  c.restore();
  if(e.stun>0&&e.alpha>0){c.fillStyle='rgba(190,240,255,.8)';for(let i=0;i<3;i++){star(EX-40+i*40,EY-50+Math.sin(T*3+i)*4,5,4);c.fill()}}
  if(e.flash>0)e.flash-=dt;
 }
 // みかた
 const ms=members();
 for(let i=ms.length-1;i>=0;i--){
  const m=ms[i];let[x,y]=memPos(i);
  let swing=-1,cast=0;
  const A2=B.act2&&B.act2.find(q=>q.o===m.o);
  const act=B.act&&B.act.o===m.o?B.act:A2;
  if(act){act.t+=dt/.42;const t=Math.min(1,act.t);
   if(act.kind==='atk'){x+=Math.sin(Math.PI*t)*58;swing=clamp((t-.15)/.5,0,1)}else{cast=1;y-=Math.sin(Math.PI*t)*6}}
  if(B.hurtO===m.o&&B.hurtT>0){x+=(Math.random()-.5)*8;}
  c.save();c.translate(x,y);
  if(m.o.hp<=0){c.globalAlpha=.5;c.rotate(-Math.PI/2);c.translate(6,6)}
  if(m.human){c.scale(1.5,1.5);drawPerson(m.o,{dir:1,T,swing,cast})}
  else{ell(0,0,14,4);c.fillStyle='rgba(0,0,0,.2)';c.fill();c.translate(0,-18+Math.sin(T*3+i)*2);c.scale(.28,.28);drawMon(m.o.id,m.o.hp>0?T+i:0)}
  c.restore();
 }
 if(B.hurtT>0)B.hurtT-=dt;
 B.fx=B.fx.filter(f=>{f.t+=dt;const k=f.t/f.d;if(k>=1)return false;drawFx(f,k,EY);return true});
 drawEnemyHp(e);
 c.restore();
 if(B.red>0){c.fillStyle=`rgba(255,40,40,${B.red*.35})`;c.fillRect(0,0,VW,VW);B.red-=.05}
 if(B.white>0){c.fillStyle=`rgba(255,255,255,${B.white})`;c.fillRect(0,0,VW,VW);B.white-=.04}
}
function drawEnemyHp(e){
 if(e.alpha<=0)return;
 const mhp=e.mhp||EN[e.id].hp,hp=Math.max(0,e.hp);
 if(e.dhp===undefined)e.dhp=hp;
 e.dhp+=(hp-e.dhp)*.12;if(Math.abs(e.dhp-hp)<.3)e.dhp=hp;
 const w=150,x=VW-w-8,y=98,h=32;
 c.save();c.globalAlpha=Math.min(1,e.alpha*1.5);
 rr(x,y,w,h,7);c.fillStyle='rgba(0,0,0,.8)';c.fill();c.lineWidth=2.5;c.strokeStyle='#fff';c.stroke();
 c.fillStyle='#fff';c.textAlign='left';c.font='800 12px "Hiragino Maru Gothic ProN",sans-serif';c.fillText(e.name,x+8,y+14);
 c.textAlign='right';c.font='800 11px "Hiragino Maru Gothic ProN",sans-serif';c.fillText(`HP ${hp}／${mhp}`,x+w-8,y+14);
 const bx=x+8,by=y+19,bw=w-16,bh=7,r=e.dhp/mhp;
 c.fillStyle='#3a3546';rr(bx,by,bw,bh,4);c.fill();
 c.fillStyle=r>.5?'#5be07a':r>.2?'#ffd23f':'#ff5a5a';
 if(r>0){rr(bx,by,Math.max(4,bw*r),bh,4);c.fill()}
 c.restore();
}
function drawFx(f,k,EY){
 const X=EX,Y=EY-10;
 if(f.k==='slash'){c.strokeStyle=f.col||'#fff';c.lineCap='round';for(let i=0;i<3;i++){const kk=Math.min(1,k*2-i*.2);if(kk<=0)continue;c.globalAlpha=1-k;c.lineWidth=6;c.beginPath();const sg=f.rev?-1:1;c.moveTo(X-50*sg+i*20*sg,Y-55);c.lineTo(X-50*sg+i*20*sg+80*kk*sg,Y-55+110*kk);c.stroke()}c.globalAlpha=1}
 else if(f.k==='fire'||f.k==='efire'){const ex=f.k==='efire',cx=ex?86:X,cy=ex?186:Y;for(let i=0;i<14;i++){const a=i/14*Math.PI*2,r=20+k*(ex?50:60);ell(cx+Math.cos(a)*r*(ex?1.3:1),cy+Math.sin(a)*r*.6-k*30,10*(1-k)+3,12*(1-k)+3);c.fillStyle=f.ice?(i%2?'#bfeeff':'#5fb8e8'):(i%2?'#ffcf3a':'#ff5b36');c.globalAlpha=1-k;c.fill()}c.globalAlpha=1}
 else if(f.k==='ice'){for(let i=0;i<10;i++){const a=i/10*Math.PI*2,r=60*(1-k)+10;c.save();c.translate(X+Math.cos(a)*r,Y+Math.sin(a)*r*.7);c.rotate(a+Math.PI/2);poly([[0,-10],[4,0],[0,10],[-4,0]]);c.fillStyle=`rgba(200,245,255,${1-k*.5})`;c.fill();c.lineWidth=1.5;c.strokeStyle='#5fb8e8';c.stroke();c.restore()}}
 else if(f.k==='bolt'){c.globalAlpha=1-k;c.strokeStyle='#fff6a0';c.lineWidth=7;c.beginPath();let x=X+10,y=0;c.moveTo(x,y);while(y<Y+30){x+=rnd(-18,18);y+=22;c.lineTo(x,y)}c.stroke();c.globalAlpha=1}
 else if(f.k==='star'){for(let i=0;i<9;i++){const sx=hash(i,3)*VW,sy=-20+k*280-hash(3,i)*120;c.fillStyle=i%2?'#ffe27a':'#fff';ell(sx+k*60,sy,6,6);c.fill();c.strokeStyle='rgba(255,230,120,.6)';c.lineWidth=3;c.beginPath();c.moveTo(sx+k*60,sy);c.lineTo(sx+k*60-30,sy-50);c.stroke()}}
 else if(f.k==='heal'){for(let i=0;i<12;i++){c.fillStyle=`rgba(150,255,190,${1-k})`;ell(30+hash(i,9)*140,240-k*150*hash(9,i)-20,4,4);c.fill()}}
}

/* ---------- タイトル ---------- */
const DEMO=[{id:'gou',w:3,a:3,h:2,s:2},{id:'hero',w:6,a:4,h:0,s:3,up:{6:3}},{id:'lili',w:3,a:2},{id:'sora',w:2,a:0,h:0,s:1}];
function drawTitle(T){
 let g=c.createLinearGradient(0,0,0,VW);g.addColorStop(0,'#2a5fbf');g.addColorStop(.7,'#9fe0ff');c.fillStyle=g;c.fillRect(0,0,VW,VW);
 c.fillStyle='#6fc24e';c.fillRect(0,250,VW,110);
 c.fillStyle='#fff';c.textAlign='center';c.font='900 36px "Hiragino Maru Gothic ProN",sans-serif';
 c.lineWidth=8;c.strokeStyle=OL;c.lineJoin='round';c.strokeText('ちいさなゆうしゃ２',VW/2,64);c.fillText('ちいさなゆうしゃ２',VW/2,64);
 c.font='700 15px "Hiragino Maru Gothic ProN",sans-serif';c.fillStyle='#ffe27a';c.fillText('〜 ひかりの つるぎと なかまたち 〜',VW/2,92);
 DEMO.forEach((o,i)=>{c.save();c.translate(VW/2+(i-1.5)*76,214+(i===1?6:0));c.scale(2,2);drawPerson(o,{dir:2,T:T+i});c.restore()});
 ['poteri','chupi','homu'].forEach((id,i)=>{c.save();c.translate(70+i*106,300+Math.sin(T*3+i)*4);c.scale(.3,.3);drawMon(id,T+i);c.restore()});
}

/* ---------- ゲーム進行 ---------- */
let state='title',busy=false,held=-1,steps=0,curTown=null;
const DIRS=[[0,-1],[1,0],[0,1],[-1,0]];
function tryStep(d){
 P.dir=d;const[dx,dy]=DIRS[d],tx=P.x+dx,ty=P.y+dy,t=tile(tx,ty);
 if(!pass(t))return;
 mv={fx:P.x,fy:P.y,tx,ty,t:0,from:{x:P.x,y:P.y}};SE.step();
}
async function onArrive(from){
 const t=tile(P.x,P.y);steps++;
 const back=()=>{P.x=from.x;P.y=from.y;resetTrail()};
 const gd=guardAt(P.x,P.y);
 if(gd){busy=true;const went=await guardEvent(gd);if(!went)back();save();busy=false;return}
 const ev=async f=>{busy=true;statEl.style.display='none';await f();hideMsg();save();busy=false};
 if(P.area==='world'&&(t==='T'||t==='V')){await ev(async()=>{if(await town(t)!=='moved')back()});return}
 if(P.area==='isle'&&t==='W'){await ev(async()=>{if(await town('W')!=='moved')back()});return}
 if(P.area==='isle'&&t==='S'){await ev(async()=>{show('ふねに のって みずべの むらへ かえる？');if(await choose(['かえる','やめる'],{withMsg:true})===0){await fade();goArea('world',POS.V.x-1,POS.V.y)}else back()});return}
 if(P.area==='world'&&t==='D'){await ev(async()=>{await say('くらい どうくつが ある……\nだれかの なきごえが きこえる。');show('どうくつに はいる？');if(await choose(['はいる','やめる'],{withMsg:true})===0){await fade();goArea('cave',2,1)}else back()});return}
 if(P.area==='cave'&&t==='E'){await ev(async()=>{await fade();goArea('world',POS.D.x,POS.D.y-1)});return}
 if(P.area==='cave'&&t==='S'&&!has('sora')){await ev(async()=>{await soraJoin();back()});return}
 const ch=chestAt(P.x,P.y);
 if(ch&&!P.chest[ch.k]){await ev(()=>openChest(ch));return}
 if(t==='C'&&!P.boss){busy=true;const went=await castle();if(!went)back();save();busy=false;return}
 if(t==='C'&&P.boss){busy=true;await say('しろには もう だれも いない。\nしずかな かぜが ふいている。');hideMsg();back();busy=false;return}
 if('cTVWSDE'.includes(t))return;
 const rate=t==='f'?1/8:t==='='?0:P.area==='cave'?1/11:1/18;
 if(steps>3&&Math.random()<rate){
  busy=true;const z=zoneAt(P.x,P.y);let list=ZONE[z];
  if(z===1&&t==='f'&&Math.random()<.25)list=['moku'];
  await battle(list[rnd(0,list.length-1)],z);busy=false;
 }
}
// pickAlly・castle はアーティファクトで 使っているのに 無かった (やくそう・かいふく・まおうの しろで 止まっていた)。第一弾から 持ってきた
async function pickAlly(){
 const ms=members();if(ms.length===1)return ms[0];
 const k=await choose([...ms.map(m=>({t:m.name,s:`HP ${m.o.hp}/${m.o.mhp}`,off:m.o.hp<=0})),'もどる']);
 if(k>=ms.length)return null;
 if(ms[k].o.hp<=0){await say(`${ms[k].name}は ちからつきている。\n(やどやで げんきに なるよ)`);return null}
 return ms[k];
}
async function castle(){ // はいったら true
 statEl.style.display='none';
 await say('くらい ふんいきの しろだ……\nまおう ノクタールの けはいが する。');
 show('なかへ はいる？');
 const k=await choose(['はいる','やめておく'],{withMsg:true});
 if(k!==0){hideMsg();return false}
 SE.boss();
 await say('ノクタール「また きたのか ちいさな ゆうしゃ。\nこんどこそ せかいを くらやみに してやる！」');
 await battle('boss',4);return true;
}
async function guardEvent(g){
 statEl.style.display='none';
 SE.boss();
 for(const l of g.hi)await say(l);
 show(`${EN[g.id].name}と たたかう？（めやす Lv ${g.lv}）`);
 const k=await choose(['たたかう','やめておく'],{withMsg:true});
 if(k!==0){hideMsg();return false}
 await battle(g.id,g.zone);return true;
}
function goArea(a,x,y){P.area=a;P.x=x;P.y=y;P.dir=2;resetTrail();steps=0}
async function openChest(ch){
 const it=ch.it;SE.cur();
 if(it.who&&!has(it.who)){await say('たからばこだ！ でも なかに あるのは\nまだ なかまに いない だれかの ぶきの ようだ……');return}
 P.chest[ch.k]=true;SE.join();
 if(it.who){const o=P.party.find(q=>q.id===it.who),w=WPN[it.who][it.w];o.own.push(it.w);
  await say(`たからばこを あけた！
なんと「${w.n}」が はいっていた！`);
  preview={...o,w:it.w};show(`${w.n}
${w.d}
${CH[o.id].name}に そうびする？`);
  if(await choose(['そうびする','あとで'],{withMsg:true})===0){o.w=it.w;SE.equip();await say(`${CH[o.id].name}は ${w.n}を そうびした！`)}
  preview=null;return}
 if(it.ore){P.ore+=it.ore;await say(`たからばこを あけた！
ぎんのかけらを ${it.ore}こ てにいれた！
(かじやで ぶきを きたえられるよ)`)}
 if(it.gold){P.gold+=it.gold;await say(`たからばこを あけた！
${it.gold}ゴールドを てにいれた！`)}
 if(it.herb){P.herb+=it.herb;await say(`たからばこを あけた！
やくそうを ${it.herb}こ てにいれた！`)}
}
async function soraJoin(){
 SE.join();
 await say('ちいさな そうりょが ひとりで ふるえている。');
 await say('ソラ「たすけに きてくれたの……？\nありがとう！ ぼくも いっしょに いく！\nけがは ぼくが なおすよ」');
 const over=addHuman('sora');
 SE.lv();await say('そうりょの ソラが なかまに くわわった！');
 if(over.length)await say(`なかまが いっぱいなので\n${over.map(p=>EN[p.id].name).join('と ')}は ぼくじょうへ いった。`);
 await say('(ゆうしゃの「れんけい」で\nソラとの わざも つかえるよ)');
}
function addHuman(id){
 const o=makeHuman(id,Math.max(id==='lili'?4:id==='sora'?6:1,H().lv));P.party.push(o);
 const over=[];while(P.pals.length>palSlots())over.push(P.pals.pop());
 over.forEach(p=>{p.hp=p.mhp;P.box.push(p)});return over;
}
async function tavern(tw){
 const id=TOWNS[tw].join;
 if(!id){await say(P.mb.dora?'さかばの マスター「シードラを たおしたって！？\nあんたたちは でんせつの ゆうしゃだ！」':'さかばの マスター「しまの きたに りゅうが いる。\nたからばこにも めずらしい ぶきが あるらしいぞ」');return}
 if(has(id)){await say(id==='gou'?'さかばの マスター「ゴウは たよりに なるだろう？\nかじやで おのを きたえると ひかるぞ！」':'さかばの マスター「みなみの どうくつに\nこどもが まよいこんだ らしい。しんぱいだねえ」');return}
 SE.join();
 if(id==='gou'){
  await say('おおきな おのを もった わかものが いる。');
  await say('ゴウ「おまえが うわさの ちいさな ゆうしゃか！\nひとりじゃ あぶないぜ。おれも いく！」');
 }else{
  await say('とんがりぼうしの おんなのこが ほんを よんでいる。');
  await say('リリ「まおうを たおしに いくの？\nわたしの まほう、きっと やくに たつよ！」');
 }
 const over=addHuman(id);
 SE.lv();await say(`${CH[id].job}の ${CH[id].name}が なかまに くわわった！`);
 if(over.length)await say(`なかまが いっぱいなので\n${over.map(p=>EN[p.id].name).join('と ')}は ぼくじょうへ いった。`);
 await say(id==='gou'?'(ぶきやで ゴウの おのも かえるよ)':'(ゆうしゃの「れんけい」で\nリリとの まほうけんが つかえるよ)');
}
async function talk(){
 const fs2=P.party.slice(1);
 if(!fs2.length){await say('……だれも いない。\nまちの さかばで なかまを さがそう。');return}
 for(const o of fs2)await say(heart(o.id)&&Math.random()<.4?BOND_TALK[o.id][heart(o.id)-1]:talkLine(o));
 if(fs2.some(o=>BOND_TALK[o.id]))await say('きずな　'+fs2.filter(o=>BOND_TALK[o.id]).map(o=>`${CH[o.id].name} ${hearts(o.id)}`).join('　'));
 if(P.pals.length)await say(`${EN[P.pals[0].id].name}は うれしそうに はねている。`);
}
async function town(tw){
 statEl.style.display='none';curTown=tw;P.home=tw;
 const TW=TOWNS[tw];
 await say(`${TW.name} へ ようこそ！`);
 await say(goalText()+'\n(お店の ★が いまの おすすめだよ)');
 while(true){
  const wStar=P.party.some(o=>recW(o,TW.w[o.id])),aStar=P.party.some(o=>recA(o,TW));
  const tavStar=TW.join&&!has(TW.join),smStar=P.ore>0&&P.party.some(o=>o.w&&plusOf(o)<3);
  const ship=(tw==='V'&&P.boss)||tw==='W';
  const opts=['やどや',recHerb()?'どうぐや ★':'どうぐや',wStar?'ぶきや ★':'ぶきや',aStar?'ぼうぐや ★':'ぼうぐや',smStar?'かじや ★':'かじや',tavStar?'さかば ★':'さかば','ぼくじょう','はなす'];
  if(ship)opts.push(tw==='V'?'ふね ★':'ふね');
  if(tw==='V')opts.push(arenaStar()?'とうぎじょう ★':'とうぎじょう');
  opts.push('まちを でる');
  show(`なにを しますか？　(${P.gold} G)`);
  const i=await choose(opts,{cols:2,withMsg:true,small:opts.length>9}),sel=opts[i].replace(' ★','');
  if(sel==='やどや'){const cost=H().lv*3+2;
   await say(`ひとばん ${cost}ゴールドですが\nおとまりに なりますか？`);
   const k=await choose(['はい','いいえ'],{withMsg:true});
   if(k===0){if(P.gold<cost){await say('おかねが たりないようですね。');}
    else{P.gold-=cost;hideMsg();await fade();SE.inn();fullHeal();save();await say('おはようございます。\nゆうべは よく おやすみでしたね。\n(みんなの HPと MPが かいふくした！)');
     if(P.party.length>1)await say(talkLine(P.party[rnd(1,P.party.length-1)]))}}
  }else if(sel==='どうぐや'){
   while(true){show(`やくそう 8G　もっている数：${P.herb}`+(recHerb()?'\n★ 5こ くらい もっておくと あんしん！':''));
    const k=await choose([{t:(recHerb()?'★ ':'')+'やくそうを かう',s:'8G'},'もどる'],{withMsg:true});
    if(k!==0)break;
    if(P.gold<8){await say('おかねが たりないよ！');break}
    if(P.herb>=20){await say('もう もちきれないよ！');break}
    P.gold-=8;P.herb++;SE.buy();}
  }else if(sel==='ぶきや')await weaponShop(TW);
  else if(sel==='ぼうぐや')await armorShop(TW);
  else if(sel==='かじや')await smith();
  else if(sel==='さかば')await tavern(tw);
  else if(sel==='ぼくじょう')await ranch();
  else if(sel==='はなす')await talk();
  else if(sel==='とうぎじょう')await arena();
  else if(sel==='ふね'){
   show(tw==='V'?'ふねに のって みなみの しまへ いく？':'ふねに のって みずべの むらへ かえる？');
   if(await choose(['いく','やめる'],{withMsg:true})===0){hideMsg();await fade();
    if(tw==='V'){goArea('isle',POS.iS.x,POS.iS.y-1);curTown=null;if(!P.isleSeen){P.isleSeen=1;await say('みなみの しまに ついた！\nしまの きたに つよい けはいを かんじる……')}}
    else{goArea('world',POS.V.x-1,POS.V.y);curTown=null}
    return 'moved'}
  }
  else break;
 }
 hideMsg();save();curTown=null;preview=null;
}
async function pickHuman(q,starFn){
 if(P.party.length===1)return P.party[0];
 show(q);
 const k=await choose([...P.party.map(o=>({t:(starFn&&starFn(o)?'★ ':'')+CH[o.id].name,s:CH[o.id].job})),'もどる'],{withMsg:true});
 return k<P.party.length?P.party[k]:null;
}
async function weaponShop(TW){
 while(true){
  const o=await pickHuman('だれの ぶきを みる？',o=>recW(o,TW.w[o.id]));if(!o)return;
  const L=WPN[o.id],ids=TW.w[o.id],rec=recW(o,ids),nm=CH[o.id].name;
  while(true){
   preview={...o};
   show(`${nm}の ぶき（いま：${wName(o)}）`+(rec?`\n★ いまは「${L[rec].n}」が おすすめ！`:'\nつかってみたい ぶきを えらんでね'));
   const opts=ids.map(j=>({t:(rec===j?'★ ':'')+L[j].n,s:o.own.includes(j)?(o.w===j?'そうび中':'もってる'):L[j].p+'G'}));opts.push('もどる');
   const k=await choose(opts,{cols:2,withMsg:true,small:true,onSel:s=>{preview={...o,w:s<ids.length?ids[s]:o.w}}});
   if(k>=ids.length)break;
   const j=ids[k],it=L[j];
   preview={...o,w:j};
   const cur=o.str+wAtk(o),nw=o.str+wAtk(o,j);
   if(o.own.includes(j)){
    if(o.w===j){await say('もう そうびしているよ！');continue}
    show(`${wName(o,j)}を そうびする？\nこうげき ${cur} → ${nw}`);
    if(await choose(['そうびする','やめる'],{withMsg:true})===0){o.w=j;SE.equip();await say(`${nm}は ${wName(o,j)}を そうびした！`)}
    continue}
   show(`${it.n}　${it.p}G（もちきん ${P.gold}G）\nこうげき ${cur} → ${nw}${nw>cur?' ↑':''}\n${it.d}`);
   const b=await choose(['かう','やめる'],{withMsg:true});
   if(b!==0)continue;
   if(P.gold<it.p){await say(`おかねが たりないよ！\n(あと ${it.p-P.gold}G)`);continue}
   P.gold-=it.p;o.own.push(j);o.w=j;SE.buy();await wait(200);SE.equip();
   await say(`${nm}は ${it.n}を そうびした！\nこうげき力が ${nw}に なった！`);
   break;
  }
  preview=null;
  if(P.party.length===1)return;
 }
}
async function armorShop(TW){
 while(true){
  const o=await pickHuman('だれの ぼうぐを みる？',o=>recA(o,TW));if(!o)return;
  const nm=CH[o.id].name;
  while(true){
   preview={...o};
   show(`${nm}の ぼうぐ　しゅび ${o.vit+gearDef(o)}\n${ARMORS[o.a].n} ／ ${HELMS[o.h].n} ／ ${SHIELDS[o.s].n}`);
   const cats=['a','h','s'];
   const ck=await choose([...cats.map(k=>(recG(o,k,TW[k])?'★ ':'')+GEAR[k].t),'もどる'],{cols:2,withMsg:true});
   if(ck>=3)break;
   const k=cats[ck],G=GEAR[k],list=TW[k],rec=recG(o,k,list);
   if(k==='h'&&o.id==='lili'){await say('リリ「わたしは この ぼうしが いいの！」\n(リリは かぶとを つけられない)');continue}
   show(`${G.t}を えらんでね（いま：${G.L[o[k]].n}）`+(rec?`\n★ いまは「${G.L[rec].n}」が おすすめ！`:''));
   const opts=list.map(j=>({t:(rec===j?'★ ':'')+G.L[j].n+(o[k]===j?' (そうび)':''),s:G.L[j].p+'G',off:o[k]>=j}));opts.push('もどる');
   const n=await choose(opts,{cols:2,withMsg:true,small:true,onSel:s=>{preview={...o,[k]:s<list.length?list[s]:o[k]}}});
   if(n>=list.length)continue;
   const j=list[n],it=G.L[j];preview={...o,[k]:j};
   if(o[k]>=j){await say('それより つよい ものを もっているよ。');continue}
   const nd=o.vit+gearDef({...o,[k]:j});
   show(`${it.n}　${it.p}G（もちきん ${P.gold}G）\nしゅび ${o.vit+gearDef(o)} → ${nd}`);
   if(await choose(['かう','やめる'],{withMsg:true})!==0)continue;
   if(P.gold<it.p){await say(`おかねが たりないよ！\n(あと ${it.p-P.gold}G)`);continue}
   P.gold-=it.p;o[k]=j;SE.buy();await wait(200);SE.equip();await say(`${nm}は ${it.n}を そうびした！`);
  }
  preview=null;
  if(P.party.length===1)return;
 }
}
async function smith(){
 await say(`かじや「カーン、カーン！ ぎんのかけらと ゴールドで\nぶきを きたえて やるぞ。さいだい +3 だ！」\n(ぎんのかけら：${P.ore}こ)`);
 while(true){
  const o=await pickHuman(`だれの ぶきを きたえる？（かけら ${P.ore}こ）`,o=>o.w&&plusOf(o)<3&&P.ore>=SMITH[plusOf(o)+1].ore);if(!o)return;
  const own=[...o.own].filter(j=>j>0).sort((a,b)=>a-b),nm=CH[o.id].name;
  if(!own.length){await say('きたえる ぶきが ないよ。');if(P.party.length===1)return;continue}
  preview={...o};
  show(`${nm}の どの ぶきを きたえる？`);
  const k=await choose([...own.map(j=>{const p=plusOf(o,j);return{t:wName(o,j),s:p>=3?'MAX':`→+${p+1}`,off:p>=3}}),'もどる'],{cols:2,withMsg:true,small:true,onSel:s=>{preview={...o,w:s<own.length?own[s]:o.w}}});
  if(k>=own.length){preview=null;if(P.party.length===1)return;continue}
  const j=own[k],p=plusOf(o,j);preview={...o,w:j};
  if(p>=3){await say('もう これいじょう きたえられないぞ！');continue}
  const cost=SMITH[p+1];
  show(`${wName(o,j)} → +${p+1}\nこうげき ${o.str+wAtk(o,j)} → ${o.str+wAtk(o,j)+4}\nかけら ${cost.ore}こ ＋ ${cost.g}G（もちきん ${P.gold}G・かけら ${P.ore}こ）`);
  if(await choose(['きたえる','やめる'],{withMsg:true})!==0)continue;
  if(P.ore<cost.ore){await say('ぎんのかけらが たりないよ！\n(たからばこや モンスターから てにはいる)');continue}
  if(P.gold<cost.g){await say('おかねが たりないよ！');continue}
  P.ore-=cost.ore;P.gold-=cost.g;hideMsg();
  for(let i=0;i<3;i++){tone(1400,.08,'square',.09);tone(700,.12,'triangle',.08,.02);B0flash();await wait(260)}
  o.up[j]=p+1;preview={...o,w:j};SE.lv();
  await say(`カーン！\n${WPN[o.id][j].n}が +${p+1}に なった！`+(p+1===3?'\nきんいろに かがやいている！':p+1===2?'\nあおく ひかっている！':'\nしろく ひかっている！'));
 }
}
// 黒く とじて ひらく (アーティファクトでは 使っているのに 無かった。やどや・どうくつ・ふねで 止まっていた)
function fade(){return new Promise(r=>{let a=0;const o=document.createElement('div');o.style.cssText='position:absolute;inset:0;background:#000;opacity:0;transition:opacity .5s';$('#screen').appendChild(o);requestAnimationFrame(()=>o.style.opacity=1);setTimeout(()=>{o.style.opacity=0;setTimeout(()=>{o.remove();r()},500)},900)})}
function B0flash(){const o=document.createElement('div');o.style.cssText='position:absolute;inset:0;background:#fff;opacity:.6;transition:opacity .2s;pointer-events:none';$('#screen').appendChild(o);requestAnimationFrame(()=>o.style.opacity=0);setTimeout(()=>o.remove(),250)}
function fullHeal(){P.party.forEach(o=>{o.hp=o.mhp;o.mp=o.mmp});P.pals.forEach(p=>p.hp=p.mhp)}
const palLabel=p=>({t:EN[p.id].name,s:`Lv${p.lv} HP${p.hp}/${p.mhp}`});
async function ranch(){
 await say('ぼくじょうへ ようこそ！\nなかまに なった モンスターを\nあずけたり つれていけるよ。');
 while(true){
  show(`つれている モンスター：${P.pals.length}／${palSlots()}　ぼくじょう：${P.box.length}\n(5にんで パーティ。にんげんが ふえると へるよ)`);
  const k=await choose(['つれていく','あずける','なかまを みる','もどる'],{cols:2,withMsg:true});
  if(k===0){
   if(!P.box.length){await say('ぼくじょうには だれも いないよ。');continue}
   if(P.pals.length>=palSlots()){await say(palSlots()?`モンスターは ${palSlots()}ひきまで つれていけるよ。\nさきに だれかを あずけてね。`:'パーティが いっぱいだよ。');continue}
   const j=await choose([...P.box.map(palLabel),'もどる']);
   if(j<P.box.length){const p=P.box.splice(j,1)[0];p.hp=p.mhp;P.pals.push(p);SE.buy();await say(`${EN[p.id].name}が なかまに くわわった！`)}
  }else if(k===1){
   if(!P.pals.length){await say('つれている モンスターが いないよ。');continue}
   const j=await choose([...P.pals.map(palLabel),'もどる']);
   if(j<P.pals.length){const p=P.pals.splice(j,1)[0];P.box.push(p);await say(`${EN[p.id].name}を ぼくじょうに あずけた。`)}
  }else if(k===2){
   const all=[...P.pals,...P.box];
   if(!all.length){await say('まだ なかまが いないよ。');continue}
   const j=await choose([...all.map(palLabel),'もどる']);
   if(j<all.length)await say(palInfo(all[j]));
  }else break;
 }
}
const palInfo=p=>`${EN[p.id].name}　Lv ${p.lv}　HP ${p.hp}/${p.mhp}\nこうげき ${p.atk}　しゅび ${p.def}　すばやさ ${p.agi}\nとくぎ：${PALS[p.id].sk.n}\n(${PALS[p.id].d})`;
const humanInfo=o=>`${CH[o.id].name}（${CH[o.id].job}）Lv ${o.lv}　つぎまで ${o.lv>=20?'-':NEED[o.lv+1]-o.exp}\nHP ${o.hp}/${o.mhp}`+(o.mmp?`　MP ${o.mp}/${o.mmp}`:'')+(BOND_TALK[o.id]?`　${hearts(o.id)}`:'')+`\nこうげき ${o.str+wAtk(o)}　しゅび ${o.vit+gearDef(o)}　すばやさ ${o.agi}\n${wName(o)} ／ ${ARMORS[o.a].n}`+(o.h?` ／ ${HELMS[o.h].n}`:'')+(o.s?` ／ ${SHIELDS[o.s].n}`:'');
async function equipMenu(){
 const o=await pickHuman('だれの そうびを かえる？');if(!o)return;
 const nm=CH[o.id].name,own=[...o.own].sort((a,b)=>a-b);
 preview={...o};statEl.style.display='none';
 show(`${nm}の ぶきを えらんでね`);
 const k=await choose([...own.map(j=>({t:wName(o,j)+(o.w===j?' (そうび)':''),s:'こうげき'+(o.str+wAtk(o,j))})),'もどる'],{cols:2,withMsg:true,small:true,onSel:s=>{preview={...o,w:s<own.length?own[s]:o.w}}});
 if(k<own.length&&o.w!==own[k]){o.w=own[k];preview={...o};SE.equip();await say(`${nm}は ${wName(o)}を そうびした！`)}
 preview=null;
}
// かいふくの じゅもん(フィールドと バトルで つかう)。つかえたら true
async function castHeal(caster,s,inBattle){
 const o=caster.o,nm=caster.name;
 if(o.mp<s.mp){await say('MPが たりない！');return false}
 if(s.k==='healall'){o.mp-=s.mp;SE.spell();if(inBattle)animAct(caster,'cast');await say(`${nm}は ${s.n}を となえた！`);
  if(inBattle)B.fx.push({k:'heal',t:0,d:.8});SE.heal();members().filter(m=>m.o.hp>0).forEach(m=>healOn(m,healAmt(s,m,o)));updStat();await say('みんなの HPが かいふくした！');return true}
 if(s.k==='revive'){const downs=members().filter(m=>m.o.hp<=0);
  if(!downs.length){await say('ちからつきた なかまは いないよ。');return false}
  const k=await choose([...downs.map(m=>m.name),'もどる']);if(k>=downs.length)return false;
  o.mp-=s.mp;SE.spell();if(inBattle)animAct(caster,'cast');await say(`${nm}は ${s.n}を となえた！`);
  const t=downs[k];t.o.hp=Math.ceil(t.o.mhp/2);if(inBattle)B.fx.push({k:'heal',t:0,d:.8});SE.lv();updStat();await say(`${t.name}が いきかえった！`);return true}
 const t=await pickAlly();if(!t)return false;
 o.mp-=s.mp;SE.spell();if(inBattle)animAct(caster,'cast');await say(`${nm}は ${s.n}を となえた！`);
 const h=healOn(t,healAmt(s,t,o));if(inBattle)B.fx.push({k:'heal',t:0,d:.8});SE.heal();updStat();await say(`${t.name}の HPが ${h} かいふくした！`);return true;
}
let zk=null;
async function zukan(){
 statEl.style.display='none';hideMsg();zk={i:0};
 while(true){
  const k=await choose(['◀ まえ','つぎ ▶','とじる'],{cols:3});
  if(k===0)zk.i=(zk.i+ZUKAN.length-1)%ZUKAN.length;else if(k===1)zk.i=(zk.i+1)%ZUKAN.length;else break;
 }
 zk=null;
}
function drawZukan(T){
 if(!zk)return;
 const id=ZUKAN[zk.i],seen=P.seen[id],n=ZUKAN.filter(x=>P.seen[x]).length;
 let g=c.createLinearGradient(0,0,0,VW);g.addColorStop(0,'#2a2350');g.addColorStop(1,'#14102a');c.fillStyle=g;c.fillRect(0,0,VW,VW);
 rr(14,40,VW-28,250,14);c.fillStyle='#fff8e8';c.fill();c.lineWidth=4;c.strokeStyle='#ffcf3a';c.stroke();
 c.textAlign='center';c.fillStyle='#fff';c.font='900 18px "Hiragino Maru Gothic ProN",sans-serif';c.fillText(`モンスターずかん　${n}／${ZUKAN.length}`,VW/2,28);
 c.fillStyle='#8c7754';c.font='800 12px "Hiragino Maru Gothic ProN",sans-serif';c.textAlign='left';c.fillText(`No.${String(zk.i+1).padStart(2,'0')}`,28,62);
 if(seen){c.save();c.translate(VW/2,128+Math.sin(T*3)*3);const sc=Math.min(.62,.62/(EN[id].sc||1));c.scale(sc,sc);drawMon(id,T);c.restore()}
 else{ell(VW/2,124,44,44);c.fillStyle='#d9cfb4';c.fill();c.fillStyle='#fff8e8';c.font='900 54px sans-serif';c.textAlign='center';c.fillText('？',VW/2,143)}
 c.textAlign='center';c.fillStyle=OL;c.font='900 20px "Hiragino Maru Gothic ProN",sans-serif';c.fillText(seen?EN[id].name:'？？？',VW/2,206);
 c.font='700 13px "Hiragino Maru Gothic ProN",sans-serif';c.fillStyle='#5a4a6a';
 (seen?ZD[id]:'まだ であって いない。\nどこに いるのかな？').split('\n').forEach((l,i)=>c.fillText(l,VW/2,230+i*19));
 if(seen){c.fillStyle='#b07a1a';c.font='800 12px "Hiragino Maru Gothic ProN",sans-serif';c.fillText(`たおした かず：${P.beat[id]||0}`,VW/2,278)}
}
function fieldMenu(){
 if(busy||state!=='field'||mv)return;
 busy=true;(async()=>{
  while(true){
   statEl.style.display='grid';updStat();
   const i=await choose(['つよさ','じゅもん','どうぐ','そうび','はなす','ずかん','もくひょう','とじる'],{cols:2});
   if(i===0){
    const ms=members();let who=ms[0];
    if(ms.length>1){const k=await choose([...ms.map(m=>m.name),'もどる']);if(k>=ms.length)continue;who=ms[k]}
    await say(who.human?humanInfo(who.o):palInfo(who.o));
   }
   else if(i===1){
    const cs=members().filter(m=>m.human&&m.o.hp>0&&SP[m.o.id].some(s=>m.o.lv>=s.lv&&isHealSp(s)));
    if(!cs.length){await say('まだ かいふくの じゅもんを\nおぼえていない。');continue}
    let cm=cs[0];
    if(cs.length>1){const k=await choose([...cs.map(m=>({t:m.name,s:`MP ${m.o.mp}`})),'もどる']);if(k>=cs.length)continue;cm=cs[k]}
    const hs=SP[cm.o.id].filter(s=>cm.o.lv>=s.lv&&isHealSp(s));
    const k=await choose([...hs.map(s=>({t:s.n,s:'MP'+s.mp,off:cm.o.mp<s.mp})),'もどる']);
    if(k<hs.length)await castHeal(cm,hs[k],false)}
   else if(i===2){if(P.herb<=0)await say('なにも もっていない。');
    else{const k=await choose([{t:'やくそう',s:'×'+P.herb},'もどる']);if(k===0){const t=await pickAlly();if(t){P.herb--;const h=healOn(t,rnd(22,30));SE.heal();updStat();await say(`やくそうを つかった！\n${t.name}の HPが ${h} かいふくした！`)}}}
    if(P.ore)await say(`ぎんのかけら ×${P.ore}\n(かじやで ぶきを きたえるのに つかう)`)}
   else if(i===3){await equipMenu()}
   else if(i===4){await talk()}
   else if(i===5){await zukan()}
   else if(i===6){await say(goalText())}
   else break;
  }
  hideMsg();save();busy=false;
 })();
}
const healAmt=(s,t,o)=>s.k==='full'?t.o.mhp:Math.floor((rnd(18,24)+o.lv*3)*(s.k==='healall'?.7:1)*(WPN[o.id][o.w].heal||1));
function healOn(t,h){const b=t.o.hp;t.o.hp=Math.min(t.o.mhp,t.o.hp+h);return t.o.hp-b}

/* ---------- バトル ---------- */
async function animAct(m,kind){B.act={o:m.o,t:0,kind};await wait(420);B.act=null}
async function battle(id,zone,ar){
 const d=EN[id],mul=ar?ar.mul:1;
 P.seen[id]=true;
 B={zone,arena:ar||null,guardT:0,boss:!!d.big,final:id==='boss'&&!ar,e:{id,...d,hp:Math.round(d.hp*mul),atk:Math.round(d.atk*Math.sqrt(mul)),def:Math.round(d.def*Math.sqrt(mul)),sp:d.sp&&ar?{...d.sp,min:Math.round(d.sp.min*Math.sqrt(mul)),max:Math.round(d.sp.max*Math.sqrt(mul))}:d.sp,alpha:1,flash:0,pop:0,stun:0,mhp:Math.round(d.hp*mul)},fx:[],shake:0,red:0,white:0,act:null,hurtO:null,hurtT:0};
 SE.enc();
 for(let i=0;i<3;i++){flashEl(true);await wait(70);flashEl(false);await wait(70)}
 state='battle';updStat();statEl.style.display='grid';
 await say(`${d.name}が あらわれた！`);
 const e=B.e;let result=null;
 while(!result){
  P.party.forEach(o=>{o.guard=false;o.skip=false});
  for(const o of P.party){
   if(e.hp<=0||result)break;
   if(o.hp<=0||o.skip)continue;
   updStat();
   const r=await humanTurn(members().find(m=>m.o===o));
   if(r==='run'){result='run';break}
  }
  if(result)break;
  for(const p of P.pals){if(e.hp<=0)break;if(p.hp>0)await palAct(p)}
  if(e.hp<=0){result='win';break}
  if(e.stun>0){e.stun--;await say(`${e.name}は ${e.stunBy==='ice'?'こおって':'しびれて'} うごけない！`)}
  else await enemyTurn();
  if(allDown()){result='lose';break}
  if(B.guardT>0){B.guardT--;if(!B.guardT)await say('まもりの ひかりが きえた。')}
 }
 if(result==='win')await victory();
 else if(result==='lose')await defeat();
 statEl.style.display='none';hideMsg();if(state==='battle')state='field';steps=0;B.act=null;save();
 return result;
}
async function humanTurn(m){
 const o=m.o,nm=m.name,e=B.e;
 const partners=P.party.filter(q=>q.id!=='hero'&&q.hp>0);
 const cmds=o.id==='gou'?['たたかう','ぼうぎょ','どうぐ','にげる']:o.id==='hero'&&partners.length?['たたかう','じゅもん','れんけい','どうぐ','にげる']:['たたかう','じゅもん','どうぐ','にげる'];
 while(true){
  show(`${nm}は どうする？`);
  const cmd=cmds[await choose(cmds,{cols:2,withMsg:true})];
  if(cmd==='たたかう'){await doAttack(m);return}
  if(cmd==='ぼうぎょ'){o.guard=true;await say(`${nm}は おのを かまえて みを まもっている！`);return}
  if(cmd==='じゅもん'){if(await doSpell(m))return;continue}
  if(cmd==='れんけい'){if(await doCombo(m))return;continue}
  if(cmd==='どうぐ'){if(await doItem(m))return;continue}
  if(cmd==='にげる'){
   if(B.arena){await say('とうぎじょうでは にげられない！');return}
   if(B.boss){await say('しかし まわりこまれてしまった！');return}
   const ch=Math.max(.25,Math.min(.92,.55+(o.agi-e.agi)*.04));
   if(Math.random()<ch){SE.run();await say(P.party.length+P.pals.length>1?`${CH.hero.name}たちは にげだした！`:'ゆうしゃは にげだした！');return 'run'}
   await say('しかし まわりこまれてしまった！');return}
 }
}
async function doAttack(m){
 const o=m.o,e=B.e,w=WPN[o.id][o.w];
 await say(`${m.name}の こうげき！`);
 const p=animAct(m,'atk');await wait(200);B.fx.push({k:'slash',t:0,d:.35,col:w.fx});await p;
 let pre='',dm;
 const critR=o.id==='hero'?(w.el==='light'?1/10:1/24):1/40;
 if(Math.random()<critR){SE.crit();B.white=.7;dm=Math.max(1,Math.floor(atkOf(m)*(.9+Math.random()*.2)));pre='かいしんの いちげき！\n'}
 else{SE.hit();dm=dmgCalc(atkOf(m),e.def)}
 if(w.el==='fire'&&Math.random()<.35){B.fx.push({k:'fire',t:0,d:.6});SE.fire();dm=Math.floor(dm*1.4)+3;pre+=`${w.n}から ほのおが ふきだした！\n`}
 if(w.el==='light'&&Math.random()<.2){B.white=.8;dm=Math.floor(dm*1.3)+2;pre+='ひかりが ほとばしった！\n'}
 if(w.el==='bolt'&&Math.random()<.3){B.fx.push({k:'bolt',t:0,d:.6});B.white=.6;SE.fire();dm=Math.floor(dm*1.4)+4;pre+='いなずまが はしった！\n'}
 if(w.el==='rainbow'&&Math.random()<.3){B.fx.push({k:'star',t:0,d:.8});B.white=.5;SE.spell();dm=Math.floor(dm*1.6)+5;pre+='にじいろの ひかりが あふれた！\n'}
 if(w.el==='quake'&&Math.random()<.3){B.shake=16;SE.hurt();dm=Math.floor(dm*1.5)+4;pre+='だいちが ゆれた！\n'}
 await hitEnemy(dm,pre);
 if(w.el==='ice'&&e.hp>0&&Math.random()<(B.boss?.12:.3)){B.fx.push({k:'ice',t:0,d:.6});SE.ice();e.stun=1;e.stunBy='ice';await say(`${e.name}は こおりついた！`)}
}
async function doSpell(m){
 const o=m.o,e=B.e,ls=SP[o.id].filter(s=>o.lv>=s.lv);
 if(!ls.length){await say('まだ じゅもんを おぼえていない。');return false}
 const k=await choose([...ls.map(s=>({t:s.n,s:'MP'+s.mp,off:o.mp<s.mp})),'もどる']);
 if(k>=ls.length)return false;
 const s=ls[k];
 if(o.mp<s.mp){await say('MPが たりない！');return false}
 if(s.k==='atk'){
  o.mp-=s.mp;updStat();SE.spell();animAct(m,'cast');await say(`${m.name}は ${s.n}を となえた！`);
  B.fx.push({k:s.fx,t:0,d:.7});if(s.fx==='bolt')B.white=.6;if(s.fx==='ice')SE.ice();else SE.fire();await wait(450);
  const mag=WPN[o.id][o.w].mag||1;
  await hitEnemy(Math.floor(rnd(s.min,s.max)*mag),'');
  if(s.stun&&e.hp>0&&Math.random()<(B.boss?s.stun/3:s.stun)){e.stun=1;e.stunBy='ice';await say(`${e.name}は こおりついた！`)}
  return true}
 if(s.k==='guard'){o.mp-=s.mp;updStat();SE.spell();animAct(m,'cast');await say(`${m.name}は ${s.n}を となえた！`);B.guardT=3;B.white=.4;SE.heal();await say('みんなを まもりの ひかりが つつんだ！\n(3ターン ダメージが はんぶんに なる)');return true}
 return await castHeal(m,s,true);
}
async function doCombo(m){
 const o=m.o,e=B.e,al=id=>P.party.find(q=>q.id===id&&q.hp>0);
 const C=[];
 if(al('gou'))C.push({t:'クロスぎり',s:'ゴウと',id:'gou'});
 if(al('lili'))C.push({t:'まほうけん',s:'リリ MP4',id:'lili',mp:4});
 if(al('sora'))C.push({t:'ひかりのいのり',s:'ソラ MP5',id:'sora',mp:5});
 if(al('gou')&&heart('gou')>=3)C.push({t:'ギガントスラッシュ',s:'ゴウ ♥',id:'gou',big:1});
 if(al('lili')&&heart('lili')>=3)C.push({t:'ほしふるまほうけん',s:'リリ MP8',id:'lili',mp:8,big:1});
 if(al('sora')&&heart('sora')>=3)C.push({t:'せいなるつばさ',s:'ソラ MP8',id:'sora',mp:8,big:1});
 if(al('gou')&&al('lili')&&al('sora')&&o.lv>=10)C.push({t:'ゆうしゃスペシャル',s:'みんなで',id:'all'});
 show('だれと いっしょに わざを だす？\n(なかまは この ターン うごけない)');
 const k=await choose([...C.map(x=>({t:x.t,s:x.s,off:x.mp&&al(x.id).mp<x.mp})),'もどる'],{withMsg:true,cols:C.length>3?2:1,small:C.length>5});
 if(k>=C.length)return false;
 const x=C[k];
 if(x.mp&&al(x.id).mp<x.mp){await say(`${CH[x.id].name}の MPが たりない！`);return false}
 const ms=members(),mOf=id=>ms.find(q=>q.o.id===id&&q.human);
 const team=x.id==='all'?['gou','lili','sora']:[x.id];
 team.forEach(id=>al(id).skip=true);
 SE.join();await say(`ゆうしゃと ${team.map(id=>CH[id].name).join('と ')}の\nれんけいわざ「${x.t}」！`);
 animAct(m,x.id==='sora'?'cast':'atk');team.forEach(id=>{const mm=mOf(id);B.act2=B.act2||[];B.act2.push({o:mm.o,t:0,kind:id==='gou'?'atk':'cast'})});
 await wait(300);
 if(x.big&&x.id==='gou'){B.fx.push({k:'slash',t:0,d:.45,col:'#fff'});await wait(100);B.fx.push({k:'slash',t:0,d:.45,col:'#ffcf3a',rev:1});await wait(100);B.fx.push({k:'star',t:0,d:.8});B.white=.8;B.shake=16;SE.crit();
  await hitEnemy(dmgCalc(Math.floor((atkOf(m)+atkOf(mOf('gou')))*1.9),Math.floor(e.def/2)),'ふたりの おもいが ひとつの けんに！\n')}
 else if(x.big&&x.id==='lili'){const l=al('lili');l.mp-=8;B.fx.push({k:'star',t:0,d:.9},{k:'fire',t:0,d:.7},{k:'slash',t:0,d:.4,col:'#9fd0ff'});B.white=.7;SE.fire();
  await hitEnemy(dmgCalc(atkOf(m),e.def)+Math.floor(rnd(38,50)*(WPN.lili[l.w].mag||1)+l.lv*4),'ほしが けんに ふりそそぐ！\n')}
 else if(x.big&&x.id==='sora'){const so=al('sora');so.mp-=8;B.white=.9;B.fx.push({k:'heal',t:0,d:.9});SE.heal();
  const dn=members().filter(q=>q.o.hp<=0);members().forEach(q=>q.o.hp=q.o.mhp);updStat();
  await say((dn.length?'たおれた なかまも おきあがった！\n':'')+'みんなの HPが ぜんぶ かいふくした！');
  B.fx.push({k:'star',t:0,d:.8});await hitEnemy(rnd(24,34)+o.lv*3,'ひかりの つばさが てきを つつむ！\n')}
 else if(x.id==='gou'){B.fx.push({k:'slash',t:0,d:.4,col:WPN.hero[o.w].fx});await wait(120);B.fx.push({k:'slash',t:0,d:.4,col:'#ffcf3a',rev:1});B.shake=10;SE.crit();
  await hitEnemy(dmgCalc(Math.floor((atkOf(m)+atkOf(mOf('gou')))*1.35),e.def),'')}
 else if(x.id==='lili'){const l=al('lili');l.mp-=4;B.fx.push({k:'fire',t:0,d:.7});B.fx.push({k:'slash',t:0,d:.4,col:'#ff8a3a'});SE.fire();
  await hitEnemy(dmgCalc(atkOf(m),e.def)+Math.floor(rnd(18,26)*(WPN.lili[l.w].mag||1)+l.lv*2),'ほのおを まとった けんが ひかる！\n')}
 else if(x.id==='sora'){const so=al('sora');so.mp-=5;B.white=.7;B.fx.push({k:'heal',t:0,d:.8});SE.heal();
  members().filter(q=>q.o.hp>0).forEach(q=>healOn(q,Math.floor((16+so.lv*3)*(WPN.sora[so.w].heal||1))));updStat();await say('みんなの HPが かいふくした！');
  B.fx.push({k:'star',t:0,d:.8});await hitEnemy(rnd(10,16)+o.lv*2,'ひかりの つぶが ふりそそぐ！\n')}
 else{B.fx.push({k:'slash',t:0,d:.4,col:'#fff'},{k:'fire',t:0,d:.7},{k:'star',t:0,d:.9});B.white=.9;B.shake=14;SE.crit();
  const sum=atkOf(m)+atkOf(mOf('gou'))+atkOf(mOf('lili'))+atkOf(mOf('sora'));await hitEnemy(dmgCalc(Math.floor(sum*1.2),e.def)+30,'4にんの ちからが ひとつに なった！\n')}
 B.act2=null;
 for(const id of team)await addBond(id,1);
 return true;
}
async function doItem(m){
 if(P.herb<=0){await say('どうぐを なにも もっていない。');return false}
 const k=await choose([{t:'やくそう',s:'×'+P.herb},'もどる']);
 const t=k===0?await pickAlly():null;if(!t)return false;
 P.herb--;await say(`${m.name}は やくそうを つかった！`);const h=healOn(t,rnd(22,30));B.fx.push({k:'heal',t:0,d:.8});SE.heal();updStat();await say(`${t.name}の HPが ${h} かいふくした！`);
 return true;
}
async function palAct(p){
 const e=B.e,b=PALS[p.id],sk=b.sk,nm=EN[p.id].name,m=members().find(x=>x.o===p);
 const alive=members().filter(x=>x.o.hp>0);
 const weak=alive.filter(x=>x.o.hp<x.o.mhp*.5).sort((a,c2)=>a.o.hp/a.o.mhp-c2.o.hp/c2.o.mhp);
 const amt=()=>Math.floor((sk.b+p.lv*sk.m)*(.9+Math.random()*.2));
 if(sk.k==='heal'||sk.k==='healall'){
  if(weak.length&&Math.random()<.8){
   await say(`${nm}の ${sk.n}！`);B.fx.push({k:'heal',t:0,d:.8});SE.heal();
   if(sk.k==='heal'){const t=weak[0],h=healOn(t,amt());updStat();await say(`${t.name}の HPが ${h} かいふくした！`)}
   else{const h=amt();alive.forEach(x=>healOn(x,h));updStat();await say('みんなの HPが かいふくした！')}
   return}
 }else if(Math.random()<.35){
  await say(`${nm}の ${sk.n}！`);animAct(m,'atk');
  if(sk.k==='multi'){for(let i=0;i<2&&e.hp>0;i++){B.fx.push({k:'slash',t:0,d:.3});SE.hit();await wait(150);await hitEnemy(dmgCalc(p.atk,e.def),'')}}
  else if(sk.k==='power'){B.fx.push({k:'slash',t:0,d:.4});B.shake=8;SE.crit();await wait(200);await hitEnemy(dmgCalc(Math.floor(p.atk*sk.mul),e.def),'')}
  else{B.fx.push({k:sk.fx,t:0,d:.7});SE.fire();await wait(400);await hitEnemy(amt(),'');
   if(sk.k==='stun'&&e.hp>0&&Math.random()<(B.boss?.15:.45)){e.stun=1;e.stunBy='bolt';await say(`${e.name}は しびれた！`)}}
  return}
 await say(`${nm}の こうげき！`);animAct(m,'atk');
 B.fx.push({k:'slash',t:0,d:.3});SE.hit();await wait(200);
 await hitEnemy(dmgCalc(p.atk,e.def),'');
}
function flashEl(on){$('#screen').style.filter=on?'invert(1)':'none'}
function dmgCalc(a,d){const b=(a-d/2)/2;let dm=Math.floor(b*(.85+Math.random()*.3));if(dm<1)dm=Math.random()<.5?1:0;return dm}
async function hitEnemy(dm,pre){
 const e=B.e;
 if(dm<=0){await say(pre+`ミス！ ${e.name}に ダメージを あたえられない！`);return}
 e.hp-=dm;e.flash=.5;
 await say(pre+`${e.name}に ${dm}の ダメージ！`);
}
function pickTarget(){const al=members().filter(m=>m.o.hp>0),w=al.map(m=>m.o.id==='gou'?3:m.hero?2:1);let r=Math.random()*w.reduce((a,b)=>a+b,0);for(let i=0;i<al.length;i++){r-=w[i];if(r<0)return al[i]}return al[0]}
async function enemyTurn(){
 const e=B.e;
 await wait(150);
 const doubled=B.boss&&e.hp<(e.mhp||EN[e.id].hp)/2&&Math.random()<.35;
 for(let n=0;n<(doubled?2:1);n++){
  if(allDown())return;
  if(n===1)await say(`${e.name}は いかりくるっている！`);
  if(e.sp&&Math.random()<e.sp.r){
   if(e.sp.fx==='fire'){B.fx.push({k:'efire',t:0,d:.7});SE.fire()}
   if(e.sp.fx==='bolt'){B.white=.8;SE.fire()}
   if(e.sp.fx==='ice'){B.fx.push({k:'efire',t:0,d:.7,ice:1});SE.ice()}
   await say(`${e.name}は ${e.sp.t}`);
   if(e.sp.all){for(const m of members().filter(m=>m.o.hp>0))await hurt(m,rnd(e.sp.min,e.sp.max))}
   else await hurt(pickTarget(),rnd(e.sp.min,e.sp.max));
  }else{
   e.pop=.12;setTimeout(()=>e.pop=0,180);
   const t=pickTarget();
   await say(`${e.name}の こうげき！`);
   if(Math.random()<1/16){await say(`${t.name}は ひらりと みを かわした！`);continue}
   await hurt(t,dmgCalc(e.atk,defOf(t)));
  }
 }
}
async function hurt(m,dm){
 if(m.o.guard)dm=Math.ceil(dm/2);
 if(B.guardT>0)dm=Math.ceil(dm*.5);
 if(dm<=0){await say(`ミス！ ${m.name}は ダメージを うけない！`);return}
 m.o.hp=Math.max(0,m.o.hp-dm);SE.hurt();B.shake=m.hero?12:7;B.red=m.hero?1:.5;B.hurtO=m.o;B.hurtT=.35;updStat();
 await say(`${m.name}は ${dm}の ダメージを うけた！`);
 if(m.o.hp<=0)await say(m.hero?'ゆうしゃは たおれてしまった！':`${m.name}は ちからつきた……`);
}
async function victory(){
 const e=B.e;
 let fadeOut=setInterval(()=>{e.alpha-=.06;if(e.alpha<=0){e.alpha=0;clearInterval(fadeOut)}},30);
 if(B.final){SE.win();await say('ノクタールを たおした！');await ending();return}
 SE.win();
 P.beat[e.id]=(P.beat[e.id]||0)+1;
 await say(`${e.name}を やっつけた！`);
 if(!B.arena){P.gold+=e.g;
 await say(`けいけんち ${e.exp}ポイント かくとく！\n${e.g}ゴールドを てにいれた！`)}
 else await say(`けいけんち ${e.exp}ポイント かくとく！`);
 for(const o of P.party){
  o.exp+=e.exp;const C=CH[o.id];
  while(o.lv<20&&o.exp>=NEED[o.lv+1]){
   o.lv++;SE.lv();
   const g={};for(const k of['hp','mp','str','vit','agi'])g[k]=rnd(...C.g[k]);
   o.mhp+=g.hp;o.mmp+=g.mp;o.str+=g.str;o.vit+=g.vit;o.agi+=g.agi;if(o.hp>0)o.hp+=g.hp;o.mp+=g.mp;updStat();
   await say(`${C.name}の レベルが ${o.lv}に あがった！\nHP+${g.hp}${g.mp?' MP+'+g.mp:''} ちから+${g.str} まもり+${g.vit}`);
   for(const s of SP[o.id])if(s.lv===o.lv){SE.spell();await say(`${C.name}は ${s.n}を おぼえた！`)}
  }
 }
 for(const p of P.pals){
  p.exp+=e.exp;const g=PALS[p.id].gr;
  while(p.lv<20&&p.exp>=NEED[p.lv+1]){
   p.lv++;const dh=g[0]+rnd(0,1);p.mhp+=dh;if(p.hp>0)p.hp+=dh;p.atk+=g[1];p.def+=g[2];p.agi+=g[3];
   SE.lv();updStat();await say(`${EN[p.id].name}の レベルが ${p.lv}に あがった！`);
  }
 }
 for(const o of P.party)if(o.id!=='hero'&&o.hp>0)await addBond(o.id,1);
 if(B.arena){members().forEach(m=>{if(m.o.hp<=0)m.o.hp=1});return}
 if(B.zone!==1&&Math.random()<(B.boss?1:.12)){const n=B.boss?2:1;P.ore+=n;SE.buy();await say(`ぎんのかけらを ${n}こ ひろった！`)}
 const gd=GUARDS.find(g=>g.id===e.id);
 if(gd){P.mb[e.id]=true;SE.lv();await say(gd.ok)}
 if(e.id==='dora'){const h=H();if(!h.own.includes(8))h.own.push(8);SE.join();await say('シードラは にじいろの けんを のこした……');
  preview={...h,w:8};await say('ゆうしゃは「にじのつるぎ」を てにいれた！\n(さいきょうの けんだ！)');h.w=8;SE.equip();preview=null;
  await say('みなみの しまに へいわが おとずれた。\nおめでとう！ ぜんぶ クリアだ！\n(ずかんも うめてみよう)')}
 members().forEach(m=>{if(m.o.hp<=0)m.o.hp=1});
 const jz=JOIN[B.zone]?B.zone:3;
 if(PALS[e.id]&&Math.random()<JOIN[jz][2]){
  clearInterval(fadeOut);
  await wait(400);
  fadeOut=setInterval(()=>{e.alpha+=.08;if(e.alpha>=1){e.alpha=1;clearInterval(fadeOut)}},30);
  await wait(500);
  SE.spell();
  await say(`なんと ${e.name}が おきあがり\nなかよく なりたそうに こちらを みている！`);
  show(`${e.name}を なかまに しますか？`);
  const k=await choose(['なかまに する','しない'],{withMsg:true});
  if(k===0){
   const p=makePal(e.id,jz);
   SE.lv();
   if(P.pals.length<palSlots()){P.pals.push(p);updStat();await say(`${e.name}が なかまに くわわった！`)}
   else{P.box.push(p);await say(`${e.name}が なかまに なった！\nパーティが いっぱいなので\nまちの ぼくじょうへ おくられた。`)}
  }else{
   fadeOut=setInterval(()=>{e.alpha-=.06;if(e.alpha<=0){e.alpha=0;clearInterval(fadeOut)}},30);
   await say(`${e.name}は さみしそうに さっていった。`);
  }
 }
}
async function defeat(){
 SE.dead();
 if(B.arena){await say('ゆうしゃたちは まけてしまった……');hideMsg();statEl.style.display='none';await fade();fullHeal();state='field';await say('きがつくと とうぎじょうの\nベッドの うえだった。');return}
 await say(members().length>1?'ゆうしゃたちは ぜんめつした……':'ゆうしゃは たおれてしまった……');
 await say('めのまえが まっくらに なった……');
 hideMsg();statEl.style.display='none';await fade();
 P.gold=Math.floor(P.gold/2);fullHeal();state='field';
 if(P.home==='W')goArea('isle',POS.iW.x,POS.iW.y+1);else{const h=POS[P.home||'T'];goArea('world',h.x+(P.home==='V'?-1:1),h.y)}
 await say('きがつくと まちの まえに いた。\nゴールドが はんぶんに なってしまった。');
 hideMsg();save();
}
async function ending(){
 P.boss=true;save();
 await say('くらやみが はれて いく……');
 await say('せかいに ひかりが もどった！');
 hideMsg();statEl.style.display='none';
 state='end';endT=0;
 await new Promise(r=>{endRes=r});
 state='field';goArea('world',POS.C.x,POS.C.y+2);save();
 busy=true;await say('むらの ひとから てがみが とどいた。\n「みずべの むらに ふねが あるよ。\nみなみの しまへ いってみて！」');hideMsg();busy=false;
}
let endT=0,endRes=null;
function drawEnd(T){
 endT+=1/60;
 let g=c.createLinearGradient(0,0,0,VW);g.addColorStop(0,'#ffcf7a');g.addColorStop(.7,'#9fe0ff');c.fillStyle=g;c.fillRect(0,0,VW,VW);
 c.fillStyle='#6fc24e';c.fillRect(0,262,VW,90);
 c.textAlign='center';c.fillStyle='#fff';c.font='900 30px "Hiragino Maru Gothic ProN",sans-serif';c.lineWidth=7;c.strokeStyle=OL;
 c.strokeText('へいわが もどった！',VW/2,62);c.fillText('へいわが もどった！',VW/2,62);
 c.font='700 15px "Hiragino Maru Gothic ProN",sans-serif';c.fillStyle=OL;c.fillText(`Lv ${H().lv} の ちいさなゆうしゃと なかまたち、ありがとう`,VW/2,94);
 P.party.forEach((o,i)=>{c.save();c.translate(VW/2+(i-(P.party.length-1)/2)*70,226);c.scale(2,2);drawPerson(o,{dir:2,T:T+i});c.restore()});
 ['poteri','chupi','moku','homu','kurage','iwa'].forEach((id,i)=>{const x=((i*64+endT*40)%(VW+80))-40;c.save();c.translate(x,296+Math.sin(T*4+i)*5);c.scale(.24,.24);drawMon(id,T+i);c.restore()});
 if(endT>2){c.fillStyle=OL;c.font='700 14px sans-serif';c.globalAlpha=.5+.5*Math.sin(T*4);c.fillText('A で つづける',VW/2,340);c.globalAlpha=1}
}

/* ---------- タイトル画面 ---------- */
async function titleMenu(){
 const sv=load();
 const opts=sv?['つづきから','はじめから']:['はじめから'];
 const i=await choose(opts);
 if(sv&&i===0){newP();P=Object.assign(P,sv);fixP();resetTrail();state='field';busy=true;await legacyGift();hideMsg();busy=false;return}
 if(sv){show('いまの きろくは きえてしまいます。\nほんとうに はじめから？');const k=await choose(['はい','いいえ'],{withMsg:true});hideMsg();if(k!==0)return titleMenu()}
 newP();state='field';busy=true;
 await say('まおう ノクタールが ふたたび\nよみがえった……');
 await say('ちいさな ゆうしゃよ。\nなかまを あつめ、ぶきを みがき\nきたの しろを めざすのだ！');
 await say('(まずは まちの「さかば」へ いってみよう！)');
 await legacyGift();
 hideMsg();save();busy=false;
}

/* ---------- ループ ---------- */
let last=performance.now();
function loop(now){
 const dt=Math.max(0,Math.min(.05,(now-last)/1000)); // 1 コマ目は負になりうる (落とし穴の表)
last=now;const T=now/1000;
 c.setTransform(cv.width/VW,0,0,cv.height/VW,0,0);
 c.filter='none';
 try{
  if(state==='title')drawTitle(T);
  else if(state==='field'){
   if(curTown)drawTown(T);
   else{
    if(mv){mv.t+=dt/.16;if(mv.t>=1){P.x=mv.tx;P.y=mv.ty;const f=mv.from;trail=[f,...trail].slice(0,3);mv=null;onArrive(f)}}
    if(!mv&&!busy&&held>=0)tryStep(held);
    drawField(T);
    if(!busy&&!mv){updStat();statEl.style.display='grid'}
   }
  }
  else if(state==='battle')drawBattle(T,dt);
  else if(state==='end')drawEnd(T);
  drawZukan(T);drawPreview(T);
 }catch(err){console.error(err)}
 goldEl.style.display=curTown?'block':'none';if(curTown){const g=`もちきん ${P.gold} G`;if(goldEl.textContent!==g)goldEl.textContent=g}
 requestAnimationFrame(loop);
}

/* ---------- 入力 ---------- */
const joy=$('#joy');let joyId=null,lastMenuDir=-1,holdLock=false,scrId=null;
function vecDir(x,y,dead){if(Math.hypot(x,y)<dead)return -1;return Math.abs(x)>Math.abs(y)?(x>0?1:3):(y>0?2:0)}
function setDir(d){joy.dataset.d=d;
 if(menuRes){held=-1;if(d>=0&&d!==lastMenuDir)menuMove(d);lastMenuDir=d;return}
 held=holdLock?-1:d}
function joyDir(e){const r=joy.getBoundingClientRect();return vecDir(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2,r.width*.1)}
joy.addEventListener('pointerdown',e=>{e.preventDefault();ac();try{joy.setPointerCapture(e.pointerId)}catch(_){}joyId=e.pointerId;holdLock=false;lastMenuDir=-1;setDir(joyDir(e))});
joy.addEventListener('pointermove',e=>{if(e.pointerId===joyId)setDir(joyDir(e))});
const joyUp=e=>{if(e.pointerId!==joyId)return;joyId=null;joy.dataset.d=-1;held=-1;lastMenuDir=-1};
joy.addEventListener('pointerup',joyUp);joy.addEventListener('pointercancel',joyUp);
function pressA(){ac();if(state==='end'&&endT>2&&endRes){const r=endRes;endRes=null;r();return}if(menuRes){pick(menuSel);return}advance()}
function pressB(){ac();if(menuRes){const n=menuItems.length;pick(n-1);return}if(state==='field'&&!curTown)fieldMenu()}
for(const[id,f]of[['#bA',pressA],['#bB',pressB]]){const el=$(id);
 el.addEventListener('pointerdown',e=>{e.preventDefault();el.classList.add('on');f()});
 const up=()=>el.classList.remove('on');el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);el.addEventListener('pointerleave',up)}
const scr=$('#screen');
function scrDir(e){const r=scr.getBoundingClientRect();return vecDir(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2,r.width*.05)}
scr.addEventListener('pointerdown',e=>{ac();if(e.target.closest('#menu'))return;if(state==='end'){pressA();return}
 if(state==='field'&&!curTown&&!busy&&!menuRes&&!tapRes){try{scr.setPointerCapture(e.pointerId)}catch(_){}scrId=e.pointerId;holdLock=false;held=scrDir(e);return}
 advance()});
scr.addEventListener('pointermove',e=>{if(e.pointerId===scrId&&!holdLock)held=scrDir(e)});
const scrUp=e=>{if(e.pointerId!==scrId)return;scrId=null;held=-1};
scr.addEventListener('pointerup',scrUp);scr.addEventListener('pointercancel',scrUp);
const KM={ArrowUp:0,ArrowRight:1,ArrowDown:2,ArrowLeft:3};
addEventListener('keydown',e=>{if(e.key in KM){e.preventDefault();if(menuRes)menuMove(KM[e.key]);else{holdLock=false;held=KM[e.key]}}else if(e.key==='z'||e.key==='Enter'||e.key===' ')pressA();else if(e.key==='x'||e.key==='Escape')pressB()});
addEventListener('keyup',e=>{if(KM[e.key]===held)held=-1});
document.addEventListener('gesturestart',e=>e.preventDefault());

resize();requestAnimationFrame(loop);
titleMenu();
window.__app={state:()=>state,P:()=>P,busy:()=>busy,menu:()=>menuItems.map(o=>typeof o==='string'?o:o.t),menuOpen:()=>!!menuRes,save:()=>save(),battle:(id,z)=>{busy=true;return battle(id,z).then(()=>{busy=false})},enemy:()=>B&&B.e,chests:()=>CHESTS,zukan:()=>ZUKAN,guards:()=>GUARDS.map(g=>({id:g.id,x:g.x,y:g.y,area:g.area})),tile:(x,y)=>tile(x,y),pos:()=>POS,wpn:()=>WPN,smith:()=>SMITH,goal:()=>goalText(),zukanOpen:()=>!!zk,add:id=>{if(!has(id))addHuman(id)},drawn:()=>ZUKAN.filter(id=>typeof MON[artOf(id)]==='function'),told:()=>Object.keys(ZD),cmds:()=>menuItems.map(o=>typeof o==='string'?o:o.t),abattle:(id,z,mul)=>{busy=true;return battle(id,z,{mul}).then(r=>{busy=false;return r})},heart:id=>heart(id),arenaList:()=>ARENA.map(r=>({n:r.n,f:r.f}))}; // テストから中をのぞく入口
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
}
