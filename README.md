<p align="center">
  <img src="https://raw.githubusercontent.com/akanefx2003/Baileys/master/Media/akane-banner.svg" alt="akane-baileys" width="100%"/>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/akane-baileys"><img src="https://img.shields.io/npm/v/akane-baileys?style=for-the-badge&logo=npm&color=c0266d"/></a>
  <a href="https://www.npmjs.com/package/akane-baileys"><img src="https://img.shields.io/npm/dm/akane-baileys?style=for-the-badge&logo=npm&color=1b1464"/></a>
  <a href="https://github.com/akanefx2003/Baileys"><img src="https://img.shields.io/github/stars/akanefx2003/Baileys?style=for-the-badge&logo=github"/></a>
  <img src="https://img.shields.io/badge/node-%3E%3D20-339933?style=for-the-badge&logo=node.js&logoColor=white"/>
  <img src="https://img.shields.io/badge/license-MIT-blue?style=for-the-badge"/>
</p>

<p align="center"><b>Un fork de <a href="https://github.com/WhiskeySockets/Baileys">Baileys</a> avec des boutons faciles à envoyer.</b></p>

## 📋 Sommaire

- [✨ Nouveautés](#-nouveautés)
- [📥 Installation](#-installation)
- [🌐 Connexion](#-connexion)
- [✉️ Envoyer des messages](#️-envoyer-des-messages)
- [🔘 Boutons](#-boutons)
- [🔊 Sticker avec son](#-sticker-avec-son)
- [⚡ Fonctions AKANE](#-fonctions-akane)
- [📢 Tags de groupe](#-tags-de-groupe)
- [🎮 Mini-jeux](#-mini-jeux)
- [🛡️ Groupe, modération et médias](#️-groupe-modération-et-médias)
- [🙏 Crédits](#-crédits)

## ✨ Nouveautés

| Fonction | Description | Depuis |
|---|---|---|
| 🔘 `nativeFlow` | Boutons copier, lien et réponse rapide | 1.0.0 |
| 🔊 `sound` | Sticker avec son | 1.1.0 |
| ⚡ `sendButtons`, `waitForReply`, `sendTemporary`, `countdown` | Fonctions AKANE | 1.2.0 |
| 🖼️ `image` / `video` + `nativeFlow` | Image ou vidéo avec légende et boutons | 1.2.2 |
| 🎮 `sendMiniApp` | Mini-jeux dans un message (expérimental) | 1.2.3 |
| 📢 `sendTagAll`, `sendHideTag`, `sendMentionAll`, `sendGroupMention`, `sendTagAdmins`, `sendTag` | Tags de groupe | 1.3.0 |

## 📥 Installation

```bash
npm i akane-baileys
```

```js
import makeWASocket, { useMultiFileAuthState } from 'akane-baileys'
```

## 🌐 Connexion

```js
import makeWASocket, { useMultiFileAuthState, DisconnectReason } from 'akane-baileys'

async function start() {
  const { state, saveCreds } = await useMultiFileAuthState('session')
  const sock = makeWASocket({ auth: state })

  sock.ev.on('creds.update', saveCreds)
  sock.ev.on('connection.update', ({ connection, lastDisconnect }) => {
    const code = lastDisconnect?.error?.output?.statusCode
    if (connection === 'close' && code !== DisconnectReason.loggedOut) start()
  })

  // Code d'appairage : numéro avec indicatif, sans +
  if (!sock.authState.creds.registered) {
    setTimeout(async () => console.log(await sock.requestPairingCode('221XXXXXXXXX')), 3000)
  }
}

start()
```

## ✉️ Envoyer des messages

### 🔠 Texte

```js
await sock.sendMessage(jid, { text: 'Salut !' })
```

### 🖼️ Image

```js
await sock.sendMessage(jid, { image: { url: './photo.jpg' }, caption: 'Ma photo' })
```

### 😁 Réaction

```js
await sock.sendMessage(jid, { react: { text: '🌹', key: message.key } })
```

### 📊 Sondage

```js
await sock.sendMessage(jid, { poll: { name: 'Ton choix ?', values: ['A', 'B'], selectableCount: 1 } })
```

## 🔘 Boutons

```js
await sock.sendMessage(jid, {
  text: 'Voici ton code',
  footer: 'mini-akane',
  nativeFlow: [
    { text: '📋 Copier', copy: 'AKANEMD9' },
    { text: '🌐 GitHub', url: 'https://github.com/akanefx2003' },
    { text: '✅ Menu', id: '.menu' }
  ]
})
```

| Champ | Effet |
|---|---|
| `copy` | Copie le texte |
| `url` | Ouvre le lien |
| `id` | Réponse rapide, renvoyée au bot |

### 🖼️ Image avec boutons

Depuis la 1.2.2, l'image ou la vidéo et sa légende restent affichées avec les boutons.

```js
await sock.sendMessage(jid, {
  image: { url: 'https://exemple.com/menu.jpg' },
  caption: 'Mon menu',
  footer: 'mini-akane',
  nativeFlow: [{ text: '✅ Menu', id: '.menu' }]
})
```

### Lire le clic

```js
const reply = message.message?.interactiveResponseMessage?.nativeFlowResponseMessage
const body = reply ? JSON.parse(reply.paramsJson).id : message.message?.conversation
```

<!--
Modèle pour ajouter une fonction (copie, colle, remplis),
puis ajoute une ligne dans le tableau « Nouveautés » :

### 🆕 Nom de la fonction

Une phrase qui explique.

```js
await sock.sendMessage(jid, { })
```
-->

## 🔊 Sticker avec son

```js
await sock.sendMessage(jid, {
  sticker: webp,      // WebP animé
  isAnimated: true,
  sound: audio        // Ogg Opus ou M4A, 1 Mo et 30 s au plus
})
```

Le destinataire touche le sticker pour entendre le son.

## ⚡ Fonctions AKANE

```js
// Boutons qui lancent une fonction (actifs 1 heure ; `only` limite à une personne)
await sock.sendButtons(jid, {
  text: 'Choisis',
  buttons: [{ text: '🎲 Jouer', onClick: () => sock.sendMessage(jid, { text: 'Parti !' }) }]
})

// Attendre la réponse d'une personne (null après 60 s)
const msg = await sock.waitForReply(jid, { from: sender, timeout: 60000 })

// Message effacé après 10 s
await sock.sendTemporary(jid, { text: 'Secret' }, 10000)

// Compte à rebours
await sock.countdown(jid, 3, 'GO !')
```

## 📢 Tags de groupe

`jid` est l'identifiant d'un groupe (`...@g.us`). La librairie ne vérifie pas qui est admin : c'est ton bot qui décide qui peut utiliser ces fonctions.

| Fonction | Effet |
|---|---|
| `sendTagAll(jid, texte)` | Mentionne tout le monde, liste visible |
| `sendHideTag(jid, texte)` | Mentionne tout le monde, sans liste |
| `sendMentionAll(jid, texte)` | « @all » natif de WhatsApp |
| `sendGroupMention(jid, texte)` | Mentionne le groupe lui-même |
| `sendTagAdmins(jid, texte)` | Mentionne les admins |
| `sendTag(jid, texte, [ids])` | Mentionne les personnes choisies |

```js
await sock.sendTagAll(jid, 'Réunion !')
await sock.sendTag(jid, 'Regarde', [userJid])
```

## 🎮 Mini-jeux

```js
await sock.sendMiniApp(jid, { game: 'snake', title: 'Mon jeu' })
```

| `game` | Jeu |
|---|---|
| `dino` | Dino (par défaut) |
| `snake` | Serpent |
| `morpion` | Morpion |
| `run` | Akane Run |
| `3d` | Test 3D |
| `mots` | Mots |

> ⚠️ Expérimental : ces jeux utilisent un format non officiel de WhatsApp. Ils peuvent ne pas s'afficher ou cesser de fonctionner.

Format repéré grâce à [Gitplog](https://github.com/gitplog/GO).

## 🛡️ Groupe, modération et médias

La librairie ne vérifie pas qui tape la commande : fais-le dans ton bot avec `getRoles`.

```js
const { isAdmin, isBotAdmin } = await sock.getRoles(jid, sender)

await sock.kick(jid, [user])
await sock.kickAll(jid)                  // tous les non-admins, irréversible
await sock.closeGroup(jid)
await sock.openGroup(jid)
sock.setAutoMute(jid, { open: '08:00', close: '22:00' }) // null pour arrêter
await sock.sendGroupInvite(jid, { reset: false })

await sock.deleteMessage(message)
await sock.deleteFrom(jid, user)         // messages vus depuis le démarrage
await sock.clearChat(message)

if (sock.hasLink(message)) {
  const { action, count } = await sock.punish(message, { maxWarns: 4 })
}
sock.looksLikeBot(message)               // indice, pas une certitude
sock.resetWarns(jid, user)
sock.setAntiCall(true, { allow: [] })    // rejette les numéros non enregistrés

await sock.sendProfilePicture(jid, target)
const link = await sock.shortenUrl(await sock.uploadMedia(buffer, 'photo.jpg')) // lien public
await sock.sendTelegramPack(jid, 'https://t.me/addstickers/nom', { token: process.env.TG_TOKEN })
```

## 🙏 Crédits

Basé sur [Baileys](https://github.com/WhiskeySockets/Baileys) de WhiskeySockets, sous licence MIT.
Ce projet n'est ni affilié à WhatsApp ni approuvé par lui. N'utilise pas cette bibliothèque pour envoyer du spam.

<p align="center"><b>BY DEV AKANE 🌹</b></p>
