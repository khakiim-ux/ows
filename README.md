# OWS — Application de gestion de flotte

Ceci est le vrai projet de code (pas une maquette) : Next.js + Supabase.
Tout ce qui suit peut être fait **gratuitement**.

## Ce que contient ce projet

- `supabase/schema.sql` → toute la base de données **et les règles de
  sécurité** (véhicules, chauffeurs, tournées, tâches, documents, bilans,
  signalements, congés, chat, coffre-fort société...)
- `app/login` → connexion réelle (Supabase Auth), redirige automatiquement
  vers l'espace admin ou l'espace chauffeur selon le rôle
- `app/dashboard/*` → **tout l'espace admin, connecté et fonctionnel** :
  Tableau de bord, Planning, Tâches, Véhicules (liste + fiche détaillée),
  Entretien, Chauffeurs (liste + fiche détaillée), Tournées (ajout/suppression),
  Congés (validation/refus), Communications, Bilans, Signalements,
  Messages (chat en direct avec Supabase Realtime), Société (infos + coffre-fort)
- `app/chauffeur` → **app chauffeur connectée** : choix tournée/véhicule au
  départ, tâches, chat avec le dispatcher en direct, demande de congé,
  signalements, lien Mobilic

C'est un vrai socle fonctionnel, pas juste une maquette. Ce qui reste à
ajouter (voir plus bas) vient se greffer par-dessus, sans tout refaire.

## Étape 1 — Créer votre compte Supabase (gratuit)

1. Allez sur https://supabase.com et créez un compte (gratuit, aucune carte
   bancaire requise pour le palier gratuit)
2. Cliquez sur "New project", donnez-lui un nom (ex: "ows-flotte")
3. Choisissez une région proche (Europe – Paris ou Frankfurt)
4. Notez le mot de passe de la base que vous choisissez à cette étape

## Étape 2 — Créer les tables

1. Dans votre projet Supabase, allez dans l'onglet **SQL Editor**
2. Ouvrez le fichier `supabase/schema.sql` de ce projet, copiez tout son
   contenu
3. Collez-le dans l'éditeur SQL de Supabase et cliquez sur **Run**
4. Toutes vos tables sont créées

## Étape 3 — Récupérer vos clés

1. Dans Supabase, allez dans **Project Settings > API**
2. Copiez la **Project URL** et la clé **anon public**
3. Dans ce projet, copiez `.env.local.example` en `.env.local`
4. Collez vos deux valeurs dedans

## Étape 4 — Lancer le projet en local (pour tester)

Vous aurez besoin de Node.js installé (gratuit : https://nodejs.org)

```bash
npm install
npm run dev
```

Ouvrez http://localhost:3000 — vous verrez la page de connexion.

## Étape 5 — Créer votre premier utilisateur admin

1. Dans Supabase, allez dans **Authentication > Users > Add user**
2. Créez un utilisateur avec un email et un mot de passe
3. Retournez dans **SQL Editor** et exécutez (remplacez l'UUID par celui de
   l'utilisateur créé, visible dans la liste des utilisateurs) :

```sql
insert into profiles (id, role, full_name)
values ('UUID-DE-L-UTILISATEUR', 'admin', 'Sophie Dubreuil');
```

4. Vous pouvez maintenant vous connecter avec cet email/mot de passe sur
   votre app

## Étape 6 — Mettre en ligne gratuitement

1. Créez un compte gratuit sur https://vercel.com (avec votre compte GitHub)
2. Mettez ce projet sur GitHub (créez un dépôt, poussez le code)
3. Sur Vercel, cliquez "Add New Project" et sélectionnez votre dépôt
4. Ajoutez vos deux variables d'environnement (les mêmes que `.env.local`)
   dans les réglages du projet Vercel
5. Cliquez "Deploy" — votre app est en ligne, avec une adresse gratuite du
   type `ows-flotte.vercel.app`

## Coût à ce stade

| Poste | Coût |
|---|---|
| Supabase (base de données + authentification) | 0 € — palier gratuit largement suffisant pour 50 véhicules |
| Vercel (hébergement du site) | 0 € — palier gratuit |
| Nom de domaine personnalisé (ex: ows-flotte.fr) | ~12 €/an — optionnel |

**Total pour démarrer : 0 €.**

## Ce qu'il reste à ajouter (non codé pour l'instant)

- [ ] Upload de photos/documents (Supabase Storage — gratuit jusqu'à 1 Go).
      Pour l'activer : dans Supabase, allez dans **Storage > New bucket**,
      créez un bucket "vehicle-photos" et "documents", puis dites-moi et je
      code l'écran d'upload
- [ ] Dossiers chauffeur détaillés en un seul écran récapitulatif (les
      documents existent déjà table par table, juste l'écran de synthèse manque)
- [ ] Rappels automatiques par email/notification quand un document approche
      de l'expiration (nécessite une fonction planifiée côté Supabase — gratuit
      aussi, mais un peu plus technique à mettre en place)

Dites-moi lesquels coder en priorité, ou si vous préférez d'abord suivre les
étapes ci-dessus pour mettre en ligne et tester ce qui existe déjà.
