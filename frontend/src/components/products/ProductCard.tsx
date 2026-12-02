import { useEffect, useRef, useState } from "react";
import { Heart, MapPin } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { useCart } from "../../contexts/CartContext";
import { useFavorites } from "../../contexts/FavoritesContext";
import { formatPrice } from "../../lib/format";
import { CONDITION_LABELS } from "../../lib/labels";
import { pastelFor, productBadge, productEmoji } from "../../lib/visuals";
import { ApiError, errorMessage } from "../../services/api/client";
import type { Product } from "../../types";
import ProductImage from "./ProductImage";

type AddState = "idle" | "adding" | "added" | "error";

// Carte d'annonce : photo (ou illustration), favori, vendeur, prix, ajout au panier et détails
function ProductCard({ product }: { product: Product }) {
  const { user } = useAuth();
  const { addToCart } = useCart();
  const { isFavorite, toggle } = useFavorites();
  const navigate = useNavigate();
  const location = useLocation();

  const [state, setState] = useState<AddState>("idle");
  const [message, setMessage] = useState("");
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const seller = typeof product.vendeur === "object" ? product.vendeur : null;
  const isOwner = Boolean(user && seller && user._id === seller._id);
  const unavailable = product.statut !== "PUBLIE" || product.quantite < 1;
  const favorite = isFavorite(product._id);
  const badge = productBadge(product);
  const image = product.images[0];
  const city = product.ville || seller?.ville || "Cameroun";

  const resetLater = () => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setState("idle");
      setMessage("");
    }, 2200);
  };

  const handleAdd = async () => {
    setState("adding");
    setMessage("");
    try {
      await addToCart(product._id, 1);
      setState("added");
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        navigate("/connexion", { state: { from: location.pathname + location.search } });
        return;
      }
      setState("error");
      setMessage(errorMessage(err));
    }
    resetLater();
  };

  let buttonLabel = "+ Panier";
  if (isOwner) buttonLabel = "Votre annonce";
  else if (unavailable) buttonLabel = "Indisponible";
  else if (state === "adding") buttonLabel = "Ajout…";
  else if (state === "added") buttonLabel = "Ajouté ✓";

  return (
    <article className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-space-cadet/10 bg-white shadow-[0_2px_10px_rgba(32,42,85,0.03)] transition duration-300 hover:-translate-y-1 hover:border-space-cadet/20 hover:shadow-xl hover:shadow-space-cadet/10">
      <div className={`relative aspect-[4/3] overflow-hidden ${pastelFor(product._id)}`}>
        <Link to={`/produits/${product._id}`} className="block h-full w-full" aria-label={`Voir ${product.titre}`}>
          {image ? (
            <ProductImage
              path={image}
              alt={product.titre}
              className="h-full w-full transition duration-500 group-hover:scale-105"
            />
          ) : (
            <span
              className="flex h-full w-full items-center justify-center text-6xl transition duration-500 group-hover:scale-110"
              aria-hidden="true"
            >
              {productEmoji(product)}
            </span>
          )}
        </Link>

        <span
          className={`pointer-events-none absolute left-2.5 top-2.5 max-w-[calc(100%-4rem)] truncate rounded-lg px-2.5 py-1 text-[11px] font-bold shadow-xs sm:left-3 sm:top-3 ${
            product.statut === "VENDU"
              ? "bg-space-cadet text-white"
              : badge
                ? "bg-gargoyle-gas text-space-cadet"
                : "bg-white/95 text-space-cadet"
          }`}
        >
          {product.statut === "VENDU" ? "Vendu" : (badge ?? CONDITION_LABELS[product.etat])}
        </span>

        <button
          type="button"
          onClick={() => toggle(product)}
          aria-pressed={favorite}
          aria-label={favorite ? "Retirer des favoris" : "Ajouter aux favoris"}
          className="absolute right-2.5 top-2.5 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/95 text-space-cadet shadow-xs transition hover:scale-110 active:scale-95 sm:right-3 sm:top-3"
        >
          <Heart
            size={16}
            aria-hidden="true"
            className={favorite ? "fill-rose-500 text-rose-500" : ""}
          />
        </button>
      </div>

      <div className="flex min-w-0 flex-1 flex-col p-3.5 sm:p-4">
        <p className="truncate text-[11px] font-medium text-space-cadet/55">
          {seller ? `${seller.nom} · ${seller.ville ?? city}` : city}
        </p>
        <Link to={`/produits/${product._id}`} className="mt-1 min-w-0">
          <h3 className="line-clamp-2 break-words font-display text-[15px] font-bold leading-snug text-space-cadet transition group-hover:text-indigo-soft">
            {product.titre}
          </h3>
        </Link>

        <div className="mt-auto pt-2.5">
          <p className="break-words font-display text-base font-extrabold tracking-tight text-space-cadet sm:text-lg">
            {formatPrice(product.prix)}
          </p>

          <div className="mt-2 flex items-center justify-between gap-2 text-xs text-space-cadet/65">
            <span className="inline-flex min-w-0 items-center gap-1">
              <MapPin size={13} className="shrink-0 text-rose-500" aria-hidden="true" />
              <span className="truncate">{city}</span>
            </span>
            <span className="shrink-0 text-[11px] text-space-cadet/60 sm:text-xs">{CONDITION_LABELS[product.etat]}</span>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-1.5 sm:mt-3.5 sm:gap-2">
            <button
              type="button"
              onClick={handleAdd}
              disabled={isOwner || unavailable || state === "adding"}
              className={`min-w-0 cursor-pointer truncate rounded-xl px-2 py-2 text-xs font-semibold text-white transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 ${
                state === "added" ? "bg-emerald-600" : "bg-space-cadet hover:bg-space-cadet/90"
              }`}
            >
              {buttonLabel}
            </button>
            <Link
              to={`/produits/${product._id}`}
              className="min-w-0 truncate rounded-xl border border-space-cadet/15 px-2 py-2 text-center text-xs font-semibold text-space-cadet transition hover:bg-alice-blue"
            >
              Détails
            </Link>
          </div>

          {state === "error" && (
            <p role="status" aria-live="polite" className="mt-2 text-xs text-rose-700">
              {message}
            </p>
          )}
        </div>
      </div>
    </article>
  );
}

export default ProductCard;
