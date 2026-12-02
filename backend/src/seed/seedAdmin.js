// Crée (ou met à jour) le compte administrateur à partir du fichier .env.
// Utilisation, depuis le dossier backend :  npm run seed:admin
import 'dotenv/config';
import mongoose from 'mongoose';
import User from '../models/User.js';

try {
  const { MONGO_URI, ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NOM } = process.env;
  if (!MONGO_URI || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
    throw new Error('MONGO_URI, ADMIN_EMAIL et ADMIN_PASSWORD sont obligatoires dans le fichier .env');
  }
  await mongoose.connect(MONGO_URI);

  let admin = await User.findOne({ email: ADMIN_EMAIL.toLowerCase() });
  if (admin) {
    admin.role = 'ADMIN';
    admin.actif = true;
    await admin.save();
    console.log(`Le compte ${ADMIN_EMAIL} existe déjà : il est maintenant administrateur (mot de passe inchangé)`);
  } else {
    admin = await User.create({
      email: ADMIN_EMAIL,
      nom: ADMIN_NOM || 'Administrateur',
      motDePasse: ADMIN_PASSWORD,
      role: 'ADMIN'
    });
    console.log(`Administrateur créé : ${admin.email}`);
  }
} catch (err) {
  console.error("Échec de la création de l'administrateur :", err.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
