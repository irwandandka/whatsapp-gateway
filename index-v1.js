const { useMultiFileAuthState, default: makeWASocket, DisconnectReason } = require('@whiskeysockets/baileys');
const { text } = require('express');
const pino = require('pino');
const qrcode = require('qrcode-terminal');

async function connectToWhatsapp() {
    const { state, saveCreds } = await useMultiFileAuthState('auth_info_baileys');

    const sock = makeWASocket({
        logger: pino({ level: 'silent' }),
        printQRInTerminal: true,
        auth: state,
    });

    sock.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect, qr } = update;

        if (qr) {
            qrcode.generate(qr, { small: true });
            console.log('QR code generated, scan it with your WhatsApp.');
        }

        if (connection === 'close') {
            const shouldReconnect = (lastDisconnect.error)?.output?.statusCode !== DisconnectReason.loggedOut;
            console.log('Connection closed. Reconnecting:', shouldReconnect);

            if (shouldReconnect) {
                connectToWhatsapp();
            }
        } else if (connection === 'open') {
            console.log('Connected to WhatsApp successfully!');
        }
    });

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('messages.upsert', async (m) => {
        const msg = m.messages[0];

        if (!msg.message || m.type !== 'notify') return;

        if (msg.key.fromMe) return;

        const sender = msg.key.remoteJid;

        const textMessage = msg.message.conversation || msg.message.extendedTextMessage?.text;

        console.log(`Message from ${sender}: ${textMessage}`);

        if (textMessage && textMessage.toLowerCase() === 'ping') {
            await sock.sendMessage(sender, { text: 'Pong! Gateway aktif 🚀' });
        }
    });
}

connectToWhatsapp();