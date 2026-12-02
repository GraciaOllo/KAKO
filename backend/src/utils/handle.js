// Enveloppe un contrôleur async et convertit les erreurs Mongoose courantes en erreurs HTTP propres.
// (Express 5 transmet déjà les promesses rejetées au gestionnaire d'erreurs ; on ajoute seulement le bon code HTTP.)
export const handle = (fn) => async (req, res, next) => {
  try {
    // Express 5 : req.body est undefined quand aucun corps n'a été lu (requête GET/DELETE ou JSON absent)
    req.body ??= {};
    await fn(req, res, next);
  } catch (err) {
    if (err.name === 'ValidationError' || err.name === 'CastError') {
      err.status = 400;
    } else if (err.code === 11000) {
      err.status = 409;
      err.message = 'Cette valeur est déjà utilisée';
    }
    next(err);
  }
};

// Crée une erreur avec un code HTTP : throw httpError(404, 'Produit introuvable')
export function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}
