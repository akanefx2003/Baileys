// Mini-jeux affichés dans le message.
// Format de message HTML repéré grâce à @gitplog/GO (Gitplog). Expérimental : dépend de WhatsApp.
import { randomUUID } from 'crypto'
import { proto } from '../../WAProto/index.js'
import { generateMessageIDV2 } from '../Utils/generics'
import { generateWAMessageFromContent } from '../Utils/messages'

export type Game = 'dino' | 'snake' | 'morpion'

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
