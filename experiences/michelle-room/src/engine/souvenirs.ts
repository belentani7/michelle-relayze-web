import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

export function souvenir(canvas:HTMLCanvasElement){
 const r=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
 r.setPixelRatio(Math.min(1.6,devicePixelRatio));
 r.toneMapping=T.ACESFilmicToneMapping;
 const scene=new T.Scene(), camera=new T.PerspectiveCamera(32,1,.1,30);
 camera.position.set(0,1.3,6); camera.lookAt(0,0,0);
 const pm=new T.PMREMGenerator(r), room=new RoomEnvironment(), env=pm.fromScene(room);
 room.dispose();pm.dispose();scene.environment=env.texture;
 const g=new T.Group();scene.add(g);
 function clear(){
  g.children.forEach(o=>{if(o instanceof T.Mesh){o.geometry.dispose();o.material.dispose()}});g.clear()
 }
 const light=new T.DirectionalLight(0xffe6cf,2.2);light.position.set(3,5,4);scene.add(light);
 const edge=new T.DirectionalLight(0xff80be,3);edge.position.set(-2,3,-4);scene.add(edge);
 let frame=0,last=-100,angle=0;
 const draw=(t:number)=>{if(t-last>40){last=t;g.rotation.y=angle+.31*Math.sin(t*.00075);r.render(scene,camera)}frame=requestAnimationFrame(draw)};
 const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;r.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();r.render(scene,camera)}
 const obs=new ResizeObserver(resize);obs.observe(canvas);resize();
 canvas.onpointerdown=e=>canvas.setPointerCapture(e.pointerId);
 canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)){angle+=e.movementX*.015;g.rotation.y=angle;r.render(scene,camera)}};
 if(!still)draw(0);
 return {
   update(i:number,n:number){clear();angle=0;g.rotation.y=0;model(g,i,n);resize()},
   dispose(){cancelAnimationFrame(frame);obs.disconnect();canvas.onpointerdown=canvas.onpointermove=null;clear();env.dispose();r.dispose()}
 }
}
export function model(g:T.Group,index:number,step:number){
 const gold=0xffc167, pink=0xf63880, wine=0x400f2f, ivory=0xfff1de;
 function part(geo:T.BufferGeometry,c:number,x:number,y:number,z:number,metal=c===gold?.92:.18){
  const m=new T.Mesh(geo,new T.MeshPhysicalMaterial({color:c,metalness:metal,roughness:.22,clearcoat:.6}));
  m.position.set(x,y,z);g.add(m);return m
 }
 const box=(w:number,h:number,d:number,c:number,x=0,y=0,z=0)=>part(new RoundedBoxGeometry(w,h,d,3,.055),c,x,y,z);
 const cyl=(a:number,b:number,h:number,c:number,y:number,x=0,z=0)=>part(new T.CylinderGeometry(a,b,h,48),c,x,y,z);
 const ring=(radius:number,x:number,y:number,z:number)=>part(new T.TorusGeometry(radius,.045,12,56),gold,x,y,z);
 const gem=(x:number,y:number,z:number,c=pink)=>part(new T.OctahedronGeometry(.15),c,x,y,z);
 cyl(1.33,1.38,.13,wine,-1.23);cyl(1.34,1.34,.04,gold,-1.15);
 if(index===0){
  cyl(.56,.64,.27,wine,-.99);cyl(.13,.41,.42,gold,-.65);
  for(const x of [-.61,.61])ring(.37,x,.34,0);
  part(new T.LatheGeometry([[0,-.5],[.32,-.38],[.55,-.12],[.72,.72],[.66,.72],[.49,-.09],[0,-.4]].map(([x,y])=>new T.Vector2(x,y)),64),gold,0,0,0);
  gem(0,.27,.65);box(.6,.15,.025,gold,0,-.99,.605)
 }else if(index===1){
  cyl(.98,1.02,.52,wine,-.86);cyl(.92,.9,.22,gold,-.49);
  for(let i=0;i<12;i++){
   const a=i*Math.PI/6,x=.86*Math.sin(a),z=.86*Math.cos(a),h=i%2?.61:1.04;
   cyl(.024,.23,h,gold,h/2-.4,x,z);gem(x,h-.38,z,i%2?ivory:pink);
   gem(x*1.1,-.48,z*1.1,ivory).scale.setScalar(.52)
  }
 }else if(index===2){
  cyl(.09,.38,.48,gold,-.89);box(1.65,1,.72,wine,0,-.18);
  for(const x of [-.44,.44]){
   cyl(.45,.45,.26,gold,.72,x).rotation.x=Math.PI/2;
   for(let j=0;j<5;j++)cyl(.105,.105,.04,wine,.72+.255*Math.cos(j*1.257),x+.255*Math.sin(j*1.257),.14).rotation.x=Math.PI/2
  }
  cyl(.29,.42,.52,gold,-.14,.36,.57).rotation.x=Math.PI/2;
  cyl(.24,.24,.05,0x21162c,-.14,.36,.84).rotation.x=Math.PI/2;gem(-.48,-.17,.37)
 }else if(index===3){
  cyl(.045,.045,2.4,gold,.05,-1);gem(-1,1.28,0);
  const geo=new T.PlaneGeometry(2.07,1.33,48,8),p=geo.attributes.position;
  for(let i=0;i<p.count;i++)p.setZ(i,.14*Math.sin(p.getX(i)*5));
  geo.computeVertexNormals();
  const colors=[];for(let i=0;i<p.count;i++)colors.push(...new T.Color(Math.abs(p.getX(i))<.35?0xffffff:0xd10932).toArray());
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const flag=part(geo,0xffffff,.04,.48,0);flag.material.vertexColors=true;flag.material.side=T.DoubleSide;
  cyl(.22,.38,.15,gold,-1.05,-1)
 }else if(index===4){
  box(1.85,2.2,.15,gold);box(1.68,2,.15,ivory,0,0,.05);
  box(1.49,1.58,.12,wine,0,.11,.11);
  ring(.41,-.24,.12,.24);ring(.41,.24,.12,.265);gem(.24,.65,.26);
  for(let i=0;i<5;i++)gem((i-2)*.24,-.86,.16,gold).scale.setScalar(.42)
 }else if(index===5){
  const bottle=box(1.53,1.52,.83,pink,0,-.31);bottle.material.transparent=true;bottle.material.opacity=.7;
  box(1.34,.92,.66,0xbe1853,0,-.54);cyl(.26,.26,.29,gold,.56);
  gem(0,.94,0,ivory).scale.set(3.2,2,2);box(.75,.57,.035,gold,0,-.34,.43);gem(0,-.34,.49,wine)
 }else if(index===6){
  cyl(.16,.42,.43,gold,-.9);
  cyl(1,.17,1.19,0xf6b8bf,-.13);ring(1,0,.47,0).rotation.x=Math.PI/2;
  for(let i=0;i<step*4;i++)part(new T.SphereGeometry(.22,16,12),[ivory,0xf0993a,0xb51d46][Math.floor(i/4)]??ivory,.62*Math.cos(i*2.4),.45+i*.034,.62*Math.sin(i*2.4))
 }else{
  cyl(.085,.085,1.32,gold,-.44);cyl(.37,.48,.12,wine,-1.06);
  box(1,1.4,.74,gold,0,.49);
  for(let i=0;i<6;i++)box(.83,.065,.05,wine,0,.03+i*.18,.38)
 }
}
