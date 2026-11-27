/* robots.js — ロボットの3Dモデル・動きの生成・描画（被験者用／実験者用ページで共通）
   元の単一HTMLから、ロボット部分だけを取り出したもの。動きの式・モデルは元のまま。 */
(function(){
'use strict';
const T=window.THREE;
const EMO=[
 {k:'anger',ja:'怒り',en:'Anger',c:'#c8402c'},
 {k:'disgust',ja:'嫌悪',en:'Disgust',c:'#6f7d2a'},
 {k:'fear',ja:'恐れ',en:'Fear',c:'#5b4b9a'},
 {k:'joy',ja:'喜び',en:'Happiness',c:'#d98a12'},
 {k:'sad',ja:'悲しみ',en:'Sadness',c:'#2f6aa8'},
 {k:'surprise',ja:'驚き',en:'Surprise',c:'#c2417f'}];
const LIM={arm:[-90,30],pitch:[-50,50],yaw:[-60,60]};
const R=Math.PI/180;

/*KUR*/
function jointsKurumi(x,t){
  const p={};ROB.kurumi.P.forEach((d,i)=>p[d[0]]=x[i]);
  const f=0.3+1.9*p.tempo,ph=2*Math.PI*f*t;
  const wav=a=>{const s=Math.sin(a);return Math.sign(s)*Math.pow(Math.abs(s),1-0.88*p.sharp)};
  const Tb=2.6,act=1-0.72*p.burst,pos=(t%Tb)/Tb,rmp=0.04+0.1*(1-p.sharp);
  const env=p.burst<0.02?1:Math.max(0,Math.min(1,pos/rmp,(act-pos)/rmp));
  const a=(0.1+0.9*p.amp)*env,tr=p.tremor*p.tremor*7;
  const n=k=>tr*(Math.sin(t*(59+k*7.3)+k)+Math.sin(t*(43+k*5.1)+2*k))/2;
  const ag=0.25+0.75*p.focus,hg=0.25+0.75*(1-p.focus);
  const base=-90+120*p.armBase,d=p.armDiff*45;
  const wR=wav(ph),wL=wav(ph+Math.PI*p.alt),wh=wav(ph+0.6);
  const cl=(v,l)=>Math.min(l[1],Math.max(l[0],v));
  return [
    cl(base+d+55*a*ag*wR+n(1),LIM.arm),              // 右腕（ロボットから見て右）
    cl(base-d+55*a*ag*wL+n(2),LIM.arm),              // 左腕
    cl(-50+100*p.headPitch+(1-p.headMove)*40*a*hg*wh+n(3),LIM.pitch), // 首ピッチ（+でうつむく）
    cl(60*p.headYaw+p.headMove*30*a*hg*wh+0.5*n(4),LIM.yaw)                // 胴体ヨー（台の上で体ごと回る。+でロボットの左を向く）
  ];
}
/*MID1*/
function buildKurumi(){
  const mat=(c,r)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:0.15});
  const blk=mat(0x1a1b1e,0.45),srv=mat(0x2c2e33,0.5),scr=mat(0x8d9096,0.3),hole=mat(0x050506,0.8);
  const M=(g,m)=>{const o=new T.Mesh(g,m);o.castShadow=true;o.receiveShadow=true;return o};
  const eMat=new T.LineBasicMaterial({color:0x6b6e75,transparent:true,opacity:0.55});
  const edge=o=>{o.add(new T.LineSegments(new T.EdgesGeometry(o.geometry,35),eMat));return o};
  const box=(w,h,d,m,r=0.05)=>edge(M(rbox(w,h,d,r),m));
  const cyl=(r,h,m,seg=32)=>edge(M(new T.CylinderGeometry(r,r,h,seg),m));
  const root=new T.Group();
  // base: round (top view), chamfered top edge, front button, 4 feet
  const prof=[[0,0.06],[1.5,0.06],[1.55,0.12],[1.55,0.92],[1.5,1.08],[1.38,1.18],[0,1.18]].map(([x,y])=>new T.Vector2(x,y));
  root.add(edge(M(new T.LatheGeometry(prof,72),blk)));
  for(const [x,z] of [[-1.0,0.75],[1.0,0.75],[-1.0,-0.75],[1.0,-0.75]]){const f=box(0.24,0.06,0.16,srv,0.02);f.position.set(x,0.03,z);root.add(f)}
  const b1=cyl(0.2,0.05,srv);b1.rotation.x=Math.PI/2;b1.position.set(0,0.62,1.55);root.add(b1);
  const b2=cyl(0.13,0.07,blk);b2.rotation.x=Math.PI/2;b2.position.set(0,0.62,1.57);root.add(b2);
  for(const [x,z] of [[-0.25,-1.2],[0,-1.25],[0.25,-1.2]]){const h=cyl(0.07,0.02,hole,16);h.position.set(x,1.18,z);root.add(h)}
  const tor=new T.Group();root.add(tor); // everything above the base turns on the torso-yaw axis (ID1)
  // torso column
  const torso=box(1.0,2.35,0.85,blk,0.06);torso.position.y=1.18+1.175;tor.add(torso);
  const grill=box(0.62,0.5,0.03,srv,0.12);grill.position.set(0,1.85,0.43);tor.add(grill);
  for(let i=0;i<3;i++){const g=box(0.48,0.08,0.03,hole,0.04);g.position.set(0,1.69+i*0.16,0.45);tor.add(g)}
  // top U-bracket holding neck/pitch servo
  for(const s of[-1,1]){const pl=box(0.08,0.5,0.6,blk,0.02);pl.position.set(s*0.33,3.36,0);tor.add(pl)}
  const sb=box(0.5,0.42,0.5,srv,0.03);sb.position.set(0,3.32,0);tor.add(sb);
  // shoulder servo brackets on torso sides
  const shY=3.18;
  for(const s of[-1,1]){const br=box(0.2,0.6,0.55,srv,0.03);br.position.set(s*0.56,shY,0);tor.add(br)}
  // head: pitch pivot in the top bracket, yaw above it
  const pitch=new T.Group();pitch.position.set(0,3.3,0);tor.add(pitch);
  const yaw=pitch; // no separate head yaw on the real robot
  const pivot=cyl(0.12,0.66,scr,20);pivot.rotation.z=Math.PI/2;pitch.add(pivot);
  const nk=cyl(0.27,0.42,blk,40);nk.position.y=0.45;yaw.add(nk);
  const nr=cyl(0.29,0.05,srv,40);nr.position.y=0.25;yaw.add(nr);
  const hd=M(new T.SphereGeometry(0.36,48,32),blk);hd.position.y=0.95;yaw.add(hd);
  // arms: horn disc with screws + flat bar with rounded tip and hole; rest pose = -30°
  const arms=[];
  for(const s of[-1,1]){ // s=-1: robot's right (viewer left)
    const g=new T.Group();g.position.set(s*0.78,shY,0.1);tor.add(g);
    const horn=cyl(0.18,0.08,srv);horn.rotation.x=Math.PI/2;horn.position.z=0.12;g.add(horn);
    for(let k=0;k<4;k++){const sc_=cyl(0.025,0.03,scr,10);sc_.rotation.x=Math.PI/2;const a=k*Math.PI/2+Math.PI/4;sc_.position.set(Math.cos(a)*0.11,Math.sin(a)*0.11,0.17);g.add(sc_)}
    const cap=cyl(0.05,0.03,scr,16);cap.rotation.x=Math.PI/2;cap.position.z=0.17;g.add(cap);
    const mount=box(0.36,0.42,0.1,blk,0.05);mount.position.set(s*0.12,0,0.06);g.add(mount);
    const bar=box(0.88,0.3,0.09,blk,0.045);bar.position.set(s*0.6,0,0.06);g.add(bar);
    const tip=cyl(0.15,0.09,blk,28);tip.rotation.x=Math.PI/2;tip.position.set(s*1.04,0,0.06);g.add(tip);
    const hl=cyl(0.035,0.1,scr,12);hl.rotation.x=Math.PI/2;hl.position.set(s*0.88,0,0.065);g.add(hl);
    arms.push({s,g});
  }
  return {root,yaw:tor,pitch,arms};
}
function rbox(w,h,d,r){
  const s=new T.Shape(),x=-w/2,y=-h/2;r=Math.min(r,w/2,h/2);
  s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);
  const b=Math.min(r,d/3),g=new T.ExtrudeGeometry(s,{depth:d-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:b*0.6,bevelSegments:3,curveSegments:6});
  g.translate(0,0,-(d-2*b)/2);return g;
}
/*SW*/
function jointsSwitch(x,t){
  const p={};ROB.switch.P.forEach((d,i)=>p[d[0]]=x[i]);
  const f=0.25+1.6*p.tempo,u=(f*t)%1,r=0.12+0.76*p.asym;
  const v=u<r?u/r:1-(u-r)/(1-r);
  const sm=0.5-0.5*Math.cos(Math.PI*v),val=(1-p.sharp)*sm+p.sharp*(v>0.5?1:0);
  const Tb=2.6,act=1-0.72*p.burst,pos=(t%Tb)/Tb,rmp=0.04+0.1*(1-p.sharp);
  const env=p.burst<0.02?1:Math.max(0,Math.min(1,pos/rmp,(act-pos)/rmp));
  const A=(0.1+0.9*p.amp)*env,tr=p.tremor*p.tremor*0.07;
  const nz=tr*(Math.sin(t*61)+Math.sin(t*47+1.3))/2;
  const h=Math.min(1,Math.max(0,p.height+A*(val-0.5)+nz));
  const lv=(1-p.pulse)+p.pulse*(env>0?val*env:0.25);
  const b=0.06+0.94*p.bright*lv,c=new T.Color().setHSL(p.hue*0.79,1,0.5*b);
  return [h*100,c.r*255,c.g*255,c.b*255];
}
/*MID2*/
function buildSwitch(){
  // proportions read from the photos: base W x W x 0.31W, tube D=0.51W, height 0.94D, hat ~D, head ~0.5D
  const W=2.2,BH=0.68,D=1.12,TR=D/2,TH=1.05,TOP=BH+TH,RISE=0.5;
  const M=(g,m)=>{const o=new T.Mesh(g,m);o.castShadow=true;o.receiveShadow=true;return o};
  // faint diagonal 3D-print lines on the grey base
  const cv=document.createElement('canvas');cv.width=cv.height=256;const g=cv.getContext('2d');
  g.fillStyle='#cfd4db';g.fillRect(0,0,256,256);g.strokeStyle='rgba(120,128,140,0.10)';g.lineWidth=1;
  for(let i=-256;i<512;i+=5){g.beginPath();g.moveTo(i,256);g.lineTo(i+256,0);g.stroke()}
  const tex=new T.CanvasTexture(cv);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(1.2,1.2);tex.colorSpace=T.SRGBColorSpace;
  const grey=new T.MeshStandardMaterial({color:0xffffff,map:tex,roughness:0.72,metalness:0});
  const blue=new T.MeshStandardMaterial({color:0x9cb6d9,roughness:0.88,metalness:0});
  const blueIn=new T.MeshStandardMaterial({color:0x7f98bb,roughness:0.95,metalness:0,side:T.BackSide});
  const wood=new T.MeshStandardMaterial({color:0xe4d4ae,roughness:0.7,metalness:0});
  const white=new T.MeshStandardMaterial({color:0xf6f6f4,emissive:0x1c1c1a,roughness:0.5,metalness:0});
  const black=new T.MeshStandardMaterial({color:0x0e0e10,roughness:0.25,metalness:0.1});
  const dark=new T.MeshStandardMaterial({color:0x3a3a3e,roughness:0.6,metalness:0});
  const root=new T.Group();
  // base: square box, small vertical-edge radius, slightly rounded top edge
  const s=new T.Shape(),h=W/2,r=0.05;
  s.moveTo(-h+r,-h);s.lineTo(h-r,-h);s.quadraticCurveTo(h,-h,h,-h+r);s.lineTo(h,h-r);s.quadraticCurveTo(h,h,h-r,h);s.lineTo(-h+r,h);s.quadraticCurveTo(-h,h,-h,h-r);s.lineTo(-h,-h+r);s.quadraticCurveTo(-h,-h,-h+r,-h);
  const bg=new T.ExtrudeGeometry(s,{depth:BH-0.04,bevelEnabled:true,bevelThickness:0.02,bevelSize:0.02,bevelSegments:3,curveSegments:8});
  bg.rotateX(-Math.PI/2);bg.translate(0,0.02,0);
  root.add(M(bg,grey));
  // microphone: six small holes in a ring on the front face
  for(let k=0;k<6;k++){const a=k*Math.PI/3+Math.PI/6,hl=new T.Mesh(new T.CylinderGeometry(0.014,0.014,0.02,10),dark);hl.rotation.x=Math.PI/2;hl.position.set(Math.cos(a)*0.075,BH*0.38+Math.sin(a)*0.075,h+0.005);root.add(hl)}
  // tube: matte light blue, thin wall, open top
  const tube=M(new T.CylinderGeometry(TR,TR,TH,72,1,true),blue);tube.position.y=BH+TH/2;root.add(tube);
  const tin=new T.Mesh(new T.CylinderGeometry(TR-0.02,TR-0.02,TH,72,1,true),blueIn);tin.position.y=BH+TH/2;root.add(tin);
  const lip=new T.Mesh(new T.RingGeometry(TR-0.02,TR,72),blue);lip.rotation.x=-Math.PI/2;lip.position.y=TOP;root.add(lip);
  const fl=new T.Mesh(new T.CircleGeometry(TR-0.02,48),blueIn.clone());fl.material.side=T.FrontSide;fl.rotation.x=-Math.PI/2;fl.position.y=BH+0.01;root.add(fl);
  // head: white egg-shaped body (taller than what shows; the rest stays inside the tube), hat, button, hands, eyes
  const head=new T.Group();root.add(head);
  const prof=[[0,0],[0.15,-0.01],[0.27,-0.06],[0.36,-0.15],[0.405,-0.27],[0.42,-0.4],[0.41,-0.55],[0.4,-0.9],[0,-0.9]].reverse().map(([x,y])=>new T.Vector2(x,y)); // bottom-to-top so the faces point outward
  const hb=M(new T.LatheGeometry(prof,64),white);hb.receiveShadow=false;head.add(hb); // the hat's shadow made the head look grey; the real head stays bright
  for(const sx of[-1,1]){const e=M(new T.SphereGeometry(0.034,20,14),black);e.scale.set(0.8,1.15,0.5);e.position.set(sx*0.17,-0.27,0.375);head.add(e)}
  for(const sx of[-1,1]){ // little paws that rest on the rim when the head is fully up
    const p=M(rbox(0.12,0.14,0.07,0.035),white);p.position.set(sx*0.27,-RISE+0.02,0.33);p.rotation.set(-0.2,0,sx*0.15);head.add(p);
  }
  
  const hat=M(new T.CylinderGeometry(D*0.49,D*0.49,0.06,72),wood);hat.position.y=0.03;head.add(hat);
  const btn=M(new T.CylinderGeometry(0.12,0.125,0.07,40),white);btn.position.y=0.095;head.add(btn);
  const btnTop=M(new T.SphereGeometry(0.12,40,12,0,Math.PI*2,0,0.35),white);btnTop.scale.y=0.5;btnTop.position.y=0.113;head.add(btnTop);
  // LED (inside the tube under the head) and its glow
  const ledMat=new T.MeshStandardMaterial({color:0xff6060,emissive:0xff3030,emissiveIntensity:1.4,roughness:0.6});
  const led=new T.Mesh(new T.CylinderGeometry(0.405,0.405,0.05,48,1,true),ledMat);led.position.y=-RISE-0.03;head.add(led);
  const glow=new T.PointLight(0xff4040,1.5,1.6,1.6);glow.position.set(0,-RISE+0.05,0);head.add(glow);
  return {root,head,ledMat,glow,y0:TOP,rise:RISE};
}
function applySwitch(rig,q){
  rig.head.position.y=rig.y0+rig.rise*q[0]/100;
  const c=new T.Color(q[1]/255,q[2]/255,q[3]/255),l=Math.max(c.r,c.g,c.b);
  rig.ledMat.color.copy(c).lerp(new T.Color(0xffffff),0.25*(1-l));rig.ledMat.emissive.copy(c);rig.ledMat.emissiveIntensity=1.6;
  rig.glow.color.copy(c);rig.glow.intensity=3*l;
}
function applyKurumi(rig,q){
  const [aR,aL,pt,yw]=q;
  rig.arms.forEach(A=>{const th=(A.s<0?aR:aL)*R;A.g.rotation.z=A.s*th});
  rig.pitch.rotation.x=pt*R;rig.yaw.rotation.y=yw*R;
}
/* ---------- TonyBot (Hiwonder): 16 bus servos (ID1-16, same layout as the PC software "Human Mode") + PWM head yaw ---------- */
/* Emotion parameters drive 9 semantic channels; they are spread onto the 16 servos with TMAP.
   semantic q: 0 L shoulder pitch, 1 L shoulder roll, 2 L elbow, 3 R shoulder pitch, 4 R shoulder roll, 5 R elbow, 6 head yaw, 7 crouch, 8 sway */
const TMAP=[ // ID1..16: [label, kind, [[q index, factor]...]]
 ['左足首・横','ar',[[8,1]]],['左足首・前後','ap',[[7,1],[9,1]]],['左ひざ','kn',[[7,2],[9,2]]],['左股関節・前後','hp',[[7,1],[9,1]]],['左股関節・横','hr',[[8,-1]]],
 ['左ひじ','el',[[2,1]]],['左肩・横','sr',[[1,1]]],['左肩・前後','sp',[[0,1]]],
 ['右足首・横','ar',[[8,-1]]],['右足首・前後','ap',[[7,1],[10,1]]],['右ひざ','kn',[[7,2],[10,2]]],['右股関節・前後','hp',[[7,1],[10,1]]],['右股関節・横','hr',[[8,1]]],
 ['右ひじ','el',[[5,1]]],['右肩・横','sr',[[4,1]]],['右肩・前後','sp',[[3,1]]]];
const SK=1000/240; // bus servo: 0-1000 = 240 deg
function semToDeg(q){const d=TMAP.map(m=>m[2].reduce((s,[i,f])=>s+f*q[i],0));d.push(q[6]);return d}
/*TONY*/
function jointsTony(x,t){
  const p={};ROB.tony.P.forEach((d,i)=>p[d[0]]=x[i]);
  const f=0.3+1.9*p.tempo,ph=2*Math.PI*f*t;
  const wav=a=>{const s=Math.sin(a);return Math.sign(s)*Math.pow(Math.abs(s),1-0.88*p.sharp)};
  const Tb=2.6,act=1-0.72*p.burst,pos=(t%Tb)/Tb,rmp=0.04+0.1*(1-p.sharp);
  const env=p.burst<0.02?1:Math.max(0,Math.min(1,pos/rmp,(act-pos)/rmp));
  const a=(0.1+0.9*p.amp)*env,tr=p.tremor*p.tremor*6;
  const n=k=>tr*(Math.sin(t*(59+k*7.3)+k)+Math.sin(t*(43+k*5.1)+2*k))/2;
  const ag=0.25+0.75*p.focus,hg=0.25+0.75*(1-p.focus);
  const wR=wav(ph),wL=wav(ph+Math.PI*p.alt),wh=wav(ph+0.6);
  const cl=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
  const pb=10+100*p.armRaise,rb=5+70*p.armOut,eb=5+85*p.elbow;
  const pa=60*a*ag*(1-p.swing),ra=35*a*ag*p.swing,ea=20*a*ag;
  const arm=(w,k)=>[cl(pb+pa*w+n(k),-20,120),cl(rb+ra*w+n(k+1),0,90),cl(eb+ea*w+n(k+2),0,100)]; // shoulder pitch kept within the servo's ±120° from the stand pose
  const bob=p.bob*12*(0.3+0.7*p.amp)*env*(0.5-0.5*Math.cos(2*ph));
  const sw=10*p.sway*(0.3+0.7*p.amp)*env*Math.sin(ph/2);
  // stepping in place (safe range): at most ~0.9 steps/s, weight shift up to 7 deg toward the standing leg, foot lift up to 18 deg (hip/ankle) and 36 deg (knee)
  const sph=2*Math.PI*Math.min(0.9,0.5*f)*t,sv=Math.sin(sph),sa=p.step*(0.4+0.6*p.amp)*(p.burst<0.02?1:env);
  const shift=-7*sa*sv;                                                       // lifting the left leg -> body to the robot's right
  const lift=k=>18*sa*Math.pow(Math.max(0,k*sv),2);                           // lift peaks after the weight has moved
  return [...arm(wL,1),...arm(wR,4),                 // 左腕（肩前後・肩横・ひじ）、右腕（同）
    cl(50*p.headYaw+40*a*hg*wh+n(7),-60,60),          // 首（+でロボットの左を向く）
    cl(18*p.crouch+bob,0,25),                         // かがみ（股関節・足首をこの角度、ひざを2倍）
    cl(sw+shift,-10,10),                              // 横揺れ（+で体がロボットの左へ）。足踏みの体重移動も含む
    cl(lift(1),0,18),cl(lift(-1),0,18)];              // 左足・右足の持ち上げ（股関節と足首をこの角度、ひざを2倍）
}
/*MID3*/
function buildTony(){
  const S=0.0045; // model is written in pixels of the PC-software picture: x=px-883, y=900-py
  const std=(c,r,m)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m});
  const shell=std(0xf3f4f6,0.42,0.05),alu=std(0xdfe2e6,0.32,0.35),blk=std(0x1a1b1e,0.5,0.15),dk=std(0x2b2d32,0.55,0.1),
        horn=std(0xa3a7ad,0.3,0.7),hole=std(0x0c0c0d,0.7,0),visor=std(0x16171a,0.22,0.3),ring=std(0xd2d5da,0.22,0.8);
  const lc=document.createElement('canvas');lc.width=256;lc.height=150;const lg=lc.getContext('2d');
  lg.fillStyle='#1a1b1e';lg.fillRect(0,0,256,150);lg.fillStyle='#d8d8d8';lg.font='bold 34px sans-serif';lg.textAlign='center';lg.fillText('LX-824HV',128,92);lg.font='14px sans-serif';lg.fillText('BUS SERVO',128,56);
  const lt=new T.CanvasTexture(lc);lt.colorSpace=T.SRGBColorSpace;
  const labM=new T.MeshStandardMaterial({map:lt,roughness:0.45,metalness:0.15});
  const lab=blk,label=(g,x,y,h=56,zz=30.6,w=96,rot=0)=>{for(const z of[1,-1]){const p=new T.Mesh(new T.PlaneGeometry(w,h),labM);p.rotation.set(0,z<0?Math.PI:0,rot);put(g,p,x,y,z*zz)}}; // servo labels, readable front and back
  const SW=84,SH=84,SD=46; // every servo is the same LX-824HV body
  const servoL=(g,x,y)=>{put(g,box(SW,SH,SD,blk,4),x,y,0);label(g,x,y,60,SD/2+0.6,76)};                    // leg servo, wide face to the front
  const servoA=(g,x,y,sx,wrap=true)=>{put(g,box(SD,SH,SW,blk,4),x,y,0);const p=new T.Mesh(new T.PlaneGeometry(76,60),labM);p.rotation.y=sx*Math.PI/2;put(g,p,x+sx*(SD/2+0.6),y,0);
    if(wrap)for(const z of[1,-1])put(g,box(SD+8,SH-12,6,alu,2),x,y,z*(SW/2+3))}; // arm servo: white brackets cover the front and back, the labelled side is open
  const led=new T.MeshStandardMaterial({color:0x4a63ff,emissive:0x3550ff,emissiveIntensity:2.2,roughness:0.4});
  const M=(g,m)=>{const o=new T.Mesh(g,m);o.castShadow=true;o.receiveShadow=true;return o};
  const box=(w,h,d,m,r=4)=>M(rbox(w,h,d,r),m);
  const cyl=(r,h,m,seg=28)=>M(new T.CylinderGeometry(r,r,h,seg),m);
  const root=new T.Group(),body=new T.Group();body.scale.setScalar(S);body.userData.p=[0,0,0];root.add(body);
  const ub=new T.Group();ub.userData.p=[0,0,0];ub.position.y=-42;body.add(ub); // upper body: torso top sits 300 mm above the floor
  const G=(par,x,y,z)=>{const g=new T.Group(),pp=par.userData.p;g.userData.p=[x,y,z];g.position.set(x-pp[0],y-pp[1],z-pp[2]);par.add(g);return g};
  const put=(g,o,x,y,z)=>{const pp=g.userData.p;o.position.set(x-pp[0],y-pp[1],z-pp[2]);g.add(o);return o};
  const hornF=(g,x,y,z,r=13)=>{const h=cyl(r,6,horn);h.rotation.x=Math.PI/2;put(g,h,x,y,z);const c=cyl(r*0.38,8,hole,16);c.rotation.x=Math.PI/2;put(g,c,x,y,z+1)}; // horn facing front
  const hornS=(g,x,y,z,r=12)=>{const h=cyl(r,6,horn);h.rotation.z=Math.PI/2;put(g,h,x,y,z)};                                                                  // horn on the side
  const dot=(g,x,y,z)=>{const c=cyl(5,4,hole,12);c.rotation.x=Math.PI/2;return put(g,c,x,y,z)};
  // ---- torso shell (front profile from the picture), heart-beat line, shoulder servos, pelvis
  const sh=new T.Shape();[[0,500],[113,542],[113,660],[101,672],[-101,672],[-113,660],[-113,542]].forEach(([x,y],i)=>i?sh.lineTo(x,y):sh.moveTo(x,y));
  const tg=new T.ExtrudeGeometry(sh,{depth:206,steps:10,bevelEnabled:true,bevelThickness:7,bevelSize:6,bevelSegments:3});tg.translate(0,0,-103);
  {const p=tg.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),lim=119-Math.max(0,z-40)*0.62;if(Math.abs(x)>lim)p.setX(i,Math.sign(x)*lim)}tg.computeVertexNormals()}
  ub.add(M(tg,shell));
  const line=[[-68,590],[-16,590],[-5,613],[7,563],[16,590],[68,590]];
  for(let i=1;i<line.length;i++){const [x0,y0]=line[i-1],[x1,y1]=line[i],L=Math.hypot(x1-x0,y1-y0);const s=M(new T.BoxGeometry(L+3,3.2,2),hole);s.position.set((x0+x1)/2,(y0+y1)/2,111);s.rotation.z=Math.atan2(y1-y0,x1-x0);ub.add(s)}
  for(const y of[640,612,584])put(ub,box(130,11,6,hole,5),0,y,-111);   // three vent slots on the back
  for(const s of[-1,1])hornS(ub,s*119,630,0); // shoulder joint on the torso side
  put(body,box(64,74,150,alu,8),0,466,0);                          // lower torso
  for(const s of[-1,1]){put(body,box(SW,SD,SH,blk,4),s*66,470,0);hornF(body,s*66,463,44,12)}  // hip servos that swing the thighs sideways (ID13 / ID5)  // hip roll servos (ID13 / ID5)
  // ---- head (PWM servo): helmet, side plates, visor with ultrasonic eyes
  const nk=G(ub,0,668,0);
  put(nk,cyl(18,22,dk),0,674,0);
  // head: depth design of the bent sheet-metal bracket (side plates with a brim rising toward the back, two slots and a rivet,
  // top plate, slotted back plate), with the faceted front (top and bottom corners cut) that read closer from the front
  const HD=120;
  const shp=(pts,holes=[])=>{const q=new T.Shape();pts.forEach(([x,y],i)=>i?q.lineTo(x,y):q.moveTo(x,y));holes.forEach(([cx,cy,w,h])=>{const p=new T.Path(),r=h/2;p.moveTo(cx-w/2+r,cy-r);p.lineTo(cx+w/2-r,cy-r);p.absarc(cx+w/2-r,cy,r,-Math.PI/2,Math.PI/2,false);p.lineTo(cx-w/2+r,cy+r);p.absarc(cx-w/2+r,cy,r,Math.PI/2,Math.PI*1.5,false);q.holes.push(p)});return q};
  const plate=(q,t)=>new T.ExtrudeGeometry(q,{depth:t,bevelEnabled:true,bevelThickness:1,bevelSize:1,bevelSegments:1,curveSegments:8});
  put(nk,box(100,88,100,hole,6),0,774,-8);                                                // dark inside of the bracket
  // a flat trapezoid plate hinged at (y0,z0), running at angle th (rad, about x); widths w0 at the hinge -> w1 at the far edge
  const slant=(w0,w1,len,y0,z0,th,dir)=>{const q=new T.Shape();[[-w0/2,0],[w0/2,0],[w1/2,dir*len],[-w1/2,dir*len]].forEach(([x,y],i)=>i?q.lineTo(x,y):q.moveTo(x,y));
    const g=new T.ExtrudeGeometry(q,{depth:5,bevelEnabled:true,bevelThickness:1,bevelSize:1,bevelSegments:1});g.translate(0,0,-5);const m=M(g,shell);m.rotation.x=th;put(nk,m,0,y0,z0);return m};
  {const g=plate(shp([[-64,729],[64,729],[64,807],[-64,807]]),5);put(nk,M(g,shell),0,0,58)}             // face plate with the eyes (vertical)
  slant(128,64,Math.hypot(31,22),807,63,-Math.atan2(22,31),1);                                           // forehead: slants back to the top plate
  slant(128,84,Math.hypot(23,22),729,63,Math.atan2(22,23),-1);                                           // chin: slants back to the neck
  {const g=plate(shp([[-40,836],[40,836],[62,812],[62,770],[-62,770],[-62,812]],[[0,816,84,10],[0,796,84,10]]),5);put(nk,M(g,shell),0,0,-75)} // back of the head (upper, vertical)
  slant(124,80,Math.hypot(64,40),770,-70,-Math.atan2(40,64),-1).position.z+=0;                           // back of the head (lower): cut diagonally toward the neck
  for(const y of[752,734])put(nk,box(y>740?70:54,9,4,hole,4),0,y,-70+(770-y)*40/64+1.5);               // two slots on the lower back panel
  for(const sx of[-1,1]){                                                                                // side plates: forehead/chin cuts, brim, diagonal back, slots, rivet
    const g=plate(shp([[62,806],[-94,806],[-94,796],[-75,786],[-75,772],[-46,726],[44,726],[62,732]],[[-6,788,36,10],[-14,768,36,10]]),4);  // lower edge raised (shorter below the face)
    g.rotateY(-Math.PI/2);const m=M(g,shell);m.position.set(sx>0?66:-62,-668,0);nk.add(m);
    const rv=M(new T.SphereGeometry(6,16,8,0,Math.PI*2,0,Math.PI/2),shell);rv.rotation.z=-sx*Math.PI/2;put(nk,rv,sx*66,754,22);
    for(const [cz,cy] of[[-6,788],[-14,768]])put(nk,box(3,8,30,hole,3),sx*65,cy,-cz);
  }
  put(nk,box(66,5,136,shell,2),0,838,-27);                                                                // top plate, running a little past the back
  for(const sx of[-1,1]){const c=box(48,5,136,shell,2);c.rotation.z=-sx*0.88;put(nk,c,sx*47,822,-27)}  // ends where the forehead slants back (no triangle sticking out at the side)     // slanted corner plates (octagonal tube)
  for(const x of[-18,18])dot(nk,x,842,-16).rotation.x=0;
  put(nk,box(80,5,70,shell,2),0,706,4);                                                      // bottom plate on the neck
  put(nk,cyl(17,22,blk,28),0,690,0);put(nk,cyl(19,4,horn,28),0,680,0);                       // neck servo horn
  const lens=new T.MeshBasicMaterial({color:0x0a3cff,toneMapped:false}); // close to primary blue // bright, clear blue light (not dimmed by tone mapping)
  const halo=new T.MeshBasicMaterial({color:0x1a40ff,transparent:true,opacity:0.35,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false});
  const mesh=new T.MeshStandardMaterial({color:0x1a2a90,emissive:0x1a2fb0,emissiveIntensity:0.9,roughness:0.6});
  for(const x of[-31,31]){                                                                   // eyes: thin silver rim, glowing blue mesh, darker centre
    // metal frame: a short silver tube standing out of the face, the blue light set deep inside it
    const tube=M(new T.CylinderGeometry(19,19,11,48,1,true),ring);tube.rotation.x=Math.PI/2;put(nk,tube,x,770,HD/2+8.5);
    const lip=new T.Mesh(new T.RingGeometry(15,19,48),ring);put(nk,lip,x,770,HD/2+14);                   // front edge of the frame
    const wall=new T.Mesh(new T.CylinderGeometry(15,15,10,48,1,true),new T.MeshStandardMaterial({color:0x9fb4cc,emissive:0x0a2cc0,emissiveIntensity:0.6,metalness:0.7,roughness:0.3,side:T.BackSide}));
    wall.rotation.x=Math.PI/2;put(nk,wall,x,770,HD/2+9);                                                   // inner wall, lit blue by the light
    const d=new T.Mesh(new T.CircleGeometry(15,40),lens);put(nk,d,x,770,HD/2+4.5);                         // the light, recessed
    const hl=new T.Mesh(new T.CircleGeometry(19,40),halo);put(nk,hl,x,770,HD/2+14.2);hl.material=halo.clone();hl.material.opacity=0.12;  // faint glow at the opening
  }
  const eg=new T.PointLight(0x1a3cff,0.7,0.9,2);put(nk,eg,0,770,110);
  // ---- arms: shoulder pitch (side horn) -> shoulder roll (front horn) -> elbow (front horn)
  // the white bits on the arm servos (photo): end bracket over the top and bottom, and the white cable plug near the top
  const whiteBits=(g,x,y,sx)=>{
    for(const e of[1,-1])put(g,box(SD+6,7,SW*0.72,alu,2),x,y+e*(SH/2+3),0);
    put(g,box(8,10,18,wht2,2),x+sx*(SD/2+3),y+SH/2-14,-SW/2+16);
  };
  const wht2=std(0xf4f4f2,0.5,0);
  const arms=[];
  for(const s of[-1,1]){ // s=-1: robot's right (left side of the picture)
    // arm (photos): white brackets on the inner side carry the front-facing horns; the black servo body sits on the outer side, label outward
    // shoulder = just a joint: horn on the torso side, small round-topped tabs front and back, upper arm hangs right below
    const sp=G(ub,s*121,630,0);
    put(sp,box(8,46,88,alu,2),s*126,626,0);                             // tab plate against the torso side
    const tab=new T.Shape();tab.moveTo(-24,-30);tab.lineTo(24,-30);tab.lineTo(24,0);tab.absarc(0,0,24,0,Math.PI,false);tab.lineTo(-24,-30);
    for(const z of[1,-1]){const g=new T.ExtrudeGeometry(tab,{depth:5,bevelEnabled:true,bevelThickness:1,bevelSize:1,bevelSegments:1,curveSegments:16});g.translate(0,0,-2.5);put(sp,M(g,alu),s*150,616,z*46)}
    put(sp,box(52,6,96,alu,2),s*144,604,0);
    const sr=G(sp,s*150,616,0);hornF(sp,s*150,616,50,13);
    for(const z of[1,-1])put(sr,box(44,112,6,alu,2),s*150,553,z*45);    // upper-arm bracket plates down to the elbow
    servoA(sr,s*176,566,s,false);                                       // servo above the elbow (outer side)
    whiteBits(sr,s*176,566,s);
    const el=G(sr,s*150,500,0);hornF(sr,s*150,500,50,13);
    for(const z of[1,-1])put(el,box(44,96,6,alu,2),s*150,470,z*45);
    put(el,box(44,8,96,alu,2),s*150,424,0);
    servoA(el,s*176,462,s,false);                                       // servo below the elbow (outer side)
    whiteBits(el,s*176,462,s);
    const fa=G(el,s*168,420,0);                                        // hand plate: palm faces the body, fingers lined up front to back
    {const q=new T.Shape();[[-33,420],[33,420],[33,313],[-33,313]].forEach(([z,y],i)=>i?q.lineTo(z,y):q.moveTo(z,y));
     const h=new T.Path();[[-12,396],[12,396],[12,350],[-12,350]].forEach(([z,y],i)=>i?h.lineTo(z,y):h.moveTo(z,y));q.holes.push(h);
     const g=new T.ExtrudeGeometry(q,{depth:8,bevelEnabled:true,bevelThickness:1.5,bevelSize:1.5,bevelSegments:1});g.rotateY(Math.PI/2);
     const m=M(g,alu);m.position.set(s*174-4-(fa.userData.p[0]),-fa.userData.p[1],0);fa.add(m)}   // hand plate with a window
    // four flat fingers curling toward the body (earlier angles), joined at the tips by a bar; thumb and little finger at 90 deg on the front/back edges
    let tipX=0,tipY=0;
    for(const z of[-24.5,-8.2,8.2,24.5]){
      let x=s*174,y=313;
      for(const [phi,len] of[[0.25,26],[0.95,22],[1.6,13]]){
        const dx=-s*Math.sin(phi),dy=-Math.cos(phi),f=box(8,len,13,alu,2);f.rotation.z=-s*phi;
        put(fa,f,x+dx*len/2,y+dy*len/2,z);x+=dx*len;y+=dy*len;
      }
      tipX=x;tipY=y;
    }
    {const bar=box(8,8,62,alu,2);bar.rotation.z=-s*1.6;put(fa,bar,tipX,tipY,0)}                // the finger tips are connected
    // thumb (front) and little finger (back): bent at the base joint toward the body (as before), straight beyond it (no second bend)
    for(const [z,len1,len2] of[[34,28,20],[-34,24,17]]){
      let x=s*174,y=322;
      for(const [a2,len] of[[0.45,len1],[0.45,len2]]){
        const dx=-s*Math.cos(a2),dy=-Math.sin(a2),f=box(len,14,8,alu,3);f.rotation.z=s*a2;
        put(fa,f,x+dx*len/2,y+dy*len/2,z);x+=dx*len;y+=dy*len;
      }
      const tp=cyl(7,8,alu,16);tp.rotation.x=Math.PI/2;put(fa,tp,x,y,z);                // rounded fingertip
    }
    arms.push({s,sp,sr,el});
  }
  // ---- legs: hip roll -> hip pitch -> knee -> ankle pitch -> ankle roll -> foot
  const legs=[];
  for(const s of[-1,1]){
    const lx=s*66;
    const hr=G(body,lx,463,0);
    put(hr,box(110,20,74,alu,4),lx,438,0);dot(hr,lx-12,444,38);dot(hr,lx+12,444,38);
    for(const d of[-50,50])put(hr,box(8,40,60,alu,2),lx+d,410,0);hornS(hr,lx-54,395,0);hornS(hr,lx+54,395,0);
    const hp=G(hr,lx,395,0);
    servoL(hp,lx,370);                                              // servo at the top of the thigh (above the knee)
    for(const d of[-50,50])put(hp,box(8,92,58,alu,2),lx+d,300,0);  // white thigh brackets
    put(hp,box(92,50,8,alu,3),lx,300,25);put(hp,box(92,50,8,alu,3),lx,300,-25);
    const kn=G(hp,lx,262,0);hornS(hp,lx-54,262,0);hornS(hp,lx+54,262,0);
    servoL(kn,lx,240);                                              // first servo below the knee
    put(kn,box(100,14,58,alu,3),lx,190,0);for(const d of[-50,50])put(kn,box(8,40,58,alu,2),lx+d,190,0); // white bracket between the two
    servoL(kn,lx,140);                                              // second servo below the knee
    const ap=G(kn,lx,118,0);hornS(kn,lx-54,118,0);hornS(kn,lx+54,118,0);
    for(const d of[-50,50])put(ap,box(8,48,56,alu,2),lx+d,92,0);
    put(ap,box(100,12,62,alu,3),lx,74,0);
    const ar=G(ap,lx,46,0);hornF(ap,lx,46,44,12);
    put(ar,box(SW,SD,SH,blk,4),lx,46,0);                           // servo lying on the foot
    put(ar,box(164,22,237,alu,16),lx+s*26,11,25);for(const z of[-80,130])put(ar,box(26,4,10,hole,2),lx+s*26,23,z);
    const sole=G(ar,lx+s*26,0,25);
    legs.push({s,hr,hp,kn,ap,ar,sole});
  }
  const rig={root,body,nk,arms,legs,rest:null};
  root.updateMatrixWorld(true);rig.rest=legs.map(l=>l.sole.getWorldPosition(new T.Vector3()));
  return rig;
}
function applyTonyDeg(rig,d){ // d: degrees per ID1..16, then head
  for(const A of rig.arms){const o=A.s>0?5:13; // left: ID6,7,8 / right: ID14,15,16
    A.el.rotation.z=A.s*d[o]*R;A.sr.rotation.z=A.s*d[o+1]*R;A.sp.rotation.x=-d[o+2]*R}
  for(const L of rig.legs){const o=L.s>0?0:8;   // left: ID1-5 / right: ID9-13
    L.ar.rotation.z=L.s*d[o]*R;L.ap.rotation.x=-d[o+1]*R;L.kn.rotation.x=d[o+2]*R;L.hp.rotation.x=-d[o+3]*R;L.hr.rotation.z=L.s*d[o+4]*R}
  rig.nk.rotation.y=d[16]*R;
  // keep the feet on the floor: lowest sole at y=0, feet stay where they stood (on average)
  rig.root.position.set(0,0,0);rig.root.updateMatrixWorld(true);
  const f=rig.legs.map(l=>l.sole.getWorldPosition(new T.Vector3()));
  const w0=1/(1+Math.exp((f[0].y-f[1].y)/0.004));                       // weight on the lower (standing) foot
  const dx=w0*(f[0].x-rig.rest[0].x)+(1-w0)*(f[1].x-rig.rest[1].x),dz=w0*(f[0].z-rig.rest[0].z)+(1-w0)*(f[1].z-rig.rest[1].z);
  rig.root.position.set(-dx,-Math.min(f[0].y,f[1].y),-dz);
}
function applyTony(rig,q){applyTonyDeg(rig,semToDeg(q))}
/*ROB*/
const ROB={
 kurumi:{name:'くるみちゃん',build:buildKurumi,joints:jointsKurumi,apply:applyKurumi,vmax:[400,400,250,150],dec:[1,1,1,1],
  cam:[[0,5.4,11.6],[0,2.35,0]],
  P:[['tempo','速さ','ゆっくり','速い'],['amp','動きの大きさ','小さい','大きい'],['sharp','鋭さ','なめらか','カクカク'],['tremor','震え','なし','強い'],['burst','動き方','動き続ける','間をおいて動く'],['focus','動きの主役','頭','腕'],['armBase','腕の高さ','下ろす','上げる'],['alt','左右の腕','そろえる','交互'],['armDiff','腕の左右差','なし','右腕だけ上げる'],['headPitch','頭の向き','上を向く','うつむく'],['headYaw','体の向き','正面','横を向く'],['headMove','頭と体の振り','うなずく','体をひねる']],
  demo:[0.35,0.6,0.3,0,0,0.5,0.3,0.5,0,0.5,0,0.3],
  desc:'Vstone の「着ぐるみロボット くるみちゃん」（W160×D158.6×H229mm、4軸）の骨格です。黒い台の上で胴体が左右に回り（±60°）、首が縦に振れ（±50°）、両腕が体の横で上下します（下ろした状態−90°〜水平0°〜上+30°）。サーボの速さの上限（腕は約400°/秒、首は250°/秒、体ごと回る胴体は150°/秒）も入れてあります。着ぐるみ（衣装）は着せていない状態です。',
  cols:['t_sec','arm_right_deg','arm_left_deg','head_pitch_deg','body_yaw_deg'],
  mot:'生成された動き（スライダー調整後）の4軸の目標角度。4秒分・20fps・単位は度。腕は水平が0°で上が＋（両腕とも−90〜+30°）、首ピッチは＋でうつむく、胴体ヨーは＋でロボットの左を向く。Vstoneの仕様では右腕ID3が−90〜+30°、左腕ID5が−30〜+90°なので、左腕は符号を反転すると仕様の範囲と一致します。首ピッチはID7、胴体ヨーはID1です。実機の向きは確認してから流してください。',
  leg:[['#c8402c','右腕'],['#2f6aa8','左腕'],['#6f7d2a','首ピッチ'],['#8a5bb0','胴体ヨー']],
  plot:{lo:-90,hi:60,ticks:[-90,-60,-30,0,30,60],unit:'°',n:4}},
 switch:{name:'スイッチロボット',build:buildSwitch,joints:jointsSwitch,apply:applySwitch,vmax:[350,1e9,1e9,1e9],dec:[1,0,0,0],
  cam:[[0,2.5,7.4],[0,1.35,0]],
  P:[['tempo','速さ','ゆっくり','速い'],['amp','上下の振れ幅','小さい','大きい'],['sharp','鋭さ','なめらか','カクカク'],['tremor','震え','なし','強い'],['burst','動き方','動き続ける','間をおいて動く'],['height','基準の高さ','隠れる','顔を出す'],['asym','出入りの速さ','速く出る','速く戻る'],['hue','LEDの色','赤','紫'],['bright','LEDの明るさ','暗い','明るい'],['pulse','LEDの明滅','一定','動きに合わせる']],
  demo:[0.3,0.8,0.2,0,0.3,0.5,0.5,0.55,0.8,0.6],
  desc:'グレーの台の上の水色の筒から、帽子をかぶった白い頭が出入りする1軸のロボットです。頭の高さ（帽子が筒のふたになる位置〜顔と手が筒の縁に出る位置）と、LEDの色・明るさ・明滅を動かします。上下動にはサーボの速さの上限（端から端まで約0.3秒）を入れてあります。',
  cols:['t_sec','head_height_pct','led_r','led_g','led_b'],
  mot:'生成された動き（スライダー調整後）の頭部の高さ（0%=筒に隠れた状態、100%=いちばん上）とLEDの色（RGB 0〜255）。4秒分・20fps。実機のサーボ角との対応は、0%と100%の位置を実測して割り当ててください。',
  leg:[['#c8402c','頭部の高さ'],['linear-gradient(90deg,#f33,#3c3,#36f)','LEDの色（下の帯）']],
  plot:{lo:0,hi:100,ticks:[0,50,100],unit:'%',n:1,band:16}},
 tony:{name:'TonyBot',build:buildTony,joints:jointsTony,apply:applyTony,vmax:[400,400,400,400,400,400,400,120,60,120,120],dec:[1,1,1,1,1,1,1,1,1,1,1],
  cam:[[0,2.2,9.4],[0,1.9,0]],
  P:[['tempo','速さ','ゆっくり','速い'],['amp','動きの大きさ','小さい','大きい'],['sharp','鋭さ','なめらか','カクカク'],['tremor','震え','なし','強い'],['burst','動き方','動き続ける','間をおいて動く'],['focus','動きの主役','頭','腕'],['armRaise','腕の高さ','下ろす','前に上げる'],['armOut','腕の開き','閉じる','横に開く'],['elbow','ひじ','伸ばす','外へ曲げる'],['alt','左右の腕','そろえる','交互'],['swing','腕の振り方','前後','横'],['headYaw','顔の向き','正面','横を向く'],['crouch','姿勢','伸びる','かがむ'],['bob','体の上下','なし','弾む'],['sway','体の横揺れ','なし','大きい'],['step','足踏み','なし','大きい']],
  demo:[0.4,0.6,0.3,0,0,0.6,0.35,0.3,0.3,0.5,0.4,0.2,0.1,0.3,0.2,0.5],
  desc:'Hiwonder TonyBot です。PCソフト（Bus Servo Control の Human Mode）と同じID1〜16のバスサーボと首のサーボを、実機と同じ回転軸で動かします。脚は安全な範囲に絞っています。左右そろえた曲げ伸ばし（かがむ・弾む）、横揺れ、その場での足踏みの3つで、足踏みは片足を上げる前に必ず反対の足へ体重を移し、足を床と平行のまま少しだけ（股関節18°・ひざ36°まで、つま先が床から6〜7mm）持ち上げ、1秒に1歩以下の速さにしています。感情は主に両腕（肩の前後・肩の横・ひじ）と首で出します。',
  cols:['t_sec','l_shoulder_pitch_deg','l_shoulder_roll_deg','l_elbow_deg','r_shoulder_pitch_deg','r_shoulder_roll_deg','r_elbow_deg','head_yaw_deg','crouch_deg','sway_deg','l_foot_lift_deg','r_foot_lift_deg'],
  mot:'生成された動き（スライダー調整後）の関節角度。4秒分・20fps・単位は度。左右はロボットから見た向き。肩の前後は腕を下ろした状態が0°で前に上げると＋、肩の横は外へ開くと＋、ひじは外へ曲げると＋、首は＋でロボットの左を向く。かがみは股関節（ID4・12）と足首（ID2・10）をこの角度、ひざ（ID3・11）を2倍曲げる量、横揺れは股関節の横（ID5・13）と足首の横（ID1・9）で体を左右に平行移動させる量（足踏みの体重移動を含む）。左足上げ・右足上げは、その脚の股関節と足首をこの角度、ひざを2倍曲げて足を床と平行に持ち上げる量。初めて実機で流すときは、倒れても受け止められるように手を添えてください。「サーボ値CSV」はこれをID1〜16の0〜1000の値（1目盛り＝0.24°）と首の角度に換算したもので、最初の画面の「サーボ確認」で設定した立ちポーズ値と向きを使います。',
  leg:[['#c8402c','左肩・前後'],['#e59a7f','左肩・横'],['#7a2a1c','左ひじ'],['#2f6aa8','右肩・前後'],['#86aee0','右肩・横'],['#173a63','右ひじ'],['#6f7d2a','首'],['#8a5bb0','かがみ'],['#b07d2a','横揺れ'],['#3a9e8f','左足上げ'],['#9a3f8a','右足上げ']],
  plot:{lo:-60,hi:180,ticks:[-60,0,60,120,180],unit:'°',n:11}}
};

/* ---------- 描画：canvas ごとに1つの WebGL ビュー ---------- */
function makeView(cv,orbit){
  const r=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true});
  r.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
  r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;
  r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.0;
  const sc=new T.Scene();
  const cam=new T.PerspectiveCamera(30,1,0.1,80);
  sc.add(new T.HemisphereLight(0xffffff,0x8a857e,1.3));
  const key=new T.DirectionalLight(0xffffff,2.6);key.position.set(4,8,6);key.castShadow=true;
  key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-4,right:4,top:6,bottom:-1,near:1,far:25});key.shadow.bias=-0.0005;key.shadow.radius=4;sc.add(key);
  const rim=new T.DirectionalLight(0xe4ecff,1.6);rim.position.set(-5,4,-5);sc.add(rim);
  const floor=new T.Mesh(new T.CircleGeometry(8,64),new T.ShadowMaterial({opacity:0.2}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;sc.add(floor);
  const v={r,sc,cam,rig:null,rk:null,w:0,h:0,q:null,lt:0,az:0,el:0,el0:0,dist:10,tgt:[0,0,0]};
  if(orbit){ // 試行中は正面固定。それ以外（実験者用）はドラッグで回せる
    cv.style.touchAction='pan-y';cv.style.cursor='grab';let dr=null;
    cv.addEventListener('pointerdown',e=>{dr={x:e.clientX,y:e.clientY,az:v.az,el:v.el,m:e.pointerType==='mouse'};cv.setPointerCapture(e.pointerId);cv.style.cursor='grabbing'});
    cv.addEventListener('pointermove',e=>{if(!dr)return;v.az=dr.az-(e.clientX-dr.x)*0.012;if(dr.m)v.el=Math.min(1.25,Math.max(-0.12,dr.el+(e.clientY-dr.y)*0.008))});
    const up=()=>{dr=null;cv.style.cursor='grab'};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
    cv.addEventListener('dblclick',()=>{v.az=0;v.el=v.el0});
    const h=document.createElement('div');h.className='hint';h.textContent='ドラッグで回転・ダブルクリックで正面';cv.parentNode.appendChild(h);
  }
  return v;
}
function setRig(v,k){
  if(v.rk===k)return;
  const Rb=ROB[k];if(v.rig)v.sc.remove(v.rig.root);v.rig=Rb.build();v.sc.add(v.rig.root);
  const [p,t]=Rb.cam,dy=p[1]-t[1],dz=p[2]-t[2];v.tgt=t;v.dist=Math.hypot(dy,dz);v.el=v.el0=Math.atan2(dy,dz);v.rk=k;v.q=null;
}
function render(cv,v,x,t){
  const Rb=ROB[v.rk];
  v.cam.position.set(v.tgt[0]+v.dist*Math.cos(v.el)*Math.sin(v.az),v.tgt[1]+v.dist*Math.sin(v.el),v.tgt[2]+v.dist*Math.cos(v.el)*Math.cos(v.az));v.cam.lookAt(...v.tgt);
  const w=cv.clientWidth,h=cv.clientHeight;
  if(w!==v.w||h!==v.h){v.w=w;v.h=h;v.r.setSize(w,h,false);v.cam.aspect=w/h;v.cam.fov=w/h<1.1?36:30;v.cam.updateProjectionMatrix()}
  const tg=Rb.joints(x,t);let dt=t-v.lt;v.lt=t;if(!(dt>0&&dt<0.2))dt=1/60;
  if(!v.q||v.q.length!==tg.length)v.q=tg.slice();
  for(let i=0;i<tg.length;i++){const m=Rb.vmax[i]*dt;v.q[i]+=Math.max(-m,Math.min(m,tg[i]-v.q[i]))} // サーボの速さの上限
  Rb.apply(v.rig,v.q);
  v.r.render(v.sc,v.cam);
}
/* Player: canvas に1台のロボットを置き、パラメータ x の動きを再生する */
const players=new Set();
function Player(cv,opt={}){
  const v=makeView(cv,!!opt.orbit);
  const p={cv,v,robot:null,x:null,t0:0,
    show(robot,x){setRig(v,robot);p.robot=robot;p.x=x?x.slice():null;p.t0=performance.now();v.q=null;v.lt=0},
    stop(){p.x=null;v.r.clear()},
    restart(){p.t0=performance.now();v.q=null;v.lt=0}};
  players.add(p);return p;
}
function frame(now){
  for(const p of players){if(!p.x||!p.cv.offsetParent)continue;render(p.cv,p.v,p.x,(now-p.t0)/1000)}
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
/* 関節角の時系列（モーションCSV用） */
function trajectory(robot,x,sec=4,fps=20){const Rb=ROB[robot],out=[];for(let i=0;i<=sec*fps;i++){const t=i/fps;out.push([+t.toFixed(3),...Rb.joints(x,t).map((v,j)=>+v.toFixed(Rb.dec[j]))])}return out}

window.RB={EMO,ROB,Player,trajectory,emo:k=>EMO.find(e=>e.k===k)};
})();
