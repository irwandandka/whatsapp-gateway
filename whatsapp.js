const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const pino = require('pino');
const qrcode = require('qrcode-terminal');

let sock; // Variabel global untuk menampung koneksi

async function connectToWhatsApp() {
    const { state, saveCreds } = await useMultiFileAuthState('auth_info_baileys');

    sock = makeWASocket({
        auth: state,
        logger: pino({ level: 'silent' }),
    });

    sock.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect, qr } = update;

        if (qr) {
            console.log('Scan QR Code di bawah ini:');
            qrcode.generate(qr, { small: true });
        }   

        if (connection === 'close') {
            const shouldReconnect = (lastDisconnect.error)?.output?.statusCode !== DisconnectReason.loggedOut;
            console.log('Koneksi putus. Reconnecting:', shouldReconnect);
            if (shouldReconnect) {
                connectToWhatsApp();
            }
        } else if (connection === 'open') {
            console.log('✅ WhatsApp Terhubung!');
        }
    });

    sock.ev.on('creds.update', saveCreds);
}

// Fungsi helper untuk kirim pesan text
async function sendTextMessage(number, message) {
    if (!sock) throw new Error('WA belum terhubung!');
    
    // Format nomor: Pastikan formatnya 628xxx@s.whatsapp.net
    // Kita buat logic simple: kalau user input 08xxx, ganti jadi 628xxx
    let formattedNumber = number.toString();
    if (formattedNumber.startsWith('0')) {
        formattedNumber = '62' + formattedNumber.slice(1);
    }
    if (!formattedNumber.endsWith('@s.whatsapp.net')) {
        formattedNumber += '@s.whatsapp.net';
    }

    // Kirim pesan via Baileys
    await sock.sendMessage(formattedNumber, { text: message });
    return true;
}

// Jalankan koneksi saat file ini dipanggil
connectToWhatsApp();

// Export fungsi kirim pesan biar bisa dipakai di file server
module.exports = {
    sendTextMessage
};