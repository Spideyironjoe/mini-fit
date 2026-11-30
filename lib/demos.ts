// Animated demo keyframes (side view, 2D skeleton) used to pose the 3D mannequin.
import { LIB } from './data';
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
// zoom: >1 frames the camera a little wider for moves that reach the edge.
// az: camera angle in degrees (side view defaults to 24; 156 looks from the other side).
export type Demo={m?:'front';lean?:number;tempo?:Tempo;pr?:any;f:any[];dur?:number;hold?:number;loop?:number;zoom?:number;az?:number;pin?:number};
export const DEMOS:Record<string,Demo>={
'back-squat':{pr:{bar:'back'},f:[{...ST,wrR:[-6,-5],eb:1},{hip:[82,140],t:142,ank:[110,176],wrR:[-6,-5],eb:1}]},
'goblet-squat':{pr:{kb:1},f:[{...ST,wrR:[12,18]},{hip:[90,143],t:155,ank:[110,176],wrR:[14,16]}]},
'leg-press':{pin:1,pr:{lines:[[80,160,26,114,10],[60,170,96,170,6]],plate:1},f:[{hip:[72,150],t:-130,ank:[108,118],wr:[76,150],ft:160},{hip:[72,150],t:-130,ank:[140,90],wr:[76,150],ft:160}]},
'bodyweight-squat':{f:[{...ST,wrR:[2,52]},{hip:[84,140],t:140,ank:[110,176],wrR:[50,8]}]},
'box-squat':{pr:{box:[56,148,36,33]},f:[{...ST,wrR:[2,52]},{hip:[82,138],t:140,ank:[110,176],wrR:[50,8]}]},
'romanian-deadlift':{pr:{bar:1},f:[{hip:[104,97],t:180,ank:[110,176],wrR:[4,55]},{hip:[82,103],t:95,ank:[110,176],wr:[117,151]}]},
'deadlift':{pr:{bar:1},f:[{hip:[80,130],t:118,ank:[110,176],wr:[116,161]},{hip:[104,97],t:180,ank:[110,176],wrR:[4,55]}]},
'kettlebell-swing':{pr:{kb:1},f:[{hip:[86,104],t:108,ank:[110,176],wr:[108,150]},{hip:[106,97],t:182,ank:[110,176],wr:[158,49]}]},
'single-leg-rdl':{f:[{hip:[104,97],t:180,ank:[110,176],ank2:[106,176],wrR:[3,55]},{hip:[86,102],t:96,ank:[110,176],ank2:[12,108],ft2:200,wr:[118,152]}]},
'hip-thrust':{pr:{box:[16,132,46,49],hipbar:1},f:[{hip:[92,162],t:-118,ank:[140,176],wr:[92,154]},{hip:[100,138],t:-100,ank:[140,176],wr:[100,130]}]},
'glute-bridge':{f:[{hip:[96,170],t:-90,ank:[134,176],wr:[80,177]},{hip:[100,148],t:-64,ank:[134,176],wr:[80,177]}]},
'hamstring-curl':{pin:1,pr:{bench:[36,132,132,7]},f:[{hip:[96,122],t:90,ank:[18,124],ft:0,wr:[172,150]},{hip:[96,122],t:90,ank:[64,66],ft:0,wr:[172,150]}]},
'reverse-lunge':{f:[{hip:[106,97],t:180,ank:[112,176],ank2:[104,176],wrR:[0,52]},{hip:[92,132],t:178,ank:[116,176],ank2:[40,172],ft2:40,wrR:[0,52]}]},
'bulgarian-split-squat':{pr:{box:[14,132,44,49]},f:[{hip:[98,102],t:178,ank:[118,176],ank2:[42,128],ft2:30,wrR:[0,52]},{hip:[90,136],t:172,ank:[120,176],ank2:[42,128],ft2:30,wrR:[0,52]}]},
'step-up':{pin:1,pr:{box:[108,146,56,35]},f:[{hip:[98,104],t:172,ank:[128,141],ank2:[94,176],wrR:[2,52]},{hip:[124,66],t:180,ank:[130,141],ank2:[136,126],wrR:[2,52]}]},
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
'seated-cable-row':{pin:1,pr:{box:[48,158,50,23],cable:[188,112],lines:[[152,136,152,176,4]]},f:[{hip:[72,152],t:160,ank:[146,160],ft:160,wr:[136,112]},{hip:[72,152],t:182,ank:[146,160],ft:160,wr:[96,124]}]},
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
'bench-dip':{zoom:1.08,pr:{box:[56,146,50,35]},f:[{hip:[116,138],t:182,ank:[180,173],ft:60,wr:[104,146],eb:1},{hip:[118,160],t:180,ank:[180,173],ft:60,wr:[104,146],eb:1}]},
'incline-push-up':{pr:{box:[128,146,52,35]},f:[{hip:[84.9,125.3],t:125.8,ank:[20,172],ft:20,wr:[150,146]},{hip:[95.2,144.7],t:110,ank:[20,172],ft:20,wr:[150,146]}]},
'leg-extension':{pin:1,zoom:1.08,pr:{box:[60,146,44,35],lines:[[66,146,58,90,8]]},f:[{hip:[86,138],t:178,ank:[126,178],ft:150,wr:[92,148]},{hip:[86,138],t:178,ank:[165.5,128],ft:110,wr:[92,148]}]},
'cable-glute-kickback':{pr:{cable:[170,150]},f:[{hip:[104,97],t:168,ank:[110,176],ank2:[100,172],ft2:80,wr:[148,92]},{hip:[104,97],t:166,ank:[110,176],ank2:[46,150],ft2:40,wr:[148,92]}]},
'rack-pull':{pr:{bar:1},f:[{hip:[85,108],t:127,ank:[110,176],wr:[115,133]},{hip:[104,97],t:180,ank:[110,176],wrR:[4,55]}]},
// Gap-filler demos. Side view: +x is forward, y is down, floor at y≈176.
'jump-squat':{loop:1,dur:2.4,f:[{...ST,wrR:[2,52]},{hip:[84,140],t:140,ank:[110,176],wrR:[-24,46]},{hip:[106,84],t:182,ank:[112,162],ft:45,wrR:[26,-40]},{hip:[96,118],t:160,ank:[110,176],wrR:[10,48]}]},
'split-squat':{f:[{hip:[82,104],t:180,ank:[116,176],ank2:[40,172],ft2:40,wrR:[0,52]},{hip:[86,134],t:178,ank:[118,176],ank2:[40,172],ft2:40,wrR:[0,52]}]},
'single-leg-glute-bridge':{f:[{hip:[96,170],t:-90,ank:[134,176],ank2:[168,128],wr:[80,177]},{hip:[100,148],t:-64,ank:[134,176],ank2:[176,124],wr:[80,177]}]},
'sliding-leg-curl':{pr:{lines:[[168,176,184,176,3]]},f:[{hip:[100,160],t:-82,ank:[176,172],ft:150,wr:[80,177]},{hip:[100,148],t:-64,ank:[134,176],ft:120,wr:[80,177]}]},
'single-leg-calf-raise':{f:[{...ST,ank2:[84,148],ft:90,wrR:[30,40]},{hip:[106,87],t:180,ank:[110,166],ank2:[84,138],ft:46,wrR:[30,34]}]},
'seated-calf-raise':{pr:{box:[56,146,44,35],lines:[[118,128,150,128,8]]},f:[{hip:[86,138],t:178,ank:[124,176],ft:90,wr:[124,132]},{hip:[86,136],t:178,ank:[124,168],ft:50,wr:[124,126]}]},
'superman':{f:[{hip:[88,168],t:90,ank:[8,172],ft:-30,wr:[194,172]},{hip:[88,166],t:100,ank:[9,156],ft:-30,wr:[190,150]}]},
'cable-pull-through':{pr:{cable:[20,170]},f:[{hip:[84,103],t:100,ank:[110,176],wr:[104,150]},{hip:[106,97],t:180,ank:[110,176],wrR:[2,55]}]},
'pike-push-up':{f:[{hip:[92,100],t:60,ank:[66,176],ft:90,wr:[158,176]},{hip:[96,104],t:50,ank:[66,176],ft:90,wr:[158,176]}]},
'kettlebell-press':{pr:{kb:'R'},f:[{...ST,wrR:[16,8],eb:1},{...ST,wrR:[4,-54]}]},
'band-overhead-press':{pr:{band:[112,176]},f:[{...ST,wrR:[16,8],eb:1},{...ST,wrR:[4,-54]}]},
'band-chest-press':{pr:{band:[40,60]},f:[{...ST,wrR:[18,14],eb:1},{...ST,wrR:[54,6]}]},
'machine-chest-press':{pr:{box:[62,146,40,35],lines:[[70,148,68,84,8]]},f:[{hip:[86,138],t:180,ank:[128,176],wrR:[18,14],eb:1},{hip:[86,138],t:180,ank:[128,176],wrR:[54,6]}]},
'machine-shoulder-press':{pr:{box:[62,146,40,35],lines:[[70,148,68,84,8]]},f:[{hip:[86,138],t:180,ank:[128,176],wrR:[10,-4],eb:1},{hip:[86,138],t:180,ank:[128,176],wrR:[4,-54]}]},
'dumbbell-fly':{pr:{bench:[36,142,118,8],db:1},f:[{hip:[70,132],t:90,ank:[36,176],kb:-1,wr:[121,80],wz:0.5},{hip:[70,132],t:90,ank:[36,176],kb:-1,wr:[122,141],wz:52}]},
'diamond-push-up':{f:[{hip:[99,140],t:114,ank:[22,170],ft:20,wr:[140,176]},{hip:[102,160],t:99,ank:[22,170],ft:20,wr:[140,176]}]},
'dumbbell-kickback':{zoom:1.08,pr:{box:[124,132,52,49],db:1,one:1},f:[{hip:[86,100],t:96,ank:[108,176],wrR:[-29,26],wr2:[156,130]},{hip:[86,100],t:96,ank:[108,176],wrR:[-54,6],wr2:[156,130]}]},
'inverted-row':{pr:{lines:[[128,96,160,96,6],[134,96,134,176,4],[156,96,156,176,4]]},f:[{hip:[98.5,158.6],t:101,ank:[20,174],ft:160,wr:[146,96]},{hip:[89.5,134.6],t:119.5,ank:[20,174],ft:160,wr:[146,96]}]},
'kettlebell-row':{pr:{box:[124,132,52,49],kb:'R'},f:[{hip:[86,100],t:96,ank:[108,176],wrR:[2,54],wr2:[156,130]},{hip:[86,100],t:96,ank:[108,176],wrR:[-12,24],wr2:[156,130]}]},
'bent-over-dumbbell-row':{pr:{db:1},f:[{hip:[84,103],t:120,ank:[110,176],wr:[122,133]},{hip:[84,103],t:120,ank:[110,176],wr:[116,99]}]},
'chin-up':{pr:{pullbar:[78,164,-20]},f:[{hip:[110,84],t:176,ank:[104,160],kb:-1,wr:[120,-20]},{hip:[106,38],t:174,ank:[96,112],kb:-1,wr:[120,-20]}]},
'dumbbell-pullover':{pr:{bench:[36,142,118,8],db:1,one:'mid'},f:[{hip:[70,132],t:90,ank:[36,176],kb:-1,wr:[121,80]},{hip:[70,132],t:90,ank:[36,176],kb:-1,wr:[170,118]}]},
'prone-y-t-w-raise':{f:[{hip:[88,168],t:92,ank:[8,172],ft:-30,wr:[182,162],wz:32},{hip:[88,168],t:94,ank:[8,172],ft:-30,wr:[142,158],wz:52}]},
'barbell-curl':{pr:{bar:1},f:[{...ST,wrR:[3,54]},{...ST,wrR:[16,6]}]},
'kettlebell-curl':{pr:{kb:1},f:[{...ST,wrR:[3,54]},{...ST,wrR:[16,6]}]},
'suitcase-carry':{pr:{db:1,one:1},dur:1.4,f:[{hip:[106,96],t:180,ank:[120,176],ank2:[92,176],wrR:[3,54]},{hip:[106,96],t:180,ank:[92,176],ank2:[120,176],wrR:[3,54]}]},
// Niche and specialist variations.
'front-squat':{pr:{bar:1},f:[{...ST,wrR:[14,8],eb:1},{hip:[86,140],t:156,ank:[110,176],wrR:[14,8],eb:1}]},
'zercher-squat':{pr:{bar:1},f:[{...ST,wrR:[22,30],eb:1},{hip:[86,140],t:152,ank:[110,176],wrR:[22,30],eb:1}]},
'heels-elevated-goblet-squat':{pr:{kb:1,lines:[[100,175,128,170,6]]},f:[{hip:[107,91],t:180,ank:[112,170],ft:70,wrR:[12,18]},{hip:[94,140],t:162,ank:[112,170],ft:70,wrR:[14,16]}]},
'sissy-squat':{f:[{...ST,wrR:[16,16],eb:1},{hip:[112,132],t:232,ank:[110,170],ft:45,wrR:[16,16],eb:1}]},
'pistol-squat':{f:[{...ST,ank2:[150,150],wrR:[40,10]},{hip:[92,150],t:150,ank:[110,176],ank2:[170,168],wrR:[52,6]}]},
'hack-squat':{pr:{lines:[[78,150,98,44,10],[108,182,150,166,6]]},f:[{hip:[96,100],t:168,ank:[122,172],ft:70,wrR:[-6,10],eb:1},{hip:[88,140],t:168,ank:[122,172],ft:70,wrR:[-6,10],eb:1}]},
'spanish-squat':{f:[{...ST,wrR:[30,30]},{hip:[80,140],t:172,ank:[110,176],wrR:[44,16]}]},
'good-morning':{pr:{bar:'back'},f:[{...ST,wrR:[-6,-5],eb:1},{hip:[84,103],t:98,ank:[110,176],wrR:[-6,-5],eb:1}]},
'kettlebell-deadlift':{pr:{kb:1},f:[{hip:[82,128],t:120,ank:[110,176],wr:[112,157]},{...ST,wrR:[4,55]}]},
'back-extension':{pr:{lines:[[110,124,124,134,9],[44,172,58,160,6]]},f:[{hip:[110,112],t:40,ank:[52,166],ft:30,wrR:[10,10],eb:1},{hip:[110,112],t:133,ank:[52,166],ft:30,wrR:[10,10],eb:1}]},
'nordic-hamstring-curl':{pr:{lines:[[40,170,70,170,7]]},f:[{hip:[100,130],t:180,ank:[62,172],ft:-60,wrR:[6,50]},{hip:[126,138],t:140,ank:[62,172],ft:-60,wrR:[40,30]}]},
'reverse-hyperextension':{pin:1,pr:{bench:[80,132,80,8]},f:[{hip:[84,126],t:90,ank:[30,160],ft:-30,wr:[158,170]},{hip:[84,126],t:90,ank:[5,122],ft:-30,wr:[158,170]}]},
'donkey-kick':{f:[{hip:[80,130],t:90,ank:[42,174],ank2:[42,174],ft:-90,ft2:-90,wr:[132,177],wr2:[132,177]},{hip:[80,130],t:90,ank:[42,174],ank2:[40,90],ft:-90,ft2:-90,wr:[132,177],wr2:[132,177]}]},
'frog-pump':{f:[{hip:[96,170],t:-90,ank:[124,176],wr:[80,177]},{hip:[100,150],t:-66,ank:[124,176],wr:[80,177]}]},
'single-leg-hip-thrust':{pr:{box:[16,132,46,49]},f:[{hip:[92,162],t:-118,ank:[140,176],ank2:[150,120],wr:[92,154]},{hip:[100,138],t:-100,ank:[140,176],ank2:[176,112],wr:[100,130]}]},
'monster-walk':{dur:1.6,f:[{hip:[100,112],t:166,ank:[124,176],ank2:[86,176],wrR:[20,30]},{hip:[100,112],t:166,ank:[86,176],ank2:[124,176],wrR:[20,30]}]},
'walking-lunge':{f:[{hip:[106,97],t:180,ank:[112,176],ank2:[104,176],wrR:[0,52]},{hip:[100,132],t:178,ank:[136,176],ank2:[60,172],ft2:40,wrR:[0,52]}]},
'curtsy-lunge':{f:[{hip:[106,97],t:180,ank:[112,176],ank2:[104,176],wrR:[16,40]},{hip:[98,134],t:176,ank:[114,176],ank2:[66,170],ft2:40,wrR:[16,40]}]},
'deficit-split-squat':{pr:{box:[104,168,30,8]},f:[{hip:[80,100],t:180,ank:[118,166],ank2:[44,172],ft2:40,wrR:[0,52]},{hip:[84,140],t:178,ank:[118,166],ank2:[44,172],ft2:40,wrR:[0,52]}]},
'tibialis-raise':{pr:{lines:[[82,30,82,176,6]]},f:[{hip:[98,100],t:186,ank:[124,176],ft:90,wrR:[0,52]},{hip:[98,100],t:186,ank:[124,176],ft:132,wrR:[0,52]}]},
'close-grip-bench-press':{pr:{bench:[36,142,118,8],bar:1},f:[{hip:[70,132],t:90,ank:[36,176],kb:-1,wr:[121,80],eb:1},{hip:[70,132],t:90,ank:[36,176],kb:-1,wr:[110,118],eb:1}]},
'barbell-floor-press':{pr:{bar:1},f:[{hip:[70,168],t:90,ank:[38,176],kb:-1,wr:[121,114],eb:1},{hip:[70,168],t:90,ank:[38,176],kb:-1,wr:[108,154],eb:1}]},
'z-press':{pr:{bar:1},f:[{hip:[80,168],t:180,ank:[159,174],ft:160,wrR:[14,8],eb:1},{hip:[80,168],t:180,ank:[159,174],ft:160,wrR:[4,-54]}]},
'push-press':{pr:{bar:1},loop:1,dur:2.6,f:[{...ST,wrR:[14,8],eb:1},{hip:[100,112],t:178,ank:[110,176],wrR:[14,8],eb:1},{...ST,wrR:[4,-54]},{...ST,wrR:[4,-54]}]},
'decline-push-up':{pin:1,pr:{box:[8,142,44,34]},f:[{hip:[109.4,128.2],t:97.1,ank:[30,138],ft:20,wr:[160,176]},{hip:[109.6,145.4],t:84.7,ank:[30,138],ft:20,wr:[160,176]}]},
'parallel-bar-dip':{pr:{dipbars:[80,146,80]},f:[{hip:[106.5,75.9],t:176,ank:[80,130],wr:[112,80]},{hip:[82.9,103],t:160,ank:[55,157],wr:[112,80]}]},
'svend-press':{pr:{db:1,one:'mid'},f:[{...ST,wrR:[18,14],eb:1},{...ST,wrR:[54,8]}]},
'lu-raise':{m:'front',pr:{db:1},f:[{wr:[6,52]},{wr:[30,-46]}]},
'jm-press':{pr:{bench:[36,142,118,8],bar:1},f:[{hip:[70,132],t:90,ank:[36,176],kb:-1,wr:[121,80],eb:1},{hip:[70,132],t:90,ank:[36,176],kb:-1,wr:[132,104],eb:1}]},
'pendlay-row':{pr:{bar:1},f:[{hip:[84,106],t:100,ank:[110,176],wr:[132,162]},{hip:[84,106],t:100,ank:[110,176],wr:[124,122]}]},
'renegade-row':{pr:{db:1},f:[{hip:[99,140],t:114,ank:[22,170],ft:20,wr:[146,176]},{hip:[99,140],t:114,ank:[22,170],ft:20,wr:[126,138],wr2:[146,176]}]},
'gorilla-row':{pr:{kb:'R'},f:[{hip:[86,108],t:105,ank:[112,176],wr:[132,164],wr2:[132,164]},{hip:[86,108],t:105,ank:[112,176],wr:[122,124],wr2:[132,164]}]},
'scapular-pull-up':{pr:{pullbar:[78,164,-20]},f:[{hip:[110,84],t:176,ank:[104,160],kb:-1,wr:[120,-20]},{hip:[110,78],t:176,ank:[104,154],kb:-1,wr:[120,-20]}]},
'preacher-curl':{pr:{box:[60,146,40,35],lines:[[102,104,130,120,10]],db:1},f:[{hip:[86,138],t:172,ank:[128,176],wrR:[46,30]},{hip:[86,138],t:172,ank:[128,176],wrR:[16,-10]}]},
'concentration-curl':{pr:{box:[62,146,40,35],db:1,one:1},f:[{hip:[86,138],t:150,ank:[128,176],wrR:[4,55]},{hip:[86,138],t:150,ank:[128,176],wrR:[14,10]}]},
'incline-dumbbell-curl':{pr:{lines:[[88,152,36,86,10],[66,150,104,150,8],[84,152,84,181,4]],db:1},f:[{hip:[80,140],t:-145,ank:[130,176],wr:[52,155]},{hip:[80,140],t:-145,ank:[130,176],wr:[58,112]}]},
'band-curl':{pr:{band:[112,176]},f:[{...ST,wrR:[3,54]},{...ST,wrR:[16,6]}]},
'zottman-curl':{pr:{db:1},f:[{...ST,wrR:[3,54]},{...ST,wrR:[16,6]}]},
'hollow-body-hold':{hold:1,f:[{hip:[116,172],t:-100,ank:[194,156],ft:90,wr:[16,150]},{hip:[116,172],t:-102,ank:[194,154],ft:90,wr:[16,148]}]},
'ab-rollout':{pr:{bar:1},f:[{hip:[96,128],t:120,ank:[56,172],ft:-60,wr:[140,160]},{hip:[126.6,142.3],t:100,ank:[56,172],ft:-60,wr:[228,166]}]},
'copenhagen-plank':{pin:1,hold:1,pr:{box:[10,146,44,30]},f:[{hip:[109,158],t:98,ank:[30,142],ft:20,wr:[184,177]},{hip:[109,154],t:100,ank:[30,142],ft:20,wr:[184,177]}]},
'l-sit':{hold:1,f:[{hip:[100,158],t:180,ank:[180,156],ft:90,wr:[104,164]},{hip:[100,157],t:178,ank:[180,154],ft:90,wr:[104,164]}]},
'dragon-flag':{pin:1,pr:{bench:[36,142,118,8]},f:[{hip:[107,117],t:-70,ank:[182,90],ft:90,wr:[44,176]},{hip:[85,91],t:-30,ank:[125,21],ft:90,wr:[44,176]}]},
'toes-to-bar':{pr:{pullbar:[78,164,-20]},f:[{hip:[110,84],t:176,ank:[106,160],wr:[120,-20]},{hip:[104,70],t:150,ank:[124,-6],ft:20,wr:[120,-20]}]},
'dead-hang':{hold:1,pr:{pullbar:[78,164,-20]},f:[{hip:[110,84],t:176,ank:[104,160],kb:-1,wr:[120,-20]},{hip:[110,85],t:177,ank:[105,161],kb:-1,wr:[120,-20]}]},
'overhead-carry':{pr:{kb:'R'},dur:1.4,f:[{hip:[106,96],t:180,ank:[120,176],ank2:[92,176],wrR:[4,-54],wrR2:[3,54]},{hip:[106,96],t:180,ank:[92,176],ank2:[120,176],wrR:[4,-54],wrR2:[3,54]}]},
'kettlebell-clean':{pr:{kb:'R'},f:[{hip:[86,104],t:108,ank:[110,176],wr:[108,150]},{...ST,wr:[122,55],eb:1}]},
'thruster':{pr:{db:1},loop:1,dur:2.6,f:[{...ST,wrR:[14,8],eb:1},{hip:[86,140],t:156,ank:[110,176],wrR:[14,8],eb:1},{...ST,wrR:[4,-54]}]},
'broad-jump':{f:[{hip:[86,132],t:130,ank:[110,176],wrR:[-30,40]},{hip:[118,96],t:160,ank:[104,174],ft:40,wrR:[40,-30]}]},
'shadowboxing':{dur:1.2,f:[{hip:[104,98],t:176,ank:[116,176],ank2:[84,176],wrR:[54,0],wrR2:[16,4]},{hip:[104,98],t:176,ank:[116,176],ank2:[84,176],wrR:[16,4],wrR2:[54,0]}]},
'bear-crawl':{dur:1.4,f:[{hip:[84,124],t:92,ank:[60,174],ank2:[44,174],ft:20,ft2:20,wr:[140,176],wr2:[124,176]},{hip:[84,124],t:92,ank:[44,174],ank2:[60,174],ft:20,ft2:20,wr:[124,176],wr2:[140,176]}]},
'inchworm':{loop:1,dur:6,f:[{...ST,wr:[110,103]},{hip:[104,97],t:35,ank:[110,176],wr:[150,176]},{hip:[187,140],t:114,ank:[110,170],ft:20,wr:[234,176]},{hip:[104,97],t:35,ank:[110,176],wr:[150,176]}]},
// Dumbbell versions and no-gear moves.
'dumbbell-overhead-press':{pr:{db:1},f:[{...ST,wrR:[10,-2],eb:1},{...ST,wrR:[4,-54]}]},
'dumbbell-romanian-deadlift':{pr:{db:1},f:[{hip:[104,97],t:180,ank:[110,176],wr:[110,152]},{hip:[82,103],t:95,ank:[110,176],wr:[117,151]}]},
'dumbbell-upright-row':{pr:{db:1},f:[{...ST,wrR:[5,52]},{...ST,wrR:[10,10],eb:1}]},
'dumbbell-skull-crusher':{pr:{bench:[36,142,118,8],db:1},f:[{hip:[70,132],t:90,ank:[36,176],kb:-1,wr:[123,77],eb:1},{hip:[70,132],t:90,ank:[36,176],kb:-1,wr:[148,117],eb:1}]},
'dumbbell-z-press':{pr:{db:1},f:[{hip:[80,168],t:180,ank:[159,174],ft:160,wrR:[10,-2],eb:1},{hip:[80,168],t:180,ank:[159,174],ft:160,wrR:[4,-54]}]},
'dumbbell-push-press':{pr:{db:1},loop:1,dur:2.6,f:[{...ST,wrR:[10,-2],eb:1},{hip:[100,112],t:178,ank:[110,176],wrR:[10,-2],eb:1},{...ST,wrR:[4,-54]},{...ST,wrR:[4,-54]}]},
'dumbbell-preacher-curl':{pr:{box:[60,146,40,35],lines:[[102,104,130,120,10]],db:1,one:1},f:[{hip:[86,138],t:172,ank:[128,176],wrR:[46,30]},{hip:[86,138],t:172,ank:[128,176],wrR:[16,-10]}]},
'doorframe-row':{pr:{lines:[[114,0,114,176,6]]},f:[{hip:[80,106.7],t:210,ank:[120,176],ft:90,wr:[110,64]},{hip:[99.3,98.7],t:195,ank:[120,176],ft:90,wr:[110,64]}]},
'towel-pulldown':{pr:{handle:1},f:[{...ST,wrR:[4,-54]},{...ST,wrR:[8,6]}]},
'towel-curl':{pr:{handle:1},f:[{...ST,ank2:[132,140],wrR:[10,48]},{...ST,ank2:[126,150],wrR:[16,6]}]},
'sliding-chest-fly':{f:[{hip:[99,140],t:114,ank:[22,170],ft:20,wr:[146,176],wz:0.5},{hip:[102,156],t:104,ank:[22,170],ft:20,wr:[150,176],wz:45.9}]},
// Front-view legs: legR/legL = [out, down, forward] from hip to ankle (leg = 80), hz = hips shift toward the right foot.
'lateral-lunge':{m:'front',f:[{wr:[-8,22],legR:[36,70.4,0],legL:[36,70.4,0],hz:0},{wr:[-6,30],legR:[10,50,6],legL:[62,50,0],hz:26}]},
'cossack-squat':{m:'front',lean:15,f:[{wr:[-4,10],legR:[37.5,70.6,0],legL:[37.5,70.6,0],hz:0},{wr:[-4,10],legR:[6,40,10],legL:[69,40,0],hz:31.5}]},
'lateral-band-walk':{m:'front',dur:1.6,f:[{wr:[-10,26],legR:[20,70,0],legL:[20,70,0],hz:0},{wr:[-10,26],legR:[30,70,0],legL:[30,70,0],hz:10}]},
'standing-hip-abduction':{m:'front',f:[{wr:[-4,52],legR:[6,80,0],legL:[6,80,0],hz:0},{wr:[-4,52],legR:[34,72,0],legL:[6,80,0],hz:0}]},
'fire-hydrant':{az:156,zoom:1.3,f:[{hip:[80,130],t:90,ank:[42,174],ank2:[42,174],ft:-90,ft2:-90,wr:[132,177],wr2:[132,177],th2:[0,-1,-0.05],sh2:[-1,0,0]},{hip:[80,130],t:90,ank:[42,174],ank2:[42,174],ft:-90,ft2:-90,wr:[132,177],wr2:[132,177],th2:[0.1,-0.2,-1],sh2:[-1,0,0]}]},
'dumbbell-shrug':{m:'front',pr:{db:1},f:[{wr:[8,54],sh:0},{wr:[8,54],sh:1}]},
'barbell-shrug':{m:'front',pr:{bar:1},f:[{wr:[2,54],sh:0},{wr:[2,54],sh:1}]}
};
// ---- Tempo ----
// Real reps aren't symmetric: you lower under control, pause, drive up, then reset.
// Tempo = seconds for [f0→f1, hold at f1, f1→f0, hold at f0].
export type Tempo=[number,number,number,number];
// Demos whose first move (f0→f1) is the lowering phase.
const ECC_FIRST=new Set(['back-squat','goblet-squat','bodyweight-squat','box-squat','romanian-deadlift','single-leg-rdl','reverse-lunge','bulgarian-split-squat','bench-press','dumbbell-bench-press','incline-dumbbell-press','push-up','dumbbell-floor-press','split-squat','pike-push-up','diamond-push-up','dumbbell-fly','dumbbell-pullover','machine-chest-press',
  'front-squat','zercher-squat','heels-elevated-goblet-squat','sissy-squat','pistol-squat','hack-squat','spanish-squat','good-morning','walking-lunge','curtsy-lunge',
  'deficit-split-squat','close-grip-bench-press','barbell-floor-press','decline-push-up','parallel-bar-dip','jm-press','dumbbell-romanian-deadlift','sliding-chest-fly','lateral-lunge','cossack-squat']);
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
  'single-leg-glute-bridge':[1.0,1.0,1.6,0.3],'single-leg-calf-raise':[1.0,1.0,2.0,0.6],'seated-calf-raise':[1.0,1.0,2.0,0.6],
  'sliding-leg-curl':[1.2,0.4,2.2,0.4],'superman':[1.2,2.0,1.4,0.6],'prone-y-t-w-raise':[1.2,1.2,1.6,0.4],'cable-pull-through':[0.9,0.6,1.6,0.3],
  'chin-up':[1.3,0.5,2.2,0.5],'inverted-row':[1.0,0.6,2.0,0.4],'dumbbell-kickback':[1.0,0.8,1.8,0.3],
  'nordic-hamstring-curl':[3.0,0.2,1.0,0.8],'ab-rollout':[2.0,0.3,1.5,0.5],'dragon-flag':[1.2,0.3,3.0,0.5],'toes-to-bar':[1.0,0.3,1.6,0.4],
  'hollow-body-hold':[2.2,0.3,2.2,0.3],'copenhagen-plank':[2.2,0.3,2.2,0.3],'l-sit':[2.2,0.3,2.2,0.3],'dead-hang':[2.2,0.3,2.2,0.3],
  'kettlebell-clean':[0.6,0.5,0.8,0.2],'broad-jump':[0.35,0.15,0.9,0.8],'tibialis-raise':[0.8,0.6,1.4,0.3],'scapular-pull-up':[0.8,0.8,1.2,0.4],
  'reverse-hyperextension':[0.8,0.6,1.4,0.3],'donkey-kick':[0.8,0.6,1.2,0.3],'frog-pump':[0.5,0.4,0.7,0.2],'back-extension':[1.2,0.8,1.8,0.4],'renegade-row':[1.0,0.4,1.4,0.6],
  'towel-pulldown':[1.5,0.6,1.5,0.4],'towel-curl':[2.0,0.4,2.0,0.4],'doorframe-row':[1.0,0.6,2.0,0.4],'dumbbell-preacher-curl':[1.0,0.5,2.4,0.3],
  'dumbbell-shrug':[0.8,1.0,1.4,0.3],'barbell-shrug':[0.8,1.0,1.4,0.3],'standing-hip-abduction':[0.9,0.6,1.4,0.3],'fire-hydrant':[0.9,0.6,1.4,0.3],
  'svend-press':[1.2,0.6,1.6,0.3],'lu-raise':[1.4,0.3,2.2,0.3],'concentration-curl':[1.0,0.8,2.0,0.3],'preacher-curl':[1.0,0.5,2.4,0.3],'zottman-curl':[1.0,0.6,2.6,0.3],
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
// wz (optional): how far the hands are out to the sides, for flyes and raises the side view can't show.
// th2/sh2 (optional): left thigh and shin directions [forward, up, side] for legs swung out to the side.
export type Joints={hip:P2;sho:P2;E1:P2;X1:P2;E2:P2;X2:P2;K1:P2;Y1:P2;K2:P2;Y2:P2;T1:P2;T2:P2;t:number;W1:P2;wz?:number;th2?:number[];sh2?:number[]};
export function jointsSide(P:any):Joints{
  const hip=P.hip,sho=addp(hip,vec(P.t,TOR));
  const W1=P.wr||addp(sho,P.wrR||[2,54]),W2=P.wr2||(P.wrR2?addp(sho,P.wrR2):W1);
  const A1=P.ank,A2=P.ank2||[A1[0]-4,A1[1]];
  const [E1,X1]=ik(sho,W1,UA,FA,P.eb??-1,.96),[E2,X2]=ik(sho,W2,UA,FA,P.eb2??P.eb??-1,.96);
  const [K1,Y1]=ik(hip,A1,TH,SHN,P.kb??1,.98),[K2,Y2]=ik(hip,A2,TH,SHN,P.kb2??P.kb??1,.98);
  return{hip,sho,E1,X1,E2,X2,K1,Y1,K2,Y2,T1:addp(Y1,vec(P.ft??90,12)),T2:addp(Y2,vec(P.ft2??P.ft??90,12)),t:P.t,W1,wz:P.wz,th2:P.th2,sh2:P.sh2};
}
// 'fixed': the body stays where the keyframes put it, so it lines up with benches, boxes and pads every frame.
// The demo's equipment, switched to what you own when the exercise allows either
// (e.g. a kettlebell instead of a dumbbell, a band or cable instead of dumbbells or a barbell).
export function propsFor(id:string,gear?:string[]){
  const pr:any={...(DEMOS[id]?.pr||{})},eq=LIB.find(m=>m.id===id)?.eq||'',has=(x:string)=>!!gear?.includes(x),opt=(x:string)=>eq.split(/[,|]/).includes(x);
  if(!gear)return pr;
  if(pr.db&&!has('dumbbells')){
    if(opt('kettlebell')&&has('kettlebell')){pr.kb=pr.one===1?'R':1;delete pr.db;delete pr.one}
    else if(opt('bands')&&has('bands')){pr.band=[112,176];delete pr.db;delete pr.one}
    else if(opt('cable')&&has('cable')){pr.cable=[112,176];delete pr.db;delete pr.one}
  }else if(pr.kb&&!has('kettlebell')&&opt('dumbbells')&&has('dumbbells')){pr.db=1;pr.one=pr.kb==='R'?1:'mid';delete pr.kb}
  else if(pr.bar&&pr.bar!=='back'&&!has('barbell')&&opt('cable')&&has('cable')){pr.cable=[112,176];delete pr.bar}
  return pr;
}
export type Anchor={mode:'hands'|'feet'|'low'|'fixed';x?:number;y?:number;foot?:string};
export function demoFrame(id:string,s:number){
  const D=DEMOS[id];const P=poseAt(id,s),pr=D.pr||{};
  if(D.m==='front')return{mode:'front' as const,P,pr};
  const J=jointsSide(P);let anchor:Anchor;
  if(D.pin)anchor={mode:'fixed'};
  else if(pr.pullbar||pr.dipbars)anchor={mode:'hands',x:J.X1[0],y:J.X1[1]};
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
  if(pr.dipbars){add([pr.dipbars[0],pr.dipbars[2]],4);add([pr.dipbars[1],pr.dipbars[2]],4)}
  if(pr.rail){add([16,166]);add([192,136])}
  y1=Math.max(y1,186);let w=(x1-x0+16)*(D.zoom||1),hh=(y1-y0+14)*(D.zoom||1);const A=0.95;
  if(w/hh<A)w=hh*A;else hh=w/A;
  // Lying and kneeling moves are short and wide: leave room under them so the play/speed buttons don't cover the body.
  const flat=(y1-y0)<75,cx=(x0+x1)/2,bot=y1+4+(flat?hh*0.16:0);
  return VBC[id]=[cx-w/2,bot-hh,w,hh];
}
