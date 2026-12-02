// dotenv doit rester le PREMIER import : les autres modules lisent process.env au chargement
import 'dotenv/config';
import app from './app.js';
import connectDatabase from './config/database.js';

const PORT = process.env.PORT || 3000;

try {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET manquant dans le fichier .env');
  await connectDatabase();
  app.listen(PORT, () => console.log(`API KAKO démarrée sur http://localhost:${PORT}`));
} catch (err) {
  console.error('Démarrage impossible :', err.message);
  process.exit(1);
}
