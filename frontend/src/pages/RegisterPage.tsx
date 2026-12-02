import { useState } from "react";
import type { FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { Alert, FormField, card, inputClass, primaryButton } from "../components/ui";
import { useAuth } from "../contexts/AuthContext";
import { CITIES } from "../lib/format";
import { errorMessage } from "../services/api/client";

const MIN_PASSWORD = 6;

function RegisterPage() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? "/";

  const [email, setEmail] = useState("");
  const [nom, setNom] = useState("");
  const [ville, setVille] = useState(CITIES[0]);
  const [motDePasse, setMotDePasse] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to={from} replace />;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (motDePasse.length < MIN_PASSWORD) {
      setError(`Le mot de passe doit contenir au moins ${MIN_PASSWORD} caractères`);
      return;
    }
    setSubmitting(true);
    try {
      await register({ email: email.trim(), nom: nom.trim(), ville, motDePasse });
      navigate(from, { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className={`mx-auto w-full max-w-md ${card}`}>
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-space-cadet/60">Bienvenue chez KAKO</p>
      <h1 className="mt-1 text-2xl font-bold text-space-cadet">Créez votre compte</h1>
      <p className="mt-1 text-sm text-space-cadet/70">Achetez, vendez, et suivez vos commandes.</p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <FormField
          label="Adresse e-mail"
          type="email"
          autoComplete="email"
          placeholder="vous@exemple.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <FormField
          label="Nom affiché"
          type="text"
          autoComplete="name"
          placeholder="Votre nom"
          minLength={2}
          maxLength={60}
          value={nom}
          onChange={(e) => setNom(e.target.value)}
          required
        />
        <div>
          <label htmlFor="register-ville" className="mb-1.5 block text-sm font-semibold text-space-cadet">
            Ville
          </label>
          <select
            id="register-ville"
            className={inputClass}
            value={ville}
            onChange={(e) => setVille(e.target.value)}
          >
            {CITIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <FormField
          label="Mot de passe"
          type="password"
          autoComplete="new-password"
          placeholder={`${MIN_PASSWORD} caractères minimum`}
          value={motDePasse}
          onChange={(e) => setMotDePasse(e.target.value)}
          required
        />
        {error && <Alert kind="error">{error}</Alert>}
        <button type="submit" className={`${primaryButton} w-full`} disabled={submitting}>
          {submitting ? "Création…" : "Créer mon compte"}
        </button>
      </form>

      <p className="mt-5 text-center text-sm text-space-cadet/70">
        Déjà inscrit ?{" "}
        <Link to="/connexion" state={location.state} className="font-semibold text-space-cadet underline">
          Se connecter
        </Link>
      </p>
    </section>
  );
}

export default RegisterPage;
