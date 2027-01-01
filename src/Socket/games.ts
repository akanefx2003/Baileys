// Mini-jeux affichés dans le message.
// Format de message HTML repéré grâce à @gitplog/GO (Gitplog). Expérimental : dépend de WhatsApp.
import { randomUUID } from 'crypto'
import { proto } from '../../WAProto/index.js'
import { generateMessageIDV2 } from '../Utils/generics.js'
import { generateWAMessageFromContent } from '../Utils/messages.js'

export type Game = 'dino' | 'snake' | 'morpion' | 'run' | '3d' | 'mots'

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
		body: "<canvas id=\"c\" width=\"300\" height=\"470\" style=\"width:100%;max-width:360px;border-radius:18px\"></canvas><div style=\"font-size:12px;margin-top:4px\">Gauche / droite : changer de voie • Milieu : sauter</div>",
		js: "const c=document.getElementById(\"c\"),gl=c.getContext(\"webgl\",{antialias:true});\ndocument.body.style.background=\"linear-gradient(#5ec8ff,#ffe6b0)\";\nif(!gl){s.textContent=\"❌ WebGL non supporté ici\"}else{\nconst D=Math.min(2,window.devicePixelRatio||1);c.width=300*D;c.height=470*D;\nfunction sh(t,src){const o=gl.createShader(t);gl.shaderSource(o,src);gl.compileShader(o);return o}\nconst pr=gl.createProgram();\ngl.attachShader(pr,sh(gl.VERTEX_SHADER,\"attribute vec3 p,n;uniform vec3 pos,size,cam;uniform vec2 rot;varying vec3 N,W;void main(){float a=cos(rot.x),b=sin(rot.x),e=cos(rot.y),f=sin(rot.y);mat3 X=mat3(1.,0.,0.,0.,a,b,0.,-b,a),Y=mat3(e,0.,-f,0.,1.,0.,f,0.,e);vec3 w=Y*(X*(p*size))+pos;N=Y*(X*normalize(n/size));W=w-cam;float t=.27;vec3 v=vec3(W.x,W.y*cos(t)-W.z*sin(t),W.y*sin(t)+W.z*cos(t));gl_Position=vec4(v.x*2.5,v.y*2.5*.638+v.z*-.12,-1.004*v.z-.4,-v.z);}\"));\ngl.attachShader(pr,sh(gl.FRAGMENT_SHADER,\"precision mediump float;uniform vec3 col;uniform float glow;varying vec3 N,W;void main(){vec3 n=normalize(N),L=normalize(vec3(.45,.8,.4)),V=normalize(-W);float d=max(dot(n,L),0.);vec3 k=col*(mix(vec3(.46,.48,.62),vec3(.62,.56,.5),n.y*.5+.5)+vec3(.58,.52,.42)*d);k+=pow(max(dot(n,normalize(L+V)),0.),32.)*.28;k+=pow(1.-max(dot(n,V),0.),3.)*.16;k=mix(k,col,glow);float f=clamp((length(W)-24.)/48.,0.,1.);gl_FragColor=vec4(mix(k,vec3(.74,.9,1.),f),1.);}\"));\ngl.linkProgram(pr);gl.useProgram(pr);\nfunction mesh(v){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW);return{b:b,n:v.length/6}}\nfunction box(){const v=[];for(const n of [[0,0,1],[0,0,-1],[1,0,0],[-1,0,0],[0,1,0],[0,-1,0]]){const u=n[0]?[0,1,0]:[1,0,0],q=[n[1]*u[2]-n[2]*u[1],n[2]*u[0]-n[0]*u[2],n[0]*u[1]-n[1]*u[0]];for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]])v.push((n[0]+u[0]*i+q[0]*j)/2,(n[1]+u[1]*i+q[1]*j)/2,(n[2]+u[2]*i+q[2]*j)/2,n[0],n[1],n[2])}return mesh(v)}\nfunction ball(){const v=[],P=(i,j)=>{const a=i/16*6.2832,b=j/10*3.1416,x=Math.sin(b)*Math.cos(a),y=Math.cos(b),z=Math.sin(b)*Math.sin(a);v.push(x/2,y/2,z/2,x,y,z)};for(let i=0;i<16;i++)for(let j=0;j<10;j++){P(i,j);P(i+1,j);P(i+1,j+1);P(i,j);P(i+1,j+1);P(i,j+1)}return mesh(v)}\nfunction tube(){const v=[];for(let i=0;i<18;i++){const a=i/18*6.2832,b=(i+1)/18*6.2832,A=[Math.cos(a),Math.sin(a)],B=[Math.cos(b),Math.sin(b)];for(const [q,y] of [[A,-1],[B,-1],[B,1],[A,-1],[B,1],[A,1]])v.push(q[0]/2,y/2,q[1]/2,q[0],0,q[1]);for(const y of [-1,1])for(const q of [[0,0],A,B])v.push(q[0]/2,y/2,q[1]/2,0,y,0)}return mesh(v)}\nconst BOX=box(),BALL=ball(),TUBE=tube(),an=[\"p\",\"n\"].map(k=>gl.getAttribLocation(pr,k));an.forEach(a=>gl.enableVertexAttribArray(a));\nconst U=k=>gl.getUniformLocation(pr,k),uP=U(\"pos\"),uS=U(\"size\"),uC=U(\"col\"),uR=U(\"rot\"),uG=U(\"glow\"),uM=U(\"cam\");\nlet cur=null;const cache={};\nfunction col(h){return cache[h]||(cache[h]=[1,3,5].map(i=>parseInt(h.substr(i,2),16)/255))}\nfunction put(m,x,y,z,w,hh,d,k,rx,ry,g){if(cur!==m){cur=m;gl.bindBuffer(gl.ARRAY_BUFFER,m.b);gl.vertexAttribPointer(an[0],3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(an[1],3,gl.FLOAT,false,24,12)}gl.uniform3f(uP,x,y,z);gl.uniform3f(uS,w,hh,d);gl.uniform3fv(uC,col(k));gl.uniform2f(uR,rx||0,ry||0);gl.uniform1f(uG,g||0);gl.drawArrays(gl.TRIANGLES,0,m.n)}\nconst B=(x,y,z,w,h,d,k,rx,ry,g)=>put(BOX,x,y,z,w,h,d,k,rx,ry,g),E=(x,y,z,w,h,d,k,rx,ry,g)=>put(BALL,x,y,z,w,h,d,k,rx,ry,g),T=(x,y,z,w,h,d,k,rx,ry)=>put(TUBE,x,y,z,w,h,d,k,rx,ry);\nlet lane,px,jy,vy,items,coins,dist,speed,dead,scroll,next,t,last=0;\nfunction reset(){lane=1;px=0;jy=0;vy=0;items=[];coins=0;dist=0;speed=.17;dead=false;scroll=0;next=0;t=0;for(let d=18;d<70;d+=11)spawn(d);msg.style.display=\"none\"}\nfunction spawn(d){const l=Math.random()*3|0,r=Math.random(),busy=items.filter(o=>o.k==\"train\"&&o.d+o.len>d-8).map(o=>o.l);\nif(r<.42&&(busy.includes(l)||new Set(busy).size<2))items.push({k:\"train\",l:l,d:d,len:6+Math.random()*5,c:Math.random()*3|0});else if(r<.68&&!busy.includes(l))items.push({k:\"bar\",l:l,d:d});\nconst q=(l+1+(Math.random()*2|0))%3;if(!busy.includes(q))for(let i=0;i<4;i++)items.push({k:\"coin\",l:q,d:d+i*1.7})}\nfunction limb(x,y,z,a,len,w,k){E(x,y-Math.cos(a)*len/2,z-Math.sin(a)*len/2,w,len+w*.6,w,k,a);return[y-Math.cos(a)*len,z-Math.sin(a)*len]}\nfunction hero(){const x=px,air=jy>0,f=t*.27,y=jy+(air?0:Math.abs(Math.sin(f))*.07);\nE(x,.04,0,1.1-jy*.2,.02,.8-jy*.15,\"#7a5a3a\");\nfor(const q of [-1,1]){const sw=air?(q>0?1.1:-.5):Math.sin(f)*q*.95,hip=x+q*.18;\nconst k=limb(hip,y+.98,0,sw,.45,.27,\"#2c4a8f\"),bend=sw-(air?1.3:Math.max(0,-Math.cos(f)*q)*1.4+.15),a=limb(hip,k[0],k[1],bend,.44,.22,\"#35569f\");\nE(hip,a[0]-.02,a[1]-.09,.27,.2,.46,\"#ffffff\");E(hip,a[0]-.09,a[1]-.09,.29,.09,.48,\"#ff3d5a\")}\nE(x,y+1.04,0,.58,.36,.42,\"#24375f\");E(x,y+1.38,-.02,.68,.82,.48,\"#ff7a29\");E(x,y+1.68,0,.72,.34,.46,\"#ff8f45\");\nE(x,y+1.36,.25,.46,.54,.3,\"#17b8a6\");E(x,y+1.25,.39,.3,.22,.12,\"#ffd43b\");for(const q of [-1,1])B(x+q*.2,y+1.6,.18,.07,.35,.1,\"#0f8577\");\nfor(const q of [-1,1]){const sw=air?-1.9:-Math.sin(f)*q*1.1,e=limb(x+q*.42,y+1.68,0,sw,.34,.2,\"#ff7a29\"),h=limb(x+q*.46,e[0],e[1],sw+1.1,.32,.16,\"#ffc796\");E(x+q*.46,h[0],h[1],.18,.18,.18,\"#ffc796\")}\nE(x,y+1.86,0,.2,.2,.2,\"#ffc796\");E(x,y+2.13,-.02,.6,.6,.57,\"#ffc796\");E(x,y+2.17,.05,.66,.6,.57,\"#5b2f91\");\nfor(const q of [-1,1]){E(x+q*.28,y+2.0,.12,.2,.46,.24,\"#5b2f91\",-.35);E(x+q*.31,y+2.12,-.02,.1,.17,.12,\"#ffc796\")}\nE(x,y+2.33,.01,.68,.38,.64,\"#ffd43b\");E(x,y+2.3,-.33,.44,.07,.38,\"#f0a400\");E(x,y+2.53,.01,.12,.09,.12,\"#ff3d5a\")}\nconst TR=[[\"#2f7df6\",\"#1b4fae\",\"#ffd43b\"],[\"#ee4b3a\",\"#a92c22\",\"#ffe9c2\"],[\"#21b573\",\"#137a4c\",\"#ffffff\"]];\nfunction train(o){const x=(o.l-1)*2,k=TR[o.c],z0=-o.d,zc=z0-o.len/2;\nB(x,.28,zc,1.5,.3,o.len-.3,\"#2b3040\");B(x,1.35,zc,1.72,1.9,o.len,k[0]);T(x,2.28,zc,1.72,o.len,.75,\"#aeb6c8\",1.5708);B(x,.75,zc,1.76,.22,o.len+.02,k[2]);\nE(x,1.35,z0,1.72,1.9,.5,k[0]);B(x,1.72,z0+.22,1.3,.72,.1,\"#1c2c4c\");B(x-.28,1.86,z0+.28,.5,.2,.04,\"#9fdcff\",0,0,.4);B(x,.78,z0+.25,1.3,.18,.08,k[2]);\nfor(const q of [-1,1]){E(x+q*.5,.55,z0+.23,.22,.22,.12,\"#fff6b0\",0,0,1);T(x+q*.72,.27,z0-.7,.5,.2,.5,\"#161a26\",0,0);\nfor(let i=1;i<o.len-.8;i+=1.5)B(x+q*.87,1.65,z0-i-.2,.05,.65,1,\"#bfeaff\",0,0,.35)}}\nfunction bar(o){const x=(o.l-1)*2,z=-o.d;for(const q of [-1,1]){T(x+q*.75,.5,z,.14,1,.14,\"#59627a\");E(x+q*.75,1.14,z,.22,.22,.22,\"#ffb300\",0,0,.7)}\nB(x,.78,z,1.7,.42,.14,\"#ffffff\");for(let i=-2;i<=2;i++)B(x+i*.34,.78,z+.01,.17,.43,.15,\"#ff3b4e\")}\nfunction coin(o){const x=(o.l-1)*2,a=t*.08+o.d*.5;T(x,.95,-o.d,.62,.12,.62,\"#ffb000\",1.5708,a);T(x,.95,-o.d,.44,.15,.44,\"#ffe14d\",1.5708,a);E(x,.95,-o.d,.17,.17,.2,\"#fff6b8\",0,a,.5)}\nconst WALL=[\"#ff9b6a\",\"#ffc65c\",\"#c39bff\",\"#5fd0c6\",\"#ff7f98\",\"#8fd46a\"];\nfunction palm(x,z,k){for(let i=0;i<5;i++)T(x+Math.sin(i*.35)*.25,.35+i*.65,z,.34-i*.03,.7,.34-i*.03,i%2?\"#9a6a3a\":\"#85582f\");\nfor(let i=0;i<6;i++){const a=i*1.047+k;E(x+.25+Math.sin(a)*.75,3.55,z+Math.cos(a)*.75,.34,.14,1.7,i%2?\"#2fbf5b\":\"#25a34c\",.35,a)}E(x+.25,3.5,z,.4,.4,.4,\"#7a4a25\")}\nfunction world(){B(0,-.3,-32,40,.4,84,\"#f0cf8f\");B(0,-.06,-32,6.4,.1,84,\"#a98a6d\");\nconst so=scroll%1.4;for(let i=0;i<30;i++){const z=5-i*1.4+so;for(const x of [-2,0,2])B(x,.01,z,1.5,.08,.42,\"#74492c\")}\nfor(const x of [-2,0,2])for(const q of [-.48,.48]){B(x+q,.1,-32,.12,.12,84,\"#c9d2e2\")}\nconst n=Math.floor(scroll/7),off=scroll%7;for(let i=0;i<10;i++){const z=4-i*7+off,k=i+n;for(const q of [-1,1]){const j=(k*5+(q>0?3:0))%6,h=4+(k*37+(q>0?11:0))%5,x=q*7.2;\nB(x,h/2,z,3,h,6,WALL[j]);B(x,h+.12,z,3.3,.25,6.3,\"#fff3da\");B(x-q*1.55,1.25,z,.25,.14,4.6,WALL[(j+2)%6]);\nfor(let y=2.2;y<h-.5;y+=1.5)for(const dz of [-1.8,0,1.8])B(x-q*1.52,y,z+dz,.08,.9,.8,\"#7fd0ff\",0,0,.15);B(x-q*1.52,.55,z,.08,1.1,1,\"#5a3a2a\");\nif((k+(q>0?1:0))%2==0)palm(q*4.4,z+2.5,k)}}\nconst ao=scroll%18;for(let i=0;i<4;i++){const z=-i*18+ao-6;for(const q of [-3.3,3.3])T(q,2.5,z,.18,5,.18,\"#3d5a99\");B(0,4.9,z,6.8,.18,.18,\"#3d5a99\")}\nE(11,15,-55,5,5,5,\"#ffe35a\",0,0,1);for(const [x,y,z] of [[-12,11,-48],[4,13,-58],[-3,16,-62]])for(const [a,b,r] of [[0,0,4],[2,.5,3],[-2,-.2,2.6]])E(x+a,y+b,z,r,r*.6,r*.6,\"#ffffff\",0,0,.85)}\nconst msg=document.createElement(\"div\");msg.style.cssText=\"position:fixed;left:10%;right:10%;top:40%;background:#fffffff2;color:#1d2b44;border-radius:18px;padding:16px;font:bold 17px sans-serif;display:none;pointer-events:none\";document.body.appendChild(msg);\ns.style.cssText=\"display:inline-block;background:#1e2a4bd9;color:#fff;font:bold 17px sans-serif;border-radius:20px;padding:5px 16px;margin:2px\";\nfunction update(k){t+=k;speed=Math.min(.36,speed+.00007*k);const v=speed*k;scroll+=v;dist+=v;next+=v;px+=((lane-1)*2-px)*Math.min(1,.25*k);\nif(jy>0||vy>0){jy+=vy*k;vy-=.0105*k;if(jy<=0){jy=0;vy=0}}\nfor(const o of items){o.d-=v;if(Math.abs(px-(o.l-1)*2)<1){if(o.k==\"coin\"){if(Math.abs(o.d)<.6&&jy<1.4){o.gone=true;coins++}}else if(o.k==\"bar\"){if(Math.abs(o.d)<.35&&jy<.7)dead=true}else if(o.d<.4&&o.d+o.len>-.3)dead=true}}\nitems=items.filter(o=>!o.gone&&o.d+(o.len||0)>-6);if(next>11){next-=11;spawn(68)}\nif(dead){msg.innerHTML=\"💥 PERDU !<br>🪙 \"+coins+\" • \"+(dist|0)+\" m<br><small>Touche pour rejouer</small>\";msg.style.display=\"block\"}}\ngl.enable(gl.DEPTH_TEST);gl.viewport(0,0,c.width,c.height);gl.clearColor(.45,.79,1,1);\nfunction draw(){gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform3f(uM,px*.55,4.3,6.6);world();\nfor(const o of items)if(o.d<66)(o.k==\"train\"?train:o.k==\"bar\"?bar:coin)(o);hero();s.textContent=\"🪙 \"+coins+\"    🏃 \"+(dist|0)+\" m\"}\nlet sx=0,sy=0;const left=()=>lane=Math.max(0,lane-1),right=()=>lane=Math.min(2,lane+1),jump=()=>{if(jy==0)vy=.2};\nc.onpointerdown=e=>{e.preventDefault();sx=e.clientX;sy=e.clientY;if(dead)return reset();const r=c.getBoundingClientRect(),p=(e.clientX-r.left)/r.width;if(p<.34)left();else if(p>.66)right();else jump()};\nc.onpointerup=e=>{if(sy-e.clientY>40&&Math.abs(e.clientX-sx)<40)jump()};\nreset();\nrequestAnimationFrame(function loop(now){const k=last?Math.min(3,(now-last)/16.67):1;last=now;if(!dead)update(k);draw();requestAnimationFrame(loop)})}\n"
	},
	'3d': {
		name: 'Test 3D',
		body: "<canvas id=\"c\" width=\"300\" height=\"400\" style=\"width:100%;max-width:360px;border-radius:18px\"></canvas>",
		js: "const c=document.getElementById(\"c\"),gl=c.getContext(\"webgl\");\nif(!gl){s.textContent=\"❌ WebGL non supporté ici\";c.style.display=\"none\"}else{\nfunction sh(type,src){const o=gl.createShader(type);gl.shaderSource(o,src);gl.compileShader(o);return o}\nconst pr=gl.createProgram();\ngl.attachShader(pr,sh(gl.VERTEX_SHADER,\"attribute vec3 p,n;uniform vec3 pos,size;uniform float a;varying float l;void main(){float k=cos(a),q=sin(a);vec3 v=p*size+pos;v=vec3(k*v.x+q*v.z,v.y,k*v.z-q*v.x);vec3 m=vec3(k*n.x+q*n.z,n.y,k*n.z-q*n.x);l=.45+.55*max(dot(m,normalize(vec3(.4,.8,.6))),0.);float t=.25;v=vec3(v.x,v.y*cos(t)-v.z*sin(t),v.y*sin(t)+v.z*cos(t));v.z-=8.;gl_Position=vec4(v.x*2.6,v.y*2.6*.75,-1.02*v.z-.2,-v.z);}\"));\ngl.attachShader(pr,sh(gl.FRAGMENT_SHADER,\"precision mediump float;uniform vec3 col;varying float l;void main(){gl_FragColor=vec4(col*l,1.);}\"));\ngl.linkProgram(pr);gl.useProgram(pr);\nconst F=[[0,0,1],[0,0,-1],[1,0,0],[-1,0,0],[0,1,0],[0,-1,0]],V=[];\nfor(const n of F){const u=n[0]?[0,1,0]:[1,0,0],w=[n[1]*u[2]-n[2]*u[1],n[2]*u[0]-n[0]*u[2],n[0]*u[1]-n[1]*u[0]];\nfor(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){for(let d=0;d<3;d++)V.push((n[d]+u[d]*i+w[d]*j)/2);V.push(n[0],n[1],n[2])}}\ngl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(V),gl.STATIC_DRAW);\n[\"p\",\"n\"].forEach((name,i)=>{const a=gl.getAttribLocation(pr,name);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,24,i*12)});\nconst U=n=>gl.getUniformLocation(pr,n),up=U(\"pos\"),us=U(\"size\"),uc=U(\"col\"),ua=U(\"a\");\nfunction cube(x,y,z,w,h,d,col){gl.uniform3f(up,x,y,z);gl.uniform3f(us,w,h,d);gl.uniform3fv(uc,col);gl.drawArrays(gl.TRIANGLES,0,36)}\ngl.enable(gl.DEPTH_TEST);gl.clearColor(.5,.82,1,1);\nlet a=0,jump=0,v=0,frames=0,t0=performance.now();\nc.onpointerdown=e=>{e.preventDefault();if(jump==0)v=.16};\nconst O=[1,.48,.18],B=[.18,.3,.55],S=[1,.8,.62],H=[.3,.17,.55],Y=[1,.83,.23];\n(function loop(now){a+=.02;jump+=v;v-=.008;if(jump<=0){jump=0;v=0}\ngl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform1f(ua,a);\ncube(0,-1.75,0,4,.3,4,[.72,.51,.31]);\nfor(const s of [-1,1]){cube(s*.28,-1.1+jump,0,.36,.9,.4,B);cube(s*.28,-1.52+jump,.08,.4,.18,.55,[1,1,1]);cube(s*.68,-.25+jump,0,.28,.85,.32,O);cube(s*.68,-.76+jump,0,.24,.2,.28,S)}\ncube(0,-.15+jump,0,1.02,1.05,.6,O);cube(0,-.2+jump,-.42,.66,.72,.26,[.13,.71,.66]);\ncube(0,.78+jump,0,.74,.74,.7,S);cube(0,1.16+jump,0,.82,.24,.78,Y);cube(0,1.06+jump,.48,.7,.08,.34,Y);cube(0,.86+jump,-.38,.8,.5,.14,H);\nfor(const s of [-1,1])cube(s*.18,.82+jump,.36,.1,.13,.04,[.1,.1,.2]);\ncube(1.5,.2+Math.sin(a*3)*.15,0,.45,.45,.12,Y);\nframes++;if(now-t0>1000){s.textContent=\"✅ WebGL OK • \"+frames+\" images/s • touche pour sauter\";frames=0;t0=now}\nrequestAnimationFrame(loop)})(t0)}\n"
	},
	mots: {
		name: 'Mots',
		body: "<canvas id=\"c\" width=\"300\" height=\"470\" style=\"width:100%;max-width:360px;border-radius:18px\"></canvas>",
		js: "const c=document.getElementById(\"c\"),x=c.getContext(\"2d\"),D=Math.min(2,window.devicePixelRatio||1);\nc.width=300*D;c.height=470*D;x.scale(D,D);c.style.touchAction=\"none\";\ndocument.body.style.background=\"#3a1a0c\";document.body.style.color=\"#ffe27a\";s.style.cssText=\"font-weight:bold;margin:4px\";\nconst LV=[[\"MOTS\",\"MOT SOT MOTS\"],[\"AMIS\",\"AMI MIS AMIS MAIS\"],[\"LUNE\",\"UNE NUE LUNE\"],[\"ROSE\",\"OSE ROSE OSER\"],[\"PAIN\",\"PIN PAN PAIN\"],[\"RAME\",\"MER AMER RAME MARE ARME\"],[\"CHIEN\",\"CHIEN NICHE CHINE\"],[\"PORTE\",\"TROP POTE PORT PORTE\"],[\"TABLE\",\"BAL BLE BETA TABLE\"],[\"SOLEIL\",\"SOL ILE LOI SOLE SOLEIL\"]];\nlet lv=0,coins=50,words,got,letters,sel=[],px=0,py=0,down=false,moved=false,flash=\"\",ft=0,hints={},win=false;\nfunction shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a}\nfunction load(){words=LV[lv][1].split(\" \");got=new Set();hints={};sel=[];win=false;letters=shuffle(LV[lv][0].split(\"\"));s.textContent=\"Niveau \"+(lv+1)+\"/\"+LV.length+\" — glisse pour former des mots\"}\nconst pos=i=>{const a=i/letters.length*6.2832-1.5708;return[150+Math.cos(a)*82,368+Math.sin(a)*72]};\nfunction rr(X,Y,w,h,r,f){x.fillStyle=f;x.beginPath();x.moveTo(X+r,Y);x.arcTo(X+w,Y,X+w,Y+h,r);x.arcTo(X+w,Y+h,X,Y+h,r);x.arcTo(X,Y+h,X,Y,r);x.arcTo(X,Y,X+w,Y,r);x.fill()}\nfunction grad(y0,y1,a,b){const g=x.createLinearGradient(0,y0,0,y1);g.addColorStop(0,a);g.addColorStop(1,b);return g}\nfunction tile(cx,cy,z,ch,on){rr(cx-z/2,cy-z/2+z*.08,z,z,z*.18,\"#8a4d14\");rr(cx-z/2,cy-z/2,z,z,z*.18,grad(cy-z/2,cy+z/2,on?\"#fff3a8\":\"#ffe2a0\",on?\"#ffb52e\":\"#e3a34d\"));\nif(ch){x.fillStyle=\"#2a1606\";x.font=\"bold \"+(z*.66)+\"px Arial\";x.textAlign=\"center\";x.textBaseline=\"middle\";x.fillText(ch,cx,cy+z*.04)}}\nfunction text(t,X,Y,f,col){x.font=f;x.fillStyle=col;x.textAlign=\"center\";x.textBaseline=\"middle\";x.fillText(t,X,Y)}\nfunction draw(){x.fillStyle=grad(0,470,\"#e9b25c\",\"#c9822f\");x.fillRect(0,0,300,470);\nx.fillStyle=grad(250,470,\"#c22a18\",\"#6e0d08\");x.beginPath();x.moveTo(0,262);x.quadraticCurveTo(150,228,300,262);x.lineTo(300,470);x.lineTo(0,470);x.fill();\nrr(10,10,280,208,14,\"#a8641f\");rr(14,14,272,200,12,grad(14,214,\"#ffe0a0\",\"#eab45f\"));\nconst n=words.length,row=Math.min(40,188/n);\nwords.forEach((wd,i)=>{const z=Math.min(row-5,34),y=114-(n-1)*row/2+i*row;for(let k=0;k<wd.length;k++){const X=150+(k-(wd.length-1)/2)*(z+5);\nif(got.has(wd))tile(X,y,z,wd[k]);else if(k<(hints[wd]||0))tile(X,y,z,wd[k],true);else rr(X-z/2,y-z/2,z,z,z*.18,\"rgba(120,65,15,.35)\")}});\nconst cur=sel.map(i=>letters[i]).join(\"\")||flash;if(cur){const w=cur.length*24+26;rr(150-w/2,229,w,34,10,ft>0&&!sel.length?\"#e8333f\":\"#1f8f2e\");text(cur,150,247,\"bold 22px Arial\",\"#fff\")}\nx.beginPath();x.arc(150,368,100,0,7);x.fillStyle=\"rgba(0,0,0,.18)\";x.fill();\nif(sel.length){x.strokeStyle=\"rgba(255,255,255,.92)\";x.lineWidth=9;x.lineCap=x.lineJoin=\"round\";x.beginPath();sel.forEach((i,k)=>{const p=pos(i);k?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1])});if(down)x.lineTo(px,py);x.stroke()}\nletters.forEach((ch,i)=>{const p=pos(i);tile(p[0],p[1],48,ch,sel.includes(i))});\nfor(const [X,t] of [[30,\"💡\"],[270,\"🔄\"]]){x.beginPath();x.arc(X,440,21,0,7);x.fillStyle=\"#d9772a\";x.fill();x.lineWidth=3;x.strokeStyle=\"#ffd27a\";x.stroke();text(t,X,441,\"20px Arial\",\"#fff\")}\nrr(232,226,60,24,12,\"rgba(0,0,0,.35)\");text(\"🪙 \"+coins,262,239,\"bold 13px Arial\",\"#ffe27a\");\nif(win){rr(30,150,240,130,18,\"#fff7e0\");text(lv+1<LV.length?\"BRAVO ! 🎉\":\"TU AS TOUT FINI ! 🏆\",150,190,\"bold 21px Arial\",\"#b23524\");text(\"+20 pièces\",150,220,\"15px Arial\",\"#5a3a1a\");text(\"Touche pour continuer\",150,252,\"bold 14px Arial\",\"#1f8f2e\")}}\nfunction submit(){const wd=sel.map(i=>letters[i]).join(\"\");sel=[];if(words.includes(wd)&&!got.has(wd)){got.add(wd);coins+=5;if(got.size==words.length){win=true;coins+=20}}else if(wd.length>1){flash=wd;ft=40}}\nfunction hint(){const wd=words.find(w=>!got.has(w)&&(hints[w]||0)<w.length-1);if(wd&&coins>=10){coins-=10;hints[wd]=(hints[wd]||0)+1}}\nfunction at(e){const r=c.getBoundingClientRect();return[(e.clientX-r.left)*300/r.width,(e.clientY-r.top)*470/r.height]}\nconst hit=(X,Y)=>letters.findIndex((_,i)=>{const p=pos(i);return Math.hypot(X-p[0],Y-p[1])<29});\nc.onpointerdown=e=>{e.preventDefault();const [X,Y]=at(e);\nif(win){lv=(lv+1)%LV.length;return load()}\nif(Math.hypot(X-30,Y-440)<26)return hint();\nif(Math.hypot(X-270,Y-440)<26){sel=[];shuffle(letters);return}\nif(sel.length&&Y>225&&Y<266)return submit();\nconst i=hit(X,Y);if(i<0){sel=[];return}down=true;moved=false;px=X;py=Y;flash=\"\";try{c.setPointerCapture(e.pointerId)}catch(_){}\nif(!sel.includes(i))sel.push(i);else if(sel[sel.length-1]==i)sel.pop()};\nc.onpointermove=e=>{if(!down)return;e.preventDefault();[px,py]=at(e);const i=hit(px,py);if(i<0)return;\nif(sel.length>1&&sel[sel.length-2]==i){sel.pop();moved=true}else if(!sel.includes(i)){sel.push(i);moved=true}};\nc.onpointerup=c.onpointercancel=()=>{if(!down)return;down=false;if(moved)submit()};\ndocument.addEventListener(\"touchmove\",e=>e.preventDefault(),{passive:false});\nload();(function loop(){if(ft>0&&--ft==0)flash=\"\";draw();requestAnimationFrame(loop)})();\n"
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
