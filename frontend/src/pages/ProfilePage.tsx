import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowDownLeft, CircleDollarSign, Clock3, ShieldCheck } from "lucide-react";
import { Alert, FormField, accentButton, card, inputClass, primaryButton, secondaryButton } from "../components/ui";
import { useAuth } from "../contexts/AuthContext";
import { CITIES, formatDate } from "../lib/format";
import { errorMessage } from "../services/api/client";
import * as authService from "../services/authService";
import * as walletService from "../services/walletService";
import type { Wallet } from "../services/walletService";

const MIN_PASSWORD = 6;

function ProfilePage() {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();

  const [nom, setNom] = useState(user?.nom ?? "");
  const [telephone, setTelephone] = useState(user?.telephone ?? "");
  const [ville, setVille] = useState(user?.ville ?? CITIES[0]);
  const [profileMessage, setProfileMessage] = useState<{ kind: "error" | "success"; text: string } | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [walletError, setWalletError] = useState("");

  const [ancien, setAncien] = useState("");
  const [nouveau, setNouveau] = useState("");
  const [passwordMessage, setPasswordMessage] = useState<{ kind: "error" | "success"; text: string } | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    let cancelled = false;
    walletService
      .getMyWallet()
      .then((data) => {
        if (!cancelled) {
          setWallet(data);
          setWalletError("");
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) setWalletError(errorMessage(error));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!user) return null;

  const handleProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setProfileMessage(null);
    setSavingProfile(true);
    try {
      const updated = await authService.updateProfile({ nom: nom.trim(), telephone: telephone.trim(), ville });
      updateUser(updated);
      setProfileMessage({ kind: "success", text: "Vos informations ont été enregistrées" });
    } catch (err) {
      setProfileMessage({ kind: "error", text: errorMessage(err) });
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPasswordMessage(null);
    if (nouveau.length < MIN_PASSWORD) {
      setPasswordMessage({ kind: "error", text: `Le nouveau mot de passe doit contenir au moins ${MIN_PASSWORD} caractères` });
      return;
    }
    setSavingPassword(true);
    try {
      await authService.changePassword(ancien, nouveau);
      setAncien("");
      setNouveau("");
      setPasswordMessage({ kind: "success", text: "Mot de passe modifié" });
    } catch (err) {
      setPasswordMessage({ kind: "error", text: errorMessage(err) });
    } finally {
      setSavingPassword(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <section className={card}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-space-cadet">Mon profil</h1>
            <p className="mt-1 text-sm text-space-cadet/70">Membre depuis le {formatDate(user.createdAt)}</p>
          </div>
          {user.role === "ADMIN" && (
            <span className="rounded-full bg-gargoyle-gas px-3 py-1 text-xs font-semibold text-space-cadet">
              Administrateur
            </span>
          )}
        </div>

        <form onSubmit={handleProfile} className="mt-6 space-y-4">
          <FormField label="Adresse e-mail" type="email" value={user.email} disabled readOnly hint="L'adresse e-mail ne peut pas être modifiée" />
          <FormField
            label="Nom affiché"
            type="text"
            minLength={2}
            maxLength={60}
            value={nom}
            onChange={(e) => setNom(e.target.value)}
            required
          />
          <FormField
            label="Téléphone"
            type="tel"
            autoComplete="tel"
            placeholder="6XX XX XX XX"
            maxLength={20}
            value={telephone}
            onChange={(e) => setTelephone(e.target.value)}
            hint="Utilisé par défaut pour vos livraisons"
          />
          <div>
            <label htmlFor="profile-ville" className="mb-1.5 block text-sm font-semibold text-space-cadet">
              Ville
            </label>
            <select id="profile-ville" className={inputClass} value={ville} onChange={(e) => setVille(e.target.value)}>
              {!CITIES.includes(ville) && <option value={ville}>{ville}</option>}
              {CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          {profileMessage && <Alert kind={profileMessage.kind}>{profileMessage.text}</Alert>}
          <button type="submit" className={primaryButton} disabled={savingProfile}>
            {savingProfile ? "Enregistrement…" : "Enregistrer les modifications"}
          </button>
        </form>
      </section>

      <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-space-cadet via-[#303a70] to-indigo-soft p-6 text-white shadow-lg shadow-space-cadet/15 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="flex items-center gap-2 text-sm font-semibold text-white/75">
              <CircleDollarSign size={17} aria-hidden="true" />
              Portefeuille vendeur
            </p>
            <p className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
              {wallet ? new Intl.NumberFormat("fr-FR").format(wallet.solde).replace(/[\u202f\u00a0]/g, " ") : "—"}{" "}
              <span className="text-base font-semibold text-white/70">F CFA</span>
            </p>
            <p className="mt-2 max-w-md text-xs leading-5 text-white/65">
              Les ventes créditées par l’administration apparaissent ici. Le solde est une simulation interne et ne peut pas être retiré ou transféré.
            </p>
          </div>
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-gargoyle-gas">
            <ShieldCheck size={23} aria-hidden="true" />
          </span>
        </div>
        {walletError && <p role="alert" className="mt-4 rounded-xl bg-rose-950/30 px-3 py-2 text-sm text-white">{walletError}</p>}
        {wallet && (
          <div className="mt-5 border-t border-white/15 pt-4">
            <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-white/75">
              <Clock3 size={14} aria-hidden="true" />
              Derniers versements
            </h2>
            {wallet.transactions.length ? (
              <ul className="mt-3 space-y-2">
                {wallet.transactions.slice(0, 5).map((transaction) => (
                  <li key={`${transaction.commande}-${transaction.reference}`} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/8 px-3 py-2.5">
                    <span className="flex min-w-0 items-center gap-2">
                      <ArrowDownLeft size={15} className="shrink-0 text-emerald-300" aria-hidden="true" />
                      <span className="min-w-0">
                        <span className="block truncate text-xs font-semibold">{transaction.libelle}</span>
                        <span className="mt-0.5 block text-[10px] text-white/55">
                          {new Date(transaction.createdAt).toLocaleDateString("fr-FR")}
                        </span>
                      </span>
                    </span>
                    <span className="text-sm font-bold text-emerald-200">
                      +{new Intl.NumberFormat("fr-FR").format(transaction.montant).replace(/[\u202f\u00a0]/g, " ")} F
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-xs text-white/60">Aucun versement approuvé pour le moment.</p>
            )}
          </div>
        )}
      </section>

      <section className={card}>
        <h2 className="text-lg font-bold text-space-cadet">Changer le mot de passe</h2>
        <form onSubmit={handlePassword} className="mt-4 space-y-4">
          <FormField
            label="Mot de passe actuel"
            type="password"
            autoComplete="current-password"
            value={ancien}
            onChange={(e) => setAncien(e.target.value)}
            required
          />
          <FormField
            label="Nouveau mot de passe"
            type="password"
            autoComplete="new-password"
            placeholder={`${MIN_PASSWORD} caractères minimum`}
            value={nouveau}
            onChange={(e) => setNouveau(e.target.value)}
            required
          />
          {passwordMessage && <Alert kind={passwordMessage.kind}>{passwordMessage.text}</Alert>}
          <button type="submit" className={accentButton} disabled={savingPassword}>
            {savingPassword ? "Modification…" : "Modifier le mot de passe"}
          </button>
        </form>
      </section>

      <div className="flex justify-end">
        <button type="button" onClick={handleLogout} className={secondaryButton}>
          Se déconnecter
        </button>
      </div>
    </div>
  );
}

export default ProfilePage;
