// u起分帳 — 小橘貓虛擬寵物：自由活動、走路/跑步、隨機閒置動作、點擊說話
import { CAT_BREED } from "./cats/orange.js";
const FRAMES = CAT_BREED.frames;
const SAY = {walk:["散步散步～","去那邊看看"],run:["跑酷時間到了","衝啊"],idle:["喵～","今天記帳了嗎？"],sit:["坐一下","呼嚕呼嚕"],lie:["趴一下","休息一下"],stretch:["喵~嗚~~","爽~"],groom:["洗澡中請勿打擾","沒看過嗎"],observe:["那是什麼？","左看右看"],yawn:["哈～～有點睏","記完再睡"],sleep:["Zzz"],butt:["來呀！奴才來拍屁屁","舒服"],belly:["喵喵~癢","奴才喜歡我的小肚肚嗎？"],grabbed:["大膽奴才放我下來","喵嗚~"]};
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
 const FRAME_MS={idle:Array(5).fill(1000/7.5),sit:[160,140,200,250,1270,1270],lie:Array(11).fill(250),stretch:Array(12).fill(250),groom:Array(11).fill(1000/7.5),observe:Array(12).fill(250),yawn:[...Array(9).fill(250),750],sleep:[120,120,120,120,160,160,160,160,900,900],butt:Array(12).fill(250),belly:Array(12).fill(250)};
 const buildSeq=(ms)=>{const seq=ms.map((m,i)=>({i,ms:m}));const rev=ms.slice(0,-1).map((m,i)=>({i,ms:m})).reverse();let fill=8000-seq.reduce((t,a)=>t+a.ms,0)-rev.reduce((t,a)=>t+a.ms,0);const prev=ms.length-2,last=ms.length-1,pair=ms[prev]+ms[last];
   while(fill>=pair){seq.push({i:prev,ms:ms[prev]},{i:last,ms:ms[last]});fill-=pair;}
   if(fill>0){if(fill<=ms[last])seq[seq.length-1].ms+=fill;else seq.push({i:prev,ms:fill-ms[last]},{i:last,ms:ms[last]});}
   return seq.concat(rev);};
 const buildGroomSeq=(ms)=>{const seq=[];let total=0;const push=(f)=>{seq.push({i:f-1,ms:ms[f-1]});total+=ms[f-1];};
   for(let f=1;f<=11;f++)push(f); // 舔毛：正播1→11
   for(let f=10;f>=4;f--)push(f); // 倒敘到圖4
   for(let f=5;f<=7;f++)push(f); // 再正播到圖7
   let cur=7,dir=-1;const finalCost=(c)=>{let s=0;for(let f=c-1;f>=2;f--)s+=ms[f-1];return s;};
   while(true){let nxt=cur+dir;if(nxt<4){nxt=5;dir=1;}if(nxt>7){nxt=6;dir=-1;}
     if(total+ms[nxt-1]+finalCost(nxt)>8000)break;
     push(nxt);cur=nxt;if(cur===4)dir=1;if(cur===7)dir=-1;} // 圖4–7來回重複補齊
   for(let f=cur-1;f>=2;f--)push(f); // 最後倒敘到圖2
   const rem=8000-total;if(rem>0&&seq.length)seq[seq.length-1].ms+=rem;
   return seq;};
 const REST_SEQ=Object.fromEntries(Object.entries(FRAME_MS).map(([k,ms])=>[k,k==="groom"?buildGroomSeq(ms):buildSeq(ms)]));
 let seqIdx=0,seqAcc=0;
 const ONCE=new Set(["sit","lie"]);
 const clamp=()=>{x=Math.max(0,Math.min(viewW-W,x));y=Math.max(56,Math.min(viewH-NAV-H,y));};
 const setState=(s,now,dur)=>{state=s;frame=0;frameAcc=0;frameDir=1;seqIdx=0;seqAcc=0;stateUntil=now+dur;};
 const pickTarget=(now)=>{
   tx=10+Math.random()*Math.max(10,viewW-W-20);
   ty=70+Math.random()*Math.max(10,viewH-NAV-H-90);
   const dist=Math.hypot(tx-x,ty-y);
   const run=dist>viewW*0.45&&Math.random()<0.5;
   speed=run?210:85; setState(run?"run":"walk",now,1e9);
   if(Math.abs(tx-x)>4) dir=tx<x?-1:1;
 };
 const fps={walk:11,run:9,idle:7.5,sit:3,lie:4,stretch:4,groom:7.5,observe:4,yawn:4,sleep:1.5,butt:4,belly:4,grabbed:6};
 const rest=(now)=>{
   const acts=["idle","sit","lie","stretch","groom","observe","yawn","sleep","butt","belly"];
   const s=acts[Math.floor(Math.random()*acts.length)];
   const dur=8000; // 停留動作全8秒，走路/跑步不變
   if(s==="observe"){queued="sit";queuedDur=dur;setState(s,now,8000);} // 觀察8秒後接坐下8秒；被抓只在長按拖曳
   else{queued=null;setState(s,now,8000);} // 全部停留動作正播、最後兩張補齊、倒敘，總計8秒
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
   if(REST_SEQ[eff]&&eff===state&&!drag){
     const seq=REST_SEQ[eff];seqAcc+=dt*1000;
     while(seqIdx<seq.length-1&&seqAcc>=seq[seqIdx].ms){seqAcc-=seq[seqIdx].ms;seqIdx++;}
     frame=seq[seqIdx].i;
   } else {
   frameAcc+=dt*fps[eff];
   while(frameAcc>=1){frameAcc-=1;frame=(frame+1)%frames.length;}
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
   say(top?["呼嚕呼嚕","舒服"][Math.floor(Math.random()*2)]:lines[Math.floor(Math.random()*lines.length)]);
   navigator.vibrate?.(10);
   drag={dx:e.clientX-x,dy:e.clientY-y,moved:false,grabbed:false,t:performance.now(),sx:e.clientX,sy:e.clientY,vx:0,lastX:e.clientX,lastT:performance.now(),
     timer:setTimeout(()=>{if(drag){drag.grabbed=true;frame=0;frameAcc=0;frameDir=1;navigator.vibrate?.(15);say(SAY.grabbed[Math.floor(Math.random()*SAY.grabbed.length)],1800);}},1000)};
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
   if(wasGrabbed){say(SAY.grabbed[Math.floor(Math.random()*SAY.grabbed.length)],2000);rest(performance.now());}
   // 速點對話已在 pointerdown 立刻顯示，放開不重複、不等待
 };
 addEventListener("pointerup",endDrag);
 addEventListener("pointercancel",endDrag);
}
