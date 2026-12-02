// Transforme un texte en slug : "Téléphones & Tablettes" -> "telephones-tablettes"
export function slugify(text = '') {
  return String(text)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

// Échappe les caractères spéciaux d'une saisie utilisateur avant de l'utiliser dans une RegExp
export function escapeRegex(text = '') {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
