import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Bot, LoaderCircle, MessageCircle, RotateCcw, Send, Sparkles, X } from "lucide-react";
import { errorMessage } from "../../services/api/client";
import { sendChatMessage } from "../../services/chatService";

interface ChatMessage {
  role: "user" | "assistant";
  text: string;
  id: number;
}

const WELCOME_MESSAGE =
  "Bonjour ! Je suis l’assistant KAKO. Je peux vous guider pour trouver un article, publier une annonce ou utiliser votre panier et vos commandes.";

const QUICK_PROMPTS = [
  "Comment publier une annonce ?",
  "Comment fonctionne le paiement ?",
  "Comment négocier le prix d’un article ?",
];

function ChatAssistant() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([{ id: 0, role: "assistant", text: WELCOME_MESSAGE }]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const nextId = useRef(1);
  const inputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, loading, error]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = input.trim();
    if (!text || loading) return;

    const userMessage: ChatMessage = { id: nextId.current++, role: "user", text };
    setMessages((current) => [...current, userMessage]);
    setInput("");
    setError("");
    setLoading(true);

    try {
      const answer = await sendChatMessage(text);
      setMessages((current) => [...current, { id: nextId.current++, role: "assistant", text: answer }]);
    } catch (requestError) {
      setError(errorMessage(requestError));
      setInput(text);
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setMessages([{ id: nextId.current++, role: "assistant", text: WELCOME_MESSAGE }]);
    setError("");
    setInput("");
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 sm:bottom-6 sm:right-6">
      {open && (
        <section
          role="dialog"
          aria-label="Assistant KAKO"
          className="mb-3 flex h-[min(640px,calc(100dvh-7rem))] max-h-[78vh] w-[min(400px,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl border border-space-cadet/10 bg-white shadow-2xl shadow-space-cadet/20"
        >
          <header className="flex items-center justify-between bg-space-cadet px-5 py-4 text-white">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/10 text-gargoyle-gas">
                <Sparkles size={20} aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display font-bold">KAKO Assistant</h2>
                <p className="text-xs text-white/70">Votre guide marketplace</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={reset}
                aria-label="Nouvelle conversation"
                title="Nouvelle conversation"
                className="rounded-xl p-2 text-white/80 transition hover:bg-white/10 hover:text-white"
              >
                <RotateCcw size={17} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fermer l’assistant"
                className="rounded-xl p-2 text-white/80 transition hover:bg-white/10 hover:text-white"
              >
                <X size={19} aria-hidden="true" />
              </button>
            </div>
          </header>

          <div className="flex-1 space-y-4 overflow-y-auto bg-[#f7f8fc] px-4 py-5" aria-live="polite">
            <div className="mb-2 flex items-center gap-2 text-[11px] font-medium text-space-cadet/50">
              <Bot size={14} aria-hidden="true" />
              Réponses basées sur les informations KAKO
            </div>
            {messages.map((message) => (
              <div key={message.id} className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}>
                <p
                  className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-6 ${
                    message.role === "user"
                      ? "rounded-br-md bg-space-cadet text-white"
                      : "rounded-bl-md border border-space-cadet/5 bg-white text-space-cadet shadow-sm"
                  }`}
                >
                  {message.text}
                </p>
              </div>
            ))}
            {messages.length === 1 && (
              <div className="space-y-2 pt-1">
                <p className="text-xs font-semibold text-space-cadet/55">Questions fréquentes</p>
                {QUICK_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => setInput(prompt)}
                    className="block rounded-full border border-space-cadet/10 bg-white px-3 py-2 text-left text-xs text-space-cadet transition hover:border-indigo-soft/40 hover:bg-indigo-soft/5"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}
            {loading && (
              <div className="flex items-center gap-2 text-sm text-space-cadet/60" role="status">
                <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />
                Recherche dans les informations KAKO…
              </div>
            )}
            {error && (
              <p role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                {error}
              </p>
            )}
            <div ref={bottomRef} />
          </div>

          <form onSubmit={submit} className="border-t border-space-cadet/10 bg-white p-3">
            <label htmlFor="kako-chat-input" className="sr-only">
              Votre message
            </label>
            <div className="flex items-center gap-2 rounded-2xl border border-space-cadet/15 bg-alice-blue p-1.5 focus-within:border-indigo-soft/60 focus-within:bg-white">
              <input
                ref={inputRef}
                id="kako-chat-input"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                maxLength={2000}
                placeholder="Posez votre question…"
                disabled={loading}
                className="min-w-0 flex-1 bg-transparent px-3 py-2 text-sm text-space-cadet outline-none placeholder:text-space-cadet/45 disabled:opacity-60"
              />
              <button
                type="submit"
                aria-label="Envoyer le message"
                disabled={loading || !input.trim()}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-space-cadet text-white transition hover:bg-indigo-soft disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Send size={17} aria-hidden="true" />
              </button>
            </div>
            <p className="mt-2 text-center text-[10px] text-space-cadet/45">
              Je réponds uniquement aux questions sur KAKO.
            </p>
          </form>
        </section>
      )}

      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-label={open ? "Fermer KAKO Assistant" : "Ouvrir KAKO Assistant"}
        className="ml-auto flex h-14 w-14 items-center justify-center rounded-full bg-space-cadet text-white shadow-xl shadow-space-cadet/25 transition hover:-translate-y-0.5 hover:bg-indigo-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-space-cadet"
      >
        {open ? <X size={23} aria-hidden="true" /> : <MessageCircle size={23} aria-hidden="true" />}
      </button>
    </div>
  );
}

export default ChatAssistant;
