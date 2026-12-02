import { useEffect, useRef, useState } from "react";
import { Bell, Menu, X } from "lucide-react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { errorMessage } from "../../services/api/client";
import * as conversationService from "../../services/conversationService";
import type { Conversation } from "../../services/conversationService";
import Footer from "./Footer";
import Logo from "./Logo";
import SearchBar from "./SearchBar";
import UserNav from "./UserNav";
import ChatAssistant from "../chat/ChatAssistant";

const NAV_LINKS = [
  { label: "Découvrir", to: "/#trouvailles" },
  { label: "Catégories", to: "/#categories" },
  { label: "Vendre un article", to: "/vendre" },
];

const navLinkClass =
  "rounded-full px-4 py-2 text-sm font-medium text-space-cadet/75 transition hover:bg-alice-blue";

type MessageNotice =
  | { kind: "message"; conversation: Conversation }
  | { kind: "error"; text: string };

function AppLayout() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [notice, setNotice] = useState<MessageNotice | null>(null);
  const seenLatest = useRef(new Map<string, string>());
  const initializedForUser = useRef<string | null>(null);
  const isHome = pathname === "/";

  useEffect(() => {
    if (!user) {
      setUnreadMessages(0);
      setNotice(null);
      seenLatest.current.clear();
      initializedForUser.current = null;
      return;
    }

    let cancelled = false;
    let inFlight = false;
    const loadNotifications = async () => {
      if (inFlight) return;
      inFlight = true;
      try {
        const conversations = await conversationService.listConversations();
        if (cancelled) return;
        setUnreadMessages(conversations.reduce((total, item) => total + (item.unreadCount ?? 0), 0));

        const firstLoad = initializedForUser.current !== user._id;
        const newestByConversation = new Map<string, string>();
        let incoming: Conversation | undefined;
        for (const conversation of conversations) {
          const message = conversation.messages.at(-1);
          if (!message) continue;
          newestByConversation.set(conversation._id, message._id);
          const senderId = typeof message.expediteur === "string" ? message.expediteur : message.expediteur._id;
          if (
            !firstLoad &&
            conversation.unreadCount &&
            senderId !== user._id &&
            seenLatest.current.get(conversation._id) !== message._id &&
            pathname !== `/messages/${conversation._id}`
          ) {
            incoming = conversation;
          }
        }
        seenLatest.current = newestByConversation;
        initializedForUser.current = user._id;
        if (incoming) setNotice({ kind: "message", conversation: incoming });
      } catch (requestError) {
        if (!cancelled) setNotice({ kind: "error", text: errorMessage(requestError) });
      } finally {
        inFlight = false;
      }
    };

    void loadNotifications();
    const interval = window.setInterval(() => void loadNotifications(), 6000);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [user?._id, pathname]);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(null), 7000);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  // Referme le menu mobile à chaque changement de page
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  // Nouvelle page : on repart du haut (les liens #ancre sont gérés par la page d'accueil)
  useEffect(() => {
    if (!window.location.hash) window.scrollTo({ top: 0 });
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <div className="bg-space-cadet px-4 py-2 text-center text-xs text-white sm:text-[13px]">
        <span aria-hidden="true">♻️ </span>
        La seconde vie des bonnes trouvailles ·{" "}
        <strong className="font-semibold text-gargoyle-gas">Achetez malin. Vendez simplement.</strong>
      </div>

      <header className="sticky top-0 z-40 border-b border-space-cadet/10 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-[1440px] items-center gap-2 px-3 py-2.5 sm:gap-3 sm:px-6 sm:py-3 lg:gap-4 lg:px-10">
          <Logo />

          <nav aria-label="Navigation principale" className="hidden shrink-0 items-center gap-0.5 xl:flex">
            {NAV_LINKS.map((link) => (
              <Link key={link.label} to={link.to} className={navLinkClass}>
                {link.label}
              </Link>
            ))}
          </nav>

          <SearchBar className="mx-auto hidden min-w-0 flex-1 max-w-xl md:flex" />

          <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2 md:ml-0">
            <UserNav unreadMessages={unreadMessages} />
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              aria-label={menuOpen ? "Fermer le menu" : "Ouvrir le menu"}
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-space-cadet/10 bg-white text-space-cadet transition hover:bg-alice-blue sm:h-10 sm:w-10 sm:rounded-2xl xl:hidden"
            >
              {menuOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
            </button>
          </div>
        </div>

        <div className="px-3 pb-2.5 sm:px-6 sm:pb-3 md:hidden">
          <SearchBar className="flex w-full" />
        </div>

        {menuOpen && (
          <nav
            id="mobile-menu"
            aria-label="Menu mobile"
            className="animate-rise border-t border-space-cadet/10 bg-white px-4 py-3 sm:px-6 xl:hidden"
          >
            <ul className="space-y-1">
              {NAV_LINKS.map((link) => (
                <li key={link.label}>
                  <Link to={link.to} className={`block ${navLinkClass}`} onClick={() => setMenuOpen(false)}>
                    {link.label}
                  </Link>
                </li>
              ))}
              {!user && (
                <>
                  <li>
                    <Link to="/connexion" className={`block ${navLinkClass}`} onClick={() => setMenuOpen(false)}>
                      Connexion
                    </Link>
                  </li>
                  <li>
                    <Link to="/inscription" className={`block ${navLinkClass}`} onClick={() => setMenuOpen(false)}>
                      Créer un compte
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </nav>
        )}
      </header>

      <main
        className={
          isHome
            ? "w-full min-w-0 flex-1"
            : "mx-auto flex w-full min-w-0 max-w-6xl flex-1 items-start px-4 py-8 sm:px-8 sm:py-14"
        }
      >
        <Outlet />
      </main>

      <Footer />
      <ChatAssistant />
      {notice && (
        <div className="fixed right-4 top-24 z-[60] w-[min(380px,calc(100vw-2rem))] animate-rise">
          {notice.kind === "message" ? (
            <div className="flex items-start gap-3 rounded-2xl border border-space-cadet/10 bg-white p-4 shadow-2xl shadow-space-cadet/20" role="status">
              <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gargoyle-gas text-space-cadet">
                <Bell size={18} aria-hidden="true" />
                <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-500" />
              </span>
              <Link
                to={`/messages/${notice.conversation._id}`}
                onClick={() => setNotice(null)}
                className="min-w-0 flex-1 transition hover:opacity-75"
              >
                <span className="block text-xs font-bold uppercase tracking-wide text-indigo-soft">Nouveau message</span>
                <span className="mt-1 block truncate text-sm font-semibold text-space-cadet">
                  {notice.conversation.produit.titre}
                </span>
                <span className="mt-0.5 block truncate text-xs text-space-cadet/65">
                  {notice.conversation.messages.at(-1)?.texte ||
                    (notice.conversation.messages.at(-1)?.propositionPrix
                      ? `Proposition : ${new Intl.NumberFormat("fr-FR").format(notice.conversation.messages.at(-1)?.propositionPrix ?? 0)} F CFA`
                      : "Ouvrir la conversation")}
                </span>
              </Link>
              <button
                type="button"
                aria-label="Fermer la notification"
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  setNotice(null);
                }}
                className="rounded-lg p-1 text-space-cadet/45 hover:bg-alice-blue hover:text-space-cadet"
              >
                <X size={15} aria-hidden="true" />
              </button>
            </div>
          ) : (
            <div className="rounded-2xl border border-rose-200 bg-white p-4 text-sm text-rose-800 shadow-xl" role="alert">
              Les notifications de messages sont temporairement indisponibles : {notice.text}
              <button type="button" onClick={() => setNotice(null)} className="ml-2 font-semibold underline">Fermer</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default AppLayout;