"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, MessageCircle, Send, X } from "lucide-react";
import {
  buildAdminWhatsappUrl,
  DEFAULT_BOUQUET_WHATSAPP_MESSAGE,
  resolveAdminWhatsApp,
} from "@/lib/whatsapp";

type Msg = { role: "user" | "assistant"; content: string; handoff?: boolean };

const HANDOFF_TAG = "[[ADMIN]]";
const GREETING =
  "Halo! Saya asisten Florist & Hampers. Mau tanya soal hadiah, cara merakit buket, atau pengiriman?";
const SUGGESTIONS = [
  "Hadiah apa saja yang tersedia?",
  "Bagaimana cara Rakit Kadomu?",
  "Berapa ongkos kirimnya?",
  "Bagaimana cara lacak pesanan?",
];

function waLink(note: string, adminWhatsapp?: string) {
  const text = note
    ? `Halo Admin Florist & Hampers, saya butuh bantuan terkait pemesanan buket. ${note}`
    : DEFAULT_BOUQUET_WHATSAPP_MESSAGE;
  return buildAdminWhatsappUrl(text, adminWhatsapp);
}

export default function ChatWidget({
  adminWhatsapp,
}: {
  adminWhatsapp?: string;
}) {
  const resolvedWaNumber = resolveAdminWhatsApp(adminWhatsapp);
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages, loading, open]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  const lastUserMessage =
    [...messages].reverse().find((m) => m.role === "user")?.content ?? "";

  async function send(text: string) {
    const content = text.trim();
    if (!content || loading) return;

    const next: Msg[] = [...messages, { role: "user", content }];
    setMessages(next);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: next.map(({ role, content }) => ({ role, content })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Gagal memuat jawaban.");

      const raw: string = data.reply ?? "";
      const handoff = raw.includes(HANDOFF_TAG);
      const reply = raw.split(HANDOFF_TAG).join("").trim();
      setMessages([...next, { role: "assistant", content: reply, handoff }]);
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : "Asisten sedang bermasalah. Coba lagi nanti.";
      setMessages([
        ...next,
        {
          role: "assistant",
          content: `${message} Kamu juga bisa langsung menghubungi admin lewat WhatsApp.`,
          handoff: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      ref={containerRef}
      className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-3"
    >
      {open && (
        <section
          role="dialog"
          aria-label="Chat dengan asisten Florist & Hampers"
          className="flex h-[min(32rem,calc(100dvh-6rem))] w-[min(22rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-rose-100 bg-white shadow-xl animate-pop-in"
        >
          <header className="flex items-center justify-between border-b border-rose-100 px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-slate-900">
                Asisten Florist & Hampers
              </p>
              <p className="text-xs text-slate-500">
                Jawaban otomatis, bisa dilanjut ke admin
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Tutup chat"
              className="rounded-full p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
            >
              <X className="h-4 w-4" />
            </button>
          </header>

          <div
            className="flex-1 space-y-3 overflow-y-auto px-4 py-3"
            aria-live="polite"
          >
            <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-bl-md bg-rose-50 px-3 py-2 text-sm text-slate-800">
              {GREETING}
            </div>

            {messages.length === 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => send(s)}
                    className="rounded-full border border-rose-200 px-3 py-1.5 text-left text-xs text-rose-700 hover:bg-rose-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}

            {messages.map((m, i) => (
              <div
                key={i}
                className={
                  m.role === "user"
                    ? "flex justify-end animate-pop-in"
                    : "flex animate-pop-in"
                }
              >
                <div className="max-w-[85%]">
                  <div
                    className={
                      m.role === "user"
                        ? "whitespace-pre-wrap rounded-2xl rounded-br-md bg-rose-600 px-3 py-2 text-sm text-white"
                        : "whitespace-pre-wrap rounded-2xl rounded-bl-md bg-rose-50 px-3 py-2 text-sm text-slate-800"
                    }
                  >
                    {m.content}
                  </div>
                  {m.handoff && resolvedWaNumber && (
                    <a
                      href={waLink(lastUserMessage, resolvedWaNumber)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      Lanjut chat WhatsApp Admin
                    </a>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Sedang mengetik...
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="flex items-center gap-2 border-t border-rose-100 p-3"
          >
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={500}
              placeholder="Tulis pertanyaanmu"
              aria-label="Tulis pertanyaanmu"
              className="min-w-0 flex-1 rounded-full border border-slate-200 px-4 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-rose-400 focus:outline-none focus:ring-2 focus:ring-rose-200"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Kirim pesan"
              className="rounded-full bg-rose-600 p-2.5 text-white hover:bg-rose-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Tutup chat" : "Buka chat bantuan"}
        aria-expanded={open}
        className={`group flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-tr from-rose-600 to-pink-500 text-white shadow-lg hover:from-rose-700 hover:to-pink-600 hover:scale-110 active:scale-95 transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2 ${
          open ? "" : "animate-soft-halo"
        }`}
      >
        {open ? (
          <X className="h-6 w-6 transition-transform duration-200 group-hover:rotate-90" />
        ) : (
          <MessageCircle className="h-6 w-6 transition-transform duration-200 group-hover:scale-110" />
        )}
      </button>
    </div>
  );
}