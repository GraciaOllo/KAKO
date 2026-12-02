import Product from '../models/Product.js';

// Réserve `quantite` exemplaires d'une annonce de façon atomique.
// Renvoie true si la réservation a réussi (annonce PUBLIE avec assez de stock), false sinon.
// Quand le stock tombe à 0, l'annonce passe à VENDU.
export async function reserveStock(produitId, quantite) {
  const updated = await Product.findOneAndUpdate(
    { _id: produitId, statut: 'PUBLIE', quantite: { $gte: quantite } },
    { $inc: { quantite: -quantite } },
    { returnDocument: 'after' }
  );
  if (!updated) return false;
  if (updated.quantite === 0) {
    await Product.updateOne({ _id: produitId, quantite: 0, statut: 'PUBLIE' }, { $set: { statut: 'VENDU' } });
  }
  return true;
}

// Remet en stock des articles (annulation ou échec de commande) : [{ produit, quantite }]
// Une annonce VENDU repasse à PUBLIE ; une annonce suspendue ou supprimée n'est pas rouverte.
export async function releaseStock(items) {
  for (const { produit, quantite } of items) {
    const updated = await Product.findOneAndUpdate(
      { _id: produit },
      { $inc: { quantite } },
      { returnDocument: 'after' }
    );
    if (updated?.statut === 'VENDU' && updated.quantite > 0) {
      await Product.updateOne({ _id: produit, statut: 'VENDU' }, { $set: { statut: 'PUBLIE' } });
    }
  }
}
