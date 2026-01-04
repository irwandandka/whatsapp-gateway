const express = require('express');
const { sendTextMessage } = require('./whatsapp'); // Import fungsi dari file sebelah

const app = express();
const PORT = 3002;

// Middleware untuk membaca JSON body
app.use(express.json());

// ROUTE 1: Test apakah server jalan
app.get('/', (req, res) => {
    res.send('WhatsApp Gateway API is Running! 🚀');
});

// ROUTE 2: Kirim Pesan (API Endpoint)
app.post('/send-message', async (req, res) => {
    try {
        const { number, message } = req.body;

        // Validasi input
        if (!number || !message) {
            return res.status(400).json({ 
                status: false, 
                message: "Nomor dan pesan wajib diisi!" 
            });
        }

        // Panggil fungsi kirim dari whatsapp.js
        await sendTextMessage(number, message);

        res.json({
            status: true,
            message: "Pesan berhasil terkirim (antrian)",
            target: number
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            status: false,
            message: "Gagal mengirim pesan",
            error: error.message
        });
    }
});

app.listen(PORT, () => {
    console.log(`Server berjalan di http://localhost:${PORT}`);
});