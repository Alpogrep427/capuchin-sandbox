import * as RAPIER from 'https://cdn.jsdelivr.net/npm/@dimforge/rapier3d-compat@0.14.0/+esm';
import {Peer} from 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/+esm';
import {Sky} from 'three/addons/objects/Sky.js';
export default async function({THREE,scene,R,rig,hands,boxes,vel,keys,body,label,makeModel,tap,reset,pose,npcs}){
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),Q=(a=[])=>new THREE.Quaternion(...a),rnd=a=>(Math.random()-.5)*a,now=()=>performance.now(),uid=()=>Math.random().toString(36).slice(2);
await RAPIER.init();const w=new RAPIER.World({x:0,y:-9.81,z:0}),DYN=RAPIER.RigidBodyType.Dynamic;
const mat=(base,kind,rough=.85,metal=0)=>{const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');g.fillStyle=base;g.fillRect(0,0,512,512);
 for(let i=0;i<24000;i++){g.fillStyle=`rgba(${i%2?'0,0,0':'255,240,200'},${Math.random()*.2})`;g.fillRect(Math.random()*512,Math.random()*512,kind=='wood'?70:kind=='grass'?2:5,kind=='grass'?10:kind=='wood'?1:5)}
 g.fillStyle='#0008';if(kind=='wood')for(let x=0;x<512;x+=128)g.fillRect(x,0,4,512);
 if(kind=='brick'||kind=='stone')for(let y=0;y<512;y+=128){g.fillRect(0,y,512,7);for(let x=(y/128%2)*128;x<512;x+=256)g.fillRect(x,y,7,128)}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return new THREE.MeshStandardMaterial({map:t,bumpMap:t,bumpScale:3,roughness:rough,metalness:metal})};
const grass=mat('#557f38','grass'),stone=mat('#8d867a','stone'),wood=mat('#8a5c34','wood'),brick=mat('#a8503c','brick'),leaf=mat('#376f2c','grass'),metal=mat('#6a8094','',.35,.7),rubber=mat('#c8402f','',.4);
scene.children.filter(m=>m.geometry?.type=='BoxGeometry').forEach(m=>{const c=m.material.color.getHex(),p=m.geometry.parameters,uv=m.geometry.attributes.uv;
 m.material=c==0x5f8f4a?grass:c==0x8a7a66||c==0x777f8c?stone:c==0xc25b4a?brick:wood;
 const D=[[p.depth,p.height],[p.width,p.depth],[p.width,p.height]];
 for(let i=0;i<uv.count;i++){const d=D[i>>3];uv.setXY(i,uv.getX(i)*d[0]/2,uv.getY(i)*d[1]/2)}});
R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=.7;R.shadowMap.type=THREE.PCFSoftShadowMap;
const sunDir=V(8,9,6),sky=new Sky(),u=sky.material.uniforms,es=new THREE.Scene();sky.scale.setScalar(150);u.sunPosition.value.copy(sunDir);u.turbidity.value=3;u.rayleigh.value=1.5;
es.add(sky);scene.environment=new THREE.PMREMGenerator(R).fromScene(es,0,.1,200).texture;scene.add(sky);scene.environmentIntensity=.5;scene.fog=new THREE.Fog(0xbfd4e0,25,80);
let sun;for(const l of scene.children){if(l.isHemisphereLight)l.intensity=.5;if(l.isDirectionalLight){sun=l;l.position.copy(sunDir).setLength(20);l.intensity=3;l.shadow.mapSize.set(2048,2048);l.shadow.bias=-5e-4;l.shadow.normalBias=.02}}
const add=(geo,m,x,y,z)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;scene.add(o);return o};
const trunk=new THREE.CylinderGeometry(.22,.35,5,14),clump=new THREE.IcosahedronGeometry(1,4),pa=clump.attributes.position;
for(let i=0;i<pa.count;i++){const v=V().fromBufferAttribute(pa,i);v.multiplyScalar(1+Math.sin(v.x*9)*Math.sin(v.y*11)*Math.sin(v.z*7)*.3);pa.setXYZ(i,v.x,v.y,v.z)}clump.computeVertexNormals();
for(const [x,z] of [[-12,-12],[-12,3],[-12,11],[-4,12],[3,11],[12,11],[12,0],[12,-12],[0,-12],[-4,-11]]){add(trunk,wood,x,2.5,z);
 for(let k=0;k<7;k++)add(clump,leaf,x+rnd(2.2),4.8+rnd(1.4),z+rnd(2.2)).scale.setScalar(.6+Math.random()*.5);boxes.push(new THREE.Box3(V(x-.25,0,z-.25),V(x+.25,5,z+.25)))}
const blades=new THREE.InstancedMesh(new THREE.ConeGeometry(.012,.14,3),new THREE.MeshStandardMaterial({color:0x76a341}),7000),d=new THREE.Object3D();
for(let i=0;i<7000;i++){d.position.set(rnd(29),.06,rnd(29));d.rotation.set(rnd(.6),rnd(6),rnd(.6));d.scale.setScalar(.5+Math.random());d.updateMatrix();blades.setMatrixAt(i,d.matrix)}scene.add(blades);
const pads=['crate','ball','barrel','clear'].map((k,i)=>{const x=-2.25+i*1.5,l=label();add(new THREE.CylinderGeometry(.22,.27,.3,24),k=='clear'?brick:metal,x,.15,0);boxes.push(new THREE.Box3(V(x-.22,0,-.22),V(x+.22,.3,.22)));l.say('Slap: '+k);l.position.set(x,.65,0);l.scale.multiplyScalar(.6);scene.add(l);return{k,p:V(x,.35,0),t:0}});
for(const b of boxes){const s=b.getSize(V()),c=b.getCenter(V());w.createCollider(RAPIER.ColliderDesc.cuboid(s.x/2,s.y/2,s.z/2).setTranslation(c.x,c.y,c.z))}
const props=new Map(),held=[null,null],grip=[0,0],prev=[V(),V()],hv=[V(),V()],down={};
const K={crate:[new THREE.BoxGeometry(.35,.35,.35),wood,()=>RAPIER.ColliderDesc.cuboid(.175,.175,.175)],ball:[new THREE.SphereGeometry(.2,32,16),rubber,()=>RAPIER.ColliderDesc.ball(.2).setRestitution(.85).setDensity(.3)],barrel:[new THREE.CylinderGeometry(.22,.22,.55,24),metal,()=>RAPIER.ColliderDesc.cylinder(.275,.22).setDensity(3)]};
function spawn(k,p,id=uid(),tell=true){if(props.size>=40||props.has(id))return;const [g,m,col]=K[k],b=w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(...p).setCcdEnabled(true));w.createCollider(col(),b);props.set(id,{id,b,o:add(g,m,...p)});tap(500);if(tell)send({sp:[k,p,id]})}
function clear(tell=true){for(const p of props.values()){scene.remove(p.o);w.removeRigidBody(p.b)}props.clear();held.fill(null);if(tell)send({clr:1})}
const ui=document.createElement('div'),el=id=>document.getElementById(id);
ui.innerHTML='<hr>Name <input id="nm" size="8" value="Monkey"> Room <input id="rm" size="8"> <button id="go">Join/create</button><br><label><input id="pvp" type="checkbox">PvP</label> <label><input id="shd" type="checkbox" checked>Shadows</label><div id="net">Offline. 1/2/3 spawn, C clear, right mouse grab.</div>';
el('h').append(ui);ui.onkeydown=ui.onkeyup=e=>e.stopPropagation();el('shd').onchange=e=>sun.castShadow=e.target.checked;
const say=t=>el('net').textContent=t,conns=new Set(),others=new Map(),me=uid(),hud=label();hud.scale.multiplyScalar(.25);scene.add(hud);
let peer,host=true,hp=100,tick=0;
const send=(m,skip)=>{m.id??=me;for(const c of conns)if(c!==skip&&c.open)c.send(m)};
const drop=id=>{const a=others.get(id);if(a){scene.remove(a.g);others.delete(id)}};
function wire(c){c.on('open',()=>{conns.add(c);say('Connected.')});c.on('data',m=>{if(host)send(m,c);recv(m)});c.on('close',()=>{conns.delete(c);if(!host){say('Host left. Offline.');host=true;[...others.keys()].forEach(drop)}})}
el('go').onclick=()=>{const room=el('rm').value.trim().toLowerCase();if(!room)return say('Type a room code first.');const code='capuvr-'+room,fail=e=>say('Network error: '+e.type);
 peer?.destroy();conns.clear();[...others.keys()].forEach(drop);host=true;peer=new Peer(code);peer.on('connection',wire);peer.on('open',()=>say('Hosting room '+room));
 peer.on('error',e=>{if(e.type!='unavailable-id')return fail(e);host=false;peer=new Peer();peer.on('open',()=>wire(peer.connect(code)));peer.on('error',fail)})};
function avatar(){const g=new THREE.Group(),m=makeModel(body.children[0]),l=label(),f=o=>m.getObjectByName(o.name);m.getObjectByName('Bone007_031').scale.setScalar(1);l.position.y=.6;g.add(m,l);scene.add(g);
 return{g,l,cd:0,hands:hands.map(h=>({side:h.side,handQ:h.handQ,body:g,joints:h.joints.map(f),bone:f(h.bone),rest:h.rest.map(([o,q])=>[f(o),q]),fingers:h.fingers.map(c=>c.map(j=>({...j,o:f(j.o)}))),curl:[0,0,0],c:V(),q:Q()}))}}
function recv(m){
 if(m.sp)return spawn(...m.sp,false);
 if(m.clr)return clear(false);
 if(m.th){const p=props.get(m.th[0]);if(p){p.b.setBodyType(DYN,true);p.b.setTranslation(V(...m.th[1]),true);p.b.setLinvel(V(...m.th[2]),true)}return}
 if(m.hit){if(m.hit==me&&el('pvp').checked){hp-=10;vel.add(V(...m.dir));tap(90);sun.color.set(0xff4040);setTimeout(()=>sun.color.set(0xfff0d0),150);if(hp<=0){hp=100;reset()}}return}
 if(!body.children[0])return;
 let a=others.get(m.id);if(!a)others.set(m.id,a=avatar());a.m=m;a.t=now();
 for(const [id,p,q] of m.o){const x=props.get(id);if(x){x.b.setTranslation(V(...p),true);x.b.setRotation(Q(q),true)}}
 if(m.npc&&!host)m.npc.forEach((s,i)=>{const n=npcs()[i];if(n){n.o.position.set(s[0],s[1],s[2]);n.o.rotation.y=s[3];n.goal.copy(n.o.position)}})}
return(dt,vr,wants)=>{
 hands.forEach((h,i)=>{hv[i].lerp(h.c.clone().sub(prev[i]).divideScalar(dt||.016),.4);prev[i].copy(h.c);const g=!!wants[i]?.[1];
  if(g&&!grip[i]){let best=.45;for(const p of props.values()){const n=h.c.distanceTo(p.o.position);if(n<best){best=n;held[i]=p}}if(held[i]){held[i].b.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased,true);tap(260)}}
  if(!g&&held[i]){const {b,id}=held[i],v=hv[i].clone().clampLength(0,9);b.setBodyType(DYN,true);b.setLinvel(v,true);send({th:[id,h.c.toArray(),v.toArray()]});held[i]=null}
  grip[i]=g;if(held[i]){held[i].b.setNextKinematicTranslation(h.c);held[i].b.setNextKinematicRotation(h.q)}
  for(const p of pads)if(h.c.distanceTo(p.p)<.3&&now()>p.t){p.t=now()+1500;p.k=='clear'?clear():spawn(p.k,[p.p.x,1.4,0])}});
 ['Digit1','Digit2','Digit3','KeyC'].forEach((c,i)=>{if(keys[c]&&!down[c]){if(i==3)clear();else{const p=V(0,0,1.2).applyQuaternion(body.quaternion).add(body.position);spawn(pads[i].k,[p.x,p.y+.8,p.z])}}down[c]=keys[c]});
 w.timestep=dt||.016;w.step();for(const p of props.values()){p.o.position.copy(p.b.translation());p.o.quaternion.copy(p.b.rotation());if(p.o.position.y<-5)p.b.setTranslation({x:0,y:3,z:0},true)}
 hud.visible=el('pvp').checked;hud.position.copy(hands[0].c).y+=.1;hud.say('♥ '+hp);
 if((tick+=dt)>.05&&conns.size){tick=0;send({nm:el('nm').value,hp,p:body.position.toArray(),r:body.rotation.y,h:hands.map((h,i)=>[h.c.toArray(),h.q.toArray(),(wants[i]||[]).map(Boolean)]),o:held.filter(Boolean).map(p=>[p.id,p.o.position.toArray(),p.o.quaternion.toArray()]),npc:host?npcs().map(n=>[...n.o.position.toArray(),n.o.rotation.y]):null})}
 for(const [id,a] of others){const m=a.m;if(now()-a.t>4000){drop(id);continue}
  a.g.position.lerp(V(...m.p),.3);a.g.rotation.y=m.r;a.l.say(m.nm+'  ♥'+m.hp);
  a.hands.forEach((h,i)=>{const [c,q,f]=m.h[i];h.c.lerp(V(...c),.4);h.q.slerp(Q(q),.4);pose(h,dt,f)});
  hands.forEach((h,i)=>{if(vr&&el('pvp').checked&&hv[i].length()>1.8&&h.c.distanceTo(a.g.position)<.45&&now()>a.cd){a.cd=now()+800;send({hit:id,dir:hv[i].clone().setLength(4).toArray()});tap(320)}})}}}
