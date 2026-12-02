// Tests d'intégration de l'API KAKO : authentification, profil, catégories, produits, panier, commandes.
//
// Lancer depuis le dossier backend :  npm test
// Prérequis : MongoDB démarré. Les tests utilisent une base séparée (kako_test) qui est VIDÉE avant et après.
// Pour utiliser une autre base : définir MONGO_TEST_URI (le nom de la base doit se terminer par « _test »).
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';

// --- Environnement de test (avant tout import de l'application) ---
const MONGO_TEST_URI = process.env.MONGO_TEST_URI || 'mongodb://127.0.0.1:27017/kako_test';
if (!/_test(\?|$)/.test(MONGO_TEST_URI)) {
  throw new Error('Sécurité : le nom de la base de test doit se terminer par « _test »');
}
const UPLOAD_TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'kako-uploads-'));
process.env.MONGO_URI = MONGO_TEST_URI;
process.env.JWT_SECRET = 'secret-de-test';
process.env.UPLOAD_DIR = UPLOAD_TMP;

const { default: mongoose } = await import('mongoose');
const { default: app } = await import('../src/app.js');
const { default: User } = await import('../src/models/User.js');
const { default: Product } = await import('../src/models/Product.js');

let server;
let BASE;
let ORIGIN;

// --- Outils ---
async function call(method, route, { token, body, form } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (form) payload = form;
  else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  const res = await fetch(BASE + route, { method, headers, body: payload });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  return { status: res.status, data };
}

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64'
);

function productForm(fields, nbImages = 0, type = 'image/png') {
  const form = new FormData();
  for (const [k, v] of Object.entries(fields)) form.append(k, String(v));
  for (let i = 0; i < nbImages; i++) form.append('images', new Blob([PNG], { type }), `photo${i}.png`);
  return form;
}

async function signup(nom, email) {
  const r = await call('POST', '/auth/register', { body: { nom, email, ville: 'Yaoundé', motDePasse: 'secret1' } });
  assert.equal(r.status, 201, `inscription de ${nom} : ${JSON.stringify(r.data)}`);
  return { token: r.data.token, id: r.data.user._id };
}

async function publish(token, categorie, over = {}, nbImages = 0) {
  const r = await call('POST', '/products', {
    token,
    form: productForm(
      { titre: 'Article de test', description: 'Description', prix: 10000, etat: 'BON', ville: 'Yaoundé', categorie, ...over },
      nbImages
    )
  });
  assert.equal(r.status, 201, `publication : ${JSON.stringify(r.data)}`);
  return r.data;
}

const alice = {}; // vendeuse
const bob = {}; // acheteur
const carl = {}; // second acheteur
const root = {}; // administrateur
let racine; // catégorie racine
let sousCat; // sous-catégorie

before(async () => {
  await mongoose.connect(MONGO_TEST_URI);
  await mongoose.connection.dropDatabase();
  await mongoose.syncIndexes(); // recrée les index uniques (e-mail, slug, panier...) après le nettoyage
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  ORIGIN = `http://localhost:${server.address().port}`;
  BASE = `${ORIGIN}/api`;
});

after(async () => {
  server.closeAllConnections?.();
  await new Promise((resolve) => server.close(resolve));
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  fs.rmSync(UPLOAD_TMP, { recursive: true, force: true });
});

// =====================================================================
describe('0. Santé', () => {
  it('GET /health répond ok', async () => {
    const r = await call('GET', '/health');
    assert.equal(r.status, 200);
    assert.equal(r.data.status, 'ok');
  });
  it('route inconnue : 404', async () => {
    assert.equal((await call('GET', '/nimporte-quoi')).status, 404);
  });
  it('assistant : répond sans IA aux sujets KAKO et refuse les questions hors périmètre', async () => {
    assert.equal((await call('POST', '/chat', { body: { message: '   ' } })).status, 400);
    const welcome = await call('POST', '/chat', { body: { message: 'Bonjour' } });
    assert.equal(welcome.status, 200);
    assert.match(welcome.data.answer, /KAKO/);
    const scoped = await call('POST', '/chat', { body: { message: 'Raconte-moi une blague' } });
    assert.equal(scoped.status, 200);
    assert.match(scoped.data.answer, /uniquement.*KAKO/i);
  });
});

// =====================================================================
describe('1. Authentification et profil', () => {
  it('inscription : 201, jeton, e-mail en minuscules, rôle USER, pas de mot de passe renvoyé', async () => {
    const r = await call('POST', '/auth/register', {
      body: { email: 'Alice@Test.cm', nom: 'Alice', ville: 'Yaoundé', motDePasse: 'secret1', role: 'ADMIN' }
    });
    assert.equal(r.status, 201);
    assert.ok(r.data.token);
    assert.equal(r.data.user.email, 'alice@test.cm');
    assert.equal(r.data.user.role, 'USER', 'le rôle envoyé par le client doit être ignoré');
    assert.equal(r.data.user.motDePasse, undefined);
    alice.token = r.data.token;
    alice.id = r.data.user._id;
  });

  it('le mot de passe est haché en base', async () => {
    const u = await User.findOne({ email: 'alice@test.cm' }).select('+motDePasse');
    assert.notEqual(u.motDePasse, 'secret1');
    assert.match(u.motDePasse, /^\$2[aby]\$/);
  });

  it('e-mail déjà utilisé : 409', async () => {
    const r = await call('POST', '/auth/register', {
      body: { email: 'alice@test.cm', nom: 'Autre', motDePasse: 'secret1' }
    });
    assert.equal(r.status, 409);
  });

  it('données invalides : 400 (mot de passe court, e-mail invalide, nom absent)', async () => {
    assert.equal((await call('POST', '/auth/register', { body: { email: 'a@b.cm', nom: 'Xy', motDePasse: '123' } })).status, 400);
    assert.equal((await call('POST', '/auth/register', { body: { email: 'pas-un-email', nom: 'Xy', motDePasse: 'secret1' } })).status, 400);
    assert.equal((await call('POST', '/auth/register', { body: { email: 'c@d.cm', motDePasse: 'secret1' } })).status, 400);
  });

  it('connexion : 200 avec jeton ; mauvais mot de passe et e-mail inconnu : 401', async () => {
    const ok = await call('POST', '/auth/login', { body: { email: 'ALICE@test.cm', motDePasse: 'secret1' } });
    assert.equal(ok.status, 200);
    assert.ok(ok.data.token);
    assert.equal((await call('POST', '/auth/login', { body: { email: 'alice@test.cm', motDePasse: 'faux' } })).status, 401);
    assert.equal((await call('POST', '/auth/login', { body: { email: 'inconnu@test.cm', motDePasse: 'secret1' } })).status, 401);
  });

  it('GET /auth/me : 401 sans jeton ou avec un jeton invalide, 200 avec un jeton valide', async () => {
    assert.equal((await call('GET', '/auth/me')).status, 401);
    assert.equal((await call('GET', '/auth/me', { token: 'jeton.invalide.xyz' })).status, 401);
    const r = await call('GET', '/auth/me', { token: alice.token });
    assert.equal(r.status, 200);
    assert.equal(r.data.user.nom, 'Alice');
  });

  it('modification du profil : nom, téléphone, ville ; e-mail et rôle inchangés', async () => {
    const r = await call('PATCH', '/users/me', {
      token: alice.token,
      body: { nom: 'Alice K.', telephone: '690000000', ville: 'Douala', email: 'pirate@test.cm', role: 'ADMIN' }
    });
    assert.equal(r.status, 200);
    assert.equal(r.data.user.nom, 'Alice K.');
    assert.equal(r.data.user.ville, 'Douala');
    assert.equal(r.data.user.email, 'alice@test.cm');
    assert.equal(r.data.user.role, 'USER');
    assert.equal((await call('PATCH', '/users/me', { token: alice.token, body: { nom: '  ' } })).status, 400);
  });

  it('changement de mot de passe : ancien faux 400, trop court 400, valide 200 puis connexion avec le nouveau', async () => {
    const put = (body) => call('PATCH', '/users/me/password', { token: alice.token, body });
    assert.equal((await put({ ancienMotDePasse: 'faux', nouveauMotDePasse: 'nouveau1' })).status, 400);
    assert.equal((await put({ ancienMotDePasse: 'secret1', nouveauMotDePasse: '123' })).status, 400);
    assert.equal((await put({ ancienMotDePasse: 'secret1', nouveauMotDePasse: 'nouveau1' })).status, 200);
    assert.equal((await call('POST', '/auth/login', { body: { email: 'alice@test.cm', motDePasse: 'secret1' } })).status, 401);
    assert.equal((await call('POST', '/auth/login', { body: { email: 'alice@test.cm', motDePasse: 'nouveau1' } })).status, 200);
  });

  it('administration des comptes : réservée à ADMIN, rôle modifiable, compte désactivable', async () => {
    Object.assign(bob, await signup('Bob', 'bob@test.cm'));
    Object.assign(carl, await signup('Carl', 'carl@test.cm'));
    Object.assign(root, await signup('Root', 'root@test.cm'));
    await User.updateOne({ _id: root.id }, { role: 'ADMIN' });

    assert.equal((await call('GET', '/users', { token: bob.token })).status, 403);
    const list = await call('GET', '/users?q=bob', { token: root.token });
    assert.equal(list.status, 200);
    assert.equal(list.data.total, 1);
    assert.equal(list.data.data[0].motDePasse, undefined);

    assert.equal((await call('PATCH', `/users/${carl.id}/role`, { token: root.token, body: { role: 'SUPER' } })).status, 400);
    assert.equal((await call('PATCH', `/users/${root.id}/role`, { token: root.token, body: { role: 'USER' } })).status, 409);

    const off = await call('PATCH', `/users/${carl.id}/actif`, { token: root.token, body: { actif: false } });
    assert.equal(off.status, 200);
    assert.equal((await call('GET', '/auth/me', { token: carl.token })).status, 401, 'un compte désactivé ne peut plus utiliser son jeton');
    assert.equal((await call('POST', '/auth/login', { body: { email: 'carl@test.cm', motDePasse: 'secret1' } })).status, 403);
    await call('PATCH', `/users/${carl.id}/actif`, { token: root.token, body: { actif: true } });
    assert.equal((await call('GET', '/auth/me', { token: carl.token })).status, 200);
  });
});

// =====================================================================
describe('2. Catégories', () => {
  it('création réservée à ADMIN (201 / 403 / 401), doublon 409', async () => {
    const body = { nom: 'Électronique' };
    assert.equal((await call('POST', '/categories', { body })).status, 401);
    assert.equal((await call('POST', '/categories', { token: alice.token, body })).status, 403);
    const r = await call('POST', '/categories', { token: root.token, body });
    assert.equal(r.status, 201);
    assert.equal(r.data.slug, 'electronique');
    racine = r.data;
    assert.equal((await call('POST', '/categories', { token: root.token, body })).status, 409);
  });

  it('sous-catégorie, arbre, boucle interdite, suppression protégée', async () => {
    const sub = await call('POST', '/categories', { token: root.token, body: { nom: 'Téléphones', parent: racine._id } });
    assert.equal(sub.status, 201);
    sousCat = sub.data;

    const tree = await call('GET', '/categories?arbre=true');
    assert.equal(tree.status, 200);
    assert.equal(tree.data[0].enfants.length, 1);

    const boucle = await call('PUT', `/categories/${racine._id}`, { token: root.token, body: { parent: sousCat._id } });
    assert.equal(boucle.status, 400, 'un parent ne peut pas devenir enfant de son propre enfant');
    assert.equal((await call('PUT', `/categories/${racine._id}`, { token: root.token, body: { parent: racine._id } })).status, 400);

    assert.equal((await call('DELETE', `/categories/${racine._id}`, { token: root.token })).status, 409, 'a une sous-catégorie');
    assert.equal((await call('GET', '/categories/abc')).status, 400);
  });
});

// =====================================================================
describe('3. Produits', () => {
  let produit;

  it('publication avec image : 201, image servie par /uploads, vendeur = utilisateur connecté', async () => {
    const r = await call('POST', '/products', {
      token: alice.token,
      form: productForm(
        { titre: 'iPhone 11 64 Go', description: 'Très bon état', prix: 150000, etat: 'BON', ville: 'Yaoundé', categorie: sousCat._id, vendeur: bob.id },
        1
      )
    });
    assert.equal(r.status, 201);
    produit = r.data;
    assert.equal(produit.statut, 'PUBLIE');
    assert.equal(produit.vendeur, alice.id, 'le vendeur ne vient jamais du corps de la requête');
    assert.equal(produit.images.length, 1);
    const img = await fetch(ORIGIN + produit.images[0]);
    assert.equal(img.status, 200);
    assert.equal(fs.readdirSync(UPLOAD_TMP).length, 1);
  });

  it('publication invalide : 400 (titre, prix négatif, état, catégorie) ; sans jeton 401', async () => {
    const base = { titre: 'Valide', description: 'd', prix: 100, etat: 'BON', categorie: sousCat._id };
    const post = (over) => call('POST', '/products', { token: alice.token, form: productForm({ ...base, ...over }) });
    assert.equal((await post({ titre: '' })).status, 400);
    assert.equal((await post({ prix: -5 })).status, 400);
    assert.equal((await post({ etat: 'CASSE' })).status, 400);
    assert.equal((await post({ categorie: 'abc' })).status, 400);
    assert.equal((await post({ categorie: '65a000000000000000000099' })).status, 400);
    assert.equal((await call('POST', '/products', { form: productForm(base) })).status, 401);
  });

  it('fichiers refusés (PDF, 7 images) : 400 et aucun fichier orphelin', async () => {
    const avant = fs.readdirSync(UPLOAD_TMP).length;
    const fields = { titre: 'Avec fichiers', description: 'd', prix: 100, etat: 'BON', categorie: sousCat._id };
    const pdf = await call('POST', '/products', { token: alice.token, form: productForm(fields, 1, 'application/pdf') });
    assert.equal(pdf.status, 400);
    const sept = await call('POST', '/products', { token: alice.token, form: productForm(fields, 7) });
    assert.equal(sept.status, 400);
    assert.equal(fs.readdirSync(UPLOAD_TMP).length, avant);
  });

  it('catalogue : recherche, filtres, tri et pagination', async () => {
    await publish(alice.token, racine._id, { titre: 'Veste en jean', prix: 8000, etat: 'COMME_NEUF', ville: 'Douala' });
    await publish(alice.token, racine._id, { titre: 'Samsung Galaxy', prix: 90000, etat: 'ACCEPTABLE', ville: 'Yaoundé' });
    const get = (qs) => call('GET', `/products${qs}`);

    assert.equal((await get('')).data.total, 3);
    assert.equal((await get('?q=iph')).data.total, 1, 'recherche partielle, sans tenir compte de la casse');
    assert.equal((await get('?q=t%C3%A9l%C3%A9phones')).data.total, 1, 'recherche dans les sous-catégories');
    assert.equal((await get('?q=%C3%A9lectronique')).data.total, 3, 'une catégorie parente inclut ses annonces enfants');
    assert.equal((await get('?categorie=' + racine._id)).data.total, 3, 'inclut les sous-catégories');
    assert.equal((await get('?categorie=' + sousCat._id)).data.total, 1);
    assert.equal((await get('?prixMin=50000&prixMax=100000')).data.total, 1);
    assert.equal((await get('?etat=NEUF,COMME_NEUF')).data.total, 1);
    assert.equal((await get('?ville=douala')).data.total, 1);
    const assistantProducts = await call('POST', '/chat', { body: { message: 'Quels articles sont disponibles ?' } });
    assert.equal(assistantProducts.status, 200);
    assert.match(assistantProducts.data.answer, /Samsung Galaxy/);
    assert.match(assistantProducts.data.answer, /FCFA/);
    const tri = await get('?sort=-prix&limit=2&page=1');
    assert.deepEqual(tri.data.data.map((p) => p.prix), [150000, 90000]);
    assert.equal(tri.data.pages, 2);
    assert.equal(tri.data.data[0].vendeur.motDePasse, undefined);
    assert.equal((await get('?categorie=abc')).status, 400);
  });

  it('détail : incrémente les vues ; id invalide 400 ; inconnu 404', async () => {
    const a = await call('GET', `/products/${produit._id}`);
    const b = await call('GET', `/products/${produit._id}`);
    assert.equal(a.status, 200);
    assert.equal(b.data.vues, a.data.vues + 1);
    assert.equal((await call('GET', '/products/abc')).status, 400);
    assert.equal((await call('GET', '/products/65a000000000000000000099')).status, 404);
  });

  it('signalements : motif obligatoire, compte connecté, un signalement par utilisateur et traitement admin', async () => {
    assert.equal((await call('POST', '/reports', { body: { produitId: produit._id, motif: 'FAUSSE_ANNONCE' } })).status, 401);
    assert.equal((await call('POST', '/reports', {
      token: alice.token,
      body: { produitId: produit._id, motif: 'FAUSSE_ANNONCE' },
    })).status, 403, 'un vendeur ne peut pas signaler sa propre annonce');
    assert.equal((await call('POST', '/reports', {
      token: bob.token,
      body: { produitId: produit._id, motif: 'MOTIF_INVALIDE' },
    })).status, 400);

    const sent = await call('POST', '/reports', {
      token: bob.token,
      body: { produitId: produit._id, motif: 'PAIEMENT_HORS_PLATEFORME', details: 'Le vendeur demande un transfert direct.' },
    });
    assert.equal(sent.status, 201);
    assert.match(sent.data.message, /transmis à la modération/);
    assert.equal((await call('POST', '/reports', {
      token: bob.token,
      body: { produitId: produit._id, motif: 'FAUSSE_ANNONCE' },
    })).status, 409, 'un même utilisateur ne peut pas multiplier les signalements sur la même annonce');
    assert.equal((await call('GET', '/admin/reports', { token: bob.token })).status, 403);

    const reports = await call('GET', '/admin/reports', { token: root.token });
    assert.equal(reports.status, 200);
    assert.equal(reports.data.total, 1);
    const updated = await call('PATCH', `/admin/reports/${reports.data.data[0]._id}`, {
      token: root.token,
      body: { statut: 'EXAMINE' },
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.data.statut, 'EXAMINE');
  });

  it("modification : propriétaire seulement ; ajout et suppression d'images", async () => {
    const autre = await call('PATCH', `/products/${produit._id}`, { token: bob.token, form: productForm({ prix: 1 }) });
    assert.equal(autre.status, 403);

    const form = productForm({ prix: 140000 }, 1);
    form.append('supprimerImages', produit.images[0]);
    const r = await call('PATCH', `/products/${produit._id}`, { token: alice.token, form });
    assert.equal(r.status, 200);
    assert.equal(r.data.prix, 140000);
    assert.equal(r.data.images.length, 1);
    assert.notEqual(r.data.images[0], produit.images[0]);
    assert.equal((await fetch(ORIGIN + produit.images[0])).status, 404, "l'ancienne image est supprimée du disque");
    produit = r.data;
  });

  it('mes annonces : tous statuts, uniquement les miennes ; brouillon invisible du public', async () => {
    const brouillon = await publish(alice.token, racine._id, { titre: 'Brouillon', statut: 'BROUILLON' });
    const mes = await call('GET', '/products/me', { token: alice.token });
    assert.equal(mes.data.total, 4);
    assert.equal((await call('GET', '/products/me', { token: bob.token })).data.total, 0);
    assert.equal((await call('GET', `/products/${brouillon._id}`)).status, 404);
    assert.equal((await call('GET', `/products/me/${brouillon._id}`, { token: alice.token })).status, 200);
    assert.equal((await call('GET', `/products/me/${brouillon._id}`, { token: bob.token })).status, 404);
    const pub = await call('PATCH', `/products/${brouillon._id}/statut`, { token: alice.token, body: { statut: 'PUBLIE' } });
    assert.equal(pub.status, 200);
    assert.equal((await call('GET', `/products/${brouillon._id}`)).status, 200);
  });

  it('modération : ADMIN seulement, motif obligatoire, annonce suspendue invisible et non modifiable', async () => {
    const mod = (token, body) => call('PATCH', `/products/${produit._id}/moderation`, { token, body });
    assert.equal((await mod(alice.token, { statut: 'SUSPENDU', motif: 'x' })).status, 403);
    assert.equal((await mod(root.token, { statut: 'SUSPENDU' })).status, 400);
    assert.equal((await mod(root.token, { statut: 'SUSPENDU', motif: 'Contenu douteux' })).status, 200);
    assert.equal((await call('GET', `/products/${produit._id}`)).status, 404);
    const modif = await call('PATCH', `/products/${produit._id}`, { token: alice.token, form: productForm({ prix: 1 }) });
    assert.equal(modif.status, 403);
    const admin = await call('GET', '/products/admin/all?statut=SUSPENDU', { token: root.token });
    assert.equal(admin.data.total, 1);
    assert.equal((await call('GET', '/products/admin/all', { token: alice.token })).status, 403);
    assert.equal((await mod(root.token, { statut: 'PUBLIE' })).status, 200);
  });

  it('suppression : 403 pour un autre, 204 pour le propriétaire, images supprimées du disque', async () => {
    const fichier = path.basename(produit.images[0]);
    assert.equal((await call('DELETE', `/products/${produit._id}`, { token: bob.token })).status, 403);
    assert.equal((await call('DELETE', `/products/${produit._id}`, { token: alice.token })).status, 204);
    assert.equal((await call('GET', `/products/${produit._id}`)).status, 404);
    assert.equal(fs.existsSync(path.join(UPLOAD_TMP, fichier)), false);
  });
});

// =====================================================================
describe('4. Conversations acheteur-vendeur', () => {
  let annonce;
  let conversation;

  it('démarrer une conversation depuis une annonce publiée', async () => {
    annonce = await publish(alice.token, racine._id, { titre: 'Ordinateur à négocier', prix: 200000 });
    assert.equal((await call('GET', '/conversations')).status, 401);
    const started = await call('POST', '/conversations', { token: bob.token, body: { produitId: annonce._id } });
    assert.equal(started.status, 200);
    assert.equal(started.data.produit._id, annonce._id);
    assert.equal(started.data.acheteur._id, bob.id);
    conversation = started.data;

    const reopened = await call('POST', '/conversations', { token: bob.token, body: { produitId: annonce._id } });
    assert.equal(reopened.data._id, conversation._id, 'une annonce garde une seule conversation par acheteur');
    assert.equal((await call('POST', '/conversations', { token: alice.token, body: { produitId: annonce._id } })).status, 403);
  });

  it('messages et propositions accessibles uniquement aux participants', async () => {
    const sent = await call('POST', `/conversations/${conversation._id}/messages`, {
      token: bob.token,
      body: { texte: 'Bonjour, est-ce négociable ?', propositionPrix: 175000 },
    });
    assert.equal(sent.status, 201);
    assert.equal(sent.data.messages.length, 1);
    assert.equal(sent.data.messages[0].propositionPrix, 175000);

    assert.equal((await call('GET', `/conversations/${conversation._id}`, { token: carl.token })).status, 403);
    assert.equal((await call('POST', `/conversations/${conversation._id}/messages`, {
      token: carl.token,
      body: { texte: 'Message interdit' },
    })).status, 403);
    assert.equal((await call('POST', `/conversations/${conversation._id}/messages`, {
      token: bob.token,
      body: { propositionPrix: 0 },
    })).status, 400);
    const inbox = await call('GET', '/conversations', { token: alice.token });
    assert.equal(inbox.status, 200);
    assert.equal(inbox.data.find((item) => item._id === conversation._id).unreadCount, 1);

    await call('GET', `/conversations/${conversation._id}`, { token: alice.token });
    const readInbox = await call('GET', '/conversations', { token: alice.token });
    assert.equal(readInbox.data.find((item) => item._id === conversation._id).unreadCount, 0);

    await call('POST', `/conversations/${conversation._id}/messages`, {
      token: alice.token,
      body: { texte: 'Je peux accepter cette proposition.' },
    });
    const buyerInbox = await call('GET', '/conversations', { token: bob.token });
    assert.equal(buyerInbox.data.find((item) => item._id === conversation._id).unreadCount, 1);
  });
});

// =====================================================================
describe('5. Panier', () => {
  let article; // vendu par Alice, stock 3
  const quantiteEnBase = async (id) => (await Product.findById(id)).quantite;

  it("ajout : 201 avec total ; fusion des quantités ; refus de son propre article, du stock dépassé, d'un id invalide", async () => {
    article = await publish(alice.token, racine._id, { titre: 'Chaise', prix: 5000, quantite: 3 });

    const r = await call('POST', '/cart/items', { token: bob.token, body: { produitId: article._id, quantite: 2 } });
    assert.equal(r.status, 201);
    assert.equal(r.data.total, 10000);
    assert.equal(r.data.nombreArticles, 2);

    const fusion = await call('POST', '/cart/items', { token: bob.token, body: { produitId: article._id } });
    assert.equal(fusion.data.items.length, 1);
    assert.equal(fusion.data.items[0].quantite, 3);

    assert.equal((await call('POST', '/cart/items', { token: bob.token, body: { produitId: article._id } })).status, 409, 'stock dépassé');
    assert.equal((await call('POST', '/cart/items', { token: alice.token, body: { produitId: article._id } })).status, 400, 'propre article');
    assert.equal((await call('POST', '/cart/items', { token: bob.token, body: { produitId: 'abc' } })).status, 400);
    assert.equal((await call('POST', '/cart/items', { token: bob.token, body: { produitId: article._id, quantite: 0 } })).status, 400);
    assert.equal((await call('GET', '/cart')).status, 401);
  });

  it("modification de quantité, retrait d'une ligne, vidage", async () => {
    const maj = await call('PATCH', `/cart/items/${article._id}`, { token: bob.token, body: { quantite: 1 } });
    assert.equal(maj.status, 200);
    assert.equal(maj.data.total, 5000);
    assert.equal((await call('PATCH', `/cart/items/${article._id}`, { token: bob.token, body: { quantite: 9 } })).status, 409);
    assert.equal((await call('PATCH', `/cart/items/${article._id}`, { token: bob.token, body: {} })).status, 400);

    const retrait = await call('DELETE', `/cart/items/${article._id}`, { token: bob.token });
    assert.equal(retrait.status, 200);
    assert.equal(retrait.data.items.length, 0);
    assert.equal((await call('DELETE', `/cart/items/${article._id}`, { token: bob.token })).status, 404);

    await call('POST', '/cart/items', { token: bob.token, body: { produitId: article._id } });
    const vide = await call('DELETE', '/cart', { token: bob.token });
    assert.equal(vide.data.items.length, 0);
  });

  it("un article suspendu apparaît « indisponible » et n'entre pas dans le total", async () => {
    await call('POST', '/cart/items', { token: bob.token, body: { produitId: article._id } });
    await Product.updateOne({ _id: article._id }, { statut: 'SUSPENDU' });
    const r = await call('GET', '/cart', { token: bob.token });
    assert.equal(r.data.indisponibles, 1);
    assert.equal(r.data.total, 0);
    await Product.updateOne({ _id: article._id }, { statut: 'PUBLIE' });
    await call('DELETE', '/cart', { token: bob.token });
  });

  it("le stock du produit n'est pas modifié par le panier (seule la commande réserve)", async () => {
    await call('POST', '/cart/items', { token: bob.token, body: { produitId: article._id, quantite: 2 } });
    assert.equal(await quantiteEnBase(article._id), 3);
    await call('DELETE', '/cart', { token: bob.token });
  });
});

// =====================================================================
describe('6. Commandes', () => {
  const adresse = { ville: 'Yaoundé', adresse: 'Quartier Bastos, rue 1.234' };
  let table; // vendue par Alice, stock 3
  let lampe; // vendue par Root, stock 1
  let commande;

  const commander = (token, over = {}) =>
    call('POST', '/orders', { token, body: { adresseLivraison: adresse, modePaiement: 'MOMO', ...over } });
  const ajouter = (token, produitId, quantite = 1) =>
    call('POST', '/cart/items', { token, body: { produitId, quantite } });

  before(async () => {
    table = await publish(alice.token, racine._id, { titre: 'Table basse', prix: 20000, quantite: 3 });
    lampe = await publish(root.token, racine._id, { titre: 'Lampe', prix: 3000, quantite: 1 });
  });

  it('validation refusée : panier vide, mode de paiement invalide, adresse manquante', async () => {
    assert.equal((await commander(bob.token)).status, 400, 'panier vide');
    await ajouter(bob.token, table._id, 1);
    assert.equal((await commander(bob.token, { modePaiement: 'BITCOIN' })).status, 400);
    assert.equal((await commander(bob.token, { adresseLivraison: { ville: 'Yaoundé' } })).status, 400);
    assert.equal((await Product.findById(table._id)).quantite, 3, 'aucune réservation en cas de refus');
    await call('DELETE', '/cart', { token: bob.token });
  });

  it('commande valide : une commande par vendeur, total exact, stock réservé, panier vidé, instantané des prix', async () => {
    await ajouter(bob.token, table._id, 2);
    await ajouter(bob.token, lampe._id, 1);
    const r = await commander(bob.token);
    assert.equal(r.status, 201, JSON.stringify(r.data));
    assert.equal(r.data.length, 2, 'deux vendeurs : deux commandes');

    const cmdAlice = r.data.find((o) => o.vendeur === alice.id);
    assert.equal(cmdAlice.total, 40000);
    assert.equal(cmdAlice.statut, 'PAYEE');
    assert.equal(cmdAlice.paiement.statut, 'EN_SECURITE');
    assert.ok(cmdAlice.paiement.reference.startsWith('SIM-'));
    assert.equal(cmdAlice.items[0].titre, 'Table basse');
    assert.equal(cmdAlice.items[0].prix, 20000);
    assert.match(cmdAlice.reference, /^KAKO-/);
    commande = cmdAlice;

    const t = await Product.findById(table._id);
    assert.equal(t.quantite, 1, 'seules les quantités commandées sont réservées');
    assert.equal(t.statut, 'PUBLIE', 'l’annonce reste visible tant qu’il reste du stock');
    const catalogue = await call('GET', `/products?q=${encodeURIComponent('Table basse')}`);
    assert.ok(catalogue.data.data.some((product) => product._id === String(table._id)));
    assert.equal((await call('GET', '/cart', { token: bob.token })).data.items.length, 0);

    await Product.updateOne({ _id: table._id }, { prix: 99999 });
    const relue = await call('GET', `/orders/${commande._id}`, { token: bob.token });
    assert.equal(relue.data.items[0].prix, 20000, "le prix de la commande ne change pas si l'annonce change");
  });

  it('accès : acheteur, vendeur et admin voient la commande ; un tiers reçoit 403', async () => {
    const get = (token) => call('GET', `/orders/${commande._id}`, { token });
    assert.equal((await get(bob.token)).status, 200);
    assert.equal((await get(alice.token)).status, 200);
    assert.equal((await get(root.token)).status, 200);
    assert.equal((await get(carl.token)).status, 403);
    assert.equal((await call('GET', '/orders/abc', { token: bob.token })).status, 400);
  });

  it("historiques : achats de Bob (2), ventes d'Alice (1), filtre par statut", async () => {
    const achats = await call('GET', '/orders/me', { token: bob.token });
    assert.equal(achats.data.total, 2);
    assert.equal((await call('GET', '/orders/me?statut=TERMINEE', { token: bob.token })).data.total, 0);
    const ventes = await call('GET', '/orders/sales', { token: alice.token });
    assert.equal(ventes.data.total, 1);
    assert.equal((await call('GET', '/orders/sales', { token: bob.token })).data.total, 0);
  });

  it("statuts sécurisés : vendeur expédie, acheteur confirme, admin libère", async () => {
    const maj = (token, statut) => call('PATCH', `/orders/${commande._id}/statut`, { token, body: { statut } });
    assert.equal((await call('PATCH', `/admin/orders/${commande._id}/liberer`, { token: root.token })).status, 409, 'pas de crédit avant livraison confirmée');
    assert.equal((await maj(bob.token, 'EXPEDIEE')).status, 403, "l'acheteur ne peut pas expédier");
    assert.equal((await maj(alice.token, 'ARCHIVEE')).status, 400);
    assert.equal((await maj(alice.token, 'EXPEDIEE')).data.statut, 'EXPEDIEE');

    assert.equal((await call('PATCH', `/orders/${commande._id}/confirmer-livraison`, { token: alice.token })).status, 403);
    const confirme = await call('PATCH', `/orders/${commande._id}/confirmer-livraison`, { token: bob.token, body: { commentaire: 'Article reçu' } });
    assert.equal(confirme.status, 200);
    assert.equal(confirme.data.statut, 'CONFIRMEE_LIVRAISON');
    assert.equal((await call('GET', '/users/me/wallet', { token: alice.token })).data.solde, 0, 'pas de crédit avant validation admin');
    assert.equal((await call('PATCH', `/admin/orders/${commande._id}/liberer`, { token: alice.token })).status, 403, 'seul ADMIN peut valider');

    const escrow = await call('GET', '/admin/orders/escrow', { token: root.token });
    assert.equal(escrow.status, 200);
    assert.equal(escrow.data.enAttente.some((o) => o._id === commande._id), true);

    const libere = await call('PATCH', `/admin/orders/${commande._id}/liberer`, { token: root.token });
    assert.equal(libere.status, 200);
    assert.equal(libere.data.statut, 'TERMINEE');
    assert.equal(libere.data.paiement.statut, 'LIBERE');
    assert.match(libere.data.paiement.referenceDecaissement, /^REL-/);
    const wallet = await call('GET', '/users/me/wallet', { token: alice.token });
    assert.equal(wallet.status, 200);
    assert.equal(wallet.data.simulation, true);
    assert.equal(wallet.data.solde, 40000);
    assert.equal(wallet.data.transactions.length, 1);
    assert.equal(wallet.data.transactions[0].montant, 40000);
    assert.equal((await call('GET', '/users/me/wallet', { token: bob.token })).data.solde, 0, 'le solde est isolé par utilisateur');
    const retry = await call('PATCH', `/admin/orders/${commande._id}/liberer`, { token: root.token });
    assert.equal(retry.status, 200, 'la validation répétée ne doit pas échouer ni créditer une deuxième fois');
    const walletAfterRetry = await call('GET', '/users/me/wallet', { token: alice.token });
    assert.equal(walletAfterRetry.data.solde, 40000);
    assert.equal(walletAfterRetry.data.transactions.length, 1);
  });

  it("annulation : remet le stock et rouvre l'annonce ; impossible une fois livrée", async () => {
    const lampeCmd = (await call('GET', '/orders/me', { token: bob.token })).data.data.find((o) => o.vendeur._id === root.id);
    const annuler = (token, id) => call('PATCH', `/orders/${id}/annuler`, { token });

    assert.equal((await annuler(carl.token, lampeCmd._id)).status, 403);
    const r = await annuler(bob.token, lampeCmd._id);
    assert.equal(r.status, 200);
    assert.equal(r.data.statut, 'ANNULEE');
    const l = await Product.findById(lampe._id);
    assert.equal(l.quantite, 1);
    assert.equal(l.statut, 'PUBLIE', "l'annonce est de nouveau en vente");
    assert.equal((await annuler(bob.token, lampeCmd._id)).status, 409, 'déjà annulée : pas de double remise en stock');
    assert.equal((await Product.findById(lampe._id)).quantite, 1);
    assert.equal((await annuler(bob.token, commande._id)).status, 409, 'paiement terminé : annulation impossible');
  });

  it('dernier exemplaire : deux acheteurs simultanés, un seul réussit', async () => {
    const rare = await publish(alice.token, racine._id, { titre: 'Pièce unique', prix: 1000, quantite: 1 });
    assert.equal((await ajouter(bob.token, rare._id)).status, 201);
    assert.equal((await ajouter(carl.token, rare._id)).status, 201);

    const [a, b] = await Promise.all([commander(bob.token), commander(carl.token)]);
    assert.deepEqual([a.status, b.status].sort(), [201, 409], `statuts reçus : ${a.status} et ${b.status}`);
    const p = await Product.findById(rare._id);
    assert.equal(p.quantite, 0);
    assert.equal(p.statut, 'VENDU');
  });

  it("annonce partiellement vendue reste disponible ; commande impossible avec un panier vide", async () => {
    assert.equal((await ajouter(carl.token, table._id)).status, 201, 'le stock restant reste achetable');
    assert.equal((await Product.findById(table._id)).quantite, 1);
    await call('DELETE', '/cart', { token: carl.token });
    assert.equal((await commander(alice.token)).status, 400, 'panier vide');
  });
});

// =====================================================================
describe('7. Statistiques administrateur', () => {
  it('GET /admin/stats : ADMIN seulement, chiffres cohérents', async () => {
    assert.equal((await call('GET', '/admin/stats')).status, 401);
    assert.equal((await call('GET', '/admin/stats', { token: bob.token })).status, 403);
    const r = await call('GET', '/admin/stats', { token: root.token });
    assert.equal(r.status, 200);
    assert.equal(r.data.utilisateurs.total, 4);
    assert.ok(r.data.produits.total >= 5);
    assert.ok(r.data.commandes.total >= 3);
    assert.ok(r.data.commandes.chiffreAffaires >= 40000);
  });
});
