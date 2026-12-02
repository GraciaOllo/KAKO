import { useEffect, useState } from "react";
import { MessageCircle, ShieldCheck, Sparkles, X } from "lucide-react";
import { Link } from "react-router-dom";
import Logo from "./Logo";

type InfoKey = "securite" | "apropos" | "confidentialite" | "cookies";

interface FooterLink {
  label: string;
  to?: string;
  info?: InfoKey;
}

const INFO_CONTENT: Record<InfoKey, { title: string; subtitle: string; points: string[] }> = {
  securite: {
    title: "Conseils de sécurité",
    subtitle: "Achetez et vendez sereinement entre particuliers au Cameroun.",
    points: [
      "Privilégiez toujours une rencontre en lieu public et fréquenté pour remettre ou vérifier l'article.",
      "Inspectez l'objet (état général, fonctionnement, accessoires) avant de valider votre paiement.",
      "Méfiez-vous des prix anormalement bas et ne partagez jamais vos codes secrets Mobile Money ou bancaires.",
      "En cas d'annonce suspecte, signalez-la à l'équipe de modération KAKO.",
    ],
  },
  apropos: {
    title: "Notre histoire",
    subtitle: "Donner une seconde vie aux objets du quotidien, localement.",
    points: [
      "KAKO est née pour faciliter l'achat et la vente d'articles de seconde main entre particuliers à Yaoundé, Douala, Bafoussam et partout au Cameroun.",
      "Notre mission : réduire le gaspillage, rendre les bonnes trouvailles accessibles à prix doux et permettre à chacun de valoriser ce qu'il n'utilise plus.",
      "Chaque annonce est vérifiée et modérée pour maintenir un catalogue clair, fiable et agréable.",
    ],
  },
  confidentialite: {
    title: "Confidentialité",
    subtitle: "Protection de vos données personnelles sur KAKO.",
    points: [
      "Nous collectons uniquement les informations nécessaires à la création de votre compte, la publication de vos annonces et le suivi de vos commandes.",
      "Votre mot de passe est chiffré et vos coordonnées ne sont jamais revendues à des tiers.",
      "Vous pouvez modifier ou mettre à jour vos informations à tout moment depuis votre espace Profil.",
    ],
  },
  cookies: {
    title: "Préférences cookies",
    subtitle: "Stockage local utilisé par l'application.",
    points: [
      "Session utilisateur : conserve votre connexion de manière sécurisée lors de votre navigation.",
      "Favoris locaux : enregistre vos articles coup de cœur directement dans votre navigateur sans suivi publicitaire.",
      "Aucun cookie publicitaire tiers n'est utilisé sur KAKO.",
    ],
  },
};

const COLUMNS: { title: string; links: FooterLink[] }[] = [
  {
    title: "Explorer",
    links: [
      { label: "Tous les articles", to: "/#trouvailles" },
      { label: "Catégories", to: "/#categories" },
      { label: "À Yaoundé", to: "/?ville=Yaound%C3%A9#trouvailles" },
      { label: "À Douala", to: "/?ville=Douala#trouvailles" },
    ],
  },
  {
    title: "Vendre sur KAKO",
    links: [
      { label: "Publier une annonce", to: "/vendre" },
      { label: "Mes annonces", to: "/mes-annonces" },
      { label: "Conseils de sécurité", info: "securite" },
    ],
  },
  {
    title: "À propos",
    links: [
      { label: "Notre histoire", info: "apropos" },
      { label: "Confidentialité", info: "confidentialite" },
      { label: "Préférences cookies", info: "cookies" },
    ],
  },
];

function Footer() {
  const [activeInfo, setActiveInfo] = useState<InfoKey | null>(null);

  useEffect(() => {
    if (!activeInfo) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActiveInfo(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [activeInfo]);

  const modal = activeInfo ? INFO_CONTENT[activeInfo] : null;

  return (
    <footer className="border-t border-space-cadet/10 bg-[#f7fafd]">
      <div className="mx-auto grid w-full max-w-[1440px] gap-10 px-4 py-12 sm:px-6 sm:py-14 md:grid-cols-2 lg:grid-cols-[1.45fr_1fr_1fr_1fr] lg:px-10">
        <div className="max-w-sm">
          <Logo stacked />
          <p className="mt-4 text-sm leading-6 text-space-cadet/65">
            La marketplace camerounaise pour donner une seconde vie aux objets. Trouvez la bonne affaire, vendez ce
            que vous n'utilisez plus et faites circuler les trouvailles.
          </p>
          <a
            href="https://wa.me/237694803404?text=Bonjour%20KAKO%2C%20j%E2%80%99ai%20besoin%20d%E2%80%99aide."
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
          >
            <MessageCircle size={17} aria-hidden="true" />
            Contacter KAKO sur WhatsApp
          </a>
          <p className="mt-1.5 text-xs text-space-cadet/55">694 803 404</p>
        </div>

        {COLUMNS.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <h2 className="font-display text-sm font-bold text-space-cadet">{column.title}</h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {column.links.map((link) => (
                <li key={link.label}>
                  {link.to ? (
                    <Link
                      to={link.to}
                      className="text-space-cadet/65 transition hover:text-space-cadet hover:underline"
                    >
                      {link.label}
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => link.info && setActiveInfo(link.info)}
                      className="cursor-pointer text-left text-space-cadet/65 transition hover:text-space-cadet hover:underline"
                    >
                      {link.label}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="border-t border-space-cadet/10">
        <p className="mx-auto w-full max-w-[1440px] px-4 py-5 text-xs text-space-cadet/55 sm:px-6 sm:text-sm lg:px-10">
          © {new Date().getFullYear()} KAKO · La seconde vie des bonnes trouvailles · Cameroun
        </p>
      </div>

      {modal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="footer-info-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-space-cadet/45 p-4 backdrop-blur-xs"
          onClick={() => setActiveInfo(null)}
        >
          <div
            className="w-full max-w-lg animate-rise rounded-3xl border border-space-cadet/10 bg-white p-6 shadow-2xl sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-alice-blue text-space-cadet">
                  {activeInfo === "securite" ? (
                    <ShieldCheck size={20} aria-hidden="true" />
                  ) : (
                    <Sparkles size={20} aria-hidden="true" />
                  )}
                </span>
                <div>
                  <h3 id="footer-info-title" className="font-display text-xl font-bold text-space-cadet">
                    {modal.title}
                  </h3>
                  <p className="text-sm text-space-cadet/65">{modal.subtitle}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveInfo(null)}
                aria-label="Fermer"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-space-cadet/10 text-space-cadet/70 transition hover:bg-alice-blue hover:text-space-cadet"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <ul className="mt-5 space-y-3 text-sm leading-6 text-space-cadet/80">
              {modal.points.map((point) => (
                <li key={point} className="flex gap-2.5">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gargoyle-gas ring-2 ring-space-cadet/20" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setActiveInfo(null)}
                className="rounded-xl bg-space-cadet px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-space-cadet/90"
              >
                Compris
              </button>
            </div>
          </div>
        </div>
      )}
    </footer>
  );
}

export default Footer;
