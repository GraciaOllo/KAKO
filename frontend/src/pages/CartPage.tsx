import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CheckCircle2, LoaderCircle, LockKeyhole, Minus, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { Alert, FormField, accentButton, card, inputClass, primaryButton, secondaryButton } from "../components/ui";
import { useAuth } from "../contexts/AuthContext";
import { useCart } from "../contexts/CartContext";
import { PAYMENT_LABELS, formatPrice } from "../lib/format";
import { errorMessage, imageUrl } from "../services/api/client";
import * as orderService from "../services/orderService";
import type { PaymentMode } from "../types";

const PAYMENT_MODES = Object.keys(PAYMENT_LABELS) as PaymentMode[];

function CartPage() {
  const { user } = useAuth();
  const { cart, loading, updateQuantity, removeItem, clear, refresh } = useCart();
  const navigate = useNavigate();

  const [ville, setVille] = useState(user?.ville ?? "");
  const [adresse, setAdresse] = useState("");
  const [telephone, setTelephone] = useState(user?.telephone ?? "");
  const [modePaiement, setModePaiement] = useState<PaymentMode>("MOMO");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [paymentStage, setPaymentStage] = useState<"idle" | "processing" | "secured">("idle");

  const run = async (id: string | null, action: () => Promise<void>) => {
    setError("");
    setBusyId(id);
    try {
      await action();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const handleCheckout = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    setPaymentStage("processing");
    try {
      await new Promise((resolve) => window.setTimeout(resolve, 900));
      await orderService.createOrders({
        modePaiement,
        adresseLivraison: { ville: ville.trim(), adresse: adresse.trim(), telephone: telephone.trim() || undefined },
      });
      setPaymentStage("secured");
      await refresh();
      await new Promise((resolve) => window.setTimeout(resolve, 700));
      navigate("/commandes", { state: { nouvelle: true } });
    } catch (err) {
      setPaymentStage("idle");
      setError(errorMessage(err));
      await refresh().catch(() => undefined); // le stock a pu changer : on réaffiche l'état réel du panier
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && !cart) return <p className="w-full text-center text-space-cadet/70">Chargement du panier…</p>;

  if (!cart || cart.items.length === 0) {
    return (
      <section className={`mx-auto w-full max-w-xl text-center ${card}`}>
        <h1 className="text-2xl font-bold text-space-cadet">Votre panier est vide</h1>
        <p className="mt-2 text-space-cadet/70">Parcourez les annonces et ajoutez vos coups de cœur.</p>
        <Link to="/" className={`${primaryButton} mt-6`}>
          Explorer les articles
        </Link>
      </section>
    );
  }

  return (
    <div className="grid w-full gap-6 lg:grid-cols-[1.4fr_1fr]">
      <section className={card}>
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-2xl font-bold text-space-cadet">Mon panier</h1>
          <button type="button" className={secondaryButton} disabled={busyId !== null} onClick={() => run("all", clear)}>
            Vider le panier
          </button>
        </div>

        <ul className="mt-5 divide-y divide-space-cadet/10">
          {cart.items.map(({ produit, quantite, sousTotal, disponible }) => {
            const image = imageUrl(produit.images[0]);
            const busy = busyId === produit._id;
            return (
              <li key={produit._id} className="flex gap-4 py-4">
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-alice-blue">
                  {image && <img src={image} alt="" className="h-full w-full object-cover" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-space-cadet">{produit.titre}</p>
                  <p className="text-sm text-space-cadet/70">{formatPrice(produit.prix)} l'unité</p>
                  {!disponible && (
                    <p className="mt-1 text-sm font-medium text-rose-700">
                      Plus disponible en quantité demandée : modifiez ou retirez cet article.
                    </p>
                  )}
                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    <div className="inline-flex items-center rounded-xl border border-space-cadet/15">
                      <button
                        type="button"
                        aria-label="Diminuer la quantité"
                        className="p-2 disabled:opacity-40"
                        disabled={busy || quantite <= 1}
                        onClick={() => run(produit._id, () => updateQuantity(produit._id, quantite - 1))}
                      >
                        <Minus size={14} />
                      </button>
                      <span className="min-w-8 text-center text-sm font-semibold" aria-live="polite">
                        {quantite}
                      </span>
                      <button
                        type="button"
                        aria-label="Augmenter la quantité"
                        className="p-2 disabled:opacity-40"
                        disabled={busy || quantite >= produit.quantite}
                        onClick={() => run(produit._id, () => updateQuantity(produit._id, quantite + 1))}
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                    <button
                      type="button"
                      className="inline-flex items-center gap-1 text-sm text-rose-700 hover:underline disabled:opacity-40"
                      disabled={busy}
                      onClick={() => run(produit._id, () => removeItem(produit._id))}
                    >
                      <Trash2 size={14} aria-hidden="true" /> Retirer
                    </button>
                  </div>
                </div>
                <p className="shrink-0 font-semibold text-space-cadet">{formatPrice(sousTotal)}</p>
              </li>
            );
          })}
        </ul>
      </section>

      <form onSubmit={handleCheckout} className={`${card} h-fit space-y-4`}>
        <h2 className="text-lg font-bold text-space-cadet">Valider la commande</h2>

        <div className="flex items-center justify-between rounded-xl bg-alice-blue px-4 py-3">
          <span className="text-sm text-space-cadet/70">Total ({cart.nombreArticles} article(s))</span>
          <span className="text-lg font-bold text-space-cadet">{formatPrice(cart.total)}</span>
        </div>

        <FormField label="Ville de livraison" value={ville} onChange={(e) => setVille(e.target.value)} required />
        <FormField
          label="Adresse de livraison"
          placeholder="Quartier, rue, point de repère"
          value={adresse}
          onChange={(e) => setAdresse(e.target.value)}
          required
        />
        <FormField
          label="Téléphone"
          type="tel"
          placeholder="6XX XX XX XX"
          value={telephone}
          onChange={(e) => setTelephone(e.target.value)}
        />

        <fieldset>
          <legend className="mb-1.5 text-sm font-semibold text-space-cadet">Mode de paiement</legend>
          <div className="space-y-2">
            {PAYMENT_MODES.map((mode) => (
              <label key={mode} className={`${inputClass} flex cursor-pointer items-center gap-3`}>
                <input
                  type="radio"
                  name="modePaiement"
                  value={mode}
                  checked={modePaiement === mode}
                  onChange={() => setModePaiement(mode)}
                />
                {PAYMENT_LABELS[mode]}
              </label>
            ))}
          </div>
          <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
            <p className="flex items-start gap-2 font-semibold">
              <ShieldCheck size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              Paiement sécurisé simulé
            </p>
            <p className="mt-1 leading-5">
              Aucun débit réel n'est effectué. Le montant est conservé sur la plateforme jusqu’à la confirmation de livraison puis validé par un administrateur.
            </p>
          </div>
        </fieldset>

        {cart.indisponibles > 0 && (
          <Alert kind="error">Certains articles ne sont plus disponibles : retirez-les pour valider.</Alert>
        )}
        {error && <Alert kind="error">{error}</Alert>}

        <button type="submit" className={`${accentButton} w-full`} disabled={submitting || cart.indisponibles > 0}>
          <LockKeyhole size={17} aria-hidden="true" />
          {submitting ? "Sécurisation du paiement…" : `Payer ${formatPrice(cart.total)} en toute sécurité`}
        </button>
      </form>

      {paymentStage !== "idle" && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-space-cadet/35 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Paiement sécurisé simulé">
          <div className="w-full max-w-sm rounded-3xl border border-white/60 bg-white p-7 text-center shadow-2xl">
            {paymentStage === "processing" ? (
              <>
                <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-alice-blue text-space-cadet">
                  <LoaderCircle size={30} className="animate-spin" aria-hidden="true" />
                </span>
                <h2 className="mt-5 text-xl font-bold text-space-cadet">Sécurisation du paiement</h2>
                <p className="mt-2 text-sm leading-6 text-space-cadet/65">
                  Vérification simulée, création de la référence et dépôt sécurisé sur KAKO…
                </p>
                <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-alice-blue">
                  <div className="h-full w-full origin-left animate-pulse rounded-full bg-gargoyle-gas" />
                </div>
              </>
            ) : (
              <>
                <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                  <CheckCircle2 size={32} aria-hidden="true" />
                </span>
                <h2 className="mt-5 text-xl font-bold text-space-cadet">Paiement reçu par KAKO</h2>
                <p className="mt-2 text-sm leading-6 text-space-cadet/65">
                  {formatPrice(cart.total)} sont conservés en sécurité jusqu’à votre confirmation de réception.
                </p>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default CartPage;
