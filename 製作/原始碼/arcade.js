// Isolated ink pass for articulated actors. The reference inspection keeps its original finish.
const ink=new T.ShaderMaterial({side:T.BackSide,uniforms:{pixels:{value:1}},vertexShader:`
 uniform float pixels;
 void main(){vec4 v=modelViewMatrix*vec4(position,1.);vec3 n=normalMatrix*normal;
 vec4 p=projectionMatrix*v;vec2 d=n.xy;float l=length(d);
 if(l>.0001)p.xy+=d/l*p.w*pixels*vec2(projectionMatrix[0][0]/projectionMatrix[1][1],1.);
 gl_Position=p;}`,fragmentShader:'void main(){gl_FragColor=vec4(.048,.071,.105,1.);}'});
const inks=[];
for(const r of [H,B]){
 const parts=[];r.traverse(o=>{if(o.isMesh)parts.push(o)});
 for(const p of parts){const edge=new T.Mesh(p.geometry,ink);edge.visible=false;edge.raycast=()=>{};p.add(edge);inks.push(edge);}
}
const shellLines=new T.LineBasicMaterial({color:0x344252,transparent:true,opacity:.75});
for(const b of blocks){
 const edges=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(b.w+.015,b.h,b.w+.015)),shellLines);
 edges.position.y=b.h/2+.16;b.body.add(edges);
}
// Illustrated controls have independent silhouettes so they also read at thumb size.
function badge(kind){
 const c=document.createElement('canvas');c.width=c.height=80;const g=c.getContext('2d');g.lineJoin='round';g.lineCap='round';
 function poly(points,fill,stroke='#1e202c',w=3){g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=fill;g.fill();if(w){g.strokeStyle=stroke;g.lineWidth=w;g.stroke()}}
 if(kind==='fire'){poly([[40,70],[23,67],[13,54],[14,38],[25,47],[23,29],[36,39],[42,8],[56,29],[56,42],[67,27],[68,50],[57,65]],'#ff5b22');poly([[40,65],[29,53],[32,44],[39,51],[46,28],[54,48],[49,62]],'#ffe460',null,0);}
 else if(kind==='beam'){poly([[8,52],[34,28],[70,14],[45,37],[66,31],[31,62],[38,45]],'#fff9b1');poly([[8,62],[26,50],[18,64]],'#ffb525',null,0);}
 else if(kind==='dash'){for(let i=0;i<3;i++){let x=6+i*17;poly([[x,26],[x+12,24],[x+23,38],[x+8,56],[x-2,57],[x+11,39]],i===2?'#e4f6fa':'#78bddc');}}
 else{g.translate(40,40);g.rotate(kind==='smash'?-.36:.49);g.translate(-40,-40);
 if(kind==='punch')poly([[37,52],[31,73],[39,68],[45,75],[51,50]],'#ffbf40');
 poly([[22,47],[18,32],[23,22],[30,24],[32,18],[41,20],[45,16],[54,20],[57,24],[63,25],[64,39],[57,48],[52,56],[35,57]],kind==='smash'?'#ea6855':'#537caa');
 for(let j=0;j<4;j++){let x=22+j*9,y=25-Math.sin(j*.9)*4;poly([[x,y],[x+6,y-1],[x+8,y+11],[x+2,y+14]],kind==='smash'?'#ffb097':'#96bde0','#243044',1.9);}
 poly([[20,35],[27,33],[35,40],[43,42],[39,49],[29,46],[20,42]],kind==='smash'?'#f48a73':'#729dc7');poly([[34,55],[53,51],[55,60],[36,65]],'#3a4b67');}
 return c.toDataURL();
}
for(const b of $('weapons').children){const i=document.createElement('img');i.alt='';i.src=badge(b.dataset.act);b.prepend(i)}
const comic=$('comic'),burstGeo=new T.IcosahedronGeometry(1,0),burstInk=alloy(0x463d43,.08,.96);
let kick=0,captionLeft=0,captionPoint=V(),hitPause=0;
function impact(at,label,strength=1){kick=Math.max(kick,strength);captionLeft=.72;captionPoint.copy(at);comic.textContent=label;comic.hidden=false;hitPause=.047;
 for(let j=0;j<12;j++){const a=j*2.399,dx=Math.cos(a),dz=Math.sin(a);const tip=at.clone().add(V(dx*(2+j%3),.6+j%4*.85,dz*(2+j%3)));streak(at.clone().lerp(tip,.4),tip,.045+j%3*.024,j%2?0xffdf75:0xff9c36,.19+j%3*.04);}
}
function arcadeFrame(dt){
 const play=mode==='battle'||mode==='final';
 if(inks[0].visible!==play)for(const o of inks)o.visible=play;
 ink.uniforms.pixels.value=1.70/Math.max(canvas.clientHeight,360);
 kick=Math.max(0,kick-3.7*dt);captionLeft-=dt;
 if(!play||captionLeft<=0){comic.hidden=true;return;}
 const at=captionPoint.clone();at.y+=(.72-captionLeft)*2;at.project(camera);
 comic.hidden=at.z>1||Math.abs(at.x)>.86||Math.abs(at.y)>.84;
 comic.style.left=(50+50*at.x)+'%';comic.style.top=(50-50*at.y)+'%';
}

requestAnimationFrame(frame);
// Comic contours are evaluated on the rendered city, including newly exposed floors.
// Sample scene depth directly. A multisample depth resolve can fail on ANGLE/Metal.
const filmTarget=new T.WebGLRenderTarget(1,1,{depthBuffer:true,samples:0});
filmTarget.depthTexture=new T.DepthTexture(1,1,T.UnsignedShortType);
const filmScene=new T.Scene(),filmCamera=new T.OrthographicCamera(-1,1,1,-1,0,1),frameSize=new T.Vector2();
const filmInk=new T.ShaderMaterial({depthTest:false,depthWrite:false,
 uniforms:{image:{value:filmTarget.texture},depth:{value:filmTarget.depthTexture},pixel:{value:new T.Vector2(1,1)}},
 vertexShader:'varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`uniform sampler2D image,depth;uniform vec2 pixel;varying vec2 uv0;
 float distAt(vec2 q){float z=texture2D(depth,q).r;return .14*360./(360.-z*(360.-.14));}
 float lum(vec3 c){return dot(c,vec3(.27,.54,.19));}
 void main(){vec3 c=texture2D(image,uv0).rgb;float z=distAt(uv0);
 vec2 dx=vec2(pixel.x,0.),dy=vec2(0.,pixel.y);
 float nearEdge=max(max(z-distAt(uv0+dx),z-distAt(uv0-dx)),max(z-distAt(uv0+dy),z-distAt(uv0-dy)))/max(1.,z);
 float l=lum(c),internal=max(abs(l-lum(texture2D(image,uv0+dx).rgb)),abs(l-lum(texture2D(image,uv0+dy).rgb)));
 float edge=max(smoothstep(.011,.038,nearEdge)*.87,smoothstep(.14,.35,internal)*.30);
 c=mix(vec3(l),c,1.27);c=max(vec3(0.),(c-.16)*1.09+.16);
 c=mix(c,vec3(.020,.028,.046),edge);gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
filmScene.add(new T.Mesh(new T.PlaneGeometry(2,2),filmInk));
function drawCity(){
 updateOccluders();
 renderer.getDrawingBufferSize(frameSize);
 if(frameSize.x!==filmTarget.width||frameSize.y!==filmTarget.height){filmTarget.setSize(frameSize.x,frameSize.y);filmInk.uniforms.pixel.value.set(1.35/frameSize.x,1.35/frameSize.y)}
 renderer.setRenderTarget(filmTarget);renderer.render(scene,camera);renderer.setRenderTarget(null);renderer.render(filmScene,filmCamera);
}
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;sun.castShadow=true;
sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-39,right:39,top:47,bottom:-47,near:5,far:150});sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.065;sun.shadow.bias=-.00022;
city.traverse(o=>{if(o.isMesh&&o.material&&!o.material.transparent)o.receiveShadow=true});
for(const b of blocks)b.body.children[0].castShadow=true;
for(const rig of [H,B])rig.traverse(o=>{if(o.isMesh&&o.material!==ink)o.castShadow=true});
const puffMap=texture(g=>{
 const lobes=[[43,61,24],[65,52,24],[39,37,21],[61,30,18],[74,56,14],[25,54,14]];
 for(let i=0;i<lobes.length;i++){const [x,y,r]=lobes[i];g.fillStyle=['#444955','#515563','#626673','#696e77','#5a606b','#7c8086'][i];g.strokeStyle='#383d49';g.lineWidth=2;g.beginPath();g.arc(x,y,r,0,pi*2);g.fill();g.stroke();
 g.fillStyle='#96989a';g.beginPath();g.ellipse(x-r*.28,y-r*.50,r*.48,r*.15,-.46,0,pi*2);g.fill();}
},96,96);
const puffMat=new T.SpriteMaterial({map:puffMap,transparent:true,depthWrite:false,fog:true,color:0xb9b6b4});
// Occlusion affects rendering only. Damage, flight paths and walking use world colliders.
const visualObstacles=[];
function obstacle(obj,x,z,halfX,halfZ,yHigh,eligible=()=>true,instance=-1){
 const original=new T.Matrix4();if(instance>=0)obj.getMatrixAt(instance,original);
 visualObstacles.push({obj,x,z,halfX,halfZ,yHigh,eligible,instance,original,hidden:false,clearAfter:0});
}
for(const b of blocks)obstacle(b.body.parent,b.x,b.z,b.w/2+1,b.w/2+1,b.h+3.9);
obstacle(lab,lab.position.x,lab.position.z,9.6,5.7,6.3);
obstacle(supply,supply.position.x,supply.position.z,3.7,2,7.9);
for(const t of towers)obstacle(t.g,t.x,t.z,1.9,1.9,8.5,()=>t.alive);
skyline.forEach(([x,y,z,w,h,d],i)=>obstacle(skylineMesh,x,z,w*.5,d*.5,y+h*.5,()=>true,i));
const removedInstance=new T.Matrix4().makeScale(0,0,0);
const bodySight=new T.Box3(),sweep=new T.Ray(),lookDir=V(),rightEye=V(),testPoint=V(),contactPoint=V();
function obstacleBounds(e){
 // Test an inflated volume around the centre sightline first. The finer tests
 // cover the full silhouette, including both shoulders and the separated boots.
 bodySight.min.set(e.x-e.halfX-.2,-.35,e.z-e.halfZ-.2);
 bodySight.max.set(e.x+e.halfX+.2,e.yHigh+.15,e.z+e.halfZ+.2);
}
function blocksPilot(e){
 const eye=camera.position;
 obstacleBounds(e);
 if(bodySight.containsPoint(eye))return true;
 for(const y of [.32,2.3,4.35,5.9,7.62]){
  const half=y>7?.76:y>4?2.45:1.47;
  for(const side of [-1,0,1]){
   testPoint.copy(P).addScaledVector(rightEye,side*half);testPoint.y+=y;
   lookDir.subVectors(testPoint,eye);const len=lookDir.length();if(!len)continue;
   sweep.set(eye,lookDir.multiplyScalar(1/len));
   if(sweep.intersectBox(bodySight,contactPoint)&&eye.distanceToSquared(contactPoint)<len*len)return true;
  }
 }
 return false;
}
const flightRay=new T.Ray();
function updateOccluders(){
 const active=mode==='battle'||mode==='final';
 const fist=active&&shots.find(q=>q.kind==='punch'&&!q.dead);
 let flightRange=0;
 if(fist){
  const target=fist.o.localToWorld(V(0,-.75,0));flightRay.direction.subVectors(target,camera.position);
  flightRange=flightRay.direction.lengthSq();flightRay.direction.normalize();flightRay.origin.copy(camera.position);
 }
 rightEye.setFromMatrixColumn(camera.matrixWorld,0);rightEye.y=0;rightEye.normalize();
 for(const e of visualObstacles){
  const near=active&&e.x+e.halfX>=Math.min(camera.position.x,P.x)-3&&e.x-e.halfX<=Math.max(camera.position.x,P.x)+3&&e.z+e.halfZ>=Math.min(camera.position.z,P.z)-3&&e.z-e.halfZ<=Math.max(camera.position.z,P.z)+3;
  let block=near&&blocksPilot(e);
  if(!block&&flightRange){
   obstacleBounds(e);
   block=!!flightRay.intersectBox(bodySight,contactPoint)&&contactPoint.distanceToSquared(camera.position)<flightRange;
  }
  if(block)e.clearAfter=clock+.16;
  const hide=!e.eligible()||!!block||(active&&e.hidden&&clock<e.clearAfter);
  if(e.instance<0)e.obj.visible=!hide;
  else if(hide!==e.hidden){e.obj.setMatrixAt(e.instance,hide?removedInstance:e.original);e.obj.instanceMatrix.needsUpdate=true;}
  e.hidden=hide;
 }
}
