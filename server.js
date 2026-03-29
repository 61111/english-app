const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.post('/api/chat', async (req, res) => {
    try {
        const { messages, level } = req.body;
        
        if (!messages) {
            return res.status(400).json({ error: "Mesaj alanı boş olamaz." });
        }

        const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                // Sunucudaki çevresel değişkenlerden (Env Vars) şifreyi çekiyoruz:
                "Authorization": `Bearer ${process.env.GROQ_API_KEY}`
            },
            body: JSON.stringify({
                model: "llama-3.1-8b-instant",
                messages: messages,
                max_tokens: 300,
                temperature: 0.8
            })
        });

        const data = await response.json();
        
        if (!response.ok) {
            return res.status(response.status).json(data);
        }

        res.json(data);
    } catch (error) {
        console.error("Backend Chat Error:", error.message);
        res.status(500).json({ error: "Yapay zeka ile bağlantı kurulamadı." });
    }
});

app.listen(PORT, () => {
    console.log(`Backend sunucusu çalışıyor: http://localhost:${PORT}`);
});
