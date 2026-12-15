let orbit=0,drag=null,dragged=false;
const P=H.position,E=B.position,keys=new Set(),shots=[],effects=[],cd={},labs=lab.position;
let mode='title',ttl=0,clock=0,matchTime=0,hp=100,bhp=100,labHP=100,heat=0,combo=0,maxCombo=0,comboTime=0,broken=0,brain='hunt',brainT=0,rest=0,decision=0,mark=V(),origin=V(),watch=null,cover=null,throwFrom=null,towerShot=false,hurt=0,dash=0,dashDir=V(),swing=0,flare=0,walk=0,step=0,freelook=0,view=0,sound=false,audio,paused=false,aimBlock=null,punching=false,noticeT=0;
const actions=['dash','smash','punch','fire','beam'],labels={sickle:'雙鐮迴力鏢',eye:'眼部破壞光線',rush:'重裝衝撞',debris:'殘骸投擲',tower:'拆塔毀滅炮',missile:'追蹤飛彈',hunt:'推進中',cover:'尋找掩體',stun:'失衡',final:'毀滅光束蓄力'};
const flatDist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),dir=(a,b)=>V(b.x-a.x,0,b.z-a.z).normalize(),face=(obj,d)=>{if(d.lengthSq())obj.rotation.y=Math.atan2(d.x,d.z)};
const lerp=T.MathUtils.lerp, smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
function note(msg,sec=2){$('notice').textContent=msg;noticeT=sec;$('notice').hidden=false}
function beep(f=330,d=.12,type='triangle'){if(!sound)return;audio??=new AudioContext();if(audio.state==='suspended')audio.resume().catch(()=>{});const n=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;n.type=type;n.frequency.setValueAtTime(f,t);n.frequency.exponentialRampToValueAtTime(f*.65,t+d);g.gain.setValueAtTime(.055,t);g.gain.exponentialRampToValueAtTime(.001,t+d);n.connect(g);g.connect(audio.destination);n.start(t);n.stop(t+d+.01)}
function setMode(m){mode=m;ttl=0;$('shotStatus').hidden=true;$('fistTag').hidden=true;$('lock').hidden=true;document.body.dataset.mode=m;const combat=m==='battle'||m==='final';$('title').hidden=m!=='title';$('views').hidden=m!=='inspect';$('hud').hidden=!combat;$('weapons').hidden=!combat;$('moveControls').hidden=!combat;$('reticle').hidden=m!=='final';$('skip').hidden=m!=='intro';$('sub').hidden=m!=='intro'&&m!=='outro';$('result').hidden=m!=='win'&&m!=='lose';$('notice').hidden=true;noticeT=0;}
function refresh(){const alive=towers.filter(t=>t.alive).length;
 $('hp').value=hp;$('heat').value=heat;$('bossBar').value=bhp;$('hpNum').textContent=Math.ceil(hp)+'%';$('heatNum').textContent=Math.floor(heat)+'%';$('combo').textContent='×'+combo;$('defense').textContent='研究所 '+Math.ceil(labHP)+'%　中繼塔 '+alive+'/2';$('ai').textContent=mode==='final'?'核心暴露 · '+(brain==='final'?'光束 '+Math.max(0,brainT).toFixed(1)+' 秒':'光束冷卻'):(bhp<50?'狂暴 · ':'')+(labels[brain]||'交戰');
 for(const b of actionButtons){const a=b.dataset.act;b.disabled=(cd[a]||0)>.02||(a==='punch'&&punching)||((a==='punch'||a==='smash')&&!!motion)||(a==='fire'&&heat<100)||(a==='beam'&&mode!=='final');}}
function score(n,charge){combo=comboTime>0?combo+n:n;comboTime=7;maxCombo=Math.max(maxCombo,combo);heat=clamp(heat+charge,0,100)}
function transient(o,life,velocity=null,smoke=false){effects.push({o,life,total:life,v:velocity,smoke});return o}
const fxMaterials=new Map();function glow(c){if(!fxMaterials.has(c))fxMaterials.set(c,new T.MeshBasicMaterial({color:c}));return fxMaterials.get(c)}
function burst(p,c,n=12){for(let i=0;i<n;i++){if(effects.length>=105)break;const o=mesh(scene,i%3?boxGeo:ballGeo,glow(c),p.x,p.y,p.z),r=.10+Math.random()*.33;o.scale.setScalar(r);transient(o,.32+Math.random()*.45,V((Math.random()-.5)*13,3+Math.random()*10,(Math.random()-.5)*13))}}
function smoke(p){if(effects.length>=110)return;const o=new T.Sprite(puffMat);scene.add(o);o.position.copy(p);o.scale.set(.78,.85,1);transient(o,1.7,V(.65,2.6,.25),true)}
function streak(a,b,r,c,life=.18){const v=b.clone().sub(a),o=mesh(scene,boxGeo,glow(c));o.position.copy(a).lerp(b,.5);o.scale.set(r,r,v.length());o.quaternion.setFromUnitVectors(V(0,0,1),v.normalize());return transient(o,life)}
function dockBlade(index){
 const blade=k7.blades[index];k7.sockets[index].add(blade);blade.position.set(0,0,0);blade.rotation.set(0,0,0);blade.scale.setScalar(1);
}
function clearShots(keepFlyingFist=false){
 const fist=keepFlyingFist&&shots.find(q=>q.kind==='punch'&&!q.dead);
 for(const q of shots)if(q!==fist){q.dead=true;q.o.removeFromParent()}
 shots.length=0;motion=null;punching=!!fist;
 if(fist){fist.returning=true;shots.push(fist)}else restoreForearm();
 k7.blades.forEach((_,i)=>dockBlade(i));
}
const warningMat=new T.MeshBasicMaterial({color:0xff382c,transparent:true,opacity:.55,depthWrite:false,side:T.DoubleSide});
const warnings=group(scene),bar=box(warnings,warningMat,0,.09,0,1,.04,1),bar2=box(warnings,warningMat,0,.09,0,1,.04,1),circle=mesh(warnings,new T.RingGeometry(.73,1,40),warningMat);circle.rotation.x=-pi/2;
const heldRock=mesh(scene,boxGeo,rubbleMat);heldRock.scale.set(2.1,2.2,2.65);heldRock.visible=false;
function cleanWarn(){heldRock.visible=false;warnings.visible=false;bar.visible=bar2.visible=circle.visible=false}
function strip(o,a,b,w){o.visible=true;o.position.copy(a).lerp(b,.5);o.position.y=.09;o.scale.set(w,.035,flatDist(a,b));face(o,dir(a,b))}
function warning(which){
 cleanWarn();warnings.visible=true;const d=dir(origin,mark),end=origin.clone().addScaledVector(d,which==='rush'?44:100);
 if(which==='debris'||which==='tower'){circle.visible=true;circle.position.set(mark.x,.13,mark.z);circle.scale.setScalar(which==='debris'?5.5:3)}
 else if(which==='sickle'){const right=V(d.z,0,-d.x);for(const [o,k] of [[bar,-1],[bar2,1]]){const a=origin.clone().addScaledVector(right,k*2.5),b=mark.clone().addScaledVector(right,k*8);strip(o,a,b,2.1)}}
 else strip(bar,origin,end,which==='rush'?4.1:2.1);
}
function endMatch(win,reason){setMode(win?'win':'lose');clearShots();cleanWarn();const alive=towers.filter(t=>t.alive).length;
 const rank=alive===2&&maxCombo>=50?'S':alive>=1&&maxCombo>=15?'A':'B';
 $('resultTag').textContent=win?'MISSION COMPLETE':'MISSION FAILED';$('resultTitle').textContent=win?'都市防衛成功 · '+rank:reason;
 $('resultText').textContent='最高連擊 ×'+maxCombo+'　中繼塔 '+alive+' / 2\n摧毀大樓 '+broken+' / '+blocks.length+'　作戰 '+Math.floor(matchTime)+' 秒';beep(win?880:90,.55);}
function harm(n){if(hurt>0||dash>0||!['battle','final'].includes(mode))return;hp=Math.max(0,hp-n);hurt=.65;beep(102);if(!hp)endMatch(false,'鐵金剛停止運作')}
function hitLab(n){labHP=Math.max(0,labHP-n);burst(V(0,3,43),0xff922f,16);note('研究所遭受攻擊');if(!labHP)endMatch(false,'研究所失守')}
function stun(sec){if(mode!=='battle')return;brain='stun';brainT=sec;cleanWarn();rest=1}
function defeatBoss(){
 bhp=0;burst(E.clone().add(V(0,4,0)),0xffbe41,50);B.visible=false;
 clearShots(true);cleanWarn();setMode('outro');core.visible=true;beep(820,.65,'triangle');
}
function bossHit(n,points=3,weak=false){if(mode!=='battle'&&mode!=='final')return;
 if(weak&&brain==='tower'){n+=16;stun(1.7);note('核心命中 · 拆塔炮中斷')}
 impact(E.clone().add(V(0,5.9,0)),weak?"轟！":"命中",.43);bhp=Math.max(0,bhp-n);score(points,2);burst(E.clone().add(V(0,4,0)),0xff922a,7);
 if(bhp===0){defeatBoss();return}
 if(mode==='battle'&&bhp<20){
  setMode('final');clearShots(true);aimBlock=null;B.rotation.z=0;attack('final');
  note('核心暴露！繼續攻擊，或在 55 米內按 M 終結。',3);
 }
}
const impactMat=glow(0xffbc50),fireHot=glow(0xffdd6a),fireRed=glow(0xff6c25);
const shockGeo=new T.RingGeometry(.84,1,28);
function demolition(b){
 impact(V(b.x,b.h*.68,b.z),"轟隆！",1);
 const center=V(b.x,b.h*.32,b.z),flash=mesh(scene,ballGeo,impactMat,center.x,center.y,center.z);
 flash.scale.setScalar(b.w*.51);transient(flash,.30).flash=true;
 const ring=mesh(scene,shockGeo,fireHot,b.x,.16,b.z);ring.rotation.x=-pi/2;ring.scale.setScalar(b.w*.44);transient(ring,.48).ring=true;
 for(let j=0;j<9;j++){
  const a=j*2.40,c=j%3?0x625957:0xd4b38c,shard=mesh(scene,boxGeo,glow(c),center.x+Math.cos(a)*1.7,center.y+.35*j,center.z+Math.sin(a)*1.7);
  shard.scale.set(.34+j%3*.21,.20+j%4*.12,.22+j%2*.45);transient(shard,.80+.06*j,V(Math.cos(a)*(4+j%3),4+j*.63,Math.sin(a)*(4+j%3)));
 }
}
function damageBlock(b,n,credit){if(!b||b.hp<=0)return;b.hp=Math.max(0,b.hp-n);
 b.torn.visible=b.hp===1;if(b.hp){b.body.scale.y=.62;b.body.rotation.z=.12;burst(V(b.x,3,b.z),0xa9b1ac,6);if(credit)score(2,7);return;}
 demolition(b);b.sink=.42;b.cast.visible=false;b.rubble.visible=true;broken++;burst(V(b.x,2.1,b.z),0xc1af94,16);
 if(credit)score(4,16);
 if(credit&&flatDist(b,E)<b.w*.6+4.3){bossHit(14,5);stun(2);note('大樓倒塌 · K7 暈眩 2 秒');}}
function reset(){
 nextJab=rightArm;stride=0;messageTime=0;heroRig.upper.position.y=heroRig.waistY;heroRig.upper.rotation.set(0,0,0);
 for(const part of [...heroRig.knees,...heroRig.ankles,...heroRig.arms.map(a=>a.userData.fore)])part.rotation.set(0,0,0);
 k7.core.visible=false;k7Eye.emissiveIntensity=.7;k7.jaws.forEach(j=>j.rotation.x=0);
 clearShots();for(const f of effects)f.o.removeFromParent();effects.length=0;cleanWarn();
 P.set(0,0,31);E.set(0,0,-43);H.visible=B.visible=true;H.rotation.set(0,pi,0);B.rotation.set(0,0,0);B.scale.setScalar(1.18);
 heroRig.h.rotation.y=0;for(const r of [...heroRig.legs,...heroRig.arms,...k7.legs,...k7.arms])r.rotation.set(0,0,0);
 for(const b of blocks){b.hp=2;b.sink=0;b.body.visible=true;b.body.position.y=b.body.rotation.z=0;b.body.scale.y=1;b.rubble.visible=false;b.torn.visible=false;b.cast.visible=true}
 for(const t of towers){t.alive=true;t.g.visible=true}
 hp=bhp=labHP=100;heat=combo=maxCombo=comboTime=broken=matchTime=decision=hurt=dash=swing=flare=0;rest=.70;brain='hunt';brainT=0;towerShot=false;aimBlock=cover=throwFrom=null;walk=0;freelook=orbit=0;drag=null;cd.chop=cd.breach=0;clearControls();for(const a of actions)cd[a]=0;
 supply.rotation.z=0;shield.position.set(0,.02,47);shield.scale.set(14,10,13);shield.visible=true;core.visible=false;introRound.visible=false;heroRig.craft.position.set(0,.88,-.012);heroRig.craft.scale.setScalar(1);heroRig.chest.forEach(f=>f.material.emissive.setHex(0));gold.emissive.setHex(0x916100);beacon.intensity=0;}
const core=mesh(scene,new T.IcosahedronGeometry(.90,1),glow(0xffd556)),introRound=mesh(scene,ballGeo,glow(0xff9c45)),beacon=new T.HemisphereLight(0xff3325,0x171323,0);scene.add(beacon);
const dock=V(0,.88,-.012),camGoal=V(),look=V();function viewCam(eye,at,dt,cut=false){const a=cut?1:1-Math.exp(-dt*5.8);camera.position.lerp(eye,a);look.lerp(at,a);camera.lookAt(look);}
let closeup=false,inspectRival=false;
const catalog=new T.OrthographicCamera(-1,1,1,-1,.1,70),paper=new T.Color(0xeeeae0),catalogCharcoal=new T.Color(0x35353a);
H.traverse(o=>o.layers.enable(1));heroRig.h.traverse(o=>o.layers.enable(3));B.traverse(o=>o.layers.enable(2));scene.traverse(o=>{if(o.isLight){o.layers.enable(1);o.layers.enable(2);o.layers.enable(3)}});catalog.layers.set(1);
function catalogRender(){
 catalog.layers.set(inspectRival?2:closeup?3:1);
 const angle=view*pi/2,h=inspectRival?(closeup?4.9:11.1):closeup?1.49:(camera.aspect<.85?10.7:9.75),aspect=camera.aspect;
 const size=Math.max(h,(inspectRival?7.9:closeup?1.47:4.25)/aspect);
 catalog.left=-size*aspect/2;catalog.right=size*aspect/2;catalog.top=size/2;catalog.bottom=-size/2;catalog.updateProjectionMatrix();
 const at=inspectRival?E.clone().add(V(0,closeup?7.42:4.94,0)):P.clone().add(V(0,closeup?6.77:3.72,0));const eyeHeight=closeup&&!inspectRival?-1.55*Math.sin(2*angle)**2:0;catalog.position.copy(at).add(V(14*Math.sin(angle),eyeHeight,14*Math.cos(angle)));catalog.lookAt(at);
 const bg=scene.background,fog=scene.fog;scene.background=inspectRival?catalogCharcoal:paper;scene.fog=null;renderer.render(scene,catalog);scene.background=bg;scene.fog=fog;
}
$('closeup').onclick=()=>{closeup=!closeup;$('closeup').setAttribute('aria-pressed',String(closeup))};
function titleCam(dt,cut=false){
 const show=mode==='inspect',angle=show?view*pi/2:.39+Math.sin(clock*.19)*.08;
 H.rotation.y=0;
 for(let i=0;i<2;i++){heroRig.arms[i].rotation.x=show?0:-.19;heroRig.arms[i].userData.fore.rotation.x=show?0:-.57;heroRig.legs[i].rotation.x=show?0:(i===0?-.12:.12)}
 const narrow=camera.aspect<.92,dist=show?12.4:narrow?15.0:13.6,offset=show||narrow?0:-2.8;
 const at=P.clone().add(V(offset,show?3.9:narrow?2.7:3.8,0)),eye=at.clone().add(V(Math.sin(angle)*dist,show?1.4:1.3,Math.cos(angle)*dist));viewCam(eye,at,dt,cut);
}
function start(){reset();setMode('intro');heroRig.craft.position.set(-5,20,6);gold.emissive.setHex(0x322800);pilotLight.value=.15;introRound.scale.set(.7,.7,1.4);beep(160,.3)}
function engage(){P.set(0,0,19);E.set(0,0,-14);introRound.visible=false;heroRig.craft.position.copy(dock);supply.rotation.z=.436;shield.visible=false;gold.emissive.setHex(0xb88603);pilotLight.value=1.18;beacon.intensity=0;followYaw=null;if(compactCamera.matches)battleCam(0);setMode('battle');note('守住研究所 · 奪回 K7 的核心',3);refresh();canvas.focus();beep(650,.26)}
function film(dt){
 if(mode==='intro'){
 const t=ttl,impact=3.8;E.y=-5*(1-smooth(t/2));introRound.visible=t>1.25&&t<impact;introRound.position.copy(E).add(V(0,5,0)).lerp(V(-6,5,39),smooth((t-1.25)/(impact-1.25)));
 if(t>=impact&&shield.visible){shield.visible=false;burst(V(-6,5,39),0xff911c,38);beep(110,.4,'sawtooth')}
 supply.rotation.z=.436*smooth((t-impact)/.65);beacon.intensity=t>impact&&t<10?.55+.45*Math.sin(9*t):0;
 const u=smooth((t-6.4)/5.5);heroRig.craft.position.set(lerp(-5,0,u)+Math.sin(freelook)*(1-u),lerp(20,dock.y,u),lerp(6,dock.z,u));if(t>=11.9&&gold.emissive.getHex()===0x322800){gold.emissive.setHex(0xb88603);pilotLight.value=1.18;beep(780,.25)}
 $('sub').textContent=t<impact?'光子力研究所 · 防護罩運作中':t<6.4?'主供電塔中彈！防護罩消失。':t<11.9?'飛翼指揮艇接近 · 左右鍵可微調進場':'指揮艇組合！鐵金剛啟動。';
 if(t<6.4)viewCam(V(11,10,66),V(-2,3,42),dt,t<.08);
 else if(t<12.5)viewCam(V(-4+2*Math.sin(freelook),10.3,20),V(0,7.5,31),dt);
 else {E.z=lerp(-43,-14,smooth((t-12.5)/2.5));P.z=lerp(31,19,smooth((t-12.5)/2.5));battleCam(dt);}
 if(t>=15)engage();
 }else{
 if(punching)stepShots(dt);
 const u=smooth(ttl/3);core.position.copy(E).add(V(0,4,0)).lerp(V(-6,6.6,39),u);core.position.y+=Math.sin(pi*u)*13;core.rotation.y+=dt*4;core.visible=ttl<3.25;
 supply.rotation.z=.436*(1-smooth((ttl-2.8)/1.25));const grow=smooth((ttl-3)/2.15);shield.visible=grow>0;shield.position.z=lerp(47,1,grow);shield.scale.set(lerp(14,42,grow),lerp(10,33,grow),lerp(13,68,grow));
 $('sub').textContent=ttl<3?'光子力核心正在返回研究所':'供電塔復原，城市防護罩重新展開。';viewCam(ttl<2.6?core.position.clone().add(V(12,10,22)):V(60,43,77),ttl<2.6?core.position:V(0,3,26),dt);
 if(ttl>6)endMatch(true);
 }}
// Touch layouts keep the pilot centred while allowing the target to move in frame.
const compactCamera=matchMedia('(pointer: coarse), (max-width: 650px)');
let followYaw=null;
function followPilot(dt,forward){
 const desired=Math.atan2(forward.x,forward.z);
 if(followYaw===null)followYaw=desired;
 else if(!moveKeys.size&&dash<=0){
  const turn=Math.atan2(Math.sin(desired-followYaw),Math.cos(desired-followYaw));
  followYaw+=turn*(1-Math.exp(-3.8*dt));
 }
 const portrait=camera.aspect<1;
 const radius=portrait?Math.max(16.8,7.8/camera.aspect):15.2;
 const yaw=followYaw+orbit;
 const at=look.copy(P);at.y+=3.65;
 camera.position.set(P.x-radius*Math.sin(yaw),P.y+(portrait?13.6:12.6),P.z-radius*Math.cos(yaw));
 camera.lookAt(at);
}
function battleCam(dt){
 const cameraTarget=aimBlock?.hp?aimBlock:E,forward=dir(P,cameraTarget),side=V(-forward.z,0,forward.x),portrait=camera.aspect<.82;
 if(compactCamera.matches){followPilot(dt,forward);return}
 followYaw=null;
 const range=flatDist(P,cameraTarget),back=portrait?15.4:11.3,offset=portrait?3.3:clamp(range*.23,6.1,9.5);
 const rel=side.clone().multiplyScalar(offset).addScaledVector(forward,-back).applyAxisAngle(V(0,1,0),orbit);
 const eye=P.clone().add(rel).add(V(0,portrait?8.6:6.35,0));
 const at=P.clone().addScaledVector(forward,portrait?9:clamp(range*.24,6.5,12)).add(V(0,4.3,0));
 if(kick>0){eye.x+=Math.sin(clock*67)*kick*.40;eye.y+=Math.cos(clock*51)*kick*.25}
 viewCam(eye,at,dt);

}
function closestXZ(a,b,p){const dx=b.x-a.x,dz=b.z-a.z,t=clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1),0,1);return {t,d:Math.hypot(a.x+dx*t-p.x,a.z+dz*t-p.z)}}
function fireShot(kind,o,pos,aim,speed,life,more={}){scene.add(o);o.position.copy(pos);shots.push({kind,o,v:aim.clone().multiplyScalar(speed),life,age:0,...more})}
const rightArm=0; // The rig faces +Z, so its anatomical right is local -X.
let motion=null,nextJab=rightArm,stride=0,messageTime=0;
const restingAxis=V(0,-1,0),punchOrientation=new T.Quaternion();
const attackNames={missile:'飛彈',debris:'殘骸',tower:'能量彈',sickle:'迴力鏢'};
function reportAttack(text,state=''){
 const out=$('shotStatus');out.textContent=text;out.dataset.state=state;messageTime=1.65;
}
function selectedTarget(){
 if(mode==='final')return {label:'K7 核心',point:k7.core.getWorldPosition(V())};
 if(aimBlock?.hp)return {label:'大樓',block:aimBlock,point:V(aimBlock.x,aimBlock.h*aimBlock.body.scale.y*.45,aimBlock.z)};
 let nearest=null,range=29;
 for(const q of shots){if(q.dead||!attackNames[q.kind])continue;const distance=flatDist(q.o.position,P);
  if(distance<range){nearest=q;range=distance;}}
 if(nearest)return {label:attackNames[nearest.kind],threat:nearest,point:nearest.o.position.clone()};
 return {label:'K7',point:B.localToWorld(V(0,4.48,.6))};
}
function trackPoint(target){
 if(mode==='final'&&!target.threat&&!target.block)return k7.core.getWorldPosition(V());
 if(target.threat)return target.threat.o.position;
 if(target.block)return target.point;
 return B.localToWorld(V(0,4.48,.6));
}
function restoreForearm(){
 const arm=heroRig.arms[rightArm],fore=arm.userData.fore;
 arm.add(fore);fore.position.copy(arm.userData.elbow);fore.scale.setScalar(1);fore.rotation.set(0,0,0);fore.visible=true;
}
function releaseFist(action){
 const arm=heroRig.arms[rightArm],fore=arm.userData.fore,target=action.target;
 const start=fore.getWorldPosition(V());scene.attach(fore);
 const aim=trackPoint(target).clone().sub(start).normalize();fore.quaternion.setFromUnitVectors(restingAxis,aim);
 fireShot('punch',fore,start,aim,34,3.8,{target,seen:new Set(),returning:false,trailTime:0});
 burst(start,0xffdc88,5);reportAttack('飛拳已發射 → '+target.label,'fired');beep(530,.18,'sawtooth');
}
function meleeContact(action){
 const target=action.target;
 const hand=heroRig.arms[action.hand].userData.fore.localToWorld(V(0,-1.24,0));
 const aim=dir(P,target.point),b=target.block;
 if(b&&b.hp&&flatDist(P,b)<b.w*.5+5.3){damageBlock(b,1,true);impact(hand,'命中',.28);reportAttack('重擊命中大樓','hit');}
 else if(!b&&flatDist(P,E)<8.8){const prev=bhp;bossHit(8,4,true);reportAttack('重擊命中 K7　−'+(prev-bhp),'hit');}
 else{streak(hand.clone().addScaledVector(aim,-.7),hand,.13,0xffd082,.13);reportAttack('揮空 · 再靠近目標','miss');}
}
function animatePilot(dt,movement){
 const moving=Math.min(1,movement.length());
 stride=lerp(stride,moving,1-Math.exp(-dt*10));walk+=dt*stride*8;
 const action=motion;
 if(action)action.age+=dt;
 const t=action?Math.min(1,action.age/action.duration):0;
 const wind=action?smooth(t/.24)*(1-smooth((t-.24)/.22)):0;
 const extend=action?smooth((t-.20)/.26)*(1-smooth((t-.55)/.45)):0;
 // Walking follows the actual ground displacement, including sliding along walls.
 // Attack wind-up briefly takes over the heading; releasing movement keeps the last facing.
 let wanted=H.rotation.y;
 if(action||flare>0){
  const aim=action?trackPoint(action.target):aimBlock?.hp?aimBlock:E;
  wanted=Math.atan2(aim.x-P.x,aim.z-P.z);
 }else if(moving>.01)wanted=Math.atan2(movement.x,movement.z);
 const turn=Math.atan2(Math.sin(wanted-H.rotation.y),Math.cos(wanted-H.rotation.y));
 H.rotation.y+=turn*(1-Math.exp(-dt*(action?22:18)));
 const handSign=action?.hand===0?-1:1;
 heroRig.upper.rotation.y=handSign*(.23*wind-.26*extend)+.075*Math.sin(walk)*stride;
 heroRig.upper.position.y=heroRig.waistY+.042*stride*Math.cos(2*walk)-.065*wind;
 heroRig.upper.rotation.x=.035*stride+.10*extend;heroRig.h.rotation.y=.12*turn;
 for(let i=0;i<2;i++){
  const sign=i?1:-1,phase=Math.sin(walk)*sign,arm=heroRig.arms[i],fore=arm.userData.fore;
  const active=action&&action.hand===i;
  heroRig.legs[i].rotation.set(-sign*.045+phase*.40*stride,0,sign*.018);
  heroRig.knees[i].rotation.x=.07+.48*Math.max(0,-phase)*stride+.10*wind;
  heroRig.ankles[i].rotation.x=-heroRig.legs[i].rotation.x-heroRig.knees[i].rotation.x*.72;
  arm.rotation.set(-.15-phase*.28*stride+(active?.33*wind:0),0,sign*.12);
  if(active&&extend){
   const local=arm.parent.worldToLocal(trackPoint(action.target).clone()).sub(arm.position).normalize();
   punchOrientation.setFromUnitVectors(restingAxis,local);arm.quaternion.slerp(punchOrientation,extend);
  }
  if(fore.parent===arm)fore.rotation.x=-.66+.07*phase*stride-(active?.49*wind:0)+(active?.60*extend:0);
 }
 if(action&&!action.contact&&t>=.45){
  action.contact=true;
  if(action.kind==='punch')releaseFist(action);else meleeContact(action);
 }
 if(t===1)motion=null;
}
function skill(a){
 if(!['battle','final'].includes(mode)||paused||cd[a]>0)return;
 const target=aimBlock&&aimBlock.hp?V(aimBlock.x,3,aimBlock.z):E.clone().add(V(0,4,0)),d=dir(P,target);
 if(a==='dash'){dashDir.copy(moveDir());if(dashDir.lengthSq()<.1)dashDir.set(-d.z,0,d.x);dash=.28;cd.dash=1.35;beep(280);return}
 if(a==='beam'){
 if(mode!=='final')return;if(flatDist(P,E)>55){note('距離太遠，接近至 55 米內');return}
 face(H,dir(P,E));for(const s of [-1,1])streak(H.localToWorld(V(s*.14,6.66,.25)),E.clone().add(V(0,4.6,0)),.32,0xffda4d,.7);
 defeatBoss();return;
 }
 if(a==='smash'||a==='punch'){
  if(motion||(a==='punch'&&punching))return;
  const rocket=a==='punch',hand=rocket?rightArm:punching?1:nextJab,target=selectedTarget();
  if(!rocket&&!target.block&&mode!=='final'){
   const facing=dir(P,E),near=blocks.filter(b=>b.hp&&flatDist(P,b)<b.w*.5+5.3&&dir(P,b).dot(facing)>.6).sort((a,b)=>flatDist(P,a)-flatDist(P,b))[0];
   target.threat=null;target.block=near;target.label=near?'大樓':'K7';target.point=near?V(near.x,3,near.z):B.localToWorld(V(0,4.48,.6));
  }
  motion={kind:a,hand,target,age:0,duration:rocket?.48:.46,contact:false};
  if(rocket)punching=true;else nextJab=1-hand;
  cd[a]=rocket?1.35:.46;reportAttack((rocket?'飛拳準備':'重擊')+' → '+target.label);return;
 }
 if(a==='fire'&&heat>=100){heat=0;cd.fire=2;flare=.65;face(H,d);let start=P.clone().add(V(0,5.8,0));
 for(let i=-5;i<=5;i++){let v=d.clone().applyAxisAngle(V(0,1,0),i*.093);streak(start,start.clone().addScaledVector(v,29).add(V(0,-2,0)),.38, i%2?0xff8c30:0xff461d,.48);}
 const inCone=p=>flatDist(P,p)<31&&dir(P,p).dot(d)>.85;
 let contacts=0;for(const b of blocks)if(b.hp&&inCone(b)){contacts++;damageBlock(b,2,true);}
 for(const s of shots)if(s.kind!=='punch'&&inCone(s.o.position)){s.dead=true;contacts++;score(3,4)}
 if(inCone(E)){const before=bhp;bossHit(27,7);reportAttack('高熱火焰命中 K7　−'+(before-bhp),'hit');}else reportAttack(contacts?'高熱火焰命中 '+contacts+' 個目標':'高熱火焰 · 範圍內無目標',contacts?'hit':'miss');beep(95,.45,'sawtooth');}
}
function moveDir(){const forward=camera.getWorldDirection(V());forward.y=0;forward.normalize();const right=V(-forward.z,0,forward.x);
 return forward.multiplyScalar(Number(moveKeys.has('w'))-Number(moveKeys.has('s'))).addScaledVector(right,Number(moveKeys.has('d'))-Number(moveKeys.has('a'))).clampLength(0,1)}
function walkPlayer(dx,dz){for(const [x,z] of [[dx,0],[0,dz]]){let nx=clamp(P.x+x,-29,29),nz=clamp(P.z+z,-54,46);if(!contact(nx,nz,1.05)&&!towers.some(t=>t.alive&&Math.hypot(nx-t.x,nz-t.z)<2.34)&&Math.hypot(nx,nz-47)>7.1&&Math.hypot(nx-E.x,nz-E.z)>2.65){P.x=nx;P.z=nz}}}
function coverSpot(){
 let best=null,cost=Infinity;for(const b of blocks){if(b.hp!==2)continue;const away=dir(P,b),p=V(b.x,0,b.z).addScaledVector(away,b.w*.74+1.8);
 if(Math.abs(p.x)>27||p.z<-49||contact(p.x,p.z,1))continue;const d=flatDist(E,p);if(d<cost&&d<31){cost=d;best={b,p}}}return best;
}
function march(goal,speed,dt,sneak=false){
 const d=dir(E,goal);face(B,d);const nx=E.x+d.x*speed*dt,nz=E.z+d.z*speed*dt,block=contact(nx,nz,1.45);
 if(block){if(sneak&&cover&&block===cover.b){
 const x=block.x+(E.x>=block.x?1:-1)*(block.w/2+2.3);
 if(Math.abs(E.x-x)>.25){E.x+=Math.sign(x-E.x)*speed*dt;return}E.z+=Math.sign(goal.z-E.z)*speed*dt;return;
 }if(cd.chop<=0){damageBlock(block,1,false);cd.chop=.64;step=.45;}return}
 E.x=clamp(nx,-28,28);E.z=clamp(nz,-53,48);
}
function attack(name){
 brain=name;brainT=name==='tower'?3:name==='final'?1.8:1.5;origin.copy(E);mark.copy(P);watch=null;
 if(name==='tower'){watch=towers.find(t=>t.alive);if(!watch){attack('missile');return}towerShot=true;mark.set(watch.x,0,watch.z)}
 if(name==='debris'){throwFrom=blocks.filter(b=>!b.hp&&b.rubble.visible).sort((a,b)=>flatDist(E,a)-flatDist(E,b))[0];if(!throwFrom){const b=blocks.filter(b=>b.hp>0).sort((a,b)=>flatDist(E,a)-flatDist(E,b))[0];if(b){damageBlock(b,2,false);throwFrom=b}}}
 warning(name);face(B,dir(E,mark));note((labels[name]||name)+'　'+brainT.toFixed(1)+' 秒',brainT);
}
function launch(){
 const a=brain,d=dir(origin,mark),pos=E.clone().add(V(0,4.55,0));cleanWarn();brain='hunt';rest=bhp<50?.55:1.10;
 if(a==='rush'){brain='charging';brainT=.95;origin.copy(E);mark.copy(d);return}
 if(a==='eye'||a==='final'){
 const coverHits=new Set();let playerHit=false,labHit=false;
 for(const eye of k7.eyes){
  const from=eye.getWorldPosition(V()),end=from.clone().addScaledVector(d,100);
  const first=blocks.filter(b=>b.hp>0).map(b=>({b,...closestXZ(from,end,b)})).filter(q=>q.t>0&&q.d<q.b.w/2+.5).sort((a,b)=>a.t-b.t)[0];
  const dist=first?first.t*100:100;if(first)coverHits.add(first.b);
  streak(from,from.clone().addScaledVector(d,dist).add(V(0,-2,0)),a==='final'?.55:.24,0xff3332,.44);
  const player=closestXZ(from,end,P),lab=closestXZ(from,end,labs);
  playerHit||=player.d<2.2&&player.t*100<dist+1;labHit||=lab.d<5&&lab.t*100<dist+1;
 }
 for(const b of coverHits)damageBlock(b,2,false);if(playerHit)harm(a==='final'?24:18);if(labHit&&(mode==='battle'||mode==='final'))hitLab(a==='final'?18:12);return;
 }
 if(a==='sickle'){
  k7.blades.forEach((blade,i)=>{
   const st=blade.getWorldPosition(V()),goal=mark.clone().add(V(0,4,0));
   scene.attach(blade);fireShot('sickle',blade,st,d,0,3.8,{s:i?1:-1,i,st,goal,hitOut:false,hitBack:false});
  });return;
 }
 if(a==='debris'){pos.y=7.9;const o=mesh(scene,boxGeo,rubbleMat);o.scale.set(2.45,2.25,2.70);if(throwFrom)throwFrom.rubble.visible=false;
 fireShot('debris',o,pos,d,0,1.5,{st:pos.clone(),goal:mark.clone()});return}
 if(a==='tower')k7.eyes[0].getWorldPosition(pos);
 const o=ball(scene,a==='tower'?ember:dark,0,0,0,.62,.60,1.19);ball(o,glow(0xffae46),0,0,-1.1,.36,.36,.76);
 fireShot(a,o,pos,d,a==='tower'?26:23,6,{target:watch});}
function aiStep(dt){
 if(mode==='final'){
  if(brain==='final'){
   brainT-=dt;warningMat.opacity=.45+.30*Math.abs(Math.sin(clock*11));
   if(brainT<=0)launch();
  }else if((rest-=dt)<=0)attack('final');
  return;
 }
 if(mode!=='battle')return;
 if(brain==='stun'){B.rotation.z=.36*Math.min(1,brainT*3);brainT-=dt;if(brainT<=0){B.rotation.z=0;brain='hunt'}return}
 if(brain==='charging'){const next=E.clone().addScaledVector(mark,42*dt),b=contact(next.x,next.z,1.7);
 if(b||Math.abs(next.x)>28||Math.abs(next.z)>52){if(b)damageBlock(b,2,false);B.rotation.z=.3;stun(2.5);note('衝撞失衡 · 反擊！');return}
 E.copy(next);if(flatDist(E,P)<3.2){harm(23);walkPlayer(mark.x*1.8,mark.z*1.8)}brainT-=dt;if(brainT<=0){brain='hunt';rest=1}return;}
 if(!['hunt','cover'].includes(brain)){
 if(brain==='debris'&&throwFrom){const u=smooth((1.5-brainT)/.87);heldRock.visible=true;heldRock.position.set(lerp(throwFrom.x,E.x,u),lerp(.5,7.9,u),lerp(throwFrom.z,E.z,u));heldRock.rotation.z=.45*u;}
 brainT-=dt;warningMat.opacity=.35+.27*Math.abs(Math.sin(clock*9));if(brainT<=0)launch();return}
 rest-=dt;
 if(bhp<35&&!towerShot&&towers.some(t=>t.alive)){attack('tower');return;}
 if(rest<=0){decision++;const far=flatDist(E,P);let a=bhp<50?['debris','rush','missile'][decision%3]:['sickle','eye','missile'][((decision-1)%3)];if(far<14&&decision%2===0)a='rush';
 attack(a);return;}
 if(bhp>=50&&rest>.40&&(punching||!cd.punch)&&!cover)cover=coverSpot();
 if(cover&&cover.b.hp===2&&bhp>=50&&rest>.40){brain='cover';march(cover.p,8,dt,true)}else{
 cover=null;brain='hunt';const lane=clamp(Math.round(P.x/12)*12,-12,12);
 march(V(lane,0,Math.max(E.z+5,32)),bhp<50?9:7,dt);
 }
 if(flatDist(E,labs)<11&&cd.breach<=0){hitLab(26);cd.breach=1.7}
 for(const t of towers)if(t.alive&&flatDist(E,t)<3.6&&cd.chop<=0){t.alive=false;t.g.visible=false;burst(V(t.x,3,t.z),0x75d7ff);cd.chop=1.5}
}
function stepShots(dt){
 for(const q of [...shots]){if(q.dead||!q.o.parent)continue;const p=q.o.position,old=p.clone();q.age+=dt;q.life-=dt;
 if(q.kind==='punch'){
 const hand=heroRig.arms[rightArm],socket=hand.localToWorld(hand.userData.elbow.clone());
 if(!q.returning&&((q.target.threat&&(!q.target.threat.o.parent||q.target.threat.dead))||(q.target.block&&!q.target.block.hp))){
  q.returning=true;reportAttack('目標已消失 · 飛拳回收','miss');
 }
 const goal=q.returning?socket:trackPoint(q.target),travel=goal.clone().sub(p),dist=travel.length();
 if(q.returning){
  if(!q.recall){
   const side=V(travel.z,0,-travel.x).normalize();
   q.recall={start:p.clone(),bend:side.multiplyScalar(Math.min(3.4,dist*.21)),time:0,duration:clamp(dist/32,.38,2.8)};
   q.recall.bend.y=Math.min(2.8,dist*.15);
  }
  const arc=q.recall;arc.time+=dt;const t=Math.min(1,arc.time/arc.duration);
  p.lerpVectors(arc.start,socket,t).addScaledVector(arc.bend,4*t*(1-t));
  if(t===1)q.dead=true;
 }else p.addScaledVector(travel,Math.min(1,30*dt/(dist||1)));
 const axis=p.clone().sub(old).normalize();
 q.o.quaternion.setFromUnitVectors(restingAxis,q.returning?axis.clone().negate():axis);
 q.trailTime-=dt;
 if(q.trailTime<=0){
  const aft=p.clone().addScaledVector(axis,-.22),tail=aft.clone().addScaledVector(axis,q.returning?-1.9:-3.4);
  streak(aft,tail,.32,q.returning?0x68bbff:0xff9726,.11);streak(aft,tail.clone().lerp(aft,.30),.18,0xfff0ac,.14);q.trailTime=.032;
 }
 if(q.returning)continue;
 for(const b of blocks){
  if(!b.hp||q.seen.has(b)||closestXZ(old,p,b).d>b.w*.52||p.y>b.h*b.body.scale.y+.5)continue;
  q.seen.add(b);damageBlock(b,2,true);if(b===q.target.block){q.returning=true;reportAttack('飛拳命中 · 大樓倒塌','hit');break;}
 }
 if(!q.returning)for(const m of shots){
  if(m===q||m.dead||!attackNames[m.kind]||p.distanceTo(m.o.position)>2.55)continue;
  m.dead=true;q.returning=true;burst(p,0xffc05a);score(4,12);if(m.kind==='sickle')stun(1.5);
  impact(p,'攔截！',.36);reportAttack('飛拳攔截'+attackNames[m.kind],'hit');break;
 }
 if(!q.returning&&!q.target.block&&!q.target.threat&&p.distanceTo(goal)<2.2){
  const before=bhp;q.returning=true;bossHit(11,4,true);reportAttack('飛拳命中 K7　−'+(before-bhp),'hit');
 }
 if(!q.returning&&(q.life<.85||dist<.08)){q.returning=true;reportAttack('飛拳未命中 · 回收','miss');}
 }else if(q.kind==='sickle'){
 const f=clamp(q.age/3.8,0,1),out=f<.5,t=out?f*2:(1-f)*2,axis=dir(q.st,q.goal),right=V(axis.z,0,-axis.x);
 p.copy(out?q.st:k7.sockets[q.i].getWorldPosition(V())).lerp(q.goal,t).addScaledVector(right,q.s*(6*Math.sin(t*pi*.72)+2*t));q.o.rotation.z=q.age*10;
 if(flatDist(p,P)<2.45&&!(out?q.hitOut:q.hitBack)){harm(13);if(out)q.hitOut=true;else q.hitBack=true}
 }else if(q.kind==='debris'){
 const u=clamp(q.age/1.5,0,1);p.lerpVectors(q.st,q.goal,u);p.y+=9*4*u*(1-u);q.o.rotation.x+=dt*3;
 if(u>=1){if(flatDist(p,P)<5.5)harm(24);burst(p,0xf2ad77,15);q.dead=true}
 }else{const tower=q.kind==='tower',dest=tower?V(q.target.x,4,q.target.z):P.clone().add(V(0,3.8,0));const desired=dest.clone().sub(p).normalize();
 q.v.lerp(desired.multiplyScalar(tower?26:23),1-Math.exp(-dt*(tower?8:.98)));q.o.lookAt(p.clone().add(q.v));p.addScaledVector(q.v,dt);
 const b=contact(p.x,p.z,.3);if(b&&p.y<b.h*b.body.scale.y+.3){damageBlock(b,tower?2:1,false);q.dead=true}
 else if(tower&&flatDist(p,q.target)<2.3){q.target.alive=false;q.target.g.visible=false;q.dead=true;note('中繼塔離線')}
 else if(!tower&&flatDist(p,P)<2.1){harm(15);q.dead=true}
 else if(flatDist(p,labs)<5){hitLab(14);q.dead=true}
 if(q.dead)burst(p,0xffa249);
 }
 if(q.life<=0)q.dead=true;
 }
 for(let i=shots.length-1;i>=0;i--){const q=shots[i];if(!q.dead)continue;q.o.removeFromParent();if(q.kind==='punch'){restoreForearm();punching=false;reportAttack('飛拳已接回右臂','ready')}if(q.kind==='sickle')dockBlade(q.i);shots.splice(i,1)}
}
function battle(dt){
 matchTime+=dt;const alive=towers.filter(t=>t.alive).length;
 for(const a of [...actions,'chop','breach'])cd[a]=Math.max(0,(cd[a]||0)-dt*(1+alive*.13));hp=Math.min(100,hp+alive*.23*dt);
 hurt=Math.max(0,hurt-dt);swing=Math.max(0,swing-dt);flare=Math.max(0,flare-dt);dash=Math.max(0,dash-dt);comboTime-=dt;if(comboTime<=0)combo=0;
 let d=dash>0?dashDir:moveDir(),speed=dash>0?34:10;const lastX=P.x,lastZ=P.z;
 walkPlayer(d.x*speed*dt,d.z*speed*dt);
 const travel=speed*dt;
 animatePilot(dt,travel>0?V((P.x-lastX)/travel,0,(P.z-lastZ)/travel):V());
 if(mode!=='battle'&&mode!=='final')return;
 for(let i=0;i<2;i++){const s=i?1:-1;k7.legs[i].rotation.x=brain==='hunt'||brain==='cover'?.25*s*Math.sin(clock*5):0;k7.arms[i].rotation.x=brain==='sickle'?-2.35:brain==='debris'?-2.1:brain==='charging'?-1.4:step>0?-1.3:.15*s*Math.sin(clock*4);}
 heroRig.chest.forEach(f=>f.material.emissive.setHex(flare>0?0xff4e0b:heat>=100?0x791b05:0));step-=dt;
 if(dash>0&&Math.random()<.65)burst(P.clone().add(V(0,.5,0)),0x78cfff,1);
 aiStep(dt);
 if(mode!=='battle'&&mode!=='final')return;
 stepShots(dt);
 if(mode!=='battle'&&mode!=='final')return;
 for(const [i,j] of k7.jaws.entries())j.rotation.x=.12+Math.abs(Math.sin(clock*4+i))*(brain==='hunt'?.12:.45);
 k7.core.visible=brain==='tower'||mode==='final';
 k7Eye.emissiveIntensity=brain==='eye'||brain==='tower'||brain==='final'?1.8+Math.sin(clock*18):.7;
 k7.core.material.emissiveIntensity=brain==='tower'||mode==='final'?2+Math.sin(clock*12):1;
 battleCam(dt);camera.updateMatrixWorld();
 const flight=shots.find(q=>q.kind==='punch'&&!q.dead),tag=$('fistTag');
 tag.hidden=true;
 if(flight){
  const at=flight.o.localToWorld(V(0,-.8,0)).project(camera);
  if(Math.abs(at.x)<.95&&Math.abs(at.y)<.9&&Math.abs(at.z)<1){
   tag.hidden=false;tag.textContent=flight.returning?'↩ 回收':'➜ 飛拳';
   tag.dataset.phase=flight.returning?'return':'out';
   tag.style.left=(50+at.x*50)+'%';tag.style.top=(50-at.y*50)+'%';
  }
 }
 const tracking=motion?.target||(flight&&!flight.returning?flight.target:selectedTarget()),focus=trackPoint(tracking).clone().project(camera);
 const lock=$('lock');lock.hidden=false;const behind=focus.z>1,fx=behind?-focus.x:focus.x,fy=behind?-focus.y:focus.y;
 const off=behind||Math.abs(fx)>.85||Math.abs(fy)>.70;lock.classList.toggle('offscreen',off);
 lock.dataset.label=(off?(fx<0?'◀ ':'▶ '):'')+tracking.label;
 lock.style.left=(50+clamp(fx,-.82,.82)*50)+'%';lock.style.top=(50-clamp(fy,-.65,.65)*50)+'%';
 messageTime-=dt;$('shotStatus').hidden=messageTime<=0;
 refresh();
}
let relayClock=0;
function ambient(dt){
 const fighting=mode==='battle'||mode==='final',low=fighting&&hp<25;
 const blink=fighting&&!low&&clock%5.2<.11;
 const eyeLevel=low?.15:motion?1.55:1;
 heroRig.h.userData.lamps[0].emissiveIntensity=pilotLight.value*(blink?.12:eyeLevel);heroRig.h.userData.lamps[1].emissiveIntensity=pilotLight.value*eyeLevel;
 const tilt=fighting?(low?.21:motion?.10:0):0;
 heroRig.h.rotation.z=lerp(heroRig.h.rotation.z,tilt,1-Math.exp(-dt*9));
 for(let i=effects.length-1;i>=0;i--){const f=effects[i];f.life-=dt;if(f.life<=0){f.o.removeFromParent();effects.splice(i,1);continue}if(f.flash)f.o.scale.multiplyScalar(Math.exp(-dt*4.3));if(f.ring)f.o.scale.addScalar(dt*9);if(f.v){f.o.position.addScaledVector(f.v,dt);if(f.smoke){f.o.scale.x+=dt*.83;f.o.scale.y+=dt*.85;f.o.visible=f.o.position.distanceTo(camera.position)>4.4;}else{f.v.y-=dt*13;f.o.rotation.z+=dt*3}}}
 for(const b of blocks){if(b.sink>0){b.sink=Math.max(0,b.sink-dt);b.body.position.y=-b.h*(1-b.sink/.42);if(!b.sink)b.body.visible=false}}
 relayClock-=dt;if(relayClock<0){relayClock=.3;if(supply.rotation.z>.15)smoke(V(-7.6,5.8,39));for(const b of blocks){if(b.hp===1)smoke(V(b.x,b.h*.62,b.z));else if(!b.hp&&b.rubble.visible&&effects.length<100){const x=b.x+Math.sin(b.x)*.87,z=b.z+.68;smoke(V(x,1.0,z));const flame=ball(scene,clock%1>.5?fireRed:fireHot,x,.65,z,.35,.72,.32);transient(flame,.30,V(.1,1,.1));}}
 if(mode==='battle'||mode==='final')for(const t of towers){if(!t.alive)continue;const start=V(t.x,6.8,t.z),vel=P.clone().add(V(0,3,0)).sub(start);const dot=ball(scene,cyan,start.x,start.y,start.z,.13,.13,.13);transient(dot,.9,vel.multiplyScalar(1/.9),false);effects[effects.length-1].v.y+=4;}}
 hs.position.x=P.x;hs.position.z=P.z;bs.position.x=E.x;bs.position.z=E.z;bs.visible=B.visible;
}
function togglePanel(help){paused=true;clearControls();$('panelTitle').textContent=help?'操作說明':'作戰暫停';$('instructions').hidden=!help;$('panel').showModal()}
$('panel').addEventListener('close',()=>{paused=false;last=performance.now();canvas.focus()});$('resume').onclick=()=>$('panel').close();$('help').onclick=()=>togglePanel(true);$('pause').onclick=()=>togglePanel(false);
$('start').onclick=start;$('again').onclick=start;$('skip').onclick=()=>{E.y=0;engage()};
$('rival').onclick=()=>{inspectRival=!inspectRival;$('rival').textContent=inspectRival?'看鐵金剛':'看 K7';view=0;};
$('inspect').onclick=()=>{inspectRival=false;$('rival').textContent='看 K7';view=0;closeup=false;$('closeup').setAttribute('aria-pressed','false');setMode('inspect');titleCam(0,true)};$('back').onclick=()=>{setMode('title');titleCam(0,true)};for(const b of document.querySelectorAll('[data-angle]'))b.onclick=()=>{view=+b.dataset.angle;titleCam(0,true)};
$('audio').onclick=()=>{sound=!sound;$('audio').textContent=sound?'音效 開':'音效 關';$('audio').setAttribute('aria-pressed',sound);if(sound)beep(600)};
const actionButtons=document.querySelectorAll('button[data-act]');
const shortcuts=new Map();
for(const button of actionButtons){
 const key=button.querySelector('kbd').textContent.trim().toLowerCase();
 shortcuts.set(key,button.dataset.act);
 let firedOnPress=false;
 button.onpointerdown=e=>{
  firedOnPress=e.button===0&&(e.pointerType==='touch'||e.pointerType==='pen');
  if(firedOnPress)skill(button.dataset.act);
 };
 button.onclick=e=>{
  if(!firedOnPress||e.detail===0)skill(button.dataset.act);
  firedOnPress=false;canvas.focus({preventScroll:true});
 };
}
const padButtons=document.querySelectorAll('#movePad button'),moveKeys=new Set(),pointers=new Map();
const arrowFor={w:'arrowup',a:'arrowleft',s:'arrowdown',d:'arrowright'};
function syncMovePad(){
 moveKeys.clear();
 for(const button of padButtons){
  const key=button.dataset.move;
  const down=keys.has(key)||keys.has(arrowFor[key])||[...pointers.values()].some(held=>held.includes(key));
  if(down)moveKeys.add(key);
  button.classList.toggle('held',down);
 }
}
function clearControls(){keys.clear();pointers.clear();syncMovePad()}
for(const button of padButtons){
 button.onpointerdown=e=>{
  if(e.button!==0||paused)return;
  button.setPointerCapture(e.pointerId);pointers.set(e.pointerId,button.dataset.move);syncMovePad();
 };
 button.onpointermove=e=>{
  if(!pointers.has(e.pointerId))return;
  const pad=$('movePad').getBoundingClientRect(),x=(e.clientX-pad.left)/pad.width,y=(e.clientY-pad.top)/pad.height;
  let held='';
  if(x>=-.06&&x<=1.06&&y>=-.08&&y<=1.08){
   const side=x<1/3?'a':x>2/3?'d':'';
   held=y<.49?'w'+side:side||'s';
  }
  if(pointers.get(e.pointerId)!==held){pointers.set(e.pointerId,held);syncMovePad()}
 };
 button.onpointerup=button.onpointercancel=button.onlostpointercapture=e=>{pointers.delete(e.pointerId);syncMovePad()};
 button.onkeydown=e=>{
  if(e.key!==' '&&e.key!=='Enter')return;
  e.preventDefault();pointers.set(button,button.dataset.move);syncMovePad();
 };
 button.onkeyup=button.onblur=()=>{pointers.delete(button);syncMovePad()};
}
function controlKey(e){return /^Key[WASDJKLM]$/.test(e.code)?e.code.slice(3).toLowerCase():e.key.toLowerCase()}
addEventListener('keydown',e=>{const k=controlKey(e);if(paused||e.metaKey||e.ctrlKey||e.altKey)return;
 if(['battle','final','intro'].includes(mode)&&(shortcuts.has(k)||k in arrowFor||Object.values(arrowFor).includes(k))){
  e.preventDefault();keys.add(k);syncMovePad();if(!e.repeat&&shortcuts.has(k))skill(shortcuts.get(k));
 }
 if((k==='p'||k==='escape')&&['battle','final'].includes(mode)&&!e.repeat)togglePanel(false)});
addEventListener('keyup',e=>{keys.delete(controlKey(e));syncMovePad()});addEventListener('blur',clearControls);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&['battle','final'].includes(mode)&&!paused)togglePanel(false);last=performance.now()});
canvas.onpointerdown=e=>{if(!['battle','final'].includes(mode))return;dragged=false;drag={id:e.pointerId,x:e.clientX,first:e.clientX};canvas.setPointerCapture(e.pointerId)};
canvas.onpointermove=e=>{if(drag?.id!==e.pointerId)return;if(Math.abs(e.clientX-drag.first)>4)dragged=true;if(dragged)orbit-=(e.clientX-drag.x)*.008;drag.x=e.clientX};
canvas.onpointerup=canvas.onpointercancel=()=>{drag=null};
canvas.onclick=e=>{if(dragged)return;if(!['battle','final'].includes(mode))return;const r=canvas.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),camera);const hit=ray.intersectObjects(blocks.filter(b=>b.hp&&b.body.visible&&b.body.parent.visible).map(b=>b.body),true)[0];
 let owner=hit?.object;while(owner&&!blocks.some(b=>b.body===owner))owner=owner.parent;aimBlock=blocks.find(b=>b.body===owner)||null;note(aimBlock?'鎖定大樓 · 再點空地切回 K7':'鎖定格拉達 K7',.8)};
let last=performance.now();reset();shield.visible=false;setMode('title');titleCam(0,true);
function frame(ms){requestAnimationFrame(frame);let dt=Math.min(.045,Math.max(0,(ms-last)/1000));last=ms;if(paused||document.hidden)return;if(hitPause>0){hitPause-=dt;dt*=.25;}clock+=dt;ttl+=dt;
 if(mode==='title'||mode==='inspect')titleCam(dt);if(mode==='intro'||mode==='outro'){if(keys.has('arrowleft')||keys.has('a'))freelook-=dt;if(keys.has('arrowright')||keys.has('d'))freelook+=dt;film(dt)}
 if(mode==='battle'||mode==='final')battle(dt);ambient(dt);arcadeFrame(dt);if(noticeT>0&&(noticeT-=dt)<=0)$('notice').hidden=true;if(mode==='inspect')catalogRender();else drawCity();}
