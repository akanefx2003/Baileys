import type { AnyMessageContent, MiscMessageGenerationOptions, WAMessage } from '../Types'
import { normalizeMessageContent } from '../Utils/messages'
import { jidNormalizedUser } from '../WABinary'
import type { makeCommunitiesSocket } from './communities'

type Sock = ReturnType<typeof makeCommunitiesSocket>
type Member = { id?: string; lid?: string; phoneNumber?: string; admin?: string | null }

const MAX_HISTORY = 1000
const LINK = /(https?:\/\/|www\.)\S+|chat\.whatsapp\.com\/\S+/i

const num = (jid?: string | null) => (jid || '').split('@')[0]!.split(':')[0]!
const ids = (m: Member) => [m.id, m.lid, m.phoneNumber].filter(Boolean).map(num)
const same = (m: Member, ...jids: (string | null | undefined)[]) => jids.filter(Boolean).map(num).some(n => ids(m).includes(n))
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

const textOf = (msg: WAMessage) => {
	const m = normalizeMessageContent(msg.message)
	return m?.conversation || m?.extendedTextMessage?.text || m?.imageMessage?.caption || m?.videoMessage?.caption || ''
}

const timeIn = (timeZone: string) =>
	new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date())

/** outils de groupe, modération et médias */
export const makeGroupTools = (sock: Sock) => {
	const history = new Map<string, WAMessage[]>()
	const warns = new Map<string, number>()
	const schedules = new Map<string, { open: string; close: string; timeZone: string; last?: string }>()
	const contacts = new Set<string>()
	let antiCall = false
	let allowed: string[] = []
	let timer: ReturnType<typeof setInterval> | undefined

	const send = (jid: string, content: object, options?: MiscMessageGenerationOptions) =>
		sock.sendMessage(jid, content as AnyMessageContent, options)

	sock.ev.on('messages.upsert', ({ messages }) => {
		for (const msg of messages) {
			const jid = msg.key.remoteJid
			const m = msg.message
			if (!jid?.endsWith('@g.us') || !m || m.reactionMessage || m.protocolMessage) continue
			const list = history.get(jid) || []
			list.push(msg)
			if (list.length > MAX_HISTORY) list.shift()
			history.set(jid, list)
		}
	})

	const remember = (list: { id?: string; lid?: string; phoneNumber?: string; name?: string }[]) => {
		for (const c of list) {
			if (c.name) ids(c).forEach(n => contacts.add(n))
		}
	}

	sock.ev.on('contacts.upsert', remember)
	sock.ev.on('messaging-history.set', ({ contacts: list }) => remember(list))
	sock.ev.on('call', async calls => {
		for (const call of calls) {
			if (!antiCall || call.status !== 'offer' || call.isGroup) continue
			const who = [call.from, (call as any).callerPn].filter(Boolean).map(num)
			if (who.some(n => contacts.has(n) || allowed.includes(n))) continue
			await sock.rejectCall(call.id, call.from).catch(err => console.error('[antiCall]', err))
		}
	})

	/** rejette les appels des numéros non enregistrés */
	const setAntiCall = (on: boolean, { allow = [] as string[] } = {}) => {
		antiCall = on
		allowed = allow.map(num)
	}

	/** qui est admin : la personne et le bot */
	const getRoles = async (jid: string, sender?: string) => {
		const metadata = await sock.groupMetadata(jid)
		const admins = metadata.participants.filter(p => p.admin)
		return {
			metadata,
			isAdmin: !!sender && admins.some(p => same(p, sender)),
			isBotAdmin: admins.some(p => same(p, sock.user?.id, sock.user?.lid))
		}
	}

	const kick = (jid: string, users: string[]) => sock.groupParticipantsUpdate(jid, users, 'remove')

	/** retire tous les membres non admins, par paquets de 10 */
	const kickAll = async (jid: string) => {
		const { participants } = await sock.groupMetadata(jid)
		const targets = participants.filter(p => !p.admin && !same(p, sock.user?.id, sock.user?.lid)).map(p => p.id)
		for (let i = 0; i < targets.length; i += 10) {
			await kick(jid, targets.slice(i, i + 10))
			await sleep(1500)
		}

		return targets.length
	}

	const closeGroup = (jid: string) => sock.groupSettingUpdate(jid, 'announcement')
	const openGroup = (jid: string) => sock.groupSettingUpdate(jid, 'not_announcement')

	/** ouverture et fermeture chaque jour (HH:MM) ; `null` arrête. À relancer après un redémarrage */
	const setAutoMute = (jid: string, times: { open: string; close: string; timeZone?: string } | null) => {
		if (times) {
			const { open, close, timeZone = 'Africa/Dakar' } = times
			const valid = /^([01]\d|2[0-3]):[0-5]\d$/
			if (!valid.test(open) || !valid.test(close)) throw new Error('Heure attendue au format HH:MM')
			timeIn(timeZone)
			schedules.set(jid, { open, close, timeZone })
		} else {
			schedules.delete(jid)
		}

		if (timer) clearInterval(timer)
		timer = undefined
		if (!schedules.size) return
		timer = setInterval(() => {
			for (const [chat, s] of schedules) {
				const now = timeIn(s.timeZone)
				if (s.last === now || (now !== s.open && now !== s.close)) continue
				s.last = now
				const run = now === s.open ? openGroup(chat) : closeGroup(chat)
				run.catch(err => console.error('[autoMute]', err))
			}
		}, 20_000)
		timer.unref?.()
	}

	const sendGroupInvite = async (
		jid: string,
		{ to = jid, text = 'Rejoins notre groupe !', reset = false } = {}
	) => {
		if (reset) await sock.groupRevokeInvite(jid)
		const inviteCode = await sock.groupInviteCode(jid)
		const { subject } = await sock.groupMetadata(jid)
		const inviteExpiration = Date.now() + 86_400_000
		return send(to, { groupInvite: { inviteCode, inviteExpiration, text, jid, subject } })
	}

	const deleteMessage = (msg: WAMessage) => send(msg.key.remoteJid!, { delete: msg.key })

	/** supprime les messages d'un membre vus depuis le démarrage du bot */
	const deleteFrom = async (jid: string, user: string) => {
		const list = history.get(jid) || []
		const mine = list.filter(m => [m.key.participant, (m.key as any).participantAlt].some(j => j && num(j) === num(user)))
		for (const msg of mine) {
			await deleteMessage(msg)
			list.splice(list.indexOf(msg), 1)
			await sleep(700)
		}

		return mine.length
	}

	/** vide la discussion sur le compte du bot */
	const clearChat = (msg: WAMessage) =>
		sock.chatModify(
			{ clear: true, lastMessages: [{ key: msg.key, messageTimestamp: msg.messageTimestamp }] } as any,
			msg.key.remoteJid!
		)

	const hasLink = (msg: WAMessage) => LINK.test(textOf(msg))

	/** indice seulement : un identifiant typique des librairies de bots */
	const looksLikeBot = (msg: WAMessage) => {
		const id = msg.key.id || ''
		return !msg.message?.conversation && /^(3EB0|BAE5)/.test(id) && id.length <= 24
	}

	/** supprime le message, avertit, puis retire au dernier avertissement */
	const punish = async (msg: WAMessage, { maxWarns = 3 } = {}) => {
		const jid = msg.key.remoteJid!
		const user = msg.key.participant!
		const { isAdmin, isBotAdmin } = await getRoles(jid, user)
		if (msg.key.fromMe || isAdmin) return { action: 'ignored' as const, count: 0 }
		if (!isBotAdmin) return { action: 'not-admin' as const, count: 0 }
		await deleteMessage(msg)
		const key = `${jid}:${num(user)}`
		const count = (warns.get(key) || 0) + 1
		if (count < maxWarns) {
			warns.set(key, count)
			return { action: 'warned' as const, count }
		}

		warns.delete(key)
		await kick(jid, [user])
		return { action: 'kicked' as const, count }
	}

	const resetWarns = (jid: string, user: string) => warns.delete(`${jid}:${num(user)}`)

	/** envoie la photo de profil d'une personne ou d'un groupe ; null si elle est privée ou absente */
	const sendProfilePicture = async (jid: string, target: string, caption = '') => {
		const url = await sock.profilePictureUrl(jidNormalizedUser(target), 'image').catch(() => undefined)
		return url ? send(jid, { image: { url }, caption }) : null
	}

	/** met un fichier en ligne (service tiers public) et renvoie le lien */
	const uploadMedia = async (buffer: Buffer, fileName = 'fichier.bin') => {
		const form = new FormData()
		form.append('file', new Blob([new Uint8Array(buffer)]), fileName)
		const res = await fetch('https://cdn.crysnovax.link/upload', {
			method: 'POST',
			body: form,
			signal: AbortSignal.timeout(20_000)
		})
		const data: any = await res.json()
		const link = data?.url?.url || data?.url || data?.link
		if (typeof link !== 'string') throw new Error('Aucun lien reçu')
		return link
	}

	const shortenUrl = async (url: string) => {
		try {
			const res = await fetch(`https://tinyurl.com/api-create.php?url=${encodeURIComponent(url)}`)
			const short = (await res.text()).trim()
			return res.ok && short.startsWith('http') ? short : url
		} catch {
			return url
		}
	}

	/** envoie un pack de stickers Telegram (statiques et vidéo) avec ton token */
	const sendTelegramPack = async (
		jid: string,
		pack: string,
		{ token, shouldStop }: { token: string; shouldStop?: () => boolean }
	) => {
		const api = async (method: string, query: string) => {
			const res = await fetch(`https://api.telegram.org/bot${token}/${method}?${query}`)
			const data: any = await res.json()
			if (!data.ok) throw new Error(data.description || 'Erreur Telegram')
			return data.result
		}

		const name = pack.match(/addstickers\/([^\s/?]+)/)?.[1] || pack
		const { stickers } = await api('getStickerSet', `name=${encodeURIComponent(name)}`)
		let sent = 0
		let failed = 0
		for (const st of stickers.filter((s: any) => !s.is_animated)) {
			if (shouldStop?.()) break
			try {
				const { file_path } = await api('getFile', `file_id=${st.file_id}`)
				const file = await fetch(`https://api.telegram.org/file/bot${token}/${file_path}`)
				const sticker = Buffer.from(await file.arrayBuffer())
				await send(jid, st.is_video ? { sticker, mimetype: 'video/mp4', isAnimated: true } : { sticker })
				sent++
				await sleep(600)
			} catch (err) {
				console.error('[sendTelegramPack]', (err as Error).message)
				failed++
			}
		}

		return { sent, failed }
	}

	return {
		setAntiCall, getRoles, kick, kickAll, closeGroup, openGroup, setAutoMute, sendGroupInvite,
		deleteMessage, deleteFrom, clearChat, hasLink, looksLikeBot, punish, resetWarns,
		sendProfilePicture, uploadMedia, shortenUrl, sendTelegramPack
	}
}
