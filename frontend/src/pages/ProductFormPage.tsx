import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ImagePlus, X } from "lucide-react";
import CategorySelect from "../components/products/CategorySelect";
import ProductImage from "../components/products/ProductImage";
import { Alert, FormField, accentButton, card, inputClass, primaryButton, secondaryButton } from "../components/ui";
import { CITIES } from "../lib/format";
import { CONDITIONS, CONDITION_LABELS } from "../lib/labels";
import { errorMessage } from "../services/api/client";
import * as productService from "../services/productService";
import type { Category, Condition, Product } from "../types";

const MAX_IMAGES = 6;
const MAX_SIZE = 2 * 1024 * 1024;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];

// Formulaire de l'espace vendeur : publication (/vendre) et modification (/mes-annonces/:id/modifier)
function ProductFormPage() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const formRef = useRef<HTMLFormElement>(null);

  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState("");
  const [existing, setExisting] = useState<Product | null>(null);
  const [loading, setLoading] = useState(editing);
  const [titre, setTitre] = useState("");
  const [description, setDescription] = useState("");
  const [prix, setPrix] = useState("");
  const [quantite, setQuantite] = useState("1");
  const [etat, setEtat] = useState<Condition>("BON");
  const [categorie, setCategorie] = useState("");
  const [ville, setVille] = useState("");
  const [keptImages, setKeptImages] = useState<string[]>([]);
  const [removedImages, setRemovedImages] = useState<string[]>([]);
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    productService
      .listCategories(true)
      .then((loadedCategories) => {
        if (cancelled) return;
        setCategories(loadedCategories);
        if (loadedCategories.length === 0) {
          setCategoriesError(
            "Aucune catégorie n'est disponible. Vérifiez que le backend KAKO est lancé et que les catégories sont initialisées."
          );
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setCategoriesError(
            `Impossible de charger les catégories : ${errorMessage(err)}. Vérifiez l'adresse API du frontend et que le backend KAKO est lancé.`
          );
        }
      })
      .finally(() => {
        if (!cancelled) setCategoriesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Mode modification : préremplit le formulaire avec l'annonce du vendeur
  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setLoading(true);
    productService
      .getMyProduct(id)
      .then((p) => {
        if (cancelled) return;
        setExisting(p);
        setTitre(p.titre);
        setDescription(p.description);
        setPrix(String(p.prix));
        setQuantite(String(p.quantite));
        setEtat(p.etat);
        setCategorie(typeof p.categorie === "object" ? p.categorie._id : p.categorie);
        setVille(p.ville ?? "");
        setKeptImages(p.images);
      })
      .catch((err) => {
        if (!cancelled) setError(errorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  // Aperçus des nouvelles photos (libérés quand la sélection change)
  const previews = useMemo(() => newFiles.map((file) => URL.createObjectURL(file)), [newFiles]);
  useEffect(() => () => previews.forEach((url) => URL.revokeObjectURL(url)), [previews]);

  const totalImages = keptImages.length + newFiles.length;

  const handleFiles = (event: ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(event.target.files ?? []);
    event.target.value = "";
    setError("");
    const invalidType = picked.find((f) => !ACCEPTED.includes(f.type));
    if (invalidType) {
      setError("Format d'image non accepté (JPEG, PNG ou WebP uniquement)");
      return;
    }
    if (picked.some((f) => f.size > MAX_SIZE)) {
      setError("Image trop volumineuse (2 Mo maximum par photo)");
      return;
    }
    if (totalImages + picked.length > MAX_IMAGES) {
      setError(`${MAX_IMAGES} photos maximum par annonce`);
      return;
    }
    setNewFiles((current) => [...current, ...picked]);
  };

  const removeKept = (path: string) => {
    setKeptImages((current) => current.filter((p) => p !== path));
    setRemovedImages((current) => [...current, path]);
  };

  const submit = async (statut: "BROUILLON" | "PUBLIE") => {
    setError("");
    if (!categorie) {
      setError("Choisissez une catégorie");
      return;
    }
    const form = new FormData();
    form.append("titre", titre.trim());
    form.append("description", description.trim());
    form.append("prix", prix);
    form.append("quantite", quantite || "1");
    form.append("etat", etat);
    form.append("categorie", categorie);
    form.append("ville", ville);
    form.append("statut", statut);
    newFiles.forEach((file) => form.append("images", file));
    removedImages.forEach((path) => form.append("supprimerImages", path));

    setSubmitting(true);
    try {
      if (id) await productService.updateProduct(id, form);
      else await productService.createProduct(form);
      navigate("/mes-annonces");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submit("PUBLIE");
  };

  const saveDraft = () => {
    if (formRef.current?.reportValidity()) void submit("BROUILLON");
  };

  if (loading) return <p className="w-full text-center text-space-cadet/70">Chargement de l'annonce…</p>;

  if (editing && !existing) {
    return (
      <section className={`mx-auto w-full max-w-xl text-center ${card}`}>
        <h1 className="text-2xl font-bold text-space-cadet">Annonce introuvable</h1>
        <p className="mt-2 text-space-cadet/70">{error || "Cette annonce n'existe pas ou ne vous appartient pas."}</p>
        <Link to="/mes-annonces" className={`${primaryButton} mt-6`}>
          Retour à mes annonces
        </Link>
      </section>
    );
  }

  const isDraft = !existing || existing.statut === "BROUILLON";
  const cityOptions = ville && !CITIES.includes(ville) ? [ville, ...CITIES] : CITIES;

  return (
    <form ref={formRef} onSubmit={handleSubmit} className={`mx-auto w-full max-w-3xl space-y-5 ${card}`}>
      <div>
        <h1 className="text-2xl font-bold text-space-cadet">
          {editing ? "Modifier l'annonce" : "Publier une annonce"}
        </h1>
        <p className="mt-1 text-sm text-space-cadet/70">Des photos nettes et une description honnête vendent plus vite.</p>
      </div>

      <FormField
        label="Titre"
        placeholder="Ex. : iPhone 11 64 Go, très bon état"
        minLength={3}
        maxLength={120}
        value={titre}
        onChange={(e) => setTitre(e.target.value)}
        required
      />

      <div>
        <label htmlFor="p-description" className="mb-1.5 block text-sm font-semibold text-space-cadet">
          Description
        </label>
        <textarea
          id="p-description"
          className={`${inputClass} min-h-32`}
          maxLength={2000}
          placeholder="État, accessoires fournis, raison de la vente…"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
        />
        <p className="mt-1 text-right text-xs text-space-cadet/60">{description.length} / 2000</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          label="Prix (F CFA)"
          type="number"
          min={0}
          step={1}
          inputMode="numeric"
          value={prix}
          onChange={(e) => setPrix(e.target.value)}
          required
        />
        <FormField
          label="Quantité disponible"
          type="number"
          min={1}
          step={1}
          inputMode="numeric"
          value={quantite}
          onChange={(e) => setQuantite(e.target.value)}
          required
        />

        <div>
          <label htmlFor="p-etat" className="mb-1.5 block text-sm font-semibold text-space-cadet">
            État de l'article
          </label>
          <select id="p-etat" className={inputClass} value={etat} onChange={(e) => setEtat(e.target.value as Condition)}>
            {CONDITIONS.map((c) => (
              <option key={c} value={c}>
                {CONDITION_LABELS[c]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="p-categorie" className="mb-1.5 block text-sm font-semibold text-space-cadet">
            Catégorie
          </label>
          <CategorySelect
            id="p-categorie"
            categories={categories}
            value={categorie}
            onChange={setCategorie}
            placeholder={categoriesLoading ? "Chargement des catégories…" : undefined}
            disabled={categoriesLoading || categories.length === 0}
            required
          />
          {categoriesError && <p role="alert" className="mt-2 text-sm text-rose-700">{categoriesError}</p>}
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="p-ville" className="mb-1.5 block text-sm font-semibold text-space-cadet">
            Ville
          </label>
          <select id="p-ville" className={inputClass} value={ville} onChange={(e) => setVille(e.target.value)} required>
            <option value="">Choisir une ville</option>
            {cityOptions.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      <fieldset>
        <legend className="mb-1.5 text-sm font-semibold text-space-cadet">
          Photos ({totalImages} / {MAX_IMAGES})
        </legend>
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {keptImages.map((path) => (
            <li key={path} className="relative aspect-square overflow-hidden rounded-xl bg-alice-blue">
              <ProductImage path={path} className="h-full w-full" />
              <button
                type="button"
                aria-label="Retirer cette photo"
                onClick={() => removeKept(path)}
                className="absolute right-1.5 top-1.5 rounded-full bg-white/90 p-1 text-space-cadet shadow"
              >
                <X size={14} />
              </button>
            </li>
          ))}
          {previews.map((url, index) => (
            <li key={url} className="relative aspect-square overflow-hidden rounded-xl bg-alice-blue">
              <img src={url} alt="" className="h-full w-full object-cover" />
              <button
                type="button"
                aria-label="Retirer cette photo"
                onClick={() => setNewFiles((current) => current.filter((_, i) => i !== index))}
                className="absolute right-1.5 top-1.5 rounded-full bg-white/90 p-1 text-space-cadet shadow"
              >
                <X size={14} />
              </button>
            </li>
          ))}
          {totalImages < MAX_IMAGES && (
            <li>
              <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-space-cadet/20 text-xs font-semibold text-space-cadet/70 transition hover:bg-alice-blue">
                <ImagePlus size={22} aria-hidden="true" />
                Ajouter
                <input
                  type="file"
                  accept={ACCEPTED.join(",")}
                  multiple
                  className="sr-only"
                  onChange={handleFiles}
                />
              </label>
            </li>
          )}
        </ul>
        <p className="mt-2 text-xs text-space-cadet/60">JPEG, PNG ou WebP · 2 Mo maximum par photo.</p>
      </fieldset>

      {error && <Alert kind="error">{error}</Alert>}

      <div className="flex flex-wrap gap-3">
        <button type="submit" className={accentButton} disabled={submitting}>
          {submitting ? "Enregistrement…" : existing && !isDraft ? "Enregistrer les modifications" : "Publier l'annonce"}
        </button>
        {isDraft && (
          <button type="button" className={secondaryButton} disabled={submitting} onClick={saveDraft}>
            Enregistrer en brouillon
          </button>
        )}
        <Link to="/mes-annonces" className={secondaryButton}>
          Annuler
        </Link>
      </div>
    </form>
  );
}

export default ProductFormPage;
