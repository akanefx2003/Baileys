import type { AnyMessageContent, MiscMessageGenerationOptions } from '../Types'
import type { makeCommunitiesSocket } from './communities'

type Sock = ReturnType<typeof makeCommunitiesSocket>

const arobases = (ids: string[]) => ids.map(id => '@' + id.split('@')[0])

/** fonctions de tag pour les groupes */
export const makeTagHelpers = (sock: Sock) => {
	const envoyer = (jid: string, content: object, options?: MiscMessageGenerationOptions) =>
		sock.sendMessage(jid, content as AnyMessageContent, options)

	/** mentionne les personnes choisies */
	const sendTag = (jid: string, text: string, ids: string[], options?: MiscMessageGenerationOptions) =>
		envoyer(jid, { text: `${arobases(ids).join(' ')} ${text}`.trim(), mentions: ids }, options)

	/** mentionne tout le monde avec la liste visible */
	const sendTagAll = async (jid: string, text = '', options?: MiscMessageGenerationOptions) => {
		const { participants } = await sock.groupMetadata(jid)
		const ids = participants.map(p => p.id)
		return envoyer(jid, { text: `📢 ${text}\n\n${arobases(ids).join('\n')}`, mentions: ids }, options)
	}

	/** mentionne tout le monde sans afficher la liste */
	const sendHideTag = async (jid: string, text = '📢', options?: MiscMessageGenerationOptions) => {
		const { participants } = await sock.groupMetadata(jid)
		return envoyer(jid, { text, mentions: participants.map(p => p.id) }, options)
	}

	/** mentionne les admins du groupe */
	const sendTagAdmins = async (jid: string, text = '', options?: MiscMessageGenerationOptions) => {
		const { participants } = await sock.groupMetadata(jid)
		const ids = participants.filter(p => p.admin).map(p => p.id)
		return envoyer(jid, { text: `👮 ${text}\n${arobases(ids).join(' ')}`, mentions: ids }, options)
	}

	/** @all natif de WhatsApp */
	const sendMentionAll = (jid: string, text = '', options?: MiscMessageGenerationOptions) =>
		envoyer(jid, { text: `@all ${text}`.trim(), mentionAll: true }, options)

	/** mentionne le groupe lui-même */
	const sendGroupMention = async (jid: string, text = '', options?: MiscMessageGenerationOptions) => {
		const { subject } = await sock.groupMetadata(jid)
		const contextInfo = { groupMentions: [{ groupJid: jid, groupSubject: subject }] }
		return envoyer(jid, { text: `@${jid} ${text}`.trim(), contextInfo }, options)
	}

	return { sendTag, sendTagAll, sendHideTag, sendTagAdmins, sendMentionAll, sendGroupMention }
}
