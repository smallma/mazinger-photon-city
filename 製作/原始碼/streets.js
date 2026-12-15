// Each shop receives its own facade and signage; architectural trim is batched.
function packTrim(parent,draw){
 const pos=[],norm=[],rgb=[],idx=[],v=V(),normal=V(),nm=new T.Matrix3(),o=new T.Object3D();
 const part=(geo,x,y,z,w,h,d,color,ry=0,rz=0)=>{
  o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(0,ry,rz);o.updateMatrix();nm.getNormalMatrix(o.matrix);
  const gp=geo.attributes.position,gn=geo.attributes.normal,offset=pos.length/3,c=new T.Color(color);
  for(let i=0;i<gp.count;i++){v.fromBufferAttribute(gp,i).applyMatrix4(o.matrix);normal.fromBufferAttribute(gn,i).applyNormalMatrix(nm);pos.push(v.x,v.y,v.z);norm.push(normal.x,normal.y,normal.z);rgb.push(c.r,c.g,c.b);}
  for(let i=0;i<geo.index.count;i++)idx.push(offset+geo.index.getX(i));
 };
 draw((x,y,z,w,h,d,c,ry=0,rz=0)=>part(boxGeo,x,y,z,w,h,d,c,ry,rz));
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(idx);return mesh(parent,g,architectural);
}
const architectural=new T.MeshLambertMaterial({vertexColors:true});
const stores=['日之出電器','光華映畫','銀星百貨','東都書房','富士商事','青葉診所','星野音響','北斗通信','大空百貨','光子食堂','日輪銀行','夕凪旅館','雷門百貨','七星劇場'];
const accents=['#c4393c','#188e9b','#b75c92','#df823b','#3879a1','#559574'];
function frontage(i,h,w){
 const tex=texture(g=>{const W=384,H=640,rows=Math.max(4,Math.round(h/1.45)),fh=520/rows;
 const masonry=['#b9b7a8','#a6adb4','#d2cab7','#9caaa9'][i%4],accent=accents[i%6];
 g.fillStyle=masonry;g.fillRect(0,0,W,H);
 for(let r=0;r<rows;r++){
  const y=13+r*fh,cols=[5,4,6,5][i%4],span=(W-26)/cols;
  g.fillStyle='#455064';g.fillRect(10,y,W-20,fh*.72);
  for(let c=0;c<cols;c++){
   const x=15+c*span,ww=span-4;let grad=g.createLinearGradient(x,y,x+ww*.65,y+fh*.68);
   grad.addColorStop(0,['#7898ad','#677d98','#536d87'][(i+c+r)%3]);grad.addColorStop(.62,'#566d89');grad.addColorStop(.63,'#4a5e78');grad.addColorStop(1,'#40546c');
   g.fillStyle=(r*13+c*7+i)%23===0?'#c1a680':grad;g.fillRect(x,y+3,ww,fh*.64);
   g.fillStyle='#283747';g.fillRect(x,y+fh*.53,ww,2);g.fillStyle='#a3a9a9';g.fillRect(x,y+2,2,fh*.65);
  }
  g.fillStyle='#e0d8c9';g.fillRect(6,y+fh*.74,W-12,3);g.fillStyle='#5d6670';g.fillRect(5,y+fh*.81,W-10,3);
 }
 g.fillStyle='#333f4b';g.fillRect(0,536,W,104);g.fillStyle=accent;g.fillRect(5,540,W-10,41);g.fillStyle='#fff2ce';g.font='bold 28px sans-serif';g.textAlign='center';g.fillText(stores[i%stores.length],W/2,571);
 for(let j=0;j<6;j++){g.fillStyle=j%2?'#455b6d':'#658291';g.fillRect(11+j*62,588,57,51);g.fillStyle='#b4bdc1';g.fillRect(9+j*62,588,3,52)}
 },384,640);tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());return new T.MeshLambertMaterial({map:tex});
}
function advert(i,vertical=false){
 const W=vertical?80:320,H=vertical?320:108;
 const tex=texture(g=>{const c=accents[(i+2)%6];g.fillStyle='#27333f';g.fillRect(0,0,W,H);g.fillStyle=c;g.fillRect(4,4,W-8,H-8);
 g.fillStyle='#fce6a1';g.textAlign='center';if(vertical){g.font='bold 49px sans-serif';[...stores[i%14]].slice(0,4).forEach((a,j)=>g.fillText(a,W/2,64+j*71))}
 else{g.beginPath();g.arc(50,55,34,0,pi*2);g.fill();g.fillStyle=c;g.font='bold 35px serif';g.fillText('★',50,67);g.fillStyle='#fff4d6';g.font='bold 38px sans-serif';g.fillText(stores[i%14],201,59);g.font='bold 13px monospace';g.fillText('SHIN CITY  /  '+String(i+1).padStart(2,'0'),194,86)}},W,H);
 return new T.MeshBasicMaterial({map:tex,toneMapped:false});
}
function decorateBlock(b,i){
 const {w,h,body}=b;body.children[0].material=frontage(i,h,w);
 const edges='#495463',stone=['#ded5c5','#c7ccce','#c4baaa'][i%3],acc=accents[i%6];
 packTrim(body,(add)=>{
 const half=w/2;
 for(const sx of [-1,1])for(const sz of [-1,1])add(sx*(half-.09),h*.51,sz*(half-.09),.17,h,.17,stone);
 for(let y=2.2;y<h-.4;y+=i%3===0?1.75:3.15){add(0,y,0,w+.13,.13,w+.13,stone);add(0,y-.10,0,w+.10,.06,w+.10,edges)}
 add(0,1.59,half+.21,w,.18,.59,acc);add(0,1.58,-half-.21,w,.18,.59,acc);
 for(let j=0;j<3;j++){const x=(j-1)*w*.35;add(x,.80,half+.37,.105,1.55,.13,edges);add(x,.80,-half-.37,.105,1.55,.13,edges)}
 add(0,h+.17,0,w+.27,.22,w+.27,'#545f6a');
 for(const s of [-1,1]){add(s*(half-.08),h+.46,0,.14,.46,w,stone);add(0,h+.46,s*(half-.08),w,.46,.15,stone)}
 add(-w*.21,h+.70,w*.13,w*.28,1.0,w*.34,'#7e8b91');for(let k=0;k<4;k++)add(-w*.21,h+.44+k*.13,w*.30,w*.22,.045,.035,'#3e4a57');
 if(i%3===0){add(.22*w,h+1.9,-.23*w,.09,3.5,.09,edges);for(let k=0;k<4;k++)add(.22*w,h+2.6+k*.24,-.23*w,.9-k*.14,.05,.05,edges);}
 });
 const sx=Math.sign(-b.x),sign=new T.Mesh(new T.BoxGeometry(.22,2.75,.70),advert(i,true));sign.position.set(sx*(w/2+.24),3.3,w*.29);body.add(sign);
 if(i%2===0){const y=h+1.26,sign=mesh(body,new T.BoxGeometry(w*.80,1.45,.19),advert(i),0,y,-w*.36);packTrim(body,add=>{for(const x of [-.28,.28])add(x*w,h+.56,-w*.36,.12,.94,.12,edges)});}
 // Broken upper story exposes slabs, columns and bent reinforcement.
 const torn=group(b.body.parent);torn.visible=false;b.torn=torn;
 packTrim(torn,add=>{for(let j=0;j<3;j++){let x=(j-1)*w*.26;
 add(x,h*.57+.50,-w*.20,.18,1.4+j*.18,.19,'#6f655e',0,(j-1)*.14);
 add(x+.12,h*.57+1.25,-w*.20,.045,1.2,.045,'#493f38',0,(1-j)*.25)}
 add(-w*.16,h*.575,w*.07,w*.58,.19,w*.74,'#a29988',0,.15);});
}
blocks.forEach(decorateBlock);
packTrim(city,add=>{
 for(const x of [-27,27]){add(x,.11,0,3.8,.22,104,'#a8a9a0');add(x-Math.sign(x)*1.85,.23,0,.15,.16,104,'#d2ccba')}
 for(let i=0;i<23;i++){const side=i%2?-1:1,z=-46+(i>>1)*8.3,x=side*24.85;add(x,1.85,z,.13,3.7,.13,'#48596a');add(x-side*.52,3.68,z,1.15,.10,.11,'#52606c');add(x-side*.98,3.60,z,.55,.09,.30,'#ffe9ac')}
 for(let i=0;i<12;i++){const s=i%2?-1:1,z=-30+i*5.2,x=s*(17+(i%3)*3);
 if(contact(x,z,1.3)||towers.some(t=>Math.hypot(t.x-x,t.z-z)<3))continue;
 const c=['#c58947','#427890','#b55c50','#87929c'][i%4];add(x,.39,z,1.05,.44,2.16,c);add(x,.75,z-.12,.83,.39,1.23,'#435a6b');for(const dx of [-.53,.53])for(const dz of [-.68,.68])add(x+dx,.24,z+dz,.15,.34,.37,'#232d39');
 }
});
const roadMap=texture(g=>{g.fillStyle='#515965';g.fillRect(0,0,384,384);let seed=133;const rand=()=>((seed=seed*16807%2147483647)/2147483647);for(let i=0;i<5500;i++){let v=rand();g.fillStyle=v>.5?'#858983':'#363f4d';g.globalAlpha=.30;g.fillRect(rand()*384,rand()*384,1.3,1.3)}g.globalAlpha=1;for(let i=0;i<5;i++){let x=rand()*384,y=rand()*384;g.beginPath();g.moveTo(x,y);for(let j=0;j<9;j++){x+=rand()*15-6;y+=rand()*11;g.lineTo(x,y)}g.strokeStyle='#353b43';g.lineWidth=1.2;g.stroke()}},384,384);
roadMap.wrapS=roadMap.wrapT=T.RepeatWrapping;roadMap.repeat.set(9,14);asphalt.map=roadMap;asphalt.color.setHex(0xd2d7dc);asphalt.needsUpdate=true;
// Separate street-facing signs, service alleys and foundations are visible at pilot height.
for(const [i,b] of blocks.entries()){
 const w=b.w,h=b.h,side=Math.sign(-b.x),near=b.z<8?1:-1;
 const poster=advert((i+5)%14,true),panel=mesh(b.body,new T.BoxGeometry(.85,Math.min(5.8,h*.58),.19),poster,side*(w*.5+.26),h*.49,near*(w*.5+.11));panel.rotation.y=.17*side;
 if(i%3!==1){const banner=mesh(b.body,new T.BoxGeometry(w*.75,1.05,.16),advert(i+3),w*.02,2.45,w*.5+.13);banner.rotation.z=-.012}
 const blockShade=mesh(b.body.parent,new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({color:0x1c3549,transparent:true,opacity:.20,depthWrite:false}));blockShade.rotation.x=-pi/2;blockShade.position.set(w*.18,.031,-w*.14);blockShade.scale.set(w*1.40,w*1.29,1);
 b.cast=blockShade;
}
const clouds=new T.MeshBasicMaterial({color:0xe5f0ee,transparent:true,opacity:.65,fog:true,depthWrite:false});
for(let i=0;i<16;i++){const x=-110+i*16,z=-141+(i%3)*4,y=30+Math.sin(i*1.7)*4;ball(city,clouds,x,y,z,7+i%3,1.5+i%4*.49,3.1);}
