import User from '../models/User.js';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import { handle } from '../utils/handle.js';

const toMap = (rows) => Object.fromEntries(rows.map((r) => [r._id, r.count]));

// GET /api/admin/stats  (ADMIN) : chiffres du tableau de bord
export const getStats = handle(async (req, res) => {
  const [utilisateurs, actifs, produitsParStatut, commandesParStatut, ca] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ actif: true }),
    Product.aggregate([{ $group: { _id: '$statut', count: { $sum: 1 } } }]),
    Order.aggregate([{ $group: { _id: '$statut', count: { $sum: 1 } } }]),
    // Chiffre d'affaires : commandes non annulées
    Order.aggregate([{ $match: { statut: { $ne: 'ANNULEE' } } }, { $group: { _id: null, total: { $sum: '$total' } } }])
  ]);

  const produits = toMap(produitsParStatut);
  const commandes = toMap(commandesParStatut);
  const sum = (obj) => Object.values(obj).reduce((a, b) => a + b, 0);

  res.json({
    utilisateurs: { total: utilisateurs, actifs },
    produits: { total: sum(produits), parStatut: produits },
    commandes: { total: sum(commandes), parStatut: commandes, chiffreAffaires: ca[0]?.total ?? 0 }
  });
});
