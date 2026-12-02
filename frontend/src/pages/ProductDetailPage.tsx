import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { AlertTriangle, ArrowLeft, MapPin, MessageCircle, Minus, Plus, ShoppingCart, User as UserIcon, X } from "lucide-react";
import ProductImage from "../components/products/ProductImage";
import { Alert, accentButton, card, primaryButton, secondaryButton } from "../components/ui";
import { useAuth } from "../contexts/AuthContext";
import { useCart } from "../contexts/CartContext";
import { formatDate, formatPrice } from "../lib/format";
import { CONDITION_LABELS } from "../lib/labels";
import { ApiError, errorMessage } from "../services/api/client";
import * as productService from "../services/productService";
import * as conversationService from "../services/conversationService";
import * as reportService from "../services/reportService";
import type { ReportReason } from "../services/reportService";
import type { Product } from "../types";

// Page détail d'une annonce : galerie, informations, vendeur et ajout au panier
function ProductDetailPage() {
  const { id = "" } = useParams();
  const { user } = useAuth();
  const { addToCart } = useCart();
  const navigate = useNavigate();
  const location = useLocation();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [startingConversation, setStartingConversation] = useState(false);
  const [conversationError, setConversationError] = useState("");
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState<ReportReason>("FAUSSE_ANNONCE");
  const [reportDetails, setReportDetails] = useState("");
  const [submittingReport, setSubmittingReport] = useState(false);
  const [reportFeedback, setReportFeedback] = useState("");
  const [feedback, setFeedback] = useState<{ kind: "error" | "success"; text: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    setSelected(0);
    setQuantity(1);
    setFeedback(null);
    productService
      .getProduct(id)
      .then((data) => {
        if (!cancelled) setProduct(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setProduct(null);
          setError(errorMessage(err));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) return <p className="w-full text-center text-space-cadet/70">Chargement de l'annonce…</p>;

  if (!product) {
    return (
      <section className={`mx-auto w-full max-w-xl text-center ${card}`}>
        <h1 className="text-2xl font-bold text-space-cadet">Annonce introuvable</h1>
        <p className="mt-2 text-space-cadet/70">{error || "Cette annonce n'existe plus ou n'est plus en ligne."}</p>
        <Link to="/" className={`${primaryButton} mt-6`}>
          Retour au catalogue
        </Link>
      </section>
    );
  }

  const seller = typeof product.vendeur === "object" ? product.vendeur : null;
  const category = typeof product.categorie === "object" ? product.categorie : null;
  const isOwner = Boolean(user && seller && user._id === seller._id);
  const available = product.statut === "PUBLIE" && product.quantite > 0;
  const maxQuantity = Math.max(product.quantite, 1);

  const handleAdd = async () => {
    setFeedback(null);
    setAdding(true);
    try {
      await addToCart(product._id, quantity);
      setFeedback({ kind: "success", text: "Article ajouté à votre panier." });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        navigate("/connexion", { state: { from: location.pathname } });
        return;
      }
      setFeedback({ kind: "error", text: errorMessage(err) });
    } finally {
      setAdding(false);
    }
  };

  const handleContactSeller = async () => {
    if (!user) {
      navigate("/connexion", { state: { from: location.pathname } });
      return;
    }

    setConversationError("");
    setStartingConversation(true);
    try {
      const conversation = await conversationService.startConversation(product._id);
      navigate(`/messages/${conversation._id}`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        navigate("/connexion", { state: { from: location.pathname } });
        return;
      }
      setConversationError(errorMessage(err));
    } finally {
      setStartingConversation(false);
    }
  };

  const handleReport = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user) {
      navigate("/connexion", { state: { from: location.pathname } });
      return;
    }

    setSubmittingReport(true);
    setReportFeedback("");
    try {
      const response = await reportService.createReport(product._id, reportReason, reportDetails);
      setReportFeedback(response.message);
      setReportOpen(false);
      setReportDetails("");
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        navigate("/connexion", { state: { from: location.pathname } });
        return;
      }
      setReportFeedback(errorMessage(err));
    } finally {
      setSubmittingReport(false);
    }
  };

  return (
    <div className="w-full space-y-5">
      <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-space-cadet/70 hover:text-space-cadet">
        <ArrowLeft size={16} aria-hidden="true" />
        Retour au catalogue
      </Link>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <section className={`${card} !p-4 sm:!p-5`} aria-label="Photos de l'annonce">
          <div className="aspect-[4/3] overflow-hidden rounded-2xl bg-alice-blue">
            <ProductImage path={product.images[selected]} alt={product.titre} className="h-full w-full" />
          </div>
          {product.images.length > 1 && (
            <ul className="mt-3 grid grid-cols-5 gap-2 sm:grid-cols-6">
              {product.images.map((path, index) => (
                <li key={path}>
                  <button
                    type="button"
                    onClick={() => setSelected(index)}
                    aria-label={`Voir la photo ${index + 1}`}
                    aria-current={selected === index}
                    className={`block aspect-square w-full overflow-hidden rounded-lg border-2 transition ${
                      selected === index ? "border-space-cadet" : "border-transparent opacity-70 hover:opacity-100"
                    }`}
                  >
                    <ProductImage path={path} className="h-full w-full" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={`${card} h-fit space-y-5`}>
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="rounded-full bg-alice-blue px-3 py-1 text-space-cadet">{CONDITION_LABELS[product.etat]}</span>
              {category && <span className="rounded-full bg-alice-blue px-3 py-1 text-space-cadet">{category.nom}</span>}
              {product.statut === "VENDU" && (
                <span className="rounded-full bg-space-cadet px-3 py-1 text-white">Vendu</span>
              )}
            </div>
            <h1 className="mt-3 text-2xl font-bold text-space-cadet sm:text-3xl">{product.titre}</h1>
            <p className="mt-2 text-3xl font-bold text-space-cadet">{formatPrice(product.prix)}</p>
            <p className="mt-2 inline-flex items-center gap-1 text-sm text-space-cadet/70">
              <MapPin size={14} aria-hidden="true" />
              {product.ville || seller?.ville || "Cameroun"} · Publiée le {formatDate(product.createdAt)} ·{" "}
              {product.vues} vue{product.vues > 1 ? "s" : ""}
            </p>
          </div>

          {seller && (
            <div className="flex items-center gap-3 rounded-2xl bg-alice-blue px-4 py-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-space-cadet">
                <UserIcon size={18} aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs text-space-cadet/60">Vendu par</p>
                <p className="font-semibold text-space-cadet">{seller.nom}</p>
              </div>
            </div>
          )}

          {isOwner ? (
            <div className="space-y-3">
              <Alert kind="success">C'est votre annonce : vous ne pouvez pas l'ajouter à votre panier.</Alert>
              <Link to="/mes-annonces" className={secondaryButton}>
                Gérer mes annonces
              </Link>
            </div>
          ) : available ? (
            <div className="space-y-3">
              <p className="text-sm text-space-cadet/70">
                {product.quantite} exemplaire{product.quantite > 1 ? "s" : ""} disponible{product.quantite > 1 ? "s" : ""}
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex items-center rounded-xl border border-space-cadet/15">
                  <button
                    type="button"
                    aria-label="Diminuer la quantité"
                    className="p-3 disabled:opacity-40"
                    disabled={quantity <= 1}
                    onClick={() => setQuantity(quantity - 1)}
                  >
                    <Minus size={16} />
                  </button>
                  <span className="min-w-10 text-center font-semibold" aria-live="polite">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Augmenter la quantité"
                    className="p-3 disabled:opacity-40"
                    disabled={quantity >= maxQuantity}
                    onClick={() => setQuantity(quantity + 1)}
                  >
                    <Plus size={16} />
                  </button>
                </div>
                <button type="button" className={`${accentButton} flex-1`} onClick={handleAdd} disabled={adding}>
                  <ShoppingCart size={18} aria-hidden="true" />
                  {adding ? "Ajout…" : "Ajouter au panier"}
                </button>
              </div>
              <button
                type="button"
                onClick={handleContactSeller}
                disabled={startingConversation}
                className={`${secondaryButton} w-full`}
              >
                <MessageCircle size={17} aria-hidden="true" />
                {startingConversation ? "Ouverture de la conversation…" : "Discuter du prix avec le vendeur"}
              </button>
              {conversationError && <Alert kind="error">{conversationError}</Alert>}
              {!user && (
                <p className="text-xs text-space-cadet/60">Vous devrez vous connecter pour finaliser votre achat.</p>
              )}
            </div>
          ) : (
            <Alert kind="error">Cet article n'est plus disponible.</Alert>
          )}

          {feedback && (
            <div className="space-y-2">
              <Alert kind={feedback.kind}>{feedback.text}</Alert>
              {feedback.kind === "success" && (
                <Link to="/panier" className={primaryButton}>
                  Voir mon panier
                </Link>
              )}
            </div>
          )}
        </section>
      </div>

      <section className={card}>
        <h2 className="text-lg font-bold text-space-cadet">Description</h2>
        <p className="mt-3 whitespace-pre-line leading-7 text-space-cadet/80">{product.description}</p>
      </section>

      {!isOwner && (
        <section className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <AlertTriangle size={20} className="mt-0.5 shrink-0 text-amber-700" aria-hidden="true" />
              <div>
                <h2 className="font-semibold text-space-cadet">Un problème avec cette annonce ?</h2>
                <p className="mt-1 text-sm text-space-cadet/70">Signalez les annonces suspectes à l’équipe de modération.</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setReportFeedback("");
                setReportOpen((current) => !current);
              }}
              className="rounded-xl border border-amber-300 bg-white px-4 py-2 text-sm font-semibold text-amber-900 transition hover:bg-amber-100"
            >
              {reportOpen ? "Annuler" : "Signaler cette annonce"}
            </button>
          </div>

          {reportFeedback && <Alert kind={reportFeedback.startsWith("Merci") ? "success" : "error"}>{reportFeedback}</Alert>}

          {reportOpen && (
            <form onSubmit={handleReport} className="mt-4 space-y-3 border-t border-amber-200 pt-4">
              <label htmlFor="report-reason" className="block text-sm font-semibold text-space-cadet">
                Pourquoi signalez-vous cette annonce ?
              </label>
              <select
                id="report-reason"
                value={reportReason}
                onChange={(event) => setReportReason(event.target.value as ReportReason)}
                className="w-full rounded-xl border border-space-cadet/15 bg-white px-3 py-2.5 text-sm text-space-cadet outline-none focus:border-space-cadet"
              >
                {Object.entries(reportService.REPORT_REASONS).map(([reason, label]) => (
                  <option key={reason} value={reason}>{label}</option>
                ))}
              </select>
              <label htmlFor="report-details" className="block text-sm font-semibold text-space-cadet">
                Détails utiles (facultatif)
              </label>
              <textarea
                id="report-details"
                value={reportDetails}
                onChange={(event) => setReportDetails(event.target.value)}
                maxLength={1000}
                rows={3}
                placeholder="Expliquez brièvement ce qui vous semble suspect."
                className="w-full resize-y rounded-xl border border-space-cadet/15 bg-white px-3 py-2.5 text-sm text-space-cadet outline-none focus:border-space-cadet"
              />
              <p className="text-xs text-space-cadet/60">Un seul signalement par compte et par annonce. Votre identité reste réservée à l’équipe KAKO.</p>
              <div className="flex flex-wrap items-center gap-2">
                <button type="submit" disabled={submittingReport} className={primaryButton}>
                  <AlertTriangle size={16} aria-hidden="true" />
                  {submittingReport ? "Envoi…" : "Envoyer le signalement"}
                </button>
                <button type="button" onClick={() => setReportOpen(false)} className={secondaryButton}>
                  <X size={15} aria-hidden="true" /> Annuler
                </button>
              </div>
            </form>
          )}
        </section>
      )}
    </div>
  );
}

export default ProductDetailPage;
