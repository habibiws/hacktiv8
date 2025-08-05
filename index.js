import 'dotenv/config';
import express from 'express';
import multer from 'multer';
import fs from 'fs/promises';
import { GoogleGenAI } from '@google/genai';
import { fileURLToPath } from 'url';
import path from 'path';
import cors from 'cors';

const extractGeneratedText = (data) => {
    try {
        const text = 
            data?.response?.candidates?.[0]?.content?.parts?.[0]?.text ??
            data?.candidates?.[0]?.content?.parts?.[0]?.text ??
            data?.response?.candidates?.[0]?.content?.text;

        return text ??  JSON.stringify(data, null, 2);
    } catch (err) {
        console.error("Galat ketika mengambil teks:", err)
        return JSON.stringify(data, null, 2);
    }
}

//  declare variabel untuk express
const app = express();
//  declare variabel untuk multer
const upload = multer();

// buat 2 magic variable
// __
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// declare variabel defaultnya
const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash';
const DEFAULT_PORT = 3000;

// util variable untuk membuat satu object mapper
const modelMapper = {
    '2.5-flash': 'gemini-2.5-flash',
    'flash-lite': 'gemini-2.5-flash-lite',
    '2.5-pro': 'gemini-2.5-pro',
}

//helper function yang menennukan model mana yang digunakan
const determineGeminiModel = (key) => {
    return modelMapper[key] ?? DEFAULT_GEMINI_MODEL;
}


// instantiation --> memanggil class menjadi sebuah instance
const ai = new GoogleGenAI({
    apiKey: process.env.GOOGLE_AI_STUDIO_API_KEY
});

//memmnagil middleware utk bisa handle cors
app.use(cors());


// memanggil middleware untuk bisa terima header
// dengan content-type: application/json
app.use(express.json());

// panggil middleware utk serve static file
app.use(express.static(path.join(__dirname, 'public')));

// tambah routing untuk handle modelnya
// app.post('/', {req, res} => {})


app.post('/generate-text', async (req, res) => {
    try {

        console.log(req.body);

        const prompt = req.body?.prompt;

        // // destructuring
        // const {prompt} = req.body

        // guard clause
        if(!prompt) {
            res.status(400).json({message: "Belum ada prompt disini"});
            return;
        }

        const aiResponse = await ai.models.generateContent({
            model: DEFAULT_GEMINI_MODEL,
            contents: prompt,
        })

        res.json({ result: extractGeneratedText(aiResponse) });

    } catch (err) {
        res.status(500).json({message: err.message});
    }
})

app.post('/chat', async (req, res) => {
    try {
        if(!req.body) {
            //perlu ada payload yng dikirm
            // HTTP 400 --> Bad request
            //      ^ --> user yang melakukan "kesalahan"
            //      ^^ --> 404 --> Not found
            //         --> 403 --> Forbidden
            //         --> 401 --> Unauthorized
            return res.json(400, "invalid request body");
        }

        // extract messages from request body
        const { messages } = req.body;

        // cek messagesnya
        if (!messages) {
            return res.json(400, "pesannya masih kosong nih");
        }

        const payload = messages.map(
            msg => {
                return {
                    role: msg.role,
                    parts: [
                        {
                            text: msg.content
                        }
                    ]

                }
            }
        )

        const aiResponse = await ai.models.generateContent({
            model: determineGeminiModel('pro'),
            contents: payload,
            config: {
                systemInstruction: "anda adalah chatter terhandal"
            }
        });

        res.json({ reply: extractGeneratedText(aiResponse) });
    } catch (e) {
        res.status(500).json({ message: e.message });
    }
})

app.post(
    '/generate-text-from-image',
    upload.single('image'),
    async (req, res) => {
    try {
        const prompt = req.body?.prompt;

        if (!prompt) {
            res.status(400).json({ message: "Belum ada prompt disini" });
            return;
        }

        // guard clause
        const file = req.file;
        if (!file) {
            res.status(400).json({ message: "file image harus di upload" });
            return;
        }

        const imgBase64 = file.buffer.toString('base64');

        const aiResponse = await ai.models.generateContent({
            model: DEFAULT_GEMINI_MODEL,
            contents: [
                { text: prompt},
                { inlineData: {mimeType: file.mimetype, data: imgBase64 } },
            ]
            
        });

        res.json({ result: extractGeneratedText(aiResponse) });

    } catch (err) {
        res.status(500).json({ message: err.message });
    }
}
);

app.listen(DEFAULT_PORT, () => {
    console.log("Ada server coy");
    console.log(`Server berjalan di http://localhost:${DEFAULT_PORT}`);
});

