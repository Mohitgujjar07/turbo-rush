
"use strict";
(function(){

// ===================== ELEMENTS =====================
var canvas=document.getElementById("game"),ctx=canvas.getContext("2d");
var W=canvas.width,H=canvas.height,stage=document.getElementById("stage");
var ov=document.getElementById("ov"),stBtn=document.getElementById("stBtn");
var scEl=document.getElementById("sc"),bsEl=document.getElementById("bs"),tlEl=document.getElementById("tl");
var fsEl=document.getElementById("fs"),cdEl=document.getElementById("cd"),flashEl=document.getElementById("flash");
var lvBadge=document.getElementById("lvBadge"),spEl=document.getElementById("sp"),sbarF=document.getElementById("sbarF");
var crashIc=document.getElementById("crashIc"),lbEl=document.getElementById("lb"),lbTbl=document.getElementById("lbTbl");
var levelUpEl=document.getElementById("levelUp"),livesEl=document.getElementById("lives");
var pwShieldEl=document.getElementById("pwShield"),pwNitroEl=document.getElementById("pwNitro"),pwSlowEl=document.getElementById("pwSlow");
var pauseBtn=document.getElementById("pauseBtn"),muteBtn=document.getElementById("muteBtn"),fpsEl=document.getElementById("fps");
var touchCtrl=document.getElementById("touchCtrl");

function fitCanvas(){var mH=window.innerHeight-16,mW=window.innerWidth-16,s=Math.min(mH/H,mW/W,1.1);stage.style.width=(W*s)+"px";stage.style.height=(H*s)+"px";canvas.style.width=(W*s)+"px";canvas.style.height=(H*s)+"px"}
window.addEventListener("resize",fitCanvas);fitCanvas();

// ===================== CONFIG =====================
var DIF={
  easy:{sp:2.5,maxSp:4.5,ramp:.0008,interval:380,minInt:300,tfac:.85,lives:5,label:"EASY",color:"#4ade80"},
  medium:{sp:4,maxSp:8,ramp:.002,interval:220,minInt:150,tfac:.6,lives:3,label:"MEDIUM",color:"#ffd23f"},
  hard:{sp:5.5,maxSp:11,ramp:.0035,interval:150,minInt:85,tfac:.45,lives:2,label:"HARD",color:"#ef4444"}
};
var diff="easy",cfg=DIF.easy;

// Car colors
var CAR_COLORS=[{n:"Red",c:"#ff512f"},{n:"Blue",c:"#3b82f6"},{n:"Green",c:"#10b981"},{n:"Purple",c:"#8b5cf6"},{n:"Cyan",c:"#06b6d4"},{n:"Gold",c:"#f59e0b"}];
var pColor="#ff512f";

// Settings
var settings={sound:true,particles:true,shake:true,fps:false,touch:true};

// Road
var RM=44,RX=RM,RW=W-RM*2,LANES=4,LW=RW/LANES;
function lC(i){return RX+LW*(i+.5)}
var CW=38,CH=68;

// ===================== STATE =====================
var P,T,coins,pups,pt,debris,sc,best,run,pause,spd,st,fr,shk,bf,lives,level,levelThresh,distance;
var road={offset:0,curve:0,curveTarget:0,curveTimer:0};
var weather={type:"clear",rainDrops:[],fogAlpha:0,timer:0};
var timeOfDay={phase:0,darkness:0}; // 0=day,1=night
var pwActive={shield:0,nitro:0,slow:0}; // remaining frames
var speedLines=[];

function lbKey(){return"tr_lb_"+diff}
function loadLB(){try{return JSON.parse(localStorage.getItem(lbKey())||"[]")}catch(e){return[]}}
function saveLB(arr){localStorage.setItem(lbKey(),JSON.stringify(arr))}
function loadBest(){best=parseInt(localStorage.getItem("tr_best_"+diff)||"0",10);bsEl.textContent=best}

function reset(){
  P={x:lC(1.5),y:H-120,vx:0,tilt:0,alive:true,invuln:0};
  T=[];coins=[];pups=[];pt=[];debris=[];speedLines=[];
  road={offset:0,curve:0,curveTarget:0,curveTimer:0};
  weather={type:"clear",rainDrops:[],fogAlpha:0,timer:600+Math.random()*600};
  timeOfDay={phase:0,darkness:0};
  pwActive={shield:0,nitro:0,slow:0};
  sc=0;spd=cfg.sp;st=0;fr=0;shk=0;bf=0;lives=cfg.lives;level=1;levelThresh=500;distance=0;pause=false;
  loadBest();updateLives();updatePwUI();
}

function updateLives(){
  livesEl.innerHTML="";
  for(var i=0;i<cfg.lives;i++){
    var d=document.createElement("div");d.className="life"+(i<lives?" on":"");livesEl.appendChild(d);
  }
}

function updatePwUI(){
  pwShieldEl.classList.toggle("show",pwActive.shield>0);
  pwNitroEl.classList.toggle("show",pwActive.nitro>0);
  pwSlowEl.classList.toggle("show",pwActive.slow>0);
}

// ===================== SCENERY =====================
var scenery=[];
function addScenery(y){
  var side=Math.random()<.5?-1:1;
  var x=side<0?RX-10+Math.random()*15:RX+RW+Math.random()*15;
  var type=Math.random();
  if(type<.15){scenery.push({x:x,y:y,type:"sign",s:14})}
  else if(type<.3){scenery.push({x:x,y:y,type:"rock",s:8+Math.random()*8})}
  else{scenery.push({x:x,y:y,type:"tree",s:16+Math.random()*14,h:80+Math.random()*50})}
}

// ===================== TRAFFIC VARIETY =====================
var TC=["#3b82f6","#10b981","#f59e0b","#8b5cf6","#ec4899","#06b6d4","#a78bfa"];
function spawnT(){
  var recent=[];
  for(var i=0;i<T.length;i++){if(T[i].y<280)recent.push(T[i].lane)}
  var ln,tries=0;
  do{ln=Math.floor(Math.random()*LANES);tries++}
  while(recent.indexOf(ln)>=0&&tries<12&&recent.length>=LANES-1);
  var r=Math.random(),type,w,h,col,sf;
  if(r<.15){type="truck";w=CW+10;h=CH+30;col="#555";sf=cfg.tfac*.7}
  else if(r<.25){type="bus";w=CW+6;h=CH+20;col="#f59e0b";sf=cfg.tfac*.65}
  else{type="car";w=CW;h=CH;col=TC[Math.floor(Math.random()*TC.length)];sf=cfg.tfac+Math.random()*.25}
  T.push({lane:ln,x:lC(ln),y:-h,w:w,h:h,col:col,type:type,sf:sf,wob:Math.random()*6.28});
}

// ===================== COINS & POWERUPS =====================
function spawnCoin(){
  var ln=Math.floor(Math.random()*LANES);
  coins.push({x:lC(ln),y:-20,collected:false,wob:0});
}
function spawnPup(){
  var ln=Math.floor(Math.random()*LANES);
  var types=["shield","nitro","slow"],t=types[Math.floor(Math.random()*types.length)];
  var cols={shield:"#38bdf8",nitro:"#ff8a00",slow:"#a78bfa"};
  pups.push({x:lC(ln),y:-30,type:t,col:cols[t],wob:0});
}

// ===================== PARTICLES =====================
function emit(x,y,c,n,s){
  if(!settings.particles)return;
  n=n||6;s=s||4;
  for(var i=0;i<n;i++)pt.push({x:x,y:y,vx:(Math.random()-.5)*s,vy:(Math.random()-.5)*s-1,life:1,c:c,sz:2+Math.random()*3});
}
function emitDebris(x,y,c){
  if(!settings.particles)return;
  for(var i=0;i<8;i++)debris.push({x:x,y:y,vx:(Math.random()-.5)*10,vy:(Math.random()-.5)*10-3,life:1,c:c,sz:4+Math.random()*6,rot:Math.random()*6.28,vr:(Math.random()-.5)*.4});
}

// ===================== AUDIO =====================
var audioCtx,muted=false,engineInterval=null,bgInterval=null;
function initAudio(){if(!audioCtx){try{audioCtx=new(window.AudioContext||window.webkitAudioContext)()}catch(e){}}if(audioCtx&&audioCtx.state==="suspended")audioCtx.resume()}
function beep(f,d,t,v,sl){t=t||"square";v=v||.12;sl=sl||0;if(muted||!audioCtx)return;try{var o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=t;o.frequency.value=f;if(sl)o.frequency.exponentialRampToValueAtTime(Math.max(20,f+sl),audioCtx.currentTime+d);g.gain.setValueAtTime(v,audioCtx.currentTime);g.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+d);o.connect(g);g.connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+d)}catch(e){}}
function playCrash(){if(muted||!audioCtx)return;try{var b=audioCtx.createBuffer(1,audioCtx.sampleRate*.4,audioCtx.sampleRate),dt=b.getChannelData(0);for(var i=0;i<dt.length;i++)dt[i]=(Math.random()*2-1)*Math.pow(1-i/dt.length,2);var s=audioCtx.createBufferSource();s.buffer=b;var g=audioCtx.createGain();g.gain.setValueAtTime(.35,audioCtx.currentTime);g.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+.4);var f=audioCtx.createBiquadFilter();f.type="lowpass";f.frequency.value=900;s.connect(f);f.connect(g);g.connect(audioCtx.destination);s.start()}catch(e){}}
function playCoin(){beep(880,.08,"sine",.1);setTimeout(function(){beep(1320,.08,"sine",.1)},60)}
function playPup(){beep(440,.1,"sine",.12);setTimeout(function(){beep(660,.1,"sine",.12)},80);setTimeout(function(){beep(880,.15,"sine",.12)},160)}
function playLevelUp(){beep(523,.12,"sine",.15);setTimeout(function(){beep(659,.12,"sine",.15)},100);setTimeout(function(){beep(784,.12,"sine",.15)},200);setTimeout(function(){beep(1047,.2,"sine",.15)},300)}
function playCountdown(n){beep(n===0?880:440,.15,"sine",.18)}
function playNearMiss(){beep(300,.06,"sine",.04)}
function startEngine(){stopEngine();if(muted)return;engineInterval=setInterval(function(){if(!run||pause)return;beep(50+spd*10,.05,"sawtooth",.02)},85)}
function stopEngine(){if(engineInterval){clearInterval(engineInterval);engineInterval=null}}

// ===================== INPUT =====================
var keys={},ts=0;
window.addEventListener("keydown",function(e){keys[e.key.toLowerCase()]=true;if(e.key.toLowerCase()==="p"&&run)togglePause();if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].indexOf(e.key)>=0)e.preventDefault()});
window.addEventListener("keyup",function(e){keys[e.key.toLowerCase()]=false});

// Touch controls
function tcAdd(id,dir){var el=document.getElementById(id);el.addEventListener("touchstart",function(e){e.preventDefault();ts=dir},{passive:false});el.addEventListener("touchend",function(e){e.preventDefault();ts=0},{passive:false})}
tcAdd("tcL",-1);tcAdd("tcR",1);
var tcBoost=document.getElementById("tcB");
tcBoost.addEventListener("touchstart",function(e){e.preventDefault();keys.arrowup=true},{passive:false});
tcBoost.addEventListener("touchend",function(e){e.preventDefault();keys.arrowup=false},{passive:false});

// Canvas tap steering (when touch controls hidden)
canvas.addEventListener("touchstart",function(e){
  if(!settings.touch){e.preventDefault();var t=e.touches[0],r=canvas.getBoundingClientRect();ts=(t.clientX-r.left)/r.width<.5?-1:1;keys.arrowup=true;initAudio()}
},{passive:false});
canvas.addEventListener("touchend",function(){if(!settings.touch){ts=0;keys.arrowup=false}},{passive:false});

// Difficulty buttons
var dbs=document.querySelectorAll(".db");
for(var i=0;i<dbs.length;i++)dbs[i].addEventListener("click",function(){
  for(var j=0;j<dbs.length;j++)dbs[j].classList.remove("on");this.classList.add("on");
  diff=this.getAttribute("data-d");cfg=DIF[diff];loadBest();renderLB();
});

// Car color picker
var cRow=document.getElementById("cRow");
for(var i=0;i<CAR_COLORS.length;i++){
  (function(cc){var b=document.createElement("div");b.className="cb"+(i===0?" on":"");b.style.background=cc.c;b.title=cc.n;
  b.addEventListener("click",function(){cRow.querySelectorAll(".cb").forEach(function(c){c.classList.remove("on")});this.classList.add("on");pColor=cc.c});
  cRow.appendChild(b)})(CAR_COLORS[i]);
}

// Settings buttons
var sbs=document.querySelectorAll(".sb");
for(var i=0;i<sbs.length;i++)sbs[i].addEventListener("click",function(){
  var s=this.getAttribute("data-s");settings[s]=!settings[s];this.classList.toggle("on",settings[s]);
  if(s==="sound"){muted=!settings.sound;muteBtn.textContent=muted?"MUTE":"SOUND";if(muted)stopEngine();else if(run)startEngine()}
  if(s==="fps")fpsEl.style.display=settings.fps?"block":"none";
  if(s==="touch")touchCtrl.style.display=settings.touch&&run?"block":"none";
});

muteBtn.addEventListener("click",function(){muted=!muted;muteBtn.textContent=muted?"MUTE":"SOUND";settings.sound=!muted;document.querySelector('[data-s="sound"]').classList.toggle("on",settings.sound);if(muted)stopEngine();else if(run)startEngine()});
pauseBtn.addEventListener("click",function(){if(run)togglePause()});

function togglePause(){
  pause=!pause;
  if(pause){ov.classList.remove("hide");tlEl.textContent="Paused";crashIc.style.display="none";fsEl.style.display="none";stBtn.textContent="RESUME";stopEngine()}
  else{ov.classList.add("hide");startEngine()}
}

// ===================== LEADERBOARD ====================
function renderLB(){
  var lb=loadLB();lbEl.style.display=lb.length>0?"block":"none";
  if(!lb.length)return;
  var html='<tr class="hd"><td>#</td><td>SCORE</td><td>LV</td><td>DIST</td></tr>';
  for(var i=0;i<Math.min(5,lb.length);i++){
    var e=lb[i];html+='<tr><td>'+(i+1)+'</td><td>'+e.sc+'</td><td>'+e.lv+'</td><td>'+e.dist+'m</td></tr>';
  }
  lbTbl.innerHTML=html;
}

function addToLB(){
  var lb=loadLB();lb.push({sc:Math.floor(sc),lv:level,dist:Math.floor(distance)+"m"});
  lb.sort(function(a,b){return b.sc-a.sc});lb=lb.slice(0,5);saveLB(lb);renderLB();
}

// ===================== SHADE =====================
function sh(hex,amt){var c=hex.replace("#","");if(c.length===3)c=c[0]+c[0]+c[1]+c[1]+c[2]+c[2];var r=parseInt(c.substr(0,2),16),g=parseInt(c.substr(2,2),16),b=parseInt(c.substr(4,2),16);r=Math.max(0,Math.min(255,r+amt));g=Math.max(0,Math.min(255,g+amt));b=Math.max(0,Math.min(255,b+amt));return"#"+("0"+r.toString(16)).slice(-2)+("0"+g.toString(16)).slice(-2)+("0"+b.toString(16)).slice(-2)}
function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}

// ===================== DRAW BACKGROUND ====================
function drawBg(){
  var baseDark=timeOfDay.darkness;
  var r=Math.floor(26-baseDark*20),gC=Math.floor(61-baseDark*40),bC=Math.floor(26-baseDark*15);
  var tg=ctx.createLinearGradient(0,0,0,H);
  tg.addColorStop(0,"rgb("+r+","+(gC)+","+(bC)+")");
  tg.addColorStop(.5,"rgb("+Math.floor(r*.9)+","+Math.floor(gC*.9)+","+Math.floor(bC*.9)+")");
  tg.addColorStop(1,"rgb("+Math.floor(r*.8)+","+Math.floor(gC*.8)+","+Math.floor(bC*.8)+")");
  ctx.fillStyle=tg;ctx.fillRect(0,0,W,H);
  var s=44,off=(road.offset*.4)%(s*2);
  for(var y=-s*2+off;y<H;y+=s*2){ctx.fillStyle="rgba(0,0,0,.12)";ctx.fillRect(0,y,W,s)}
  for(var i=0;i<scenery.length;i++)drawScenery(scenery[i]);
  if(weather.type==="rain")drawRain();
  if(weather.fogAlpha>0){ctx.fillStyle="rgba(180,180,200,"+weather.fogAlpha+")";ctx.fillRect(0,0,W,H)}
}

function drawScenery(sc){
  var dark=timeOfDay.darkness;
  if(sc.type==="tree"){
    ctx.fillStyle=sh("#3a2510",-dark*30);ctx.fillRect(sc.x-2,sc.y+sc.s*.3,4,sc.s*.5);
    ctx.fillStyle="hsl("+sc.h+",45%,"+(28-dark*15)+"%)";ctx.beginPath();ctx.arc(sc.x,sc.y,sc.s*.65,0,6.283);ctx.fill();
    ctx.fillStyle="hsl("+sc.h+",50%,"+(36-dark*15)+"%)";ctx.beginPath();ctx.arc(sc.x-3,sc.y-3,sc.s*.45,0,6.283);ctx.fill();
  }else if(sc.type==="rock"){
    ctx.fillStyle=sh("#555",-dark*30);ctx.beginPath();ctx.arc(sc.x,sc.y,sc.s,0,6.283);ctx.fill();
    ctx.fillStyle=sh("#777",-dark*30);ctx.beginPath();ctx.arc(sc.x-sc.s*.3,sc.y-sc.s*.2,sc.s*.6,0,6.283);ctx.fill();
  }else{
    ctx.fillStyle="#555";ctx.fillRect(sc.x-1.5,sc.y-4,3,sc.s*.9);
    ctx.fillStyle=sh("#222",-dark*20);rr(sc.x-sc.s*.5,sc.y-sc.s*.35,sc.s,sc.s*.5,3);ctx.fill();
    ctx.fillStyle=sh("#ff512f",-dark*20);rr(sc.x-sc.s*.45,sc.y-sc.s*.3,sc.s*.9,sc.s*.15,2);ctx.fill();
  }
}

function drawRain(){
  for(var i=0;i<weather.rainDrops.length;i++){
    var d=weather.rainDrops[i];
    ctx.strokeStyle="rgba(150,180,220,.5)";ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(d.x,d.y);ctx.lineTo(d.x-2,d.y+8);ctx.stroke();
  }
}

// ===================== DRAW ROAD ====================
function drawRoad(){
  var cx=road.curve*(W*.15); // center shift from curve
  var ag=ctx.createLinearGradient(RX+cx,0,RX+RW+cx,0);
  ag.addColorStop(0,"#3a3a46");ag.addColorStop(.5,"#42424f");ag.addColorStop(1,"#3a3a46");
  ctx.fillStyle=ag;ctx.fillRect(RX+cx,0,RW,H);
  // rumble strips
  var stp=18,so=road.offset%(stp*2);
  for(var y=-stp*2+so;y<H;y+=stp*2){
    ctx.fillStyle="#cc3322";ctx.fillRect(RX+cx-6,y,4,stp);ctx.fillRect(RX+RW+cx+2,y,4,stp);
    ctx.fillStyle="#e8e8e8";ctx.fillRect(RX+cx-6,y+stp,4,stp);ctx.fillRect(RX+RW+cx+2,y+stp,4,stp);
  }
  ctx.fillStyle="rgba(230,230,230,.7)";ctx.fillRect(RX+cx-2,0,2,H);ctx.fillRect(RX+RW+cx,0,2,H);
  ctx.fillStyle="rgba(255,225,77,.85)";
  var dH=32,gp=24,sp2=dH+gp,of=road.offset%sp2;
  for(var i=1;i<LANES;i++){var x=RX+LW*i+cx;for(var y=-sp2+of;y<H;y+=sp2)ctx.fillRect(x-2,y,4,dH)}
  // vignette
  var v=ctx.createRadialGradient(W/2,H/2,H*.3,W/2,H/2,H*.72);v.addColorStop(0,"rgba(0,0,0,0)");v.addColorStop(1,"rgba(0,0,0,"+(.3+timeOfDay.darkness*.2)+")");ctx.fillStyle=v;ctx.fillRect(0,0,W,H);
  // night overlay
  if(timeOfDay.darkness>.1){ctx.fillStyle="rgba(0,0,15,"+(timeOfDay.darkness*.35)+")";ctx.fillRect(0,0,W,H)}
}

// ===================== DRAW CAR ====================
function drawCar(cx,cy,col,isP,tilt,w,h){
  w=w||CW;h=h||CH;tilt=tilt||0;
  ctx.save();ctx.translate(cx,cy);ctx.rotate(tilt);
  var x=-w/2,y=-h/2;
  ctx.fillStyle="rgba(0,0,0,.35)";rr(x+3,y+5,w,h,9);ctx.fill();
  var bg=ctx.createLinearGradient(x,0,x+w,0);
  bg.addColorStop(0,sh(col,-35));bg.addColorStop(.3,col);bg.addColorStop(.5,sh(col,18));bg.addColorStop(.7,col);bg.addColorStop(1,sh(col,-35));
  ctx.fillStyle=bg;rr(x,y,w,h,9);ctx.fill();
  // windshield
  ctx.fillStyle="rgba(20,35,55,.92)";rr(x+5,y+9,w-10,14,3);ctx.fill();
  ctx.fillStyle="rgba(120,180,220,.2)";rr(x+7,y+10,w-18,4,2);ctx.fill();
  ctx.fillStyle=sh(col,-18);rr(x+5,y+25,w-10,h-52,3);ctx.fill();
  ctx.fillStyle="rgba(20,35,55,.88)";rr(x+5,y+h-26,w-10,13,3);ctx.fill();
  if(isP){
    ctx.fillStyle="rgba(255,255,255,.7)";ctx.fillRect(x+w/2-2,y+4,4,h-8);
    ctx.fillStyle="rgba(255,255,255,.9)";ctx.beginPath();ctx.arc(x+w/2,y+h/2,5,0,6.283);ctx.fill();
    ctx.fillStyle="#111";ctx.font="bold 8px Arial";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText("7",x+w/2,y+h/2);ctx.textAlign="left";ctx.textBaseline="alphabetic";
    if(bf>0||pwActive.nitro>0){ctx.shadowColor="#ff8a00";ctx.shadowBlur=22*Math.max(bf,pwActive.nitro>0?.5:0);ctx.fillStyle="rgba(255,138,0,"+(.3*Math.max(bf,pwActive.nitro>0?.5:0))+")";rr(x,y,w,h,9);ctx.fill();ctx.shadowBlur=0}
    if(pwActive.shield>0){ctx.strokeStyle="rgba(56,189,248,"+(.4+.3*Math.sin(fr*.1))+")";ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,w*.85,0,6.283);ctx.stroke()}
    if(P.invuln>0&&Math.floor(fr/4)%2===0){ctx.globalAlpha=.5}
    if(timeOfDay.darkness>.3){
      ctx.fillStyle="rgba(255,248,208,"+(timeOfDay.darkness*.2)+")";
      ctx.beginPath();ctx.moveTo(x+5,y);ctx.lineTo(x-8,y-35);ctx.lineTo(x+w+8,y-35);ctx.lineTo(x+w-5,y);ctx.closePath();ctx.fill();
      ctx.beginPath();ctx.moveTo(x+5,y);ctx.lineTo(x-4,y-20);ctx.lineTo(x+w-5,y);ctx.closePath();ctx.fillStyle="rgba(255,248,208,"+(timeOfDay.darkness*.15)+")";ctx.fill();
    }
    ctx.globalAlpha=1;
  }
  ctx.fillStyle="rgba(0,0,0,.4)";ctx.fillRect(x+6,y+28,5,2);ctx.fillRect(x+w-11,y+28,5,2);
  ctx.fillStyle="#0a0a0a";
  rr(x-4,y+8,6,14,2);ctx.fill();rr(x+w-2,y+8,6,14,2);ctx.fill();rr(x-4,y+h-22,6,14,2);ctx.fill();rr(x+w-2,y+h-22,6,14,2);ctx.fill();
  if(isP){
    ctx.fillStyle="#fff8d0";rr(x+5,y-1,7,4,1);ctx.fill();rr(x+w-12,y-1,7,4,1);ctx.fill();
    ctx.fillStyle="#ff2222";rr(x+5,y+h-3,7,4,1);ctx.fill();rr(x+w-12,y+h-3,7,4,1);ctx.fill();
  }else{
    ctx.fillStyle="#ff3333";rr(x+5,y-1,7,4,1);ctx.fill();rr(x+w-12,y-1,7,4,1);ctx.fill();
    ctx.fillStyle="#fff8d0";rr(x+5,y+h-3,7,4,1);ctx.fill();rr(x+w-12,y+h-3,7,4,1);ctx.fill();
  }
  ctx.restore();
}

// ===================== DRAW COINS & POWERUPS ====================
function drawCoins(){
  for(var i=0;i<coins.length;i++){
    var c=coins[i];if(c.collected)continue;
    var bob=Math.sin(fr*.08+c.wob)*3;
    ctx.save();ctx.translate(c.x,c.y+bob);
    // glow
    ctx.shadowColor="#ffd23f";ctx.shadowBlur=12;
    ctx.fillStyle="#ffd23f";ctx.beginPath();ctx.arc(0,0,8,0,6.283);ctx.fill();
    ctx.shadowBlur=0;
    ctx.fillStyle="#fff5cc";ctx.beginPath();ctx.arc(0,0,5,0,6.283);ctx.fill();
    ctx.fillStyle="#ffd23f";ctx.font="bold 8px Arial";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText("$",0,0);ctx.textAlign="left";ctx.textBaseline="alphabetic";
    ctx.restore();
  }
}

function drawPups(){
  for(var i=0;i<pups.length;i++){
    var p=pups[i];if(p.collected)continue;
    var bob=Math.sin(fr*.06+p.wob)*4;
    ctx.save();ctx.translate(p.x,p.y+bob);
    ctx.shadowColor=p.col;ctx.shadowBlur=14;
    ctx.fillStyle=p.col;rr(-12,-12,24,24,6);ctx.fill();
    ctx.shadowBlur=0;ctx.fillStyle="rgba(255,255,255,.9)";
    ctx.font="bold 14px Arial";ctx.textAlign="center";ctx.textBaseline="middle";
    var icon=p.type==="shield"?"S":p.type==="nitro"?"N":"T";
    ctx.fillText(icon,0,1);ctx.textAlign="left";ctx.textBaseline="alphabetic";
    ctx.restore();
  }
}

function drawParticles(){
  for(var i=0;i<pt.length;i++){var p=pt[i];ctx.globalAlpha=Math.max(0,p.life);ctx.fillStyle=p.c;ctx.fillRect(p.x-p.sz/2,p.y-p.sz/2,p.sz,p.sz)}
  ctx.globalAlpha=1;
}

function drawDebris(){
  for(var i=0;i<debris.length;i++){
    var d=debris[i];ctx.save();ctx.translate(d.x,d.y);ctx.rotate(d.rot);
    ctx.globalAlpha=Math.max(0,d.life);ctx.fillStyle=d.c;ctx.fillRect(-d.sz/2,-d.sz/2,d.sz,d.sz);ctx.restore();
  }
  ctx.globalAlpha=1;
}

function drawSpeedLines(){
  if(!settings.particles)return;
  for(var i=0;i<speedLines.length;i++){
    var s=speedLines[i];ctx.globalAlpha=s.life;ctx.strokeStyle="rgba(255,255,255,.5)";ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(s.x,s.y);ctx.lineTo(s.x,s.y+s.len);ctx.stroke();
  }
  ctx.globalAlpha=1;
}

// ===================== COLLISION ====================
function hit(a,b,aw,ah,bw,bh){aw=aw||CW;ah=ah||CH;bw=bw||CW;bh=bh||CH;var p=12;return Math.abs(a.x-b.x)<(aw+bw)/2-p&&Math.abs(a.y-b.y)<(ah+bh)/2-p}
function hitC(a,c){return Math.abs(a.x-c.x)<CW/2+8&&Math.abs(a.y-c.y)<CH/2+8}

// ===================== UPDATE ====================
function update(){
  fr++;
  // slow-mo
  var timeScale=pwActive.slow>0?.5:1;
  var effSpd=(spd+(pwActive.nitro>0?3:0))*timeScale;

  // speed ramp
  spd=Math.min(cfg.maxSp,cfg.sp+fr*cfg.ramp);

  // steering (rain = slippery)
  var steerFactor=weather.type==="rain"?.5:1;
  var d=0;
  if(keys.arrowleft||keys.a||ts===-1)d-=1;
  if(keys.arrowright||keys.d||ts===1)d+=1;
  P.vx+=d*.9*steerFactor;P.vx*=.82;P.x+=P.vx+road.curve*1.5;

  var sb=0;
  if(keys.arrowup||keys.w){sb=2.5;bf=1}else{bf=Math.max(0,bf-.05)}
  if(keys.arrowdown||keys.s)sb=-3;
  var es=effSpd+sb;

  var mnX=RX+CW/2+2+road.curve*(W*.15),mxX=RX+RW-CW/2-2+road.curve*(W*.15);
  if(P.x<mnX){P.x=mnX;P.vx=0}if(P.x>mxX){P.x=mxX;P.vx=0}
  P.tilt=P.vx*.02;
  road.offset+=es;distance+=es*.05;sc+=es*.15;scEl.textContent=Math.floor(sc);

  // speed bar
  var pct=Math.min(100,(es/cfg.maxSp)*100);sbarF.style.width=pct+"%";spEl.textContent=Math.floor(es*28)+" km/h";

  // powerup timers
  if(pwActive.shield>0)pwActive.shield--;if(pwActive.nitro>0)pwActive.nitro--;if(pwActive.slow>0)pwActive.slow--;
  updatePwUI();
  if(P.invuln>0)P.invuln--;

  // level up
  if(sc>=levelThresh){
    level++;levelThresh+=500+level*100;
    lvBadge.textContent="LV."+level;lvBadge.style.color=DIF[diff].color;
    levelUpEl.textContent="LEVEL "+level+"!";levelUpEl.style.display="block";levelUpEl.style.color=DIF[diff].color;
    setTimeout(function(){levelUpEl.style.display="none"},1500);
    playLevelUp();emit(P.x,P.y,DIF[diff].color,20,6);
  }

  // day/night cycle
  timeOfDay.phase+=.0008;
  timeOfDay.darkness=Math.max(0,Math.min(1,(Math.sin(timeOfDay.phase-Math.PI/2)+1)/2*.8));

  // weather
  weather.timer--;
  if(weather.timer<=0){
    if(weather.type==="clear"){weather.type=Math.random()<.5?"rain":"fog";weather.timer=400+Math.random()*400;
      if(weather.type==="rain"){for(var i=0;i<60;i++)weather.rainDrops.push({x:Math.random()*W,y:Math.random()*H})}
      if(weather.type==="fog")weather.fogAlpha=0;
    }else{weather.type="clear";weather.timer=800+Math.random()*600;weather.fogAlpha=0;weather.rainDrops=[]}
  }
  if(weather.type==="fog")weather.fogAlpha=Math.min(.3,weather.fogAlpha+.005);
  if(weather.type==="rain"){
    for(var i=0;i<weather.rainDrops.length;i++){var rd=weather.rainDrops[i];rd.y+=es*1.5+8;rd.x-=1;if(rd.y>H){rd.y=-5;rd.x=Math.random()*W}}
  }

  // road curves
  road.curveTimer--;
  if(road.curveTimer<=0){road.curveTarget=(Math.random()-.5)*1.5;road.curveTimer=200+Math.random()*300}
  road.curve+=(road.curveTarget-road.curve)*.02;

  // spawn traffic
  st-=es;var si=Math.max(cfg.minInt,cfg.interval-sc/60);
  if(st<=0){spawnT();st=si+Math.random()*25}

  // spawn coins
  if(Math.random()<.012)spawnCoin();
  // spawn powerups (rare)
  if(Math.random()<.003)spawnPup();

  // move traffic
  for(var i=T.length-1;i>=0;i--){
    var c=T[i];c.y+=es*c.sf;c.x=lC(c.lane)+road.curve*(W*.15)+Math.sin(fr*.03+c.wob)*3;
    if(c.y>H+c.h){T.splice(i,1)}
    else if(P.alive&&P.invuln<=0&&hit(P,c,CW,CH,c.w,c.h)){
      if(pwActive.shield>0){pwActive.shield=0;emit(c.x,c.y,"#38bdf8",15,5);T.splice(i,1);beep(440,.15,"sine",.15);updatePwUI()}
      else{crash(c);return}
    }
  }

  // coins
  for(var i=coins.length-1;i>=0;i--){
    var co=coins[i];co.y+=es*.8;
    if(co.y>H+20){coins.splice(i,1);continue}
    if(!co.collected&&hitC(P,co)){co.collected=true;coins.splice(i,1);sc+=25;playCoin();emit(co.x,co.y,"#ffd23f",6,3)}
  }

  // powerups
  for(var i=pups.length-1;i>=0;i--){
    var pu=pups[i];pu.y+=es*.7;
    if(pu.y>H+30){pups.splice(i,1);continue}
    if(!pu.collected&&hitC(P,pu)){
      pu.collected=true;pups.splice(i,1);playPup();emit(pu.x,pu.y,pu.col,12,4);
      if(pu.type==="shield")pwActive.shield=300;
      if(pu.type==="nitro")pwActive.nitro=200;
      if(pu.type==="slow")pwActive.slow=250;
      updatePwUI();
    }
  }

  // scenery
  for(var j=scenery.length-1;j>=0;j--){var t=scenery[j];t.y+=es*.85;if(t.y>H+50){scenery.splice(j,1);addScenery(-40)}}

  // particles
  if(fr%2===0){emit(P.x-7,P.y+CH/2,"#ff8a00",1,2);emit(P.x+7,P.y+CH/2,"#ff8a00",1,2);if(bf>.3||pwActive.nitro>0)emit(P.x,P.y+CH/2,"#ffd23f",2,3)}
  for(var k=pt.length-1;k>=0;k--){var p=pt[k];p.x+=p.vx;p.y+=p.vy+es*.3;p.life-=.035;if(p.life<=0)pt.splice(k,1)}

  // speed lines
  if(es>6&&fr%3===0){speedLines.push({x:Math.random()*W,y:-20,len:20+Math.random()*30,life:.6})}
  for(var sl=0;sl<speedLines.length;sl++){var sln=speedLines[sl];sln.y+=es*2;sln.life-=.03;if(sln.life<=0)speedLines.splice(sl,1)}

  // debris
  for(var di=debris.length-1;di>=0;di--){var db=debris[di];db.x+=db.vx;db.y+=db.vy+es*.3;db.vy+=.2;db.rot+=db.vr;db.life-=.02;if(db.life<=0)debris.splice(di,1)}

  if(shk>0)shk=Math.max(0,shk-.5);
}

// ===================== CRASH ====================
function crash(o){
  P.alive=false;shk=settings.shake?14:0;
  flashEl.style.opacity="1";setTimeout(function(){flashEl.style.opacity="0"},120);
  playCrash();stopEngine();
  emit(P.x,P.y,"#ff3b3b",25,8);emit(P.x,P.y,"#ffdd00",18,7);emit(P.x,P.y,"#ffffff",10,5);
  emitDebris(P.x,P.y,pColor);emitDebris(o.x,o.y,o.col);
  lives--;updateLives();
  var f=0;var dc=setInterval(function(){
    for(var i=pt.length-1;i>=0;i--){var p=pt[i];p.x+=p.vx;p.y+=p.vy;p.vy+=.2;p.life-=.025;if(p.life<=0)pt.splice(i,1)}
    for(var j=debris.length-1;j>=0;j--){var d=debris[j];d.x+=d.vx;d.y+=d.vy;d.vy+=.2;d.rot+=d.vr;d.life-=.02;if(d.life<=0)debris.splice(j,1)}
    if(shk>0)shk=Math.max(0,shk-.4);draw();f++;
    if(f>50){clearInterval(dc);
      if(lives>0){respawn()}else{gameOver()}
    }
  },30);
}

function respawn(){
  P.alive=true;P.x=lC(1.5);P.y=H-120;P.vx=0;P.invuln=90;run=true;startEngine();
  // clear nearby traffic
  for(var i=T.length-1;i>=0;i--){if(T[i].y>H-250&&T[i].y<H+50)T.splice(i,1)}
}

function gameOver(){
  var s=Math.floor(sc),nb=s>best;
  if(nb){best=s;localStorage.setItem("tr_best_"+diff,best)}bsEl.textContent=best;
  addToLB();
  crashIc.style.display="block";tlEl.textContent="Game Over";
  fsEl.style.display="block";
  fsEl.innerHTML=(nb?'<span class="nb">New Best Score!</span><br>':"")+"Score: <b>"+s+"</b> - Level: <b>"+level+"</b> - Distance: <b>"+Math.floor(distance)+"m</b><br>Best: <b>"+best+"</b> ("+cfg.label+")";
  stBtn.textContent="PLAY AGAIN";ov.classList.remove("hide");pauseBtn.style.display="none";
}

// ===================== DRAW ====================
function draw(){
  if(shk>0&&settings.shake){var sx=(Math.random()-.5)*shk,sy=(Math.random()-.5)*shk;stage.style.transform="translate("+sx+"px,"+sy+"px)"}
  else stage.style.transform="";
  drawBg();drawRoad();drawCoins();drawPups();drawSpeedLines();
  for(var i=0;i<T.length;i++)drawCar(T[i].x,T[i].y,T[i].col,false,0,T[i].w,T[i].h);
  if(P.alive)drawCar(P.x,P.y,pColor,true,P.tilt);
  drawDebris();drawParticles();
}

// ===================== FPS ====================
var fpsLast=performance.now(),fpsCount=0,fpsVal=0;
function loop(now){
  fpsCount++;var dt=now-fpsLast;if(dt>=500){fpsVal=Math.round(fpsCount*1000/dt);fpsCount=0;fpsLast=now;if(settings.fps)fpsEl.textContent=fpsVal+" FPS"}
  if(run&&!pause)update();draw();requestAnimationFrame(loop);
}

// ===================== COUNTDOWN ====================
function countdown(cb){
  var n=3;cdEl.style.display="block";cdEl.style.color="#fff";
  function tick(){if(n>0){cdEl.textContent=n;cdEl.style.opacity="1";playCountdown(n);n--;setTimeout(function(){cdEl.style.opacity="0";setTimeout(tick,200)},700)}
  else{cdEl.textContent="GO!";cdEl.style.opacity="1";cdEl.style.color=DIF[diff].color;playCountdown(0);setTimeout(function(){cdEl.style.opacity="0";cdEl.style.display="none";cb()},500)}}
  tick();
}

// ===================== START ====================
function startGame(){
  reset();crashIc.style.display="none";fsEl.style.display="none";tlEl.textContent="Get ready...";ov.classList.add("hide");
  pauseBtn.style.display="flex";if(settings.touch)touchCtrl.style.display="block";initAudio();
  countdown(function(){run=true;startEngine()});
}

stBtn.addEventListener("click",function(){if(pause){togglePause();return}startGame()});

// ===================== INIT ====================
reset();renderLB();draw();requestAnimationFrame(loop);

})();
