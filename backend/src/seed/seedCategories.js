// Initialise les catégories de base de KAKO (relançable sans danger : ne crée pas de doublons).
// Utilisation, depuis le dossier backend :  node src/seed/seedCategories.js
import 'dotenv/config';
import mongoose from 'mongoose';
import Category from '../models/Category.js';
import { slugify } from '../utils/slugify.js';

const CATEGORIES = [
  { nom: 'Électronique', enfants: ['Téléphones', 'Ordinateurs', 'Accessoires électroniques', 'Audio et TV'] },
  { nom: 'Mode et vêtements', enfants: ['Vêtements femme', 'Vêtements homme', 'Chaussures', 'Sacs et accessoires'] },
  { nom: 'Maison et mobilier', enfants: ['Meubles', 'Électroménager', 'Décoration', 'Cuisine'] },
  { nom: 'Livres et études', enfants: ['Livres scolaires', 'Livres universitaires', 'Romans', 'Fournitures'] },
  { nom: 'Sports et loisirs', enfants: [] },
  { nom: 'Véhicules et pièces', enfants: [] },
  { nom: 'Enfants et bébés', enfants: [] },
  { nom: 'Autres', enfants: [] }
];

async function upsert(nom, parent = null) {
  const slug = slugify(nom);
  return Category.findOneAndUpdate(
    { slug },
    { $set: { nom, slug, parent, actif: true } },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
  );
}

try {
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI manquant dans le fichier .env');
  await mongoose.connect(process.env.MONGO_URI);

  let total = 0;
  for (const { nom, enfants } of CATEGORIES) {
    const racine = await upsert(nom);
    total += 1;
    for (const enfant of enfants) {
      await upsert(enfant, racine._id);
      total += 1;
    }
  }
  console.log(`${total} catégories prêtes dans la base « ${mongoose.connection.name} »`);
} catch (err) {
  console.error('Échec du seed des catégories :', err.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
