import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import {
  ArrowLeft,
  CheckCheck,
  CircleDollarSign,
  Image as ImageIcon,
  LoaderCircle,
  MessageCircle,
  Search,
  Send,
  ShieldCheck,
  Tag,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { formatPrice } from "../lib/format";
import { errorMessage, imageUrl } from "../services/api/client";
import * as conversationService from "../services/conversationService";
import type { Conversation, ConversationMessage } from "../services/conversationService";

function getId(value: { _id: string } | string) {
  return typeof value === "string" ? value : value._id;
}

function previewMessage(conversation: Conversation) {
  const message = conversation.messages.at(-1);
  if (!message) return "Démarrer la conversation";
  const offer = message.propositionPrix === undefined ? "" : `Proposition : ${formatPrice(message.propositionPrix)}`;
  return [offer, message.texte].filter(Boolean).join(" · ") || "Nouveau message";
}

function messageTime(iso: string) {
  const date = new Date(iso);
  const today = new Date();
  if (date.toDateString() === today.toDateString()) {
    return date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  }
  return date.toLocaleDateString("fr-FR", { day: "2-digit", month: "short" });
}

function ConversationList({
  items,
  activeId,
  userId,
  search,
  onSearch,
  unreadOnly,
  onUnreadOnly,
}: {
  items: Conversation[];
  activeId?: string;
  userId: string;
  search: string;
  onSearch: (value: string) => void;
  unreadOnly: boolean;
  onUnreadOnly: () => void;
}) {
  const filtered = items.filter((item) => {
    const other = getId(item.acheteur) === userId ? item.vendeur : item.acheteur;
    const matchesText = `${item.produit.titre} ${other.nom} ${previewMessage(item)}`.toLocaleLowerCase("fr").includes(search.toLocaleLowerCase("fr"));
    return matchesText && (!unreadOnly || (item.unreadCount ?? 0) > 0);
  });

  return (
    <aside className={`flex min-h-0 flex-col overflow-hidden rounded-3xl border border-space-cadet/10 bg-white shadow-sm ${activeId ? "hidden lg:flex" : "flex"}`}>
      <div className="border-b border-space-cadet/10 bg-gradient-to-br from-space-cadet to-[#343e72] p-5 text-white sm:p-6">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-gargoyle-gas">Espace KAKO</p>
        <div className="mt-2 flex items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-extrabold">Messages</h1>
            <p className="mt-1 text-xs text-white/65">Vos échanges, au même endroit.</p>
          </div>
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 text-gargoyle-gas">
            <MessageCircle size={22} aria-hidden="true" />
          </span>
        </div>
      </div>

      <div className="space-y-3 border-b border-space-cadet/10 p-4">
        <label htmlFor="conversation-search" className="sr-only">Rechercher une conversation</label>
        <div className="flex items-center gap-2 rounded-xl border border-space-cadet/10 bg-alice-blue px-3">
          <Search size={16} className="shrink-0 text-space-cadet/45" aria-hidden="true" />
          <input
            id="conversation-search"
            type="search"
            value={search}
            onChange={(event) => onSearch(event.target.value)}
            placeholder="Rechercher un article ou un nom"
            className="min-w-0 flex-1 bg-transparent py-2.5 text-sm text-space-cadet outline-none placeholder:text-space-cadet/45"
          />
        </div>
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-semibold text-space-cadet/55">{items.length} conversation{items.length > 1 ? "s" : ""}</p>
          <button
            type="button"
            aria-pressed={unreadOnly}
            onClick={onUnreadOnly}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
              unreadOnly ? "bg-space-cadet text-white" : "bg-alice-blue text-space-cadet hover:bg-space-cadet/10"
            }`}
          >
            Non lus
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        {filtered.length ? (
          <ul className="space-y-1">
            {filtered.map((item) => {
              const isBuyer = getId(item.acheteur) === userId;
              const otherUser = isBuyer ? item.vendeur : item.acheteur;
              const lastMessage = item.messages.at(-1);
              const image = imageUrl(item.produit.images[0]);
              const selected = item._id === activeId;
              const unread = (item.unreadCount ?? 0) > 0;
              return (
                <li key={item._id}>
                  <Link
                    to={`/messages/${item._id}`}
                    aria-current={selected ? "page" : undefined}
                    className={`group flex items-center gap-3 rounded-2xl p-3 transition ${
                      selected ? "bg-alice-blue ring-1 ring-space-cadet/10" : "hover:bg-alice-blue/70"
                    }`}
                  >
                    <span className="relative h-12 w-12 shrink-0">
                      {image ? (
                        <img src={image} alt="" className="h-full w-full rounded-2xl object-cover" />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center rounded-2xl bg-gradient-to-br from-gargoyle-gas to-indigo-soft/25 text-space-cadet">
                          <ImageIcon size={19} aria-hidden="true" />
                        </span>
                      )}
                      <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-space-cadet text-[10px] font-bold text-white">
                        {otherUser.nom.slice(0, 1).toLocaleUpperCase("fr")}
                      </span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className={`truncate text-sm ${unread ? "font-bold text-space-cadet" : "font-semibold text-space-cadet/85"}`}>
                          {otherUser.nom}
                        </span>
                        <span className="shrink-0 text-[10px] text-space-cadet/45">
                          {lastMessage ? messageTime(lastMessage.createdAt) : ""}
                        </span>
                      </span>
                      <span className="mt-0.5 block truncate text-[11px] font-medium text-indigo-soft">{item.produit.titre}</span>
                      <span className="mt-1 flex items-center justify-between gap-2">
                        <span className={`truncate text-xs ${unread ? "font-semibold text-space-cadet/85" : "text-space-cadet/55"}`}>
                          {previewMessage(item)}
                        </span>
                        {unread && (
                          <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500 px-1 text-[10px] font-bold text-white">
                            {item.unreadCount}
                          </span>
                        )}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="px-5 py-10 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-alice-blue text-space-cadet/45">
              <MessageCircle size={21} aria-hidden="true" />
            </span>
            <p className="mt-3 text-sm font-semibold text-space-cadet">
              {items.length ? "Aucune conversation correspondante" : "Pas encore de messages"}
            </p>
            <p className="mt-1 text-xs leading-5 text-space-cadet/55">
              {items.length ? "Essayez une autre recherche ou affichez toutes les conversations." : "Contactez un vendeur depuis une annonce pour commencer à échanger."}
            </p>
            {!items.length && (
              <Link to="/" className="mt-4 inline-flex rounded-xl bg-space-cadet px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-soft">
                Parcourir les annonces
              </Link>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}

function MessagesPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [text, setText] = useState("");
  const [offer, setOffer] = useState("");
  const [showOffer, setShowOffer] = useState(false);
  const [search, setSearch] = useState("");
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    let inFlight = false;
    const load = async () => {
      if (inFlight) return;
      inFlight = true;
      try {
        const result = await conversationService.listConversations();
        if (!cancelled) {
          setConversations(result.map((item) => item._id === id ? { ...item, unreadCount: 0 } : item));
          setError("");
        }
      } catch (requestError) {
        if (!cancelled) setError(errorMessage(requestError));
      } finally {
        inFlight = false;
      }
    };

    void load();
    const interval = window.setInterval(() => void load(), 6000);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [id]);

  useEffect(() => {
    if (!id) {
      setConversation(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    let inFlight = false;
    const load = async () => {
      if (inFlight) return;
      inFlight = true;
      try {
        const result = await conversationService.getConversation(id);
        if (!cancelled) {
          setConversation(result);
          setError("");
          setLoading(false);
        }
      } catch (requestError) {
        if (!cancelled) {
          setConversation(null);
          setError(errorMessage(requestError));
          setLoading(false);
        }
      } finally {
        inFlight = false;
      }
    };

    setLoading(true);
    void load();
    const interval = window.setInterval(() => void load(), 4000);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [conversation?.messages.length]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!conversation || sending) return;
    const texte = text.trim();
    const propositionPrix = offer.trim() ? Number(offer) : undefined;
    if (!texte && propositionPrix === undefined) return;

    setSending(true);
    setError("");
    try {
      const updated = await conversationService.sendMessage(conversation._id, {
        ...(texte ? { texte } : {}),
        ...(propositionPrix === undefined ? {} : { propositionPrix }),
      });
      setConversation(updated);
      setText("");
      setOffer("");
      setShowOffer(false);
      setConversations((current) => [
        { ...updated, unreadCount: 0 },
        ...current.filter((item) => item._id !== updated._id),
      ]);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setSending(false);
    }
  };

  const activeConversation = conversation;
  const isBuyer = Boolean(activeConversation && getId(activeConversation.acheteur) === user?._id);
  const otherUser = activeConversation ? (isBuyer ? activeConversation.vendeur : activeConversation.acheteur) : null;
  const productImage = activeConversation ? imageUrl(activeConversation.produit.images[0]) : null;

  return (
    <div className={`grid w-full min-w-0 gap-4 lg:gap-5 ${id ? "lg:grid-cols-[320px_minmax(0,1fr)]" : "lg:grid-cols-[380px_minmax(0,1fr)]"}`}>
      <ConversationList
        items={conversations}
        activeId={id}
        userId={user?._id ?? ""}
        search={search}
        onSearch={setSearch}
        unreadOnly={unreadOnly}
        onUnreadOnly={() => setUnreadOnly((current) => !current)}
      />

      {!id ? (
        <section className="hidden min-h-[620px] flex-col items-center justify-center overflow-hidden rounded-3xl border border-space-cadet/10 bg-gradient-to-br from-alice-blue/70 via-white to-indigo-soft/10 p-10 text-center lg:flex">
          <span className="flex h-20 w-20 items-center justify-center rounded-[28px] bg-white text-indigo-soft shadow-lg shadow-space-cadet/10">
            <MessageCircle size={34} aria-hidden="true" />
          </span>
          <h2 className="mt-6 font-display text-2xl font-extrabold text-space-cadet">Vos échanges en toute confiance</h2>
          <p className="mt-2 max-w-sm text-sm leading-6 text-space-cadet/60">
            Choisissez une conversation pour reprendre vos échanges et discuter des articles ou de leur prix.
          </p>
          <span className="mt-5 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-semibold text-space-cadet/65">
            <ShieldCheck size={15} className="text-emerald-600" aria-hidden="true" />
            Restez prudent : ne partagez jamais vos codes secrets
          </span>
        </section>
      ) : loading ? (
        <section className="flex min-h-[520px] items-center justify-center gap-2 rounded-3xl border border-space-cadet/10 bg-white text-sm text-space-cadet/65">
          <LoaderCircle size={18} className="animate-spin" aria-hidden="true" />
          Chargement de la conversation…
        </section>
      ) : activeConversation && otherUser ? (
        <section className="flex h-[min(780px,calc(100dvh-8rem))] min-h-[540px] min-w-0 flex-col overflow-hidden rounded-3xl border border-space-cadet/10 bg-white shadow-sm">
          <header className="relative overflow-hidden border-b border-space-cadet/10 bg-white p-4 sm:px-6 sm:py-5">
            <div className="pointer-events-none absolute -right-10 -top-20 h-40 w-40 rounded-full bg-indigo-soft/10 blur-2xl" />
            <div className="relative flex items-center gap-3">
              <Link
                to="/messages"
                aria-label="Retour aux conversations"
                className="rounded-xl p-2 text-space-cadet transition hover:bg-alice-blue lg:hidden"
              >
                <ArrowLeft size={19} aria-hidden="true" />
              </Link>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-gargoyle-gas to-indigo-soft/20 font-bold text-space-cadet">
                {otherUser.nom.slice(0, 1).toLocaleUpperCase("fr")}
              </span>
              <div className="min-w-0 flex-1">
                <h1 className="truncate font-bold text-space-cadet">{otherUser.nom}</h1>
                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-emerald-700">
                  <ShieldCheck size={13} aria-hidden="true" />
                  Conversation KAKO
                </p>
              </div>
              <div className="hidden items-center gap-3 rounded-2xl bg-alice-blue/70 p-2.5 sm:flex">
                <span className="h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-white">
                  {productImage ? (
                    <img src={productImage} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <span className="flex h-full items-center justify-center text-space-cadet/35"><ImageIcon size={18} /></span>
                  )}
                </span>
                <span className="min-w-0 max-w-48">
                  <Link to={`/produits/${activeConversation.produit._id}`} className="block truncate text-xs font-semibold text-space-cadet hover:underline">
                    {activeConversation.produit.titre}
                  </Link>
                  <span className="mt-1 block text-xs font-bold text-indigo-soft">{formatPrice(activeConversation.produit.prix)}</span>
                </span>
              </div>
            </div>
            <Link to={`/produits/${activeConversation.produit._id}`} className="relative mt-3 block truncate text-xs text-space-cadet/55 hover:underline sm:hidden">
              Article : {activeConversation.produit.titre} · {formatPrice(activeConversation.produit.prix)}
            </Link>
          </header>

          <div className="flex items-center justify-center gap-2 border-b border-emerald-100 bg-emerald-50/70 px-4 py-2.5 text-center text-[11px] leading-4 text-emerald-900/75">
            <ShieldCheck size={14} className="shrink-0 text-emerald-700" aria-hidden="true" />
            Échangez ici et ne partagez jamais de mot de passe, code PIN ou code OTP.
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto bg-[#f7f8fc] px-4 py-5 sm:px-6" aria-live="polite">
            {activeConversation.messages.length === 0 && (
              <div className="mx-auto mt-8 max-w-sm text-center">
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-indigo-soft shadow-sm">
                  <MessageCircle size={23} aria-hidden="true" />
                </span>
                <p className="mt-3 text-sm font-semibold text-space-cadet">Lancez la discussion</p>
                <p className="mt-1 text-xs leading-5 text-space-cadet/55">Posez une question sur l’article ou envoyez votre première proposition.</p>
              </div>
            )}
            {activeConversation.messages.map((message: ConversationMessage) => {
              const ownMessage = getId(message.expediteur) === user?._id;
              return (
                <div key={message._id} className={`flex animate-rise ${ownMessage ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[88%] rounded-2xl px-4 py-3 shadow-sm sm:max-w-[76%] ${
                    ownMessage
                      ? "rounded-br-md bg-gradient-to-br from-space-cadet to-[#343e72] text-white"
                      : "rounded-bl-md border border-space-cadet/5 bg-white text-space-cadet"
                  }`}>
                    {message.propositionPrix !== undefined && (
                      <div className={`mb-2 flex items-center gap-2 rounded-xl px-3 py-2 ${
                        ownMessage ? "bg-white/10 text-gargoyle-gas" : "bg-emerald-50 text-emerald-800"
                      }`}>
                        <Tag size={15} aria-hidden="true" />
                        <span>
                          <span className="block text-[10px] font-semibold uppercase tracking-wide opacity-75">Proposition de prix</span>
                          <span className="text-sm font-extrabold">{formatPrice(message.propositionPrix)}</span>
                        </span>
                      </div>
                    )}
                    {message.texte && <p className="whitespace-pre-wrap text-sm leading-6">{message.texte}</p>}
                    <div className={`mt-1.5 flex items-center justify-end gap-1 text-[10px] ${ownMessage ? "text-white/55" : "text-space-cadet/40"}`}>
                      <time>{messageTime(message.createdAt)}</time>
                      {ownMessage && <CheckCheck size={13} aria-label="Envoyé" />}
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>

          {error && <p role="alert" className="border-t border-rose-100 bg-rose-50 px-4 py-2 text-xs text-rose-800">{error}</p>}
          <form onSubmit={submit} className="border-t border-space-cadet/10 bg-white p-3 sm:p-4">
            {showOffer && (
              <div className="mb-2 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2">
                <CircleDollarSign size={17} className="shrink-0 text-emerald-700" aria-hidden="true" />
                <label htmlFor="offer-price" className="sr-only">Proposer un prix en FCFA</label>
                <input
                  id="offer-price"
                  type="number"
                  min="1"
                  step="1"
                  value={offer}
                  onChange={(event) => setOffer(event.target.value)}
                  placeholder="Votre proposition en FCFA"
                  className="min-w-0 flex-1 bg-transparent py-1 text-sm text-space-cadet outline-none placeholder:text-space-cadet/45"
                  autoFocus
                />
                <button type="button" onClick={() => { setShowOffer(false); setOffer(""); }} className="text-xs font-semibold text-space-cadet/55 hover:text-space-cadet">
                  Annuler
                </button>
              </div>
            )}
            <div className="flex items-end gap-2 rounded-2xl border border-space-cadet/10 bg-[#f7f8fc] p-1.5 transition focus-within:border-indigo-soft/45 focus-within:bg-white focus-within:shadow-sm">
              {!showOffer && (
                <button
                  type="button"
                  onClick={() => setShowOffer(true)}
                  aria-label="Ajouter une proposition de prix"
                  title="Proposer un prix"
                  className="mb-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-emerald-700 transition hover:bg-emerald-50"
                >
                  <CircleDollarSign size={19} aria-hidden="true" />
                </button>
              )}
              <label htmlFor="message-text" className="sr-only">Votre message</label>
              <textarea
                id="message-text"
                value={text}
                onChange={(event) => setText(event.target.value)}
                maxLength={2000}
                rows={1}
                placeholder="Écrivez votre message…"
                className="max-h-28 min-h-10 min-w-0 flex-1 resize-y bg-transparent px-2 py-2.5 text-sm text-space-cadet outline-none placeholder:text-space-cadet/45"
              />
              <button
                type="submit"
                aria-label="Envoyer le message ou la proposition"
                disabled={sending || (!text.trim() && !offer.trim())}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-space-cadet text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-indigo-soft disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {sending ? <LoaderCircle size={17} className="animate-spin" aria-hidden="true" /> : <Send size={17} aria-hidden="true" />}
              </button>
            </div>
            <p className="mt-2 text-center text-[10px] text-space-cadet/40">Vos messages sont actualisés automatiquement.</p>
          </form>
        </section>
      ) : (
        <section className="flex min-h-[520px] flex-col items-center justify-center rounded-3xl border border-space-cadet/10 bg-white p-8 text-center">
          <MessageCircle size={28} className="text-space-cadet/40" aria-hidden="true" />
          <p role="alert" className="mt-3 text-sm text-space-cadet/65">{error || "Conversation introuvable."}</p>
          <Link to="/messages" className="mt-4 rounded-xl bg-space-cadet px-4 py-2 text-sm font-semibold text-white">Retour aux conversations</Link>
        </section>
      )}
    </div>
  );
}

export default MessagesPage;
