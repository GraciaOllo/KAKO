import express from 'express';
import cors from 'cors';
import routes from './routes/index.js';
import { UPLOAD_DIR } from './middlewares/upload.js';

const app = express();

// Origines autorisées (séparées par des virgules dans CLIENT_URL)
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map((o) => o.trim());
app.use(cors({ origin: allowedOrigins }));
app.use(express.json());

// Images des annonces
app.use('/uploads', express.static(UPLOAD_DIR));

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api', routes);

app.use((req, res) => res.status(404).json({ message: 'Route introuvable' }));

// Gestionnaire d'erreurs central
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ message: status >= 500 ? 'Erreur interne du serveur' : err.message });
});

export default app;
