import { Link } from "react-router-dom";
import { card, primaryButton } from "../components/ui";

function NotFoundPage() {
  return (
    <section className={`mx-auto w-full max-w-xl text-center ${card}`}>
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-space-cadet/60">Erreur 404</p>
      <h1 className="mt-2 text-2xl font-bold text-space-cadet">Page introuvable</h1>
      <p className="mt-2 text-space-cadet/70">Le lien que vous avez suivi n'existe pas ou a été déplacé.</p>
      <Link to="/" className={`${primaryButton} mt-6`}>
        Retour à l'accueil
      </Link>
    </section>
  );
}

export default NotFoundPage;
