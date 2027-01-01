// Mini-jeux affichés dans le message.
// Format de message HTML repéré grâce à @gitplog/GO (Gitplog). Expérimental : dépend de WhatsApp.
import { randomUUID } from 'crypto'
import { proto } from '../../WAProto/index.js'
import { generateMessageIDV2 } from '../Utils/generics.js'
import { generateWAMessageFromContent } from '../Utils/messages.js'

export type Game = 'dino' | 'snake' | 'morpion' | 'run'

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
		body: "<canvas id=\"c\" width=\"300\" height=\"400\" style=\"width:100%;max-width:360px;border-radius:18px;margin-top:8px;box-shadow:0 6px 20px rgba(0,0,0,.25)\"></canvas><div style=\"font-size:13px;margin-top:6px\">Touche à gauche / à droite pour changer de voie, au milieu pour sauter</div>",
		js: "\nconst c=document.getElementById(\"c\"),x=c.getContext(\"2d\");\ndocument.body.style.background=\"linear-gradient(#bfe9ff,#fff3d6)\";document.body.style.color=\"#24324a\";\nlet lane,px,jy,vy,items,coins,dist,speed,dead,t,spawn;\nfunction reset(){lane=1;px=1;jy=0;vy=0;items=[];coins=0;dist=0;speed=.008;dead=false;t=0;spawn=0}reset();\nc.onpointerdown=function(e){e.preventDefault();if(dead)return reset();const r=c.getBoundingClientRect(),p=(e.clientX-r.left)/r.width;\nif(p<.34)lane=Math.max(0,lane-1);else if(p>.66)lane=Math.min(2,lane+1);else if(jy==0)vy=11};\nfunction P(l,z){const k=z*z;return{x:150+(l-1)*(16+k*80),y:110+k*250,s:.2+k*.8}}\nfunction box(X,Y,w,h,r,col){x.fillStyle=col;x.beginPath();x.moveTo(X+r,Y);x.arcTo(X+w,Y,X+w,Y+h,r);x.arcTo(X+w,Y+h,X,Y+h,r);x.arcTo(X,Y+h,X,Y,r);x.arcTo(X,Y,X+w,Y,r);x.fill()}\nfunction disc(X,Y,r,col){x.fillStyle=col;x.beginPath();x.arc(X,Y,r,0,7);x.fill()}\nfunction scene(){\nlet g=x.createLinearGradient(0,0,0,130);g.addColorStop(0,\"#58c4ff\");g.addColorStop(1,\"#d9f4ff\");x.fillStyle=g;x.fillRect(0,0,300,130);\ndisc(245,38,22,\"#ffd93b\");for(let i=0;i<3;i++){const X=(i*130+t*.3)%380-40;disc(X,45+i*14,13,\"#fff\");disc(X+15,40+i*14,17,\"#fff\");disc(X+32,46+i*14,12,\"#fff\")}\nconst H=[\"#ff8fa3\",\"#ffc857\",\"#8ee3a1\",\"#b7a6ff\"];for(let i=0;i<10;i++)box(i*31,80-(i*37%35),28,60,4,H[i%4]);\nx.fillStyle=\"#7ed957\";x.fillRect(0,110,300,290);\nx.fillStyle=\"#6b7485\";x.beginPath();x.moveTo(112,110);x.lineTo(188,110);x.lineTo(318,400);x.lineTo(-18,400);x.fill();\nx.strokeStyle=\"#fff\";x.lineWidth=3;for(const s of [-.5,.5]){for(let i=0;i<8;i++){const a=(i/8+t*speed/3)%1,b=Math.min(1,a+.06),A=P(1+s,a),B=P(1+s,b);x.beginPath();x.moveTo(A.x,A.y);x.lineTo(B.x,B.y);x.stroke()}}}\nfunction hero(){const q=P(px,.92),X=q.x,Y=q.y-jy,f=jy?6:Math.sin(t*.45)*8;\nx.fillStyle=\"rgba(0,0,0,.25)\";x.beginPath();x.ellipse(X,q.y+4,22,6,0,0,7);x.fill();\nbox(X-13,Y-16+f,10,18,4,\"#33415c\");box(X+3,Y-16-f,10,18,4,\"#33415c\");\nbox(X-17,Y-46,34,32,10,\"#ff5d8f\");box(X-11,Y-40,22,22,6,\"#ffd93b\");\ndisc(X,Y-58,14,\"#ffcf9f\");disc(X,Y-63,14,\"#5a3b9c\");box(X-15,Y-66,30,7,3,\"#21c0a5\")}\nfunction thing(o){const q=P(o.l,o.z),s=q.s;\nif(o.k==\"coin\"){const w=Math.abs(Math.cos(t*.15))*11*s+2;x.fillStyle=\"#ffb800\";x.beginPath();x.ellipse(q.x,q.y-24*s,w,13*s,0,0,7);x.fill();x.fillStyle=\"#fff3a0\";x.beginPath();x.ellipse(q.x,q.y-24*s,w*.5,7*s,0,0,7);x.fill()}\nelse if(o.k==\"bar\"){box(q.x-30*s,q.y-28*s,60*s,16*s,5*s,\"#ff4d4d\");x.fillStyle=\"#fff\";for(let i=0;i<3;i++)x.fillRect(q.x+(-22+i*18)*s,q.y-28*s,8*s,16*s);x.fillStyle=\"#444\";x.fillRect(q.x-26*s,q.y-12*s,6*s,12*s);x.fillRect(q.x+20*s,q.y-12*s,6*s,12*s)}\nelse{box(q.x-32*s,q.y-92*s,64*s,90*s,10*s,\"#2f80ed\");box(q.x-23*s,q.y-80*s,46*s,30*s,6*s,\"#cdeeff\");disc(q.x-18*s,q.y-20*s,6*s,\"#ffe66d\");disc(q.x+18*s,q.y-20*s,6*s,\"#ffe66d\")}}\nfunction step(){\nif(!dead){t++;speed=Math.min(.018,speed+.000006);dist+=speed*20;px+=(lane-px)*.35;jy+=vy;vy-=.8;if(jy<=0){jy=0;vy=0}\nif(--spawn<=0){const l=Math.random()*3|0,r=Math.random();items.push({l:l,z:0,k:r<.45?\"coin\":r<.75?\"bar\":\"bus\"});spawn=Math.max(24,50-t/100)}\nfor(const o of items){o.z+=speed*(.35+o.z);if(!o.done&&o.z>.86&&o.z<.98&&Math.abs(px-o.l)<.5){\nif(o.k==\"coin\"){o.done=o.gone=true;coins++}else if(o.k==\"bus\"||jy<22)dead=true}}\nitems=items.filter(o=>!o.gone&&o.z<1.15)}\nscene();items.filter(o=>o.z<.92).sort((a,b)=>a.z-b.z).forEach(thing);hero();items.filter(o=>o.z>=.92).forEach(thing);\nif(dead){box(40,150,220,100,16,\"rgba(255,255,255,.95)\");x.textAlign=\"center\";x.fillStyle=\"#ff4d6d\";x.font=\"bold 26px sans-serif\";x.fillText(\"PERDU !\",150,188);x.fillStyle=\"#24324a\";x.font=\"15px sans-serif\";x.fillText(\"Pièces : \"+coins+\"  •  \"+(dist|0)+\" m\",150,214);x.fillText(\"Touche pour rejouer\",150,236);x.textAlign=\"left\"}\ns.textContent=\"🪙 \"+coins+\"   🏃 \"+(dist|0)+\" m\";requestAnimationFrame(step)}\nstep();\n"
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
