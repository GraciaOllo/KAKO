import { useState } from "react";
import type { FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { Alert, FormField, card, primaryButton } from "../components/ui";
import { useAuth } from "../contexts/AuthContext";
import { errorMessage } from "../services/api/client";

function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? "/";

  const [email, setEmail] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to={from} replace />;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await login({ email: email.trim(), motDePasse });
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
      <h1 className="mt-1 text-2xl font-bold text-space-cadet">Heureux de vous revoir</h1>
      <p className="mt-1 text-sm text-space-cadet/70">Achetez, vendez et gardez vos commandes sous la main.</p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate={false}>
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
          label="Mot de passe"
          type="password"
          autoComplete="current-password"
          placeholder="6 caractères minimum"
          value={motDePasse}
          onChange={(e) => setMotDePasse(e.target.value)}
          required
        />
        {error && <Alert kind="error">{error}</Alert>}
        <button type="submit" className={`${primaryButton} w-full`} disabled={submitting}>
          {submitting ? "Connexion…" : "Me connecter"}
        </button>
      </form>

      <p className="mt-5 text-center text-sm text-space-cadet/70">
        Pas encore de compte ?{" "}
        <Link to="/inscription" state={location.state} className="font-semibold text-space-cadet underline">
          Créer un compte
        </Link>
      </p>
    </section>
  );
}

export default LoginPage;
