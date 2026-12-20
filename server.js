import express from "express";
import cors from "cors";
import helmet from "helmet";
import multer from "multer";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config();
const app = express();
const port = process.env.PORT || 3000;
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use(express.static("."));

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 15 * 1024 * 1024, files: 1 } });

function getAI() {
  if (!process.env.GEMINI_API_KEY) {
    const e = new Error("GEMINI_API_KEY is not configured on the server.");
    e.status = 503;
    throw e;
  }
  return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "Cawiye AI", aiConfigured: Boolean(process.env.GEMINI_API_KEY) });
});

app.post("/api/chat", async (req, res) => {
  try {
    const message = String(req.body?.message || "").trim();
    if (!message) return res.status(400).json({ error: "Fariin geli." });
    if (message.length > 12000) return res.status(400).json({ error: "Fariintu way dheertahay." });
    const ai = getAI();
    const result = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
      contents: message,
      config: {
        systemInstruction: "You are Cawiye AI, a helpful assistant. Reply clearly and practically. If the user writes Somali, reply in Somali.",
        maxOutputTokens: 1200
      }
    });
    res.json({ reply: result.text || "Jawaab lama helin." });
  } catch (error) {
    console.error("Chat error:", error.message);
    res.status(error.status || 500).json({ error: error.status === 503 ? error.message : "Cawiye AI hadda jawaab ma soo saari karo. Hubi API key-ga iyo server-ka." });
  }
});

app.post("/api/analyze", upload.single("file"), (_req, res) => {
  res.status(501).json({ error: "Falanqaynta sawirka iyo PDF-ga wali lama hawlgelin." });
});

app.listen(port, () => console.log(`Cawiye AI server running on port ${port}`));
