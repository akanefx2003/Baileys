import { Boom } from '@hapi/boom'
import type { WAMediaUpload } from '../Types'
import { getAudioDuration, getStream } from './messages-media'

const MAX_SOUND_BYTES = 1_000_000
const MAX_SOUND_SECONDS = 30

/** WhatsApp ne lit que l'Opus en Ogg et le MP4/M4A */
const detectMimetype = (sound: Buffer) => {
	if (sound.toString('latin1', 0, 4) === 'OggS' && sound.subarray(0, 512).includes('OpusHead')) {
		return 'audio/ogg; codecs=opus'
	}

	if (sound.toString('latin1', 4, 8) === 'ftyp') {
		return 'audio/mp4'
	}
}

/** lit le son d'un sticker et vérifie les limites de WhatsApp */
export const readStickerSound = async (sound: WAMediaUpload, opts?: RequestInit) => {
	const { stream } = await getStream(sound, opts)
	const chunks: Buffer[] = []
	let length = 0
	for await (const chunk of stream) {
		length += chunk.length
		if (length > MAX_SOUND_BYTES) {
			throw new Boom('Le son du sticker dépasse 1 Mo', { statusCode: 400 })
		}

		chunks.push(Buffer.from(chunk))
	}

	const audio = Buffer.concat(chunks)
	const mimetype = detectMimetype(audio)
	if (!mimetype) {
		throw new Boom('Le son du sticker doit être en Ogg Opus ou MP4/M4A', { statusCode: 400 })
	}

	const duration = await getAudioDuration(audio)
	if (!duration || duration > MAX_SOUND_SECONDS) {
		throw new Boom(`Le son du sticker doit durer au plus ${MAX_SOUND_SECONDS} secondes`, { statusCode: 400 })
	}

	return { audio, mimetype, seconds: Math.ceil(duration) }
}
