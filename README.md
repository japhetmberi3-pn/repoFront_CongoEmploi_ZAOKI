# ZAOKI — Frontend (Next.js)

> Anciennement « Congo Emploi ». Le nom ZAOKI reste à valider juridiquement (OAPI, DANPI) avant adoption définitive.

Interface web de la plateforme ZAOKI, branchée sur l'API Laravel `congo-emploi-backend` (`/api/v1`).

- Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · lucide-react
- Authentification par jeton Bearer Sanctum (stocké dans `localStorage`)
- Pages publiques rendues côté serveur (SEO), espaces connectés rendus côté client

## Démarrage

```bash
cp .env.example .env.local   # ajuster l'URL de l'API si besoin
npm install
npm run dev                  # http://localhost:3000
```

L'API doit tourner (`php artisan serve` dans le backend) et autoriser `http://localhost:3000`
(`CORS_ALLOWED_ORIGINS` / `FRONTEND_URL` dans le `.env` du backend).

Comptes de démo (seed local) : `candidat@demo.cg`, `recruteur@demo.cg`, `moderateur@demo.cg` — mot de passe `password`.

## Pages

| Zone | Routes |
|---|---|
| Public | `/`, `/tarifs` (formules de `GET /plans`, repli statique si l'API est indisponible), `/confiance` (vérification, modération, données), `/offres` (recherche + filtres), `/emplois/[ville]`, `/offres/type/[type]`, `/offres/secteur/[secteur]` (pages d'atterrissage), `/offres/[slug]` (410 → offres similaires), `/entreprises/[slug]`, `/recruteurs` |
| Compte | `/connexion`, `/inscription`, `/mot-de-passe-oublie`, `/reinitialiser-mot-de-passe`, `/verifier-email`, `/notifications`, `/compte` (informations, mot de passe, déconnexion de tous les appareils, export des données, préférences e-mail, suppression) |
| Candidat | `/candidat`, `/candidat/candidatures[/id]`, `/candidat/favoris`, `/candidat/profil` (+ expériences, formations, langues, certifications), `/candidat/cv` |
| Recruteur | `/recruteur`, `/recruteur/offres`, `/recruteur/offres/nouvelle`, `/recruteur/offres/[id]`, `/recruteur/offres/[id]/candidatures` (+ gestion des entretiens), `/recruteur/candidats`, `/recruteur/entreprise` (+ équipe, justificatifs requis), `/recruteur/abonnement` (formule, quotas, souscription, factures) + `/recruteur/abonnement/factures/[id]` (imprimable / PDF) |
| Modération / Admin | `/admin`, `/admin/offres`, `/admin/entreprises` (+ dérogation), `/admin/signalements`, `/admin/utilisateurs`, `/admin/abonnements` (factures : encaissement / annulation, abonnements : activation / renouvellement, formules), `/admin/referentiels`, `/admin/journal` — menu filtré selon les permissions |

Les chemins `/reinitialiser-mot-de-passe`, `/verifier-email`, `/candidat/candidatures/{id}` et
`/recruteur/offres/{id}[/candidatures]` correspondent aux liens envoyés par e-mail par le backend.

## Structure

```
src/lib/api.ts          Client HTTP (erreurs 422 → ApiError.field()), téléchargements privés, can(user, permission)
src/lib/types.ts        Types alignés sur app/Http/Resources du backend
src/lib/use-api.ts      Hooks de chargement + cache des référentiels
src/components/         UI (ui.tsx), en-tête, cartes d'offres, formulaires, coquille des espaces
src/app/                Pages (App Router)
```

## Référencement (SEO)

Le SEO est calculé par le backend (`App\Services\SeoService`) et appliqué ici, rendu côté serveur :

- bloc `seo` de `GET /jobs`, `/jobs/{slug}`, `/companies/{slug}` → `title`, `description`, `canonical`, `robots`,
  Open Graph, Twitter (`seoMetadata()` dans `src/lib/seo.tsx`) et JSON-LD JobPosting / Organization / BreadcrumbList ;
- pages d'atterrissage par ville, type et secteur (URL de `config/congo.php` → `seo.paths`) ; `/offres?city=x` redirige
  (308) vers `/emplois/x` ; recherche libre et filtres combinés en `noindex` ;
- offre clôturée (410) : page « offre clôturée » + offres similaires, en `noindex` ;
- `/sitemap.xml` relaie `GET /api/v1/sitemap.xml` ; `robots.txt` exclut les espaces privés, aussi marqués `noindex` ;
- images de partage générées (`opengraph-image.tsx`, une par offre), icônes, manifest, JSON-LD WebSite + recherche ;
- descriptions en HTML limité (liste blanche du backend), re-nettoyées à l'affichage (`components/rich-text.tsx`).

En production : `NEXT_PUBLIC_SITE_URL` (frontend) et `FRONTEND_URL` (backend) doivent valoir le domaine public.

## Connexion avec Google

Bouton « Continuer avec Google » sur `/connexion` et `/inscription` (`components/google-auth-button.tsx`, Google Identity
Services). Le jeton d'identité Google est envoyé à `POST /api/v1/auth/google`, qui le vérifie et renvoie le jeton ZAOKI
habituel ; à la première connexion, l'utilisateur choisit candidat / recruteur et accepte les conditions.

Mise en route :

1. [Google Cloud Console](https://console.cloud.google.com/apis/credentials) → « Créer des identifiants » → « ID client OAuth »
   → type **Application Web** (configurer l'écran de consentement si demandé).
2. **Origines JavaScript autorisées** : `http://localhost:3000` (et `http://localhost`), puis le domaine de production.
   Aucune URI de redirection n'est nécessaire.
3. Copier l'identifiant (`….apps.googleusercontent.com`) dans `NEXT_PUBLIC_GOOGLE_CLIENT_ID` (`.env.local`) **et**
   `GOOGLE_CLIENT_ID` (`.env` du backend), puis redémarrer les deux serveurs.

Tant que l'identifiant est vide, le bouton n'apparaît pas.
