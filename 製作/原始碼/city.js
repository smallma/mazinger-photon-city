const $=id=>document.getElementById(id),canvas=$('world'),scene=new T.Scene(),camera=new T.PerspectiveCamera(49,1,.14,360);
const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.16;
scene.fog=new T.FogExp2(0x83969b,.009);
function texture(draw,w,h){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
const studio=texture(g=>{let q=g.createLinearGradient(0,0,0,128);for(const [y,c] of [[0,'#f4f6ff'],[.38,'#abbecb'],[.49,'#fce3ba'],[.54,'#27333f'],[1,'#51606f']])q.addColorStop(y,c);g.fillStyle=q;g.fillRect(0,0,256,128);for(const x of [12,112,206]){g.fillStyle='#f4f7fc';g.fillRect(x,10,15,63)}},256,128);studio.mapping=T.EquirectangularReflectionMapping;scene.environment=studio;
scene.background=texture(g=>{let q=g.createLinearGradient(0,0,0,256);q.addColorStop(0,'#347db0');q.addColorStop(.60,'#85c7e3');q.addColorStop(1,'#d7e9e8');g.fillStyle=q;g.fillRect(0,0,16,256)},16,256);
scene.add(new T.HemisphereLight(0xdbedff,0xa79580,1.5));const sun=new T.DirectionalLight(0xffe4bf,3.0);sun.position.set(-35,65,30);scene.add(sun);
const city=group(scene),asphalt=alloy(0x374551,.06,.91),curb=alloy(0x73838a,.16,.79),paint=alloy(0xe5d9af,.05,.82),labWhite=alloy(0xd0d8dc,.45,.33),mountMat=alloy(0x344e66,.0,.95);
box(city,asphalt,0,-.24,0,84,.48,138);
function instances(parent,geometry,material,items){const set=new T.InstancedMesh(geometry,material,items.length),o=new T.Object3D();items.forEach(([x,y,z,w,h,d],i)=>{o.position.set(x,y,z);o.scale.set(w,h,d);o.updateMatrix();set.setMatrixAt(i,o.matrix)});parent.add(set);return set}
const stripes=[];for(const x of [-18,-6,6,18])for(let z=-53;z<=52;z+=4)stripes.push([x,.015,z,.13,.03,1.9]);
for(const z of [-29,-11,10,28])for(let x=-27;x<=26;x+=1.6)stripes.push([x,.025,z,.74,.03,1.9]);instances(city,boxGeo,paint,stripes);
const windows=texture(g=>{g.fillStyle='#77919d';g.fillRect(0,0,128,128);for(let r=0;r<8;r++){g.fillStyle='#556c7a';g.fillRect(0,r*16+13,128,3);for(let c=0;c<8;c++){g.fillStyle=['#283b4b','#425d6d','#e3c68a','#617f8b'][(r*7+c*13+(c*r)%5)%4];g.fillRect(c*16+2,r*16+2,11,9);g.fillStyle='#b1bfc0';g.fillRect(c*16+2,r*16+2,11,1)}}},128,128);
const facade=new T.MeshStandardMaterial({map:windows,metalness:.26,roughness:.62}),roof=alloy(0x58666d,.36,.59),blocks=[],rubbleMat=alloy(0x727a78,.30,.72);
const layouts=[[-21,-24,7,11],[-7,-24,5,6],[7,-24,5,9],[22,-24,6,13],[-22,-13,6,8],[6,-13,5,7],[21,-9,6,10],[-7,-4,5,9],[7,4,5,7],[-22,10,7,8],[-7,15,5,8],[22,16,6,12],[-21,25,6,10],[7,25,5,7]];
for(const [x,z,w,levels] of layouts){const h=levels*(Math.abs(x)>15?1.54:1.08);const base=group(city,x,0,z),body=group(base);
box(body,facade,0,h/2+.16,0,w,h,w);box(body,roof,0,h+.22,0,w+.16,.28,w+.16);box(body,roof,w*.14,h+.61,0,w*.38,.7,w*.34);box(base,curb,0,.09,0,w+.70,.18,w+.70);
const rubble=group(base);for(let i=0;i<6;i++){const a=i*2.4,b=box(rubble,rubbleMat,Math.sin(a)*w*.29,.18,Math.cos(a)*w*.30,.6+i*.13,.35+i%3*.12,1.1);b.rotation.y=a;b.rotation.z=.19*Math.sin(a)}
rubble.visible=false;blocks.push({x,z,w,h,body,rubble,hp:2,sink:0});}
const skyline=[];for(let i=0;i<75;i++){let s=i%2?-1:1,h=4+(i*17%14);skyline.push([s*(37+i%5*4),h/2,-76+i*1.85,3+i%3,h,4+i%4]);}const skylineMesh=instances(city,boxGeo,facade,skyline);
cyl(city,mountMat,-12,9,-112,0,45,26,52);cyl(city,labWhite,-12,19,-112,0,13,7.7,52);
const pit=cyl(city,black,0,.03,-44,7.6,7.6,.18,32);for(let i=0;i<14;i++){const a=i*pi/7;box(city,gold,Math.sin(a)*7.4,.14,-44+Math.cos(a)*7.4,1,.10,.38).rotation.y=a}
const lab=group(city,0,0,47),domeGeo=new T.SphereGeometry(1,28,14,0,pi*2,0,pi/2);
mesh(lab,domeGeo,labWhite,0,.85,0).scale.set(6,4.6,5);cyl(lab,dark,0,.46,0,6.15,6.3,.92,30);
for(const s of [-1,1]){cyl(lab,labWhite,s*7,1.7,0,2.2,2.2,3.4);cyl(lab,cyan,s*7,2.85,0,2.25,2.25,.17)}
const supply=group(city,-6.0,0,39);for(let i=0;i<3;i++)cyl(supply,i===1?chrome:dark,0,1.05+i*2,0,1.4-i*.36,1.7-i*.38,2.1,10);ball(supply,cyan,0,6.45,0,.9,.9,.9);
const shield=mesh(city,new T.SphereGeometry(1,26,14,0,pi*2,0,pi/2),new T.MeshBasicMaterial({color:0x5acfff,wireframe:true,transparent:true,opacity:.23,depthWrite:false}),0,.02,47);shield.scale.set(14,10,13);
const towers=[-18,18].map(x=>{let g=group(city,x,0,0);cyl(g,dark,0,3.2,0,1.0,1.8,6.3,6);for(const y of [2.1,4.4,6.2])cyl(g,cyan,0,y,0,1.55,1.55,.24,12);ball(g,cyan,0,7.2,0,.62,1,.62);return {x,z:0,g,alive:true}});
const heroRig=hero(scene),k7=beast(scene),H=heroRig.root,B=k7.root;
function contact(x,z,pad=1){return blocks.find(b=>b.hp>0&&Math.abs(x-b.x)<b.w/2+pad&&Math.abs(z-b.z)<b.w/2+pad)}
function shadow(g,r){const m=mesh(city,new T.CircleGeometry(r,32),new T.MeshBasicMaterial({color:0x15252b,transparent:true,opacity:.25,depthWrite:false}));m.rotation.x=-pi/2;m.position.y=.035;return m}
const hs=shadow(H,2),bs=shadow(B,2.5);
function size(){const w=canvas.clientWidth,h=canvas.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
new ResizeObserver(size).observe(canvas);size();
