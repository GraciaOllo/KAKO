import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, MapPin, Minus, Plus, ShoppingCart, User as UserIcon } from "lucide-react";
import ProductImage from "../components/products/ProductImage";
import { Alert, accentButton, card, primaryButton, secondaryButton } from "../components/ui";
import { useAuth } from "../contexts/AuthContext";
import { useCart } from "../contexts/CartContext";
import { formatDate, formatPrice } from "../lib/format";
import { CONDITION_LABELS } from "../lib/labels";
import { ApiError, errorMessage } from "../services/api/client";
import * as productService from "../services/productService";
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
    </div>
  );
}

export default ProductDetailPage;
