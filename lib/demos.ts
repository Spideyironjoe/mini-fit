// Animated demo keyframes (side view, 2D skeleton) used to pose the 3D mannequin.
export const DR=Math.PI/180,UA=29,FA=27,TH=40,SHN=40,TOR=50;
export type P2=[number,number];
export const vec=(a:number,l:number):P2=>[Math.sin(a*DR)*l,Math.cos(a*DR)*l];
export const addp=(p:P2,d:P2):P2=>[p[0]+d[0],p[1]+d[1]];
// snap: a reach this close to full length is drawn as a straight limb (arms .96, legs .98).
export function ik(a:P2,c:P2,l1:number,l2:number,bend:number,snap=1):[P2,P2]{
  const dx=c[0]-a[0],dy=c[1]-a[1];let d=Math.hypot(dx,dy);if(d>(l1+l2)*snap)d=(l1+l2)*.997;d=Math.max(Math.abs(l1-l2)+.01,Math.min(l1+l2-.01,d));
  const th=Math.atan2(dy,dx),k=Math.acos(Math.max(-1,Math.min(1,(l1*l1+d*d-l2*l2)/(2*l1*d)))),ang=th-bend*k;
  const j:P2=[a[0]+Math.cos(ang)*l1,a[1]+Math.sin(ang)*l1],ex=c[0]-j[0],ey=c[1]-j[1],el=Math.hypot(ex,ey)||1;
  return[j,[j[0]+ex/el*l2,j[1]+ey/el*l2]];
}
const ST:any={hip:[106,97],t:180,ank:[110,176]};
export type Demo={m?:'front';lean?:number;tempo?:Tempo;pr?:any;f:any[];dur?:number;hold?:number;loop?:number};
export const DEMOS:Record<string,Demo>={
'back-squat':{pr:{bar:'back'},f:[{...ST,wrR:[-6,-5],eb:1},{hip:[82,140],t:142,ank:[110,176],wrR:[-6,-5],eb:1}]},
'goblet-squat':{pr:{kb:1},f:[{...ST,wrR:[12,18]},{hip:[90,143],t:155,ank:[110,176],wrR:[14,16]}]},
'leg-press':{pr:{lines:[[80,160,26,114,10],[60,170,96,170,6]],plate:1},f:[{hip:[72,150],t:-130,ank:[108,118],wr:[76,150],ft:160},{hip:[72,150],t:-130,ank:[140,90],wr:[76,150],ft:160}]},
'bodyweight-squat':{f:[{...ST,wrR:[2,52]},{hip:[84,140],t:140,ank:[110,176],wrR:[50,8]}]},
'box-squat':{pr:{box:[56,148,36,33]},f:[{...ST,wrR:[2,52]},{hip:[82,138],t:140,ank:[110,176],wrR:[50,8]}]},
'romanian-deadlift':{pr:{bar:1},f:[{hip:[104,97],t:180,ank:[110,176],wrR:[4,55]},{hip:[82,103],t:95,ank:[110,176],wr:[117,151]}]},
'deadlift':{pr:{bar:1},f:[{hip:[80,130],t:118,ank:[110,176],wr:[116,161]},{hip:[104,97],t:180,ank:[110,176],wrR:[4,55]}]},
'kettlebell-swing':{pr:{kb:1},f:[{hip:[86,104],t:108,ank:[110,176],wr:[108,150]},{hip:[106,97],t:182,ank:[110,176],wr:[158,49]}]},
'single-leg-rdl':{f:[{hip:[104,97],t:180,ank:[110,176],ank2:[106,176],wrR:[3,55]},{hip:[86,102],t:96,ank:[110,176],ank2:[12,108],ft2:200,wr:[118,152]}]},
'hip-thrust':{pr:{box:[16,132,46,49],hipbar:1},f:[{hip:[92,162],t:-118,ank:[140,176],wr:[92,154]},{hip:[100,138],t:-100,ank:[140,176],wr:[100,130]}]},
'glute-bridge':{f:[{hip:[96,170],t:-90,ank:[134,176],wr:[80,177]},{hip:[100,148],t:-64,ank:[134,176],wr:[80,177]}]},
'hamstring-curl':{pr:{bench:[36,132,132,7]},f:[{hip:[96,122],t:90,ank:[18,124],ft:0,wr:[172,150]},{hip:[96,122],t:90,ank:[64,66],ft:0,wr:[172,150]}]},
'reverse-lunge':{f:[{hip:[106,97],t:180,ank:[112,176],ank2:[104,176],wrR:[0,52]},{hip:[92,132],t:178,ank:[116,176],ank2:[40,172],ft2:40,wrR:[0,52]}]},
'bulgarian-split-squat':{pr:{box:[14,132,44,49]},f:[{hip:[98,102],t:178,ank:[118,176],ank2:[42,128],ft2:30,wrR:[0,52]},{hip:[90,136],t:172,ank:[120,176],ank2:[42,128],ft2:30,wrR:[0,52]}]},
'step-up':{pr:{box:[108,146,56,35]},f:[{hip:[98,104],t:172,ank:[128,141],ank2:[94,176],wrR:[2,52]},{hip:[124,66],t:180,ank:[130,141],ank2:[136,126],wrR:[2,52]}]},
'calf-raise':{f:[{...ST,wrR:[2,52],ft:90},{hip:[106,87],t:180,ank:[110,166],wrR:[2,52],ft:46}]},
'bench-press':{pr:{bench:[36,142,118,8],bar:1},f:[{hip:[70,132],t:90,ank:[36,176],kb:-1,wr:[121,80],eb:1},{hip:[70,132],t:90,ank:[36,176],kb:-1,wr:[114,116],eb:1}]},
'dumbbell-bench-press':{pr:{bench:[36,142,118,8],db:1},f:[{hip:[70,132],t:90,ank:[36,176],kb:-1,wr:[121,80],eb:1},{hip:[70,132],t:90,ank:[36,176],kb:-1,wr:[114,116],eb:1}]},
'incline-dumbbell-press':{pr:{lines:[[88,152,36,86,10],[66,150,104,150,8],[84,152,84,181,4]],db:1},f:[{hip:[80,140],t:-145,ank:[130,176],wr:[92,68]},{hip:[80,140],t:-145,ank:[130,176],wr:[62,92]}]},
'push-up':{f:[{hip:[99,140],t:114,ank:[22,170],ft:20,wr:[146,176]},{hip:[102,160],t:99,ank:[22,170],ft:20,wr:[146,176]}]},
'dumbbell-floor-press':{pr:{db:1},f:[{hip:[70,168],t:90,ank:[38,176],kb:-1,wr:[121,114],eb:1},{hip:[70,168],t:90,ank:[38,176],kb:-1,wr:[108,154],eb:1}]},
'overhead-press':{pr:{bar:1},f:[{...ST,wr:[114,42]},{...ST,wr:[110,-7]}]},
'lateral-raise':{m:'front',pr:{db:1},f:[{wr:[6,52]},{wr:[54,4]}]},
'cable-fly':{m:'front',pr:{cable:1},f:[{wr:[52,6]},{wr:[8,22]}]},
'triceps-pushdown':{pr:{cable:[128,-24]},f:[{...ST,t:174,wrR:[17,14]},{...ST,t:174,wrR:[6,54]}]},
'overhead-triceps-extension':{pr:{db:1,one:'mid'},f:[{...ST,wrR:[-14,-10]},{...ST,wrR:[4,-55]}]},
'pull-up':{pr:{pullbar:[78,164,-20]},f:[{hip:[110,84],t:176,ank:[104,160],kb:-1,wr:[120,-20]},{hip:[104,40],t:172,ank:[94,114],kb:-1,wr:[120,-20]}]},
'lat-pulldown':{pr:{box:[64,124,46,57],cable:[116,-24]},f:[{hip:[90,116],t:172,ank:[132,176],wr:[112,8]},{hip:[90,116],t:168,ank:[132,176],wr:[112,64]}]},
'band-pulldown':{pr:{band:[140,-24]},f:[{...ST,t:176,wrR:[22,-48]},{...ST,t:176,wrR:[-4,30]}]},
'barbell-row':{pr:{bar:1},f:[{hip:[84,103],t:120,ank:[110,176],wr:[122,133]},{hip:[84,103],t:120,ank:[110,176],wr:[116,99]}]},
'one-arm-dumbbell-row':{pr:{box:[124,132,52,49],db:1,one:1},f:[{hip:[86,100],t:96,ank:[108,176],wrR:[2,54],wr2:[156,130]},{hip:[86,100],t:96,ank:[108,176],wrR:[-12,24],wr2:[156,130]}]},
'seated-cable-row':{pr:{box:[48,158,50,23],cable:[188,112],lines:[[152,136,152,176,4]]},f:[{hip:[72,152],t:160,ank:[146,160],ft:160,wr:[136,112]},{hip:[72,152],t:182,ank:[146,160],ft:160,wr:[96,124]}]},
'band-row':{pr:{band:[192,58]},f:[{...ST,wrR:[52,8]},{...ST,wrR:[8,22]}]},
'face-pull':{pr:{cable:[192,36]},f:[{...ST,wrR:[52,-6],eb:1},{...ST,wrR:[14,-18],eb:1}]},
'band-pull-apart':{m:'front',pr:{bandF:1},f:[{wr:[10,6]},{wr:[56,4]}]},
'dumbbell-curl':{pr:{db:1},f:[{...ST,wrR:[3,54]},{...ST,wrR:[16,6]}]},
'plank':{hold:1,f:[{hip:[109,158],t:101,ank:[30,170],ft:20,wr:[184,177]},{hip:[109,154],t:102,ank:[30,170],ft:20,wr:[184,177]}]},
'side-plank':{hold:1,f:[{hip:[109,166],t:95,ank:[30,170],ft:20,wr:[184,177]},{hip:[109,150],t:104,ank:[30,170],ft:20,wr:[184,177]}]},
'dead-bug':{f:[{hip:[116,172],t:-90,ank:[156,132],ank2:[156,132],ft:180,ft2:180,wr:[66,116],wr2:[66,116]},{hip:[116,172],t:-90,ank:[156,132],ank2:[194,168],ft:180,ft2:180,wr:[12,166],wr2:[66,116]}]},
'pallof-press':{pr:{handle:1},f:[{...ST,wrR:[10,26]},{...ST,wrR:[52,24]}]},
'hanging-knee-raise':{pr:{pullbar:[78,164,-20]},f:[{hip:[110,84],t:176,ank:[106,160],wr:[120,-20]},{hip:[108,82],t:172,ank:[138,112],wr:[120,-20]}]},
'bird-dog':{f:[{hip:[80,130],t:90,ank:[42,174],ank2:[42,174],ft:-90,ft2:-90,wr:[132,177],wr2:[132,177]},{hip:[80,130],t:90,ank:[42,174],ank2:[2,128],ft:-90,ft2:-90,wr:[186,124],wr2:[132,177]}]},
'farmer-carry':{pr:{db:2},dur:1.4,f:[{hip:[106,96],t:180,ank:[120,176],ank2:[92,176],wrR:[3,54]},{hip:[106,96],t:180,ank:[92,176],ank2:[120,176],wrR:[3,54]}]},
'bike-or-rower-intervals':{pr:{rail:1,cable:[176,150]},f:[{hip:[70,158],t:148,ank:[132,164],ft:160,wr:[136,124]},{hip:[44,158],t:192,ank:[132,164],ft:160,wr:[50,124]}]},
'mountain-climbers':{dur:1.2,f:[{hip:[99,140],t:114,ank:[114,164],ank2:[26,168],ft:20,ft2:20,wr:[146,176]},{hip:[99,140],t:114,ank:[26,168],ank2:[114,164],ft:20,ft2:20,wr:[146,176]}]},
'high-knee-march':{dur:1.4,f:[{...ST,ank:[124,140],ank2:[104,176],wrR:[-12,48],wrR2:[16,40]},{...ST,ank:[104,176],ank2:[124,140],wrR:[16,40],wrR2:[-12,48]}]},
'burpee':{loop:1,dur:4.2,f:[{hip:[106,97],t:180,ank:[110,176],ft:90,wr:[108,101]},{hip:[96,150],t:122,ank:[110,176],ft:90,wr:[144,176]},{hip:[99,140],t:114,ank:[26,168],ft:20,wr:[146,176]},{hip:[96,150],t:122,ank:[110,176],ft:90,wr:[144,176]},{hip:[106,97],t:180,ank:[110,176],ft:90,wr:[108,101]},{hip:[106,78],t:180,ank:[110,158],ft:60,wr:[110,-8]}]},
'seated-dumbbell-shoulder-press':{pr:{db:1,box:[62,146,40,35]},f:[{hip:[86,138],t:180,ank:[128,176],wrR:[8,-5]},{hip:[86,138],t:180,ank:[128,176],wrR:[4,-54]}]},
'arnold-press':{pr:{db:1,box:[62,146,40,35]},f:[{hip:[86,138],t:180,ank:[128,176],wrR:[16,-10],eb:1},{hip:[86,138],t:180,ank:[128,176],wrR:[4,-54]}]},
'front-raise':{pr:{db:1},f:[{...ST,wrR:[3,54]},{...ST,wrR:[54,-6]}]},
'upright-row':{pr:{bar:1},f:[{...ST,wrR:[5,52]},{...ST,wrR:[10,10],eb:1}]},
'rear-delt-fly':{m:'front',lean:55,pr:{db:1},f:[{wr:[4,54]},{wr:[54,8]}]},
'straight-arm-pulldown':{pr:{cable:[150,-24]},f:[{...ST,t:170,wrR:[38,-36]},{...ST,t:170,wrR:[6,53]}]},
'chest-supported-dumbbell-row':{pr:{db:1,lines:[[93,128,128,93,10],[112,112,112,181,4],[94,181,132,181,4]]},f:[{hip:[86,120],t:135,ank:[74,176],wrR:[2,54]},{hip:[86,120],t:135,ank:[74,176],wrR:[-14,24]}]},
'hammer-curl':{pr:{db:1},f:[{...ST,wrR:[3,55]},{...ST,wrR:[16,7]}]},
'skull-crusher':{pr:{bench:[36,142,118,8],bar:1},f:[{hip:[70,132],t:90,ank:[36,176],kb:-1,wr:[123,77],eb:1},{hip:[70,132],t:90,ank:[36,176],kb:-1,wr:[148,117],eb:1}]},
'bench-dip':{pr:{box:[56,146,50,35]},f:[{hip:[116,138],t:182,ank:[180,173],ft:60,wr:[104,146],eb:1},{hip:[118,160],t:180,ank:[180,173],ft:60,wr:[104,146],eb:1}]},
'incline-push-up':{pr:{box:[128,146,52,35]},f:[{hip:[84.9,125.3],t:125.8,ank:[20,172],ft:20,wr:[150,146]},{hip:[95.2,144.7],t:110,ank:[20,172],ft:20,wr:[150,146]}]},
'leg-extension':{pr:{box:[60,146,44,35],lines:[[66,146,58,90,8]]},f:[{hip:[86,138],t:178,ank:[126,178],ft:150,wr:[92,148]},{hip:[86,138],t:178,ank:[165.5,128],ft:110,wr:[92,148]}]},
'cable-glute-kickback':{pr:{cable:[170,150]},f:[{hip:[104,97],t:168,ank:[110,176],ank2:[100,172],ft2:80,wr:[148,92]},{hip:[104,97],t:166,ank:[110,176],ank2:[46,150],ft2:40,wr:[148,92]}]},
'rack-pull':{pr:{bar:1},f:[{hip:[85,108],t:127,ank:[110,176],wr:[115,133]},{hip:[104,97],t:180,ank:[110,176],wrR:[4,55]}]}
};
// ---- Tempo ----
// Real reps aren't symmetric: you lower under control, pause, drive up, then reset.
// Tempo = seconds for [f0→f1, hold at f1, f1→f0, hold at f0].
export type Tempo=[number,number,number,number];
// Demos whose first move (f0→f1) is the lowering phase.
const ECC_FIRST=new Set(['back-squat','goblet-squat','bodyweight-squat','box-squat','romanian-deadlift','single-leg-rdl','reverse-lunge','bulgarian-split-squat','bench-press','dumbbell-bench-press','incline-dumbbell-press','push-up','dumbbell-floor-press']);
const T_ECC:Tempo=[2.0,0.35,1.0,0.7];   // lower 2 s, brief pause, drive up 1 s, reset at the top
const T_CON:Tempo=[1.0,0.5,2.0,0.45];   // lift 1 s, squeeze, lower 2 s, stretch
const T_OVR:Record<string,Tempo>={
  'deadlift':[1.1,0.6,1.6,0.9],'rack-pull':[1.0,0.6,1.5,0.8],      // dead stop between reps
  'kettlebell-swing':[0.45,0.12,0.55,0.05],                           // ballistic hip snap
  'hip-thrust':[1.0,1.0,1.6,0.3],'glute-bridge':[1.0,1.0,1.6,0.3],    // hold the squeeze
  'calf-raise':[1.0,1.0,2.0,0.6],'hamstring-curl':[1.0,0.5,2.5,0.3],
  'pull-up':[1.3,0.5,2.2,0.5],'hanging-knee-raise':[1.2,0.4,1.8,0.4],
  'step-up':[1.2,0.4,1.5,0.5],'reverse-lunge':[1.6,0.3,1.1,0.6],
  'bike-or-rower-intervals':[0.75,0.1,1.45,0.15],                     // 1:2 drive-to-recovery
  'dead-bug':[1.5,1.0,1.5,0.5],'bird-dog':[1.5,1.2,1.5,0.5],'pallof-press':[1.2,1.5,1.2,0.4],
  'plank':[2.2,0.3,2.2,0.3],'side-plank':[2.2,0.3,2.2,0.3],           // slow breathing in the hold
  'cable-fly':[1.2,0.6,2.0,0.4],'lateral-raise':[1.1,0.3,2.0,0.3],'rear-delt-fly':[1.1,0.4,2.0,0.3],
  'face-pull':[1.0,0.8,1.8,0.3],'band-pull-apart':[1.0,0.6,1.6,0.3],
};
export function tempoFor(id:string):Tempo{
  const D=DEMOS[id];
  if(D.tempo)return D.tempo;
  if(T_OVR[id])return T_OVR[id];
  if(D.dur&&!D.loop)return[D.dur/2,0,D.dur/2,0];                    // rhythmic moves (carries, marches)
  return ECC_FIRST.has(id)?T_ECC:T_CON;
}
// Smooth start and stop for each move (smootherstep).
const ease=(x:number)=>x*x*x*(x*(6*x-15)+10);
// Pose blend s (0 = f0, 1 = f1) at time t seconds.
export function demoS(id:string,t:number){
  const D=DEMOS[id];
  if(D.loop)return(t/(D.dur||4))%1;
  const [a,h1,b,h0]=tempoFor(id),T=a+h1+b+h0,x=((t%T)+T)%T;
  if(x<a)return ease(x/a);
  if(x<a+h1)return 1;
  if(x<a+h1+b)return 1-ease((x-a-h1)/b);
  return 0;
}

export function lerpPose(A:any,B:any,s:number){const o:any={};for(const k of new Set([...Object.keys(A),...Object.keys(B)])){const a=A[k],b=B[k];if(a===undefined)o[k]=b;else if(b===undefined)o[k]=a;else if(Array.isArray(a))o[k]=a.map((v:number,i:number)=>v+(b[i]-v)*s);else if(typeof a==='number')o[k]=a+(b-a)*s;else o[k]=a}return o}
export function poseAt(id:string,s:number){const D=DEMOS[id],f=D.f;if(D.loop){const n=f.length,x=(s%1)*n,i=Math.floor(x),l=x-i,e=(1-Math.cos(Math.PI*l))/2;return lerpPose(f[i],f[(i+1)%n],e)}return lerpPose(f[0],f[1],s)}
export type Joints={hip:P2;sho:P2;E1:P2;X1:P2;E2:P2;X2:P2;K1:P2;Y1:P2;K2:P2;Y2:P2;T1:P2;T2:P2;t:number};
export function jointsSide(P:any):Joints{
  const hip=P.hip,sho=addp(hip,vec(P.t,TOR));
  const W1=P.wr||addp(sho,P.wrR||[2,54]),W2=P.wr2||(P.wrR2?addp(sho,P.wrR2):W1);
  const A1=P.ank,A2=P.ank2||[A1[0]-4,A1[1]];
  const [E1,X1]=ik(sho,W1,UA,FA,P.eb??-1,.96),[E2,X2]=ik(sho,W2,UA,FA,P.eb2??P.eb??-1,.96);
  const [K1,Y1]=ik(hip,A1,TH,SHN,P.kb??1,.98),[K2,Y2]=ik(hip,A2,TH,SHN,P.kb2??P.kb??1,.98);
  return{hip,sho,E1,X1,E2,X2,K1,Y1,K2,Y2,T1:addp(Y1,vec(P.ft??90,12)),T2:addp(Y2,vec(P.ft2??P.ft??90,12)),t:P.t};
}
export type Anchor={mode:'hands'|'feet'|'low';x?:number;y?:number;foot?:string};
export function demoFrame(id:string,s:number){
  const D=DEMOS[id];const P=poseAt(id,s),pr=D.pr||{};
  if(D.m==='front')return{mode:'front' as const,P,pr};
  const J=jointsSide(P);let anchor:Anchor;
  if(pr.pullbar)anchor={mode:'hands',x:J.X1[0],y:J.X1[1]};
  else if(J.Y1[1]>=165)anchor={mode:'feet',x:J.Y1[0],foot:'RightFoot'};
  else if(J.Y2[1]>=165)anchor={mode:'feet',x:J.Y2[0],foot:'LeftFoot'};
  else anchor={mode:'low'};
  return{mode:'side' as const,P,J,pr,anchor};
}
const VBC:Record<string,number[]>={};
export function demoVB(id:string){
  if(VBC[id])return VBC[id];
  const D=DEMOS[id],pr=D.pr||{};let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  const add=(p:P2,r=0)=>{x0=Math.min(x0,p[0]-r);y0=Math.min(y0,p[1]-r);x1=Math.max(x1,p[0]+r);y1=Math.max(y1,p[1]+r)};
  const fr=D.loop?D.f:[D.f[0],lerpPose(D.f[0],D.f[1],.5),D.f[1]];
  fr.forEach((P:any)=>{
    if(D.m==='front'){add([114+P.wr[0],45+P.wr[1]],12);add([86-P.wr[0],45+P.wr[1]],12);add([100,8]);add([84,182]);add([116,182]);return}
    const sho=addp(P.hip,vec(P.t,TOR)),head=addp(sho,vec(P.t,19));add(P.hip,12);add(sho,12);add(head,12);
    const W1=P.wr||addp(sho,P.wrR||[2,54]),W2=P.wr2||(P.wrR2?addp(sho,P.wrR2):W1);
    const r=pr.bar||pr.hipbar?17:pr.kb?14:6;
    [W1,W2].forEach((w:P2)=>{const e=ik(sho,w,UA,FA,P.eb??-1);add(e[0],6);add(e[1],r)});
    [P.ank,P.ank2||P.ank].forEach((a:P2)=>{const k=ik(P.hip,a,TH,SHN,P.kb??1);add(k[0],8);add(k[1],pr.plate?26:15)});
    if(pr.hipbar)add([P.hip[0],P.hip[1]-14],16);
  });
  if(pr.box){const [x,y,w,hh]=pr.box;add([x,y]);add([x+w,y+hh])}
  if(pr.bench){const [x,y,w]=pr.bench;add([x,y]);add([x+w,y])}
  (pr.lines||[]).forEach((l:number[])=>{add([l[0],l[1]],4);add([l[2],l[3]],4)});
  if(pr.pullbar){add([pr.pullbar[0],pr.pullbar[2]],4);add([pr.pullbar[1],pr.pullbar[2]],4)}
  if(pr.rail){add([16,166]);add([192,136])}
  y1=Math.max(y1,186);let w=x1-x0+16,hh=y1-y0+14;const A=0.95;
  if(w/hh<A)w=hh*A;else hh=w/A;
  const cx=(x0+x1)/2,bot=y1+4;
  return VBC[id]=[cx-w/2,bot-hh,w,hh];
}
