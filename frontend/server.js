import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Initialize official Google Gen AI Client
// It automatically handles process.env.GEMINI_API_KEY
const ai = new GoogleGenAI({});

app.post('/api/parse-expense', async (req, res) => {
    const { textInput } = req.body;

    if (!textInput || textInput.trim() === "") {
        return res.status(400).json({ error: "Input text is required" });
    }

    try {
        const prompt = `
        You are a structured financial parsing assistant. 
        Analyze the following raw expense statement from a student and extract the exact fields into a valid JSON object.
        
        Raw Statement: "${textInput}"
        
        Rules:
        1. "amount": Must be an integer or float representing the value in Indian Rupees (INR). Attempt to infer numerical value if typed out (e.g., "four hundred bucks" -> 400). Default to 0 if missing.
        2. "category": Must match one of these strict strings: "Food", "Subscriptions", "Transport", or "Miscellaneous".
        3. "merchant": The provider or venue (e.g., "Zomato", "Netflix", "Uber", "College Canteen"). If no clear merchant is visible, default to "General".
        
        Respond with ONLY the raw minified JSON block matching this structural format:
        {"amount": 450, "category": "Food", "merchant": "Zomato"}
        `;

        // Request execution utilizing gemini-1.5-flash
        const response = await ai.models.generateContent({
            model: 'gemini-1.5-flash',
            contents: prompt,
            // Configure system to ensure the model responds with structured JSON formats
            config: {
                responseMimeType: "application/json"
            }
        });

        // Safely parse Gemini structural JSON output
        const cleanJsonOutput = JSON.parse(response.text.trim());
        
        res.json(cleanJsonOutput);

    } catch (error) {
        console.error("Gemini API Error:", error);
        res.status(500).json({ error: "Failed to parse text with AI service." });
    }
});

// Serve frontend client if index.html is local
app.use(express.static('.'));

app.listen(PORT, () => {
    console.log(`🚀 FinAI Server active on http://localhost:${PORT}`);
});