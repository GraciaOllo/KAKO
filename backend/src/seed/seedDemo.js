// Données de démonstration pour la présentation : vendeurs, acheteur et annonces avec images.
// Prérequis : npm run seed:categories (et npm run seed:admin pour le compte administrateur)
// Utilisation, depuis le dossier backend :  npm run seed:demo
// Relançable : remplace uniquement les données de démonstration (e-mails @demo.kako.cm, slugs demo-*).
import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import { slugify } from '../utils/slugify.js';

const UPLOAD_DIR = process.env.UPLOAD_DIR || 'uploads';
const PASSWORD = 'Demo1234';

const USERS = [
  { nom: 'Aïcha Mbarga', email: 'aicha@demo.kako.cm', ville: 'Yaoundé', telephone: '670000001' },
  { nom: 'Brice Nkomo', email: 'brice@demo.kako.cm', ville: 'Douala', telephone: '670000002' },
  { nom: 'Clarisse Tchamba', email: 'clarisse@demo.kako.cm', ville: 'Bafoussam', telephone: '670000003' }
];

// [titre, catégorie (slug), prix, état, ville, vendeur (index), description, quantité, couleur]
const PRODUCTS = [
  ['iPhone 11 64 Go', 'telephones', 150000, 'BON', 'Yaoundé', 0, 'Batterie à 85 %, écran sans rayure, vendu avec chargeur et coque.', 1, '#2b2d42'],
  ['Samsung Galaxy A32', 'telephones', 90000, 'COMME_NEUF', 'Douala', 1, 'Acheté il y a 6 mois, très peu servi. Boîte et facture disponibles.', 1, '#3a506b'],
  ['Ordinateur portable HP 15', 'ordinateurs', 210000, 'BON', 'Yaoundé', 0, 'Core i5, 8 Go de RAM, SSD 256 Go. Idéal pour les études.', 1, '#1c7293'],
  ['Écouteurs Bluetooth', 'audio-et-tv', 12000, 'NEUF', 'Douala', 1, 'Jamais ouverts, autonomie 20 heures.', 3, '#5c677d'],
  ['Veste en jean', 'vetements-homme', 8000, 'COMME_NEUF', 'Bafoussam', 2, 'Taille L, portée deux fois.', 1, '#4a6fa5'],
  ['Robe de soirée', 'vetements-femme', 15000, 'BON', 'Yaoundé', 0, 'Taille M, couleur bordeaux, nettoyée.', 1, '#8d3b4a'],
  ['Baskets pointure 42', 'chaussures', 10000, 'BON', 'Douala', 1, 'Semelles en bon état, légèrement portées.', 1, '#6b4f3a'],
  ['Canapé 3 places', 'meubles', 85000, 'ACCEPTABLE', 'Yaoundé', 0, 'Tissu gris, quelques usures sur les accoudoirs. À récupérer sur place.', 1, '#6c757d'],
  ['Mixeur multifonction', 'electromenager', 18000, 'BON', 'Bafoussam', 2, 'Moteur puissant, deux bols fournis.', 1, '#b56576'],
  ['Cours de mathématiques Terminale', 'livres-scolaires', 3500, 'BON', 'Yaoundé', 0, 'Annotations au crayon, pages intactes.', 4, '#355070'],
  ['Roman : Une si longue lettre', 'romans', 2500, 'COMME_NEUF', 'Douala', 1, 'Édition de poche, comme neuf.', 2, '#6d597a'],
  ['Vélo VTT 26 pouces', 'sports-et-loisirs', 45000, 'BON', 'Bafoussam', 2, '21 vitesses, freins révisés récemment.', 1, '#2a9d8f']
];

function writeSvg(file, titre, couleur) {
  const mots = titre.split(' ');
  const lignes = [mots.slice(0, Math.ceil(mots.length / 2)).join(' '), mots.slice(Math.ceil(mots.length / 2)).join(' ')].filter(Boolean);
  const texte = lignes
    .map((l, i) => `<text x="300" y="${215 + i * 42}" font-family="Arial, sans-serif" font-size="34" font-weight="700" fill="#ffffff" text-anchor="middle">${l.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`)
    .join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="450" viewBox="0 0 600 450"><rect width="600" height="450" fill="${couleur}"/><circle cx="300" cy="120" r="46" fill="#f4e285" opacity="0.9"/>${texte}</svg>`;
  fs.writeFileSync(path.join(UPLOAD_DIR, file), svg);
}

try {
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI manquant dans le fichier .env');
  await mongoose.connect(process.env.MONGO_URI);
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });

  if ((await Category.countDocuments()) === 0) {
    throw new Error("Aucune catégorie : lancez d'abord  npm run seed:categories");
  }
  const categories = Object.fromEntries((await Category.find()).map((c) => [c.slug, c._id]));

  // Nettoyage des anciennes données de démonstration
  const anciens = await User.find({ email: /@demo\.kako\.cm$/ }).select('_id');
  await Product.deleteMany({ $or: [{ slug: /^demo-/ }, { vendeur: { $in: anciens.map((u) => u._id) } }] });
  await User.deleteMany({ _id: { $in: anciens.map((u) => u._id) } });

  const vendeurs = [];
  for (const u of USERS) vendeurs.push(await User.create({ ...u, motDePasse: PASSWORD }));

  let n = 0;
  for (const [titre, slugCat, prix, etat, ville, v, description, quantite, couleur] of PRODUCTS) {
    if (!categories[slugCat]) {
      console.warn(`Catégorie « ${slugCat} » introuvable : « ${titre} » ignoré`);
      continue;
    }
    const slug = `demo-${slugify(titre)}`;
    const fichier = `${slug}.svg`;
    writeSvg(fichier, titre, couleur);
    await Product.create({
      titre,
      slug,
      description,
      prix,
      etat,
      ville,
      quantite,
      images: [`/uploads/${fichier}`],
      vendeur: vendeurs[v]._id,
      categorie: categories[slugCat],
      vues: Math.floor(Math.random() * 40)
    });
    n += 1;
  }

  console.log(`${vendeurs.length} comptes et ${n} annonces de démonstration créés`);
  console.log(`Connexion démo : aicha@demo.kako.cm / ${PASSWORD}  (aussi brice@ et clarisse@demo.kako.cm)`);
} catch (err) {
  console.error('Échec du seed de démonstration :', err.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
