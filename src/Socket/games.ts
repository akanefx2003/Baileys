// Mini-jeux affichés dans le message.
// Format de message HTML repéré grâce à @gitplog/GO (Gitplog). Expérimental : dépend de WhatsApp.
import { randomUUID } from 'crypto'
import { proto } from '../../WAProto/index.js'
import { generateMessageIDV2 } from '../Utils/generics.js'
import { generateWAMessageFromContent } from '../Utils/messages.js'

export type Game = 'dino' | 'snake' | 'morpion' | 'run' | '3d'

const page = (title: string, body: string, js: string) =>
	'<body style="margin:0;padding:12px;background:#111;color:#eee;font-family:sans-serif;text-align:center;touch-action:none;user-select:none">' +
	'<h3 style="margin:4px">' + title + '</h3><div id="s">0</div>' + body +
	'<script>const s=document.getElementById("s");' + js + '</script></body>'

const canvas = (h: number) => '<canvas id="c" width="300" height="' + h + '" style="width:100%;max-width:360px;background:#222;border-radius:12px"></canvas>'

const GAMES: Record<Game, { name: string; body: string; js: string }> = {
	dino: {
		name: 'Dino',
		body: canvas(150),
		js: 'const x=document.getElementById("c").getContext("2d");let y,v,o,n,dead;' +
			'function reset(){y=110;v=0;o=300;n=0;dead=false}reset();' +
			'onpointerdown=()=>{if(dead)reset();else if(y>=110)v=-11};' +
			'setInterval(()=>{if(!dead){v+=0.7;y=Math.min(110,y+v);o-=5+n/8;if(o<-15){o=300+Math.random()*120;n++}' +
			'if(o<52&&o>18&&y>85)dead=true}x.clearRect(0,0,300,150);x.fillStyle="#7c5cff";x.fillRect(30,y,24,30);' +
			'x.fillStyle="#e66";x.fillRect(o,112,14,28);x.fillStyle="#888";x.fillRect(0,140,300,2);' +
			's.textContent=dead?"Perdu ! Score "+n+" (touche pour rejouer)":"Score "+n},30)'
	},
	snake: {
		name: 'Serpent',
		body: canvas(300) + '<p>Touche à gauche ou à droite pour tourner</p>',
		js: 'const c=document.getElementById("c"),x=c.getContext("2d");let b,d,f,dead;' +
			'const D=[[1,0],[0,1],[-1,0],[0,-1]];const food=()=>[Math.random()*15|0,Math.random()*15|0];' +
			'function reset(){b=[[7,7]];d=0;f=food();dead=false}reset();' +
			'onpointerdown=e=>{if(dead)return reset();d=(d+(e.clientX<innerWidth/2?3:1))%4};' +
			'setInterval(()=>{if(!dead){const h=[(b[0][0]+D[d][0]+15)%15,(b[0][1]+D[d][1]+15)%15];' +
			'if(b.some(p=>p[0]==h[0]&&p[1]==h[1]))dead=true;else{b.unshift(h);if(h[0]==f[0]&&h[1]==f[1])f=food();else b.pop()}}' +
			'x.clearRect(0,0,300,300);x.fillStyle="#e66";x.fillRect(f[0]*20,f[1]*20,19,19);x.fillStyle="#5d8";' +
			'b.forEach(p=>x.fillRect(p[0]*20,p[1]*20,19,19));s.textContent=(dead?"Perdu ! ":"")+"Score "+(b.length-1)},180)'
	},
	run: {
		name: 'Akane Run',
		body: "<canvas id=\"c\" width=\"300\" height=\"460\" style=\"width:100%;max-width:360px;border-radius:18px\"></canvas><div style=\"font-size:12px;margin-top:4px\">Gauche / droite : changer de voie • Milieu : sauter</div>",
		js: "const c=document.getElementById(\"c\"),x=c.getContext(\"2d\");\ndocument.body.style.background=\"linear-gradient(#7fd3ff,#ffe9b8)\";document.body.style.color=\"#1d2b44\";\nconst F=170,FAR=1500,W=88;\nlet lane,px,jy,vy,items,coins,dist,speed,dead,scroll,next,t,last=0;\nfunction reset(){lane=1;px=1;jy=0;vy=0;items=[];coins=0;dist=0;speed=7;dead=false;scroll=0;next=0;t=0;\nfor(let d=500;d<FAR;d+=260)spawn(d)}\nfunction P(X,Y,d){const s=F/(F+Math.max(d,-110));return[150+X*s,135+(225-Y)*s,s]}\nfunction poly(p,col){x.fillStyle=col;x.beginPath();x.moveTo(p[0][0],p[0][1]);for(let i=1;i<p.length;i++)x.lineTo(p[i][0],p[i][1]);x.closePath();x.fill()}\nfunction rr(X,Y,w,h,r,col){r=Math.max(0,Math.min(r,w/2,h/2));x.fillStyle=col;x.beginPath();x.moveTo(X+r,Y);x.arcTo(X+w,Y,X+w,Y+h,r);x.arcTo(X+w,Y+h,X,Y+h,r);x.arcTo(X,Y+h,X,Y,r);x.arcTo(X,Y,X+w,Y,r);x.fill()}\nfunction disc(X,Y,r,col){x.fillStyle=col;x.beginPath();x.arc(X,Y,r,0,7);x.fill()}\nfunction spawn(d){const l=Math.random()*3|0,r=Math.random();\nconst busy=items.filter(o=>o.k==\"train\"&&o.d+o.len>d-180).map(o=>o.l);\nif(r<.4&&(busy.includes(l)||new Set(busy).size<2))items.push({k:\"train\",l:l,d:d,len:200+Math.random()*160,col:Math.random()*3|0});\nelse if(r<.65&&!busy.includes(l))items.push({k:\"bar\",l:l,d:d});\nconst cl=(l+1+(Math.random()*2|0))%3;if(!busy.includes(cl))for(let i=0;i<4;i++)items.push({k:\"coin\",l:cl,d:d+i*45})}\nfunction quad(x0,x1,y0,y1,d0,d1,col){poly([P(x0,y0,d0),P(x1,y1,d0),P(x1,y1,d1),P(x0,y0,d1)],col)}\nfunction front(x0,x1,y0,y1,d,col,r){const a=P(x0,y1,d),b=P(x1,y0,d);rr(a[0],a[1],b[0]-a[0],b[1]-a[1],r*a[2],col)}\nfunction side(X,y0,y1,d0,d1,col){poly([P(X,y0,d0),P(X,y1,d0),P(X,y1,d1),P(X,y0,d1)],col)}\nconst PAL=[[\"#f2b632\",\"#d98a1c\",\"#ffd66b\",\"#c9461f\"],[\"#4a6fe0\",\"#2f4aa8\",\"#8fa6f0\",\"#233575\"],[\"#e8543f\",\"#b23524\",\"#ff8b6b\",\"#7fb83a\"]];\nfunction train(o){const m=(o.l-1)*W,a=m-37,b=m+37,d0=Math.max(o.d,-100),d1=Math.min(o.d+o.len,FAR),p=PAL[o.col];\nif(d1<=d0)return;\nif(o.l!=1){const X=o.l==0?b:a;side(X,0,110,d0,d1,p[1]);side(X,18,34,d0,d1,p[3]);\nfor(let d=o.d+20;d+35<d1;d+=55)if(d>d0)side(X,52,90,d,d+35,\"#bfe6ff\")}\npoly([P(a,110,d0),P(a+12,124,d0),P(a+12,124,d1),P(a,110,d1)],\"#5f6478\");quad(a+12,b-12,124,124,d0,d1,\"#8a90a6\");poly([P(b,110,d0),P(b-12,124,d0),P(b-12,124,d1),P(b,110,d1)],\"#5f6478\");\nif(o.d>-100){front(a,b,8,122,d0,p[0],14);front(a+9,b-9,58,104,d0,\"#1f3354\",8);front(a+13,b-40,80,100,d0,\"#9fd8ff\",4);front(a,b,30,42,d0,p[3],0);front(a+8,a+20,14,26,d0,\"#fff6c2\",6);front(b-20,b-8,14,26,d0,\"#fff6c2\",6);front(a+4,b-4,0,10,d0,\"#2b2f3d\",2)}}\nfunction barrier(o){const m=(o.l-1)*W;front(m-32,m-24,0,45,o.d,\"#555e70\",1);front(m+24,m+32,0,45,o.d,\"#555e70\",1);front(m-36,m+36,26,48,o.d,\"#fff\",4);for(let i=0;i<4;i++)front(m-34+i*19,m-24+i*19,26,48,o.d,\"#e8333f\",1)}\nfunction star(X,Y,r,sx){x.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,k=i%2?r*.45:r;x.lineTo(X+Math.cos(a)*k*sx,Y+Math.sin(a)*k)}x.closePath();x.fill()}\nfunction coin(o){const p=P((o.l-1)*W,32,o.d),r=17*p[2],sx=.35+.65*Math.abs(Math.cos(t*.08+o.d*.01));\nfor(const k of [[1,\"#c97a00\"],[.82,\"#ffd21f\"]]){x.fillStyle=k[1];x.beginPath();x.ellipse(p[0],p[1],r*sx*k[0],r*k[0],0,0,7);x.fill()}x.fillStyle=\"#fff09a\";star(p[0],p[1],r*.55,sx)}\nfunction palm(X,d){const a=P(X,0,d),b=P(X,190,d),s=a[2];x.strokeStyle=\"#8a5a2b\";x.lineWidth=11*s;x.beginPath();x.moveTo(a[0],a[1]);x.quadraticCurveTo(a[0]+10*s,(a[1]+b[1])/2,b[0],b[1]);x.stroke();\nx.strokeStyle=\"#2fae55\";x.lineWidth=10*s;x.lineCap=\"round\";for(const v of [[-55,18],[-40,-25],[0,-40],[42,-24],[55,20]]){x.beginPath();x.moveTo(b[0],b[1]);x.quadraticCurveTo(b[0]+v[0]*s*.6,b[1]+(v[1]-22)*s,b[0]+v[0]*s,b[1]+v[1]*s);x.stroke()}x.lineCap=\"butt\"}\nconst WALL=[[\"#e98b5a\",\"#c96d42\"],[\"#f3b95f\",\"#d69a43\"],[\"#b98ad6\",\"#9a6cbb\"],[\"#63c5c0\",\"#46a39f\"],[\"#ef7f92\",\"#cc5f74\"]];\nfunction city(){const n=Math.floor(scroll/160),off=scroll%160;for(let i=9;i>=0;i--){const d=i*160-off,k=i+n;\nfor(const s of [-1,1]){const j=(k*3+(s>0?2:0))%5,h=170+(k*53+(s>0?40:0))%110,X=s*175,d1=d+150;\nside(X,0,h,Math.max(d,-100),Math.max(d1,-100),WALL[j][0]);front(Math.min(X,X+s*120),Math.max(X,X+s*120),0,h,Math.max(d,-100),WALL[j][1],0);\nfor(let y=55;y<h-35;y+=55)for(let q=20;q<130;q+=55)if(d+q>-90)side(X,y,y+32,d+q,d+q+32,\"#5fb4ee\");\nif(d>-60)side(X,28,44,Math.max(d+10,-90),d+140,\"#fff3d0\");\nif(k%2==(s>0?0:1)&&d>-60)palm(s*148,d+60)}}}\nfunction track(){quad(-175,175,0,0,-110,FAR,\"#d9a562\");\nfor(let l=-1;l<=1;l++){const m=l*W;quad(m-38,m+38,0,0,-110,FAR,\"#b98350\");\nfor(let d=40-(scroll%40)-80;d<900;d+=40)quad(m-34,m+34,0,0,d,d+13,\"#7a4e2e\");\nfor(const r of [-22,22]){quad(m+r-4,m+r+4,2,2,-110,FAR,\"#59606e\");quad(m+r-1,m+r+2,4,4,-110,FAR,\"#d5dbe6\")}}}\nfunction arches(){const off=scroll%420;x.strokeStyle=\"#33508f\";for(let i=3;i>=0;i--){const d=i*420-off+200;if(d<-40)continue;const a=P(-150,0,d),b=P(-150,260,d),e=P(150,260,d),f=P(150,0,d);x.lineWidth=8*a[2];x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(b[0],b[1]);x.lineTo(e[0],e[1]);x.lineTo(f[0],f[1]);x.stroke()}\nx.strokeStyle=\"rgba(30,40,70,.6)\";x.lineWidth=1.5;for(const X of [-88,0,88]){const a=P(X,250,-60),b=P(X,250,FAR);x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(b[0],b[1]);x.stroke()}}\nfunction hero(){const m=(px-1)*W,g=P(m,0,0),p=P(m,jy,0),X=p[0],Y=p[1],f=jy>0?.6:Math.sin(t*.35);\nx.fillStyle=\"rgba(0,0,0,.3)\";x.beginPath();x.ellipse(g[0],g[1],24,7,0,0,7);x.fill();\nfor(const s of [-1,1]){const l=f*s*9;rr(X+s*9-7,Y-30,14,24-l,6,\"#2d4a8a\");rr(X+s*9-9,Y-10-l,18,11,5,\"#fff\");rr(X+s*9-9,Y-3-l,18,5,2,\"#e8333f\");\nx.strokeStyle=\"#ff7a2f\";x.lineWidth=10;x.lineCap=\"round\";x.beginPath();x.moveTo(X+s*17,Y-56);x.lineTo(X+s*30,Y-40+l*s*s);x.stroke();x.lineCap=\"butt\";disc(X+s*30,Y-40+l,6,\"#ffcf9f\")}\nrr(X-21,Y-66,42,40,14,\"#ff7a2f\");rr(X-14,Y-59,28,29,9,\"#21b6a8\");rr(X-9,Y-47,18,11,4,\"#ffd93b\");\ndisc(X,Y-82,19,\"#ffcf9f\");disc(X,Y-85,19,\"#4b2a8c\");rr(X-23,Y-80,9,20,5,\"#4b2a8c\");rr(X+14,Y-80,9,20,5,\"#4b2a8c\");\nx.fillStyle=\"#ffd93b\";x.beginPath();x.arc(X,Y-91,18,Math.PI,0);x.fill();rr(X-19,Y-93,38,6,3,\"#f0a500\")}\nfunction hud(){rr(200,10,90,28,8,\"rgba(20,30,55,.75)\");rr(200,42,90,28,8,\"rgba(20,30,55,.75)\");x.textAlign=\"right\";x.font=\"bold 18px sans-serif\";x.fillStyle=\"#fff\";x.fillText(String(dist|0).padStart(6,\"0\"),282,31);x.fillStyle=\"#ffd21f\";x.fillText(coins+\"  ★\",282,63);x.textAlign=\"left\"}\nfunction update(k){t+=k;speed=Math.min(14,speed+.0025*k);const v=speed*k;scroll+=v;dist+=v/20;next+=v;\npx+=(lane-px)*Math.min(1,.3*k);if(jy>0||vy>0){jy+=vy*k;vy-=.8*k;if(jy<=0){jy=0;vy=0}}\nfor(const o of items){o.d-=v;if(Math.abs(px-o.l)<.5){\nif(o.k==\"coin\"){if(Math.abs(o.d)<22&&jy<60){o.gone=true;coins++}}else if(o.k==\"bar\"){if(Math.abs(o.d)<10&&jy<40)dead=true}else if(o.d<12&&o.d+o.len>-12)dead=true}}\nitems=items.filter(o=>!o.gone&&o.d+(o.len||0)>-120);if(next>260){next-=260;spawn(FAR-100)}}\nfunction draw(){const g=x.createLinearGradient(0,0,0,170);g.addColorStop(0,\"#3fb4ff\");g.addColorStop(1,\"#cdefff\");x.fillStyle=g;x.fillRect(0,0,300,460);\ntrack();city();\nconst far=items.slice().sort((a,b)=>b.d-a.d),one=o=>o.k==\"train\"?train(o):o.k==\"bar\"?barrier(o):coin(o);\nfar.filter(o=>o.d>-12).forEach(one);hero();far.filter(o=>o.d<=-12&&o.d>-100).forEach(one);arches();hud();\nif(dead){rr(35,170,230,110,18,\"rgba(255,255,255,.96)\");x.textAlign=\"center\";x.fillStyle=\"#e8333f\";x.font=\"bold 28px sans-serif\";x.fillText(\"PERDU !\",150,210);x.fillStyle=\"#1d2b44\";x.font=\"15px sans-serif\";x.fillText(coins+\" pièces  •  \"+(dist|0)+\" m\",150,238);x.fillText(\"Touche pour rejouer\",150,262);x.textAlign=\"left\"}}\nc.onpointerdown=function(e){e.preventDefault();if(dead)return reset();const r=c.getBoundingClientRect(),p=(e.clientX-r.left)/r.width;\nif(p<.34)lane=Math.max(0,lane-1);else if(p>.66)lane=Math.min(2,lane+1);else if(jy==0)vy=13};\nreset();\nfunction loop(now){const k=last?Math.min(3,(now-last)/16.67):1;last=now;if(!dead)update(k);draw();s.textContent=\"\";requestAnimationFrame(loop)}\nrequestAnimationFrame(loop);\n"
	},
	'3d': {
		name: 'Test 3D',
		body: "<canvas id=\"c\" width=\"300\" height=\"400\" style=\"width:100%;max-width:360px;border-radius:18px\"></canvas>",
		js: "const c=document.getElementById(\"c\"),gl=c.getContext(\"webgl\");\nif(!gl){s.textContent=\"❌ WebGL non supporté ici\";c.style.display=\"none\"}else{\nfunction sh(type,src){const o=gl.createShader(type);gl.shaderSource(o,src);gl.compileShader(o);return o}\nconst pr=gl.createProgram();\ngl.attachShader(pr,sh(gl.VERTEX_SHADER,\"attribute vec3 p,n;uniform vec3 pos,size;uniform float a;varying float l;void main(){float k=cos(a),q=sin(a);vec3 v=p*size+pos;v=vec3(k*v.x+q*v.z,v.y,k*v.z-q*v.x);vec3 m=vec3(k*n.x+q*n.z,n.y,k*n.z-q*n.x);l=.45+.55*max(dot(m,normalize(vec3(.4,.8,.6))),0.);float t=.25;v=vec3(v.x,v.y*cos(t)-v.z*sin(t),v.y*sin(t)+v.z*cos(t));v.z-=8.;gl_Position=vec4(v.x*2.6,v.y*2.6*.75,-1.02*v.z-.2,-v.z);}\"));\ngl.attachShader(pr,sh(gl.FRAGMENT_SHADER,\"precision mediump float;uniform vec3 col;varying float l;void main(){gl_FragColor=vec4(col*l,1.);}\"));\ngl.linkProgram(pr);gl.useProgram(pr);\nconst F=[[0,0,1],[0,0,-1],[1,0,0],[-1,0,0],[0,1,0],[0,-1,0]],V=[];\nfor(const n of F){const u=n[0]?[0,1,0]:[1,0,0],w=[n[1]*u[2]-n[2]*u[1],n[2]*u[0]-n[0]*u[2],n[0]*u[1]-n[1]*u[0]];\nfor(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){for(let d=0;d<3;d++)V.push((n[d]+u[d]*i+w[d]*j)/2);V.push(n[0],n[1],n[2])}}\ngl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(V),gl.STATIC_DRAW);\n[\"p\",\"n\"].forEach((name,i)=>{const a=gl.getAttribLocation(pr,name);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,24,i*12)});\nconst U=n=>gl.getUniformLocation(pr,n),up=U(\"pos\"),us=U(\"size\"),uc=U(\"col\"),ua=U(\"a\");\nfunction cube(x,y,z,w,h,d,col){gl.uniform3f(up,x,y,z);gl.uniform3f(us,w,h,d);gl.uniform3fv(uc,col);gl.drawArrays(gl.TRIANGLES,0,36)}\ngl.enable(gl.DEPTH_TEST);gl.clearColor(.5,.82,1,1);\nlet a=0,jump=0,v=0,frames=0,t0=performance.now();\nc.onpointerdown=e=>{e.preventDefault();if(jump==0)v=.16};\nconst O=[1,.48,.18],B=[.18,.3,.55],S=[1,.8,.62],H=[.3,.17,.55],Y=[1,.83,.23];\n(function loop(now){a+=.02;jump+=v;v-=.008;if(jump<=0){jump=0;v=0}\ngl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform1f(ua,a);\ncube(0,-1.75,0,4,.3,4,[.72,.51,.31]);\nfor(const s of [-1,1]){cube(s*.28,-1.1+jump,0,.36,.9,.4,B);cube(s*.28,-1.52+jump,.08,.4,.18,.55,[1,1,1]);cube(s*.68,-.25+jump,0,.28,.85,.32,O);cube(s*.68,-.76+jump,0,.24,.2,.28,S)}\ncube(0,-.15+jump,0,1.02,1.05,.6,O);cube(0,-.2+jump,-.42,.66,.72,.26,[.13,.71,.66]);\ncube(0,.78+jump,0,.74,.74,.7,S);cube(0,1.16+jump,0,.82,.24,.78,Y);cube(0,1.06+jump,.48,.7,.08,.34,Y);cube(0,.86+jump,-.38,.8,.5,.14,H);\nfor(const s of [-1,1])cube(s*.18,.82+jump,.36,.1,.13,.04,[.1,.1,.2]);\ncube(1.5,.2+Math.sin(a*3)*.15,0,.45,.45,.12,Y);\nframes++;if(now-t0>1000){s.textContent=\"✅ WebGL OK • \"+frames+\" images/s • touche pour sauter\";frames=0;t0=now}\nrequestAnimationFrame(loop)})(t0)}\n"
	},
	morpion: {
		name: 'Morpion',
		body: '<div id="g" style="display:grid;grid-template-columns:repeat(3,80px);gap:6px;justify-content:center;margin-top:10px"></div>',
		js: 'const g=document.getElementById("g"),W=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];let t,over;' +
			'const win=p=>W.some(l=>l.every(i=>t[i]==p));' +
			'function draw(m){g.innerHTML="";t.forEach((v,i)=>{const e=document.createElement("button");e.textContent=v;' +
			'e.style.cssText="height:80px;font-size:36px;background:#333;color:#fff;border:0;border-radius:10px";e.onclick=()=>play(i);g.appendChild(e)});s.textContent=m}' +
			'function reset(){t=Array(9).fill("");over=false;draw("À toi (X)")}' +
			'function pick(){const free=t.map((v,i)=>v?-1:i).filter(i=>i>=0);for(const p of ["O","X"])for(const i of free){t[i]=p;const w=win(p);t[i]="";if(w)return i}' +
			'return free.includes(4)?4:free[Math.random()*free.length|0]}' +
			'function play(i){if(over)return reset();if(t[i])return;t[i]="X";if(win("X")){over=true;return draw("Gagné !")}' +
			'if(t.every(v=>v)){over=true;return draw("Égalité")}t[pick()]="O";if(win("O")){over=true;return draw("Perdu !")}' +
			'over=t.every(v=>v);draw(over?"Égalité":"À toi (X)")}reset()'
	}
}

// WAProto ne connaît pas le champ botRenderingConfigMetadata (n° 36) : on l'écrit nous-mêmes
const RENDER_ID = 'b95615ba78ad09529ba5e8540450c3d35292592ccff1aaf72016b43cac22838b'
const BotMetadata = proto.BotMetadata as any
const encodeBotMetadata = BotMetadata.encode
BotMetadata.encode = (m: any, writer?: any, ...rest: any[]) => {
	const w = encodeBotMetadata.call(BotMetadata, m, writer, ...rest)
	if (m.akaneRender) w.uint32(290).fork().uint32(10).string(RENDER_ID).uint32(17).double(2).ldelim()
	return w
}

const withMetadata = (message: proto.Message) => {
	const botMetadata: any = proto.BotMetadata.fromObject({ pluginMetadata: {} })
	botMetadata.akaneRender = true
	message.messageContextInfo = { botMetadata }
	return message
}

export const buildMiniApp = (game: Game, title?: string) => {
	const g = GAMES[game]
	if (!g) throw new Error('Jeu inconnu. Choisis : ' + Object.keys(GAMES).join(', '))
	const safeTitle = (title || g.name).replace(/[<>&"]/g, '')
	const sections = [{
		__typename: 'GenAIUnifiedResponseSection',
		view_model: {
			__typename: 'GenAISingleLayoutViewModel',
			primitive: { __typename: 'FOAHtmlPrimitiveDemoDONOTUSE', trusted_sources: [], payload: page(safeTitle, g.body, g.js) }
		}
	}]
	return withMetadata(proto.Message.fromObject({
		botForwardedMessage: {
			message: {
				richResponseMessage: {
					messageType: 1,
					submessages: [],
					unifiedResponse: { data: Buffer.from(JSON.stringify({ response_id: randomUUID(), sections })) },
					contextInfo: { isForwarded: true, forwardingScore: 1, forwardOrigin: 4 }
				}
			}
		}
	}))
}

export const makeSendMiniApp = (sock: any) => async (jid: string, { game = 'dino' as Game, title }: { game?: Game; title?: string } = {}) => {
	const msg = generateWAMessageFromContent(jid, buildMiniApp(game, title), { userJid: sock.user!.id })
	await sock.relayMessage(jid, msg.message!, { messageId: msg.key.id! })
	// WhatsApp n'affiche le contenu qu'après une modification du message
	const edit = withMetadata(proto.Message.create({
		botForwardedMessage: {
			message: {
				protocolMessage: {
					key: { remoteJid: jid, fromMe: true, id: msg.key.id },
					type: proto.Message.ProtocolMessage.Type.MESSAGE_EDIT,
					editedMessage: msg.message
				}
			}
		}
	}))
	await sock.relayMessage(jid, edit, { messageId: generateMessageIDV2(sock.user!.id) })
	return msg
}
