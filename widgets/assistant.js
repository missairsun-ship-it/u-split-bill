// u起分帳 — 小橘貓虛擬寵物：自由活動、走路/跑步、隨機閒置動作、點擊說話
import { CAT_BREED } from "./cats/orange.js";
const FRAMES = CAT_BREED.frames;
const SAY = {walk:["散步散步～","去那邊看看"],run:["衝呀！","追我呀"],idle:["喵～","今天記帳了嗎？"],sit:["坐一下","呼嚕呼嚕"],lie:["趴一下","休息一下"],stretch:["伸懶腰～","精神來了"],groom:["洗臉臉","乾乾淨淨"],observe:["那是什麼？","左看右看"],yawn:["哈～～有點睏","記完再睡"],sleep:["呼～睡著了","Zzz…"],grabbed:["放我下來啦","喵嗚～"]};
let raf=null;
let mountedTripId=null; // 單例：重畫/換頁不重建貓，避免座標隨機重設瞬移
export function mountAssistant(route){
 const existing=document.querySelector(".cat-assistant");
 if(!route.tripId){existing?.remove();if(raf){cancelAnimationFrame(raf);raf=null;}mountedTripId=null;return;}
 if(existing&&raf){mountedTripId=route.tripId;return;} // 已在畫面上：保留座標/狀態/目的地，不重建
 existing?.remove();
 if(raf){cancelAnimationFrame(raf);raf=null;}
 mountedTripId=route.tripId;
 const el=document.createElement("div"); el.className="cat-assistant";
 el.innerHTML=`<div class="cat-bubble" hidden></div><img class="cat-img" alt="小橘貓">`;
 document.body.appendChild(el);
 const img=el.querySelector(".cat-img"), bubble=el.querySelector(".cat-bubble");
 el.style.transition="none";bubble.style.position="absolute";bubble.style.bottom="100%";bubble.style.left="0";bubble.style.whiteSpace="nowrap"; // 對話框不占版面，出現/消失不推擠貓
 Object.values(FRAMES).flat().forEach(s=>{const i=new Image();i.src=s;});
 const W=120,H=120,NAV=84;
 let viewW=innerWidth,viewH=innerHeight; // 穩定邊界：手機網址列伸縮改 innerHeight 時不把貓 clamp 瞬移
 addEventListener("resize",()=>{if(Math.abs(innerWidth-viewW)>40){viewW=innerWidth;viewH=innerHeight;}else{viewW=innerWidth;viewH=Math.max(viewH,innerHeight);}});
 let x=Math.random()*Math.max(10,viewW-W-20), y=viewH-NAV-H-20;
 try{const saved=JSON.parse(sessionStorage.getItem("uqsz2:cat-pos")||"null");if(saved&&Date.now()-saved.t<3600000){x=saved.x;y=saved.y;}}catch{} // 重載/更新後回原位，不隨機瞬移
 el.style.left="0px";el.style.top="0px";el.style.right="auto";el.style.bottom="auto";el.style.transform=`translate3d(${x}px,${y}px,0)`;
 let tx=x,ty=y,dir=1,state="idle",frame=0,frameAcc=0,frameDir=1,sway=0,stateUntil=0,speed=0,last=performance.now(),drag=null,queued=null,queuedDur=0;
 const SLEEP_SEQ=[...Array(4)].map((_,i)=>({i,ms:120})).concat([...Array(4)].map((_,k)=>({i:4+k,ms:160})),Array.from({length:10},()=>[{i:8,ms:900},{i:9,ms:900}]).flat(),[{i:8,ms:900}],[...Array(4)].map((_,k)=>({i:7-k,ms:160})),[...Array(4)].map((_,k)=>({i:3-k,ms:120}))); // 睡覺新素材10格：站蹲1-4格120ms、趴蜷5-8格160ms、9-10迴環10次900ms、倒敘9→1（圖10不延長）
 const SLEEP_DUR=SLEEP_SEQ.reduce((t,s)=>t+s.ms,0); let sleepIdx=0,sleepAcc=0;
 const ONCE=new Set(["sit","lie"]); // 伸懶腰/觀察/打哈欠倒敘回圖2來回，舔毛循環回圖2，被抓循環+搖晃
 const clamp=()=>{x=Math.max(0,Math.min(viewW-W,x));y=Math.max(56,Math.min(viewH-NAV-H,y));};
 const setState=(s,now,dur)=>{state=s;frame=0;frameAcc=0;frameDir=1;sleepIdx=0;sleepAcc=0;stateUntil=now+dur;};
 const pickTarget=(now)=>{
   tx=10+Math.random()*Math.max(10,viewW-W-20);
   ty=70+Math.random()*Math.max(10,viewH-NAV-H-90);
   const dist=Math.hypot(tx-x,ty-y);
   const run=dist>viewW*0.45&&Math.random()<0.5;
   speed=run?210:85; setState(run?"run":"walk",now,1e9);
   if(Math.abs(tx-x)>4) dir=tx<x?-1:1;
 };
 const fps={walk:11,run:9,idle:7,sit:3,lie:4,stretch:4,groom:7.5,observe:4,yawn:4,sleep:1.5,grabbed:6};
 const rest=(now)=>{
   const acts=["idle","sit","lie","stretch","groom","observe","yawn","sleep"];
   const s=acts[Math.floor(Math.random()*acts.length)];
   const dur=8000+Math.random()*7000;
   if(s==="observe"){queued="sit";queuedDur=dur;setState(s,now,31000/fps.observe);} // 觀察倒敘回圖2再正播一輪後接坐下 // 觀察播完馬上接坐下，再停留呼吸；被抓只在長按拖曳
   else{queued=null;setState(s,now,s==="sleep"?SLEEP_DUR:dur);} // 睡覺播完整段（進睡+迴環10次+倒敘起來）才結束
 };
 rest(performance.now());
 function tick(now){
   if(!document.body.contains(el)){raf=null;return;}
   let dt=Math.max(0,Math.min(0.05,(now-last)/1000)); last=now; // 統一時間管理，休眠回來不瞬移
   if(!drag){
     if(state==="walk"||state==="run"){
       const dx=tx-x,dy=ty-y,dist=Math.hypot(dx,dy),step=speed*dt;
       if(dist<=step||dist<2){x=tx;y=ty;rest(now);}
       else{x+=dx/dist*step;y+=dy/dist*step;if(Math.abs(dx)>4)dir=dx<0?-1:1;}
     } else if(now>=stateUntil){ if(queued){const q=queued;queued=null;setState(q,now,queuedDur);} else Math.random()<0.75?pickTarget(now):rest(now); }
   }
   const eff=(drag&&drag.grabbed)?"grabbed":state;
   const frames=FRAMES[eff],lastF=frames.length-1;
   if(eff==="sleep"){ // 區段速度：照 SLEEP_SEQ 每格停留時間推進
     sleepAcc+=dt*1000;
     while(sleepIdx<SLEEP_SEQ.length-1&&sleepAcc>=SLEEP_SEQ[sleepIdx].ms){sleepAcc-=SLEEP_SEQ[sleepIdx].ms;sleepIdx++;}
     frame=SLEEP_SEQ[sleepIdx].i;
   } else {
   frameAcc+=dt*fps[eff];
   while(true){
     const cost=(eff==="yawn"&&frame===lastF&&frameDir>0)?3:1; // 打哈欠圖10停留3倍再倒敘
     if(frameAcc<cost)break;
     frameAcc-=cost;
     if(ONCE.has(eff))frame=Math.min(frame+1,lastF);
     else if(eff==="groom")frame=frame>=lastF?1:frame+1; // 舔毛結束循環回圖2
     else if(eff==="stretch"||eff==="observe"||eff==="yawn"){ // 結束倒敘回圖2再正播，端點不重複停留
       if(frameDir>0){if(frame>=lastF){frameDir=-1;frame=lastF-1;}else frame++;}
       else{if(frame<=1){frameDir=1;frame=2;}else frame--;}
     }
     else frame=(frame+1)%frames.length;
   }
   }
   clamp();
   el.style.left="0px";el.style.top="0px";el.style.right="auto";el.style.bottom="auto";el.style.transition="none";
   el.style.transform=`translate3d(${x}px,${y}px,0)`;
   const sc=eff==="grabbed"?1.35:1;
   // 被抓左右拖移搖晃：依拖移速度傾斜(上限28度)，放開慢慢停
   if(eff==="grabbed"){const target=Math.max(-28,Math.min(28,(drag.vx||0)*0.04));sway+=(target-sway)*Math.min(1,dt*8);drag.vx=(drag.vx||0)*Math.pow(0.02,dt);}
   else{sway+=(0-sway)*Math.min(1,dt*6);if(Math.abs(sway)<0.05)sway=0;}
   const still=eff==="sit"||eff==="lie"||(ONCE.has(eff)&&frame>=frames.length-1); const b=still?Math.sin(now/620):0; // 靜止停留呼吸；待機呼吸幅度0不加，走/跑/被抓不加
   img.style.transform=`rotate(${sway}deg) scaleX(${(dir<0?-sc:sc)*(1+0.018*b)}) scaleY(${sc*(1+0.022*b)})`;img.style.transformOrigin=eff==="grabbed"?"50% 12%":still?"50% 68%":"50% 100%"; // 被抓以頭頂為支點搖晃；呼吸以肚子為中心
   const src=frames[frame]; if(img.dataset.src!==src){img.src=src;img.dataset.src=src;}
   if(!tick._save||now-tick._save>500){tick._save=now;try{sessionStorage.setItem("uqsz2:cat-pos",JSON.stringify({x,y,t:Date.now()}));}catch{}}
   raf=requestAnimationFrame(tick);
 }
 raf=requestAnimationFrame(tick);
 const say=(txt,ms=2600)=>{bubble.hidden=false;bubble.textContent=txt;clearTimeout(bubble._t);bubble._t=setTimeout(()=>bubble.hidden=true,ms);};
 img.addEventListener("contextmenu",e=>e.preventDefault());
 img.addEventListener("selectstart",e=>e.preventDefault());
 img.draggable=false;
 img.addEventListener("pointerdown",e=>{
   e.preventDefault(); img.setPointerCapture?.(e.pointerId);
   const rect=img.getBoundingClientRect(),top=(e.clientY-rect.top)/rect.height<0.45;
   const lines=SAY[state]||SAY.idle;
   say(top?"呼嚕呼嚕，摸頭舒服":lines[Math.floor(Math.random()*lines.length)]);
   navigator.vibrate?.(10);
   drag={dx:e.clientX-x,dy:e.clientY-y,moved:false,grabbed:false,t:performance.now(),sx:e.clientX,sy:e.clientY,vx:0,lastX:e.clientX,lastT:performance.now(),
     timer:setTimeout(()=>{if(drag){drag.grabbed=true;frame=0;frameAcc=0;frameDir=1;navigator.vibrate?.(15);say("放我下來啦",1800);}},1000)};
 });
 addEventListener("pointermove",e=>{
   if(!drag)return;
   if(!drag.grabbed){if(Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)>10){clearTimeout(drag.timer);}return;}
   drag.moved=true;const nowM=performance.now(),dtM=Math.max(1,nowM-drag.lastT)/1000;drag.vx=drag.vx*0.6+((e.clientX-drag.lastX)/dtM)*0.4;drag.lastX=e.clientX;drag.lastT=nowM;x=e.clientX-drag.dx;y=e.clientY-drag.dy;clamp();
 });
 const endDrag=e=>{
   if(!drag)return; clearTimeout(drag.timer);
   const wasGrabbed=drag.grabbed, dur=performance.now()-drag.t;
   drag=null;
   if(wasGrabbed){say("放我下來啦",2000);rest(performance.now());}
   // 速點對話已在 pointerdown 立刻顯示，放開不重複、不等待
 };
 addEventListener("pointerup",endDrag);
 addEventListener("pointercancel",endDrag);
}
