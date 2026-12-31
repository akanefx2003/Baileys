// Fonctions Akane ajoutées au socket
import { proto } from '../../WAProto/index.js'
import { generateMessageIDV2 } from './generics'
import { generateWAMessageFromContent } from './messages'

type Button = { text: string; onClick: (msg: any) => unknown }
type WaitOptions = { from?: string; timeout?: number }

const sleep = (ms: number) => new Promise<void>(ok => setTimeout(ok, ms))

export function addAkaneHelpers<T extends Record<string, any>>(sock: T) {
	const clicks = new Map<string, Button['onClick']>()
	const waiting = new Set<(msg: any) => void>()

	sock.ev.on('messages.upsert', ({ messages, type }: any) => {
		if (type !== 'notify') return
		for (const msg of messages) {
			const params = msg.message?.interactiveResponseMessage?.nativeFlowResponseMessage?.paramsJson
			if (params) {
				try {
					const click = clicks.get(JSON.parse(params).id)
					Promise.resolve(click?.(msg)).catch(e => console.error('bouton :', e.message))
				} catch {}
			}
			for (const check of waiting) check(msg)
		}
	})

	// boutons avec une action par bouton
	const sendButtons = async (jid: string, { text, footer, buttons }: { text: string; footer?: string; buttons: Button[] }) => {
		const list = buttons.map(b => {
			const id = 'ak_' + generateMessageIDV2()
			clicks.set(id, b.onClick)
			setTimeout(() => clicks.delete(id), 30 * 60000).unref?.()
			return { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: b.text, id }) }
		})
		const content = proto.Message.fromObject({
			interactiveMessage: { body: { text }, footer: { text: footer || '' }, nativeFlowMessage: { buttons: list } }
		})
		const msg = generateWAMessageFromContent(jid, content, { userJid: sock.user!.id })
		const biz = [{
			tag: 'biz', attrs: {},
			content: [{ tag: 'interactive', attrs: { type: 'native_flow', v: '1' }, content: [{ tag: 'native_flow', attrs: { v: '9', name: 'mixed' } }] }]
		}]
		await sock.relayMessage(jid, msg.message!, { messageId: msg.key.id!, additionalNodes: biz })
		return msg
	}

	// attend le prochain message du chat (null si le temps est écoulé)
	const waitForReply = (jid: string, { from, timeout = 30000 }: WaitOptions = {}) =>
		new Promise<any>(resolve => {
			const check = (msg: any) => {
				if (msg.key.remoteJid !== jid) return
				if (from && (msg.key.participant || msg.key.remoteJid) !== from && !msg.key.fromMe) return
				finish(msg)
			}
			const timer = setTimeout(() => finish(null), timeout)
			const finish = (value: any) => {
				clearTimeout(timer)
				waiting.delete(check)
				resolve(value)
			}
			waiting.add(check)
		})

	// message supprimé pour tous après un délai
	const sendTemporary = async (jid: string, content: any, ms = 10000) => {
		const sent = await sock.sendMessage(jid, content)
		setTimeout(() => sock.sendMessage(jid, { delete: sent!.key }).catch(() => {}), ms)
		return sent
	}

	// compte à rebours en modifiant le même message
	const countdown = async (jid: string, seconds: number, end = 'GO !') => {
		const sent = await sock.sendMessage(jid, { text: String(seconds) })
		for (let i = seconds - 1; i >= 0; i--) {
			await sleep(1000)
			await sock.sendMessage(jid, { text: i ? String(i) : end, edit: sent!.key })
		}
		return sent
	}

	return Object.assign(sock, { sendButtons, waitForReply, sendTemporary, countdown })
}
