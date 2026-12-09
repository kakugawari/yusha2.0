// とうぎじょうの しらべ:  node arena-sim.js
// app.js の 式 (ダメージの 計算・じゅもん・てきの わざ) を そのまま 写して、かちぬきを 400 回ずつ まわし、かてる わりあいを 出す。
// 上手 = ソラが かいふく・よみがえり・まもり、リリが いちばん つよい じゅもん、ゆうしゃが ほしのいのり / りゅうせいぐん。
// 下手 = ほぼ たたかうだけ (HP 3わり を きったら いやしのひかり)。やくそう・なかまモンスター・れんけいは 入れていない (本物の 方が すこし やさしい)
const fs=require('fs');const src=fs.readFileSync(require('path').join(__dirname,'app.js'),'utf8');
const grab=(re)=>{const m=src.match(re);if(!m)throw new Error('not found '+re);return m[0]};
const code=[/const CH=\{[\s\S]*?\n\};/,/const WPN=\{[\s\S]*?\n\};/,/const ARMORS=[^\n]*/,/const HELMS=[^\n]*/,/const SHIELDS=[^\n]*/,/const SP=\{[\s\S]*?\n\};/,/const NEED=[^\n]*/,/const EN=\{[\s\S]*?\n\};/,/const CAPW=[^\n]*/].map(grab).join('\n');
const env=new Function(code+';return {CH,WPN,ARMORS,HELMS,SHIELDS,SP,NEED,EN,CAPW,CAP};')();
const {CH,WPN,ARMORS,HELMS,SHIELDS,SP,EN,CAPW,CAP}=env;
const rnd=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
function dmgCalc(a,d){const b=(a-d/2)/2;let dm=Math.floor(b*(.85+Math.random()*.3));if(dm<1)dm=Math.random()<.5?1:0;return dm}
function human(id,lv,st,plus){const C=CH[id],o={id,lv};for(const k of['hp','mp','str','vit','agi']){const[a,b]=C.g[k];o[k]=C.b[k]+Math.floor((a+b)/2*(lv-1))}
 o.mhp=o.hp;o.mmp=o.mp;o.w=CAPW[id][st];o.a=CAP.a[st];o.h=id==='lili'?0:CAP.h[st];o.s=CAP.s[st];o.plus=plus;return o}
const atk=o=>o.str+WPN[o.id][o.w].a+o.plus*4, def=o=>o.vit+ARMORS[o.a].d+HELMS[o.h].d+SHIELDS[o.s].d;
const healAmt=(k,o)=>Math.floor((rnd(18,24)+o.lv*3)*(k==='healall'?.7:1)*(WPN[o.id][o.w].heal||1));
let HETA=false;
function fight(party,id,mul){
 const d=EN[id],e={hp:Math.round(d.hp*mul),mhp:Math.round(d.hp*mul),atk:Math.round(d.atk*Math.sqrt(mul)),def:Math.round(d.def*Math.sqrt(mul)),big:!!d.big,stun:0};
 let guardT=0,turns=0;const sm=Math.sqrt(mul),spMin=d.sp?Math.round(d.sp.min*sm):0,spMax=d.sp?Math.round(d.sp.max*sm):0;
 const alive=()=>party.filter(o=>o.hp>0),heal=(o,h)=>{o.hp=Math.min(o.mhp,o.hp+h)};
 while(turns<80){turns++;
  for(const o of party){if(e.hp<=0)break;if(o.hp<=0)continue;
   const low=alive().filter(q=>q.hp<q.mhp*.45).sort((a,b)=>a.hp/a.mhp-b.hp/b.mhp),down=party.filter(q=>q.hp<=0);
   const sp=n=>SP[o.id].find(s=>s.n===n&&o.lv>=s.lv&&o.mp>=s.mp);
   const avg=alive().reduce((a,q)=>a+q.hp/q.mhp,0)/alive().length;
   if(HETA){const s=SP[o.id].find(s=>s.k==='heal'&&o.lv>=s.lv&&o.mp>=s.mp);if(s&&low.length&&low[0].hp<low[0].mhp*.3){o.mp-=s.mp;heal(low[0],healAmt('heal',o));continue}}
   else if(o.id==='sora'){let s;
    if(down.length&&(s=sp('よみがえり'))){o.mp-=s.mp;down[0].hp=Math.ceil(down[0].mhp/2);continue}
    if(avg<.6&&(s=sp('いやしのかぜ'))){o.mp-=s.mp;alive().forEach(q=>heal(q,healAmt('healall',o)));continue}
    if(low.length&&(s=sp('いやしのひかり'))){o.mp-=s.mp;heal(low[0],healAmt('heal',o));continue}
    if(e.big&&!guardT&&(s=sp('まもりのいのり'))&&o.mp>=14){o.mp-=s.mp;guardT=3;continue}
   }
   if(!HETA&&o.id==='hero'){let s;
    if(low.length&&low[0].hp<low[0].mhp*.3&&(s=sp('ほしのいのり'))){o.mp-=s.mp;low[0].hp=low[0].mhp;continue}
    if(low.length&&!party.some(q=>q.id==='sora'&&q.hp>0)&&(s=sp('いやしのひかり'))){o.mp-=s.mp;heal(low[0],healAmt('heal',o));continue}
    if((s=sp('りゅうせいぐん'))&&e.hp>40){o.mp-=s.mp;e.hp-=rnd(s.min,s.max);continue}
   }
   if(o.id==='lili'){const ss=SP.lili.filter(s=>o.lv>=s.lv&&o.mp>=s.mp);if(ss.length){const s=ss[ss.length-1];o.mp-=s.mp;e.hp-=Math.floor(rnd(s.min,s.max)*(WPN.lili[o.w].mag||1));if(s.stun&&e.hp>0&&Math.random()<(e.big?s.stun/3:s.stun))e.stun=1;continue}}
   // たたかう
   const w=WPN[o.id][o.w];let dm;const cr=o.id==='hero'?(w.el==='light'?1/10:1/24):1/40;
   if(Math.random()<cr)dm=Math.floor(atk(o)*(.9+Math.random()*.2));else dm=dmgCalc(atk(o),e.def);
   if(w.el==='fire'&&Math.random()<.35)dm=Math.floor(dm*1.4)+3;
   if(w.el==='light'&&Math.random()<.2)dm=Math.floor(dm*1.3)+2;
   if(w.el==='bolt'&&Math.random()<.3)dm=Math.floor(dm*1.4)+4;
   if(w.el==='rainbow'&&Math.random()<.3)dm=Math.floor(dm*1.6)+5;
   if(w.el==='quake'&&Math.random()<.3)dm=Math.floor(dm*1.5)+4;
   e.hp-=Math.max(0,dm);
   if(w.el==='ice'&&e.hp>0&&Math.random()<(e.big?.12:.3))e.stun=1;
  }
  if(e.hp<=0)return true;
  if(e.stun>0)e.stun--;else{
   const doubled=e.big&&e.hp<e.mhp/2&&Math.random()<.35;
   for(let n=0;n<(doubled?2:1);n++){if(!alive().length)break;
    const hurt=(o,dm)=>{if(guardT>0)dm=Math.ceil(dm*.5);o.hp=Math.max(0,o.hp-dm)};
    if(d.sp&&Math.random()<d.sp.r){if(d.sp.all)alive().forEach(o=>hurt(o,rnd(spMin,spMax)));else{const al=alive();hurt(al[rnd(0,al.length-1)],rnd(spMin,spMax))}}
    else{const al=alive(),w=al.map(o=>o.id==='gou'?3:o.id==='hero'?2:1);let r=Math.random()*w.reduce((a,b)=>a+b,0),t=al[0];for(let i=0;i<al.length;i++){r-=w[i];if(r<0){t=al[i];break}}
     if(Math.random()<1/16)continue;hurt(t,dmgCalc(e.atk,def(t)))}}
  }
  if(!alive().length)return false;
  if(guardT>0)guardT--;
 }
 return false;
}
function run(f,ids,lv,st,plus,N=400){let win=0;const reach=new Array(f.length).fill(0);
 for(let i=0;i<N;i++){const party=ids.map(id=>human(id,lv,st,plus));let ok=true;
  for(let k=0;k<f.length;k++){if(!fight(party,f[k][0],f[k][1])){ok=false;break}reach[k]++;party.forEach(o=>{if(o.hp<=0)o.hp=1})}
  if(ok)win++}
 return {win:Math.round(win/N*100),reach:reach.map(r=>Math.round(r/N*100))}}
module.exports={run,setHeta:v=>{HETA=v}};
if(require.main===module){
 // ARENA は app.js から そのまま 読む。パーティと Lv は「その ランクが ひらいた ころ」の めやす
 const P={mb:{},boss:false};
 const ARENA=new Function('P',grab(/const ARENA=\[[\s\S]*?\];/)+';return ARENA;')(P);
 const WHO={'ブロンズ':[['hero','gou','lili'],6,1,0],'シルバー':[['hero','gou','lili','sora'],10,2,1],'ゴールド':[['hero','gou','lili','sora'],13,3,1],'チャンピオン':[['hero','gou','lili','sora'],18,4,2]};
 for(const r of ARENA){const [ids,lv,st,pl]=WHO[r.n],out=[];
  for(const [h,l] of [[false,lv],[true,lv],[false,lv+2],[true,lv+2]]){HETA=h;out.push((h?'下手':'上手')+' Lv'+l+' '+run(r.f,ids,l,st,pl,400).win+'%')}
  console.log(r.n,out.join('  '))}
}
