import { makeGroupTools } from './group-tools'
import { makeSendMiniApp } from './games'
import { makeTagHelpers } from './tags'
import { randomBytes } from 'crypto'
import type { proto } from '../../WAProto/index.js'
import type { AnyMessageContent, WAMessage } from '../Types'
import { normalizeMessageContent } from '../Utils/messages'
import { areJidsSameUser } from '../WABinary'
import type { makeCommunitiesSocket } from './communities'

type Sock = ReturnType<typeof makeCommunitiesSocket>

export type ActionButton = { text: string; onClick: (msg: WAMessage) => unknown }

const BUTTON_TTL_MS = 60 * 60 * 1000

const senderJids = ({ key }: WAMessage) =>
	[key.participant, (key as any).participantAlt, key.participant ? undefined : key.remoteJid, (key as any).remoteJidAlt]
const isFrom = (msg: WAMessage, jid: string) => senderJids(msg).some(j => !!j && areJidsSameUser(j, jid))

const clickedId = (message: proto.IMessage | null | undefined) => {
	const reply = normalizeMessageContent(message)?.interactiveResponseMessage?.nativeFlowResponseMessage
	try {
		return reply?.paramsJson ? (JSON.parse(reply.paramsJson).id as string) : undefined
	} catch {
		return undefined
	}
}

/** fonctions AKANE ajoutées au socket */
export const addAkaneHelpers = <T extends Sock>(sock: T) => {
	const actions = new Map<string, { run: ActionButton['onClick']; chat: string; only?: string }>()
	const waiters = new Set<(msg: WAMessage) => boolean>()

	sock.ev.on('messages.upsert', ({ messages, type }) => {
		// 'notify' = nouveaux messages reçus, pas ceux que le bot vient d'envoyer
		if (type !== 'notify') return
		for (const msg of messages) {
			if (!msg.message) continue
			const action = actions.get(clickedId(msg.message) || '')
			if (action) {
				const chats = [msg.key.remoteJid, (msg.key as any).remoteJidAlt]
				if (chats.includes(action.chat) && (!action.only || isFrom(msg, action.only))) {
					Promise.resolve()
						.then(() => action.run(msg))
						.catch(err => console.error('[onClick]', err))
				}

				continue
			}

			for (const waiter of waiters) {
				if (waiter(msg)) break
			}
		}
	})

	/** boutons qui lancent directement une fonction, actifs 1 heure */
	const sendButtons = async (
		jid: string,
		{ text, footer, buttons, only }: { text: string; footer?: string; buttons: ActionButton[]; only?: string }
	) => {
		const nativeFlow = buttons.map(button => {
			const id = `akane:${randomBytes(8).toString('hex')}`
			actions.set(id, { run: button.onClick, chat: jid, only })
			setTimeout(() => actions.delete(id), BUTTON_TTL_MS).unref?.()
			return { text: button.text, id }
		})
		return sock.sendMessage(jid, { text, footer, nativeFlow } as AnyMessageContent)
	}

	/** attend le prochain message de la discussion ; renvoie null si le temps est écoulé */
	const waitForReply = (jid: string, { from, timeout = 60_000 }: { from?: string; timeout?: number } = {}) =>
		new Promise<WAMessage | null>(resolve => {
			const waiter = (msg: WAMessage) => {
				const inChat = msg.key.remoteJid === jid || (msg.key as any).remoteJidAlt === jid
				const fromOk = from ? isFrom(msg, from) : !msg.key.fromMe
				if (!inChat || !fromOk) return false
				done(msg)
				return true
			}

			const done = (msg: WAMessage | null) => {
				clearTimeout(timer)
				waiters.delete(waiter)
				resolve(msg)
			}

			const timer = setTimeout(() => done(null), timeout)
			waiters.add(waiter)
		})

	/** envoie un message puis le supprime pour tout le monde après `ms` */
	const sendTemporary = async (jid: string, content: AnyMessageContent, ms = 10_000) => {
		const sent = await sock.sendMessage(jid, content)
		if (sent) {
			setTimeout(() => {
				sock.sendMessage(jid, { delete: sent.key }).catch(err => console.error('[sendTemporary]', err))
			}, ms)
		}

		return sent
	}

	/** compte à rebours dans un seul message, qui finit par `final` */
	const countdown = async (jid: string, from = 3, final = 'GO !', delayMs = 1000) => {
		const start = Math.min(Math.max(Math.floor(from), 1), 30)
		const sent = await sock.sendMessage(jid, { text: `${start}` })
		for (let n = start - 1; n >= 0 && sent; n--) {
			await new Promise(resolve => setTimeout(resolve, Math.max(delayMs, 1000)))
			await sock.sendMessage(jid, { text: n ? `${n}` : final, edit: sent.key })
		}

		return sent
	}

	return Object.assign(sock, { sendButtons, waitForReply, sendTemporary, countdown, sendMiniApp: makeSendMiniApp(sock), ...makeTagHelpers(sock), ...makeGroupTools(sock) })
}
