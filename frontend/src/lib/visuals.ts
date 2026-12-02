import type { Product } from "../types";

const PASTELS = ["bg-[#e7eafb]", "bg-[#fbe8e0]", "bg-[#dff1e8]", "bg-[#fcefd6]", "bg-[#f5e3ee]", "bg-[#ebe6fb]"];

// Fond pastel stable pour une annonce ou une catégorie (même clé = même couleur)
export function pastelFor(key: string): string {
  let hash = 0;
  for (const char of key) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return PASTELS[hash % PASTELS.length];
}

const TITLE_EMOJIS: [RegExp, string][] = [
  [/iphone|samsung|galaxy|t[ée]l[ée]phone|smartphone|tecno|infinix|xiaomi/i, "📱"],
  [/ordinateur|laptop|macbook|\bpc\b/i, "💻"],
  [/[ée]couteur|casque|airpods|enceinte|audio/i, "🎧"],
  [/console|playstation|\bps[2-5]\b|xbox|manette/i, "🎮"],
  [/montre/i, "⌚"],
  [/v[ée]lo|vtt/i, "🚲"],
  [/sac|besace|cartable/i, "👜"],
  [/robe|jupe/i, "👗"],
  [/veste|manteau/i, "🧥"],
  [/chemise|pantalon|t-shirt|polo|jean/i, "👕"],
  [/basket|sneaker|chaussure|sandale|botte/i, "👟"],
  [/fauteuil|chaise/i, "🪑"],
  [/canap[ée]|meuble|table|armoire|lit\b/i, "🛋️"],
  [/lampe|lumi[èe]re|ampoule/i, "💡"],
  [/mixeur|blender|bouilloire|r[ée]frig|cuisini/i, "🥤"],
  [/livre|roman|cours|manuel|cahier/i, "📚"],
  [/voiture|moto|auto\b|pneu/i, "🚗"],
  [/jouet|b[ée]b[ée]|poussette|peluche/i, "🧸"],
];

const CATEGORY_EMOJIS: Record<string, string> = {
  electronique: "📱",
  telephones: "📱",
  ordinateurs: "💻",
  "accessoires-electroniques": "🎧",
  "audio-et-tv": "🎧",
  "mode-et-vetements": "👜",
  "vetements-femme": "👗",
  "vetements-homme": "👕",
  chaussures: "👟",
  "sacs-et-accessoires": "👜",
  "maison-et-mobilier": "🪴",
  meubles: "🛋️",
  electromenager: "🥤",
  decoration: "🪴",
  cuisine: "🍳",
  "livres-et-etudes": "📚",
  "livres-scolaires": "📚",
  "livres-universitaires": "🎓",
  romans: "📖",
  fournitures: "✏️",
  "sports-et-loisirs": "🚲",
  "vehicules-et-pieces": "🚗",
  "enfants-et-bebes": "🧸",
  autres: "✨",
};

export function categoryEmoji(slug?: string): string {
  return (slug && CATEGORY_EMOJIS[slug]) || "🛍️";
}

// Illustration utilisée quand une annonce n'a pas de photo : titre d'abord, catégorie ensuite
export function productEmoji(product: Pick<Product, "titre" | "categorie">): string {
  const match = TITLE_EMOJIS.find(([pattern]) => pattern.test(product.titre));
  if (match) return match[1];
  return categoryEmoji(typeof product.categorie === "object" ? product.categorie.slug : undefined);
}

const DAY = 24 * 60 * 60 * 1000;

// Petit badge mis en avant sur la carte : déduit des données réelles de l'annonce
export function productBadge(product: Product): string | null {
  if (Date.now() - new Date(product.createdAt).getTime() < 3 * DAY) return "Nouveau";
  if (product.vues >= 30) return "Populaire";
  return null;
}
