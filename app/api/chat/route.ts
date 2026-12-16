import { NextResponse } from "next/server";
import { z } from "zod";
import { SYSTEM_PROMPT } from "../../../lib/chat-knowledge";
import { generateFallbackReply } from "../../../lib/chat-fallback";

export const runtime = "nodejs";

// Model utama dari GEMINI_MODEL atau fallback ke daftar model ringan jika terjadi 503 high demand.
const PRIMARY_MODEL = process.env.GEMINI_MODEL?.trim() || "gemini-flash-lite-latest";
const FALLBACK_MODELS = [
    PRIMARY_MODEL,
    "gemini-2.5-flash",
    "gemini-2.5-flash-lite",
    "gemini-2.0-flash",
].filter((model, index, arr) => arr.indexOf(model) === index);

function getModelUrl(model: string): string {
    return `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
}

const bodySchema = z.object({
    messages: z
        .array(
            z.object({
                role: z.enum(["user", "assistant"]),
                content: z.string().trim().min(1).max(3000),
            })
        )
        .min(1)
        .max(30),
});

// Pembatas sederhana: maks 20 pesan per menit per IP (disimpan di memori server).
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 20;
const hits = new Map<string, number[]>();

function isRateLimited(key: string): boolean {
    const now = Date.now();
    const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
    recent.push(now);
    hits.set(key, recent);

    if (hits.size > 5000) {
        hits.forEach((times, k) => {
            if (times.every((t) => now - t >= WINDOW_MS)) hits.delete(k);
        });
    }
    return recent.length > MAX_PER_WINDOW;
}

export async function POST(req: Request) {
    const ip =
        req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    if (isRateLimited(ip)) {
        return NextResponse.json(
            { error: "Terlalu banyak pesan. Coba lagi sebentar lagi." },
            { status: 429 }
        );
    }

    let json: unknown;
    try {
        json = await req.json();
    } catch {
        return NextResponse.json({ error: "Pesan tidak valid." }, { status: 400 });
    }

    const parsed = bodySchema.safeParse(json);
    if (!parsed.success) {
        return NextResponse.json({ error: "Pesan tidak valid." }, { status: 400 });
    }

    // Ambil 12 pesan terakhir; percakapan harus diawali pesan pelanggan.
    let messages = parsed.data.messages.slice(-12);
    while (messages.length > 0 && messages[0].role !== "user") {
        messages = messages.slice(1);
    }
    if (messages.length === 0) {
        return NextResponse.json({ error: "Pesan tidak valid." }, { status: 400 });
    }

    const lastUserMessage =
        [...messages].reverse().find((m) => m.role === "user")?.content ?? "";

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
        return NextResponse.json({
            reply: generateFallbackReply(lastUserMessage, messages),
        });
    }

    try {
        const requestPayload = JSON.stringify({
            systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
            // Gemini memakai peran "model", bukan "assistant".
            contents: messages.map((m) => ({
                role: m.role === "assistant" ? "model" : "user",
                parts: [{ text: m.content }],
            })),
            generationConfig: {
                maxOutputTokens: 1024,
                temperature: 0.4,
            },
        });

        for (const model of FALLBACK_MODELS) {
            const res = await fetch(getModelUrl(model), {
                method: "POST",
                headers: {
                    "content-type": "application/json",
                    "x-goog-api-key": apiKey,
                },
                body: requestPayload,
                signal: AbortSignal.timeout(20_000),
            });

            if (res.status === 429) {
                console.warn(`Gemini API rate limited (${model}), menggunakan fallback lokal.`);
                return NextResponse.json({
                    reply: generateFallbackReply(lastUserMessage, messages),
                });
            }

            if (!res.ok) {
                console.error(`Gemini API error (${model}):`, res.status, await res.text());
                if (res.status === 503 || res.status === 404 || res.status === 500) {
                    continue;
                }
                return NextResponse.json({
                    reply: generateFallbackReply(lastUserMessage, messages),
                });
            }

            const data = (await res.json()) as {
                candidates?: { content?: { parts?: { text?: string }[] } }[];
            };
            const reply = (data.candidates?.[0]?.content?.parts ?? [])
                .map((part) => part.text ?? "")
                .join("")
                .trim();

            if (!reply) {
                continue;
            }

            return NextResponse.json({ reply });
        }

        return NextResponse.json({
            reply: generateFallbackReply(lastUserMessage, messages),
        });
    } catch (err) {
        console.error("Chat route error, menggunakan fallback lokal:", err);
        return NextResponse.json({
            reply: generateFallbackReply(lastUserMessage, messages),
        });
    }
}