-- ============================================================
-- OWS — Schéma de base de données (PostgreSQL / Supabase)
-- Gratuit sur le palier Supabase Free (jusqu'à 500 Mo de base
-- de données, largement suffisant pour une flotte de 50 véhicules)
-- ============================================================

-- Extension utile pour générer des identifiants uniques
create extension if not exists "uuid-ossp";

-- ------------------------------------------------------------
-- 1. PROFILS UTILISATEURS (lié à l'authentification Supabase)
-- ------------------------------------------------------------
create type user_role as enum ('admin', 'chauffeur');

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role user_role not null default 'chauffeur',
  full_name text not null,
  phone text,
  email text,
  contrat_type text,           -- CDI / CDD
  date_embauche date,
  created_at timestamptz default now()
);

-- ------------------------------------------------------------
-- 2. DOCUMENTS CHAUFFEUR (dossier administratif — admin only)
-- ------------------------------------------------------------
create table driver_documents (
  id uuid primary key default uuid_generate_v4(),
  driver_id uuid references profiles(id) on delete cascade,
  type text not null,          -- permis, cqc, carte_vitale, dpae, visite_medicale, contrat_travail, fiche_paie
  label text not null,
  status text default 'green', -- green / amber / red
  expiration date,
  file_url text,                -- lien vers le fichier dans Supabase Storage
  created_at timestamptz default now()
);

-- ------------------------------------------------------------
-- 3. VÉHICULES
-- ------------------------------------------------------------
create table vehicles (
  id uuid primary key default uuid_generate_v4(),
  plate text unique not null,
  model text,
  year int,
  km integer default 0,
  status text default 'dispo', -- service / dispo / entretien
  carte_grise_status text default 'green',
  assurance_status text default 'green',
  controle_technique_status text default 'green',
  controle_technique_date date,
  photos text[],                -- URLs Supabase Storage
  created_at timestamptz default now()
);

create table vehicle_maintenance (
  id uuid primary key default uuid_generate_v4(),
  vehicle_id uuid references vehicles(id) on delete cascade,
  type text not null,           -- vidange, pneus, revision, controle_technique...
  date date not null,
  cout numeric,
  notes text,
  created_at timestamptz default now()
);

-- ------------------------------------------------------------
-- 4. TOURNÉES
-- ------------------------------------------------------------
create table tournees (
  id uuid primary key default uuid_generate_v4(),
  nom text not null,
  couleur text default '#9C2B2B',
  active boolean default true
);

-- ------------------------------------------------------------
-- 5. PRISE DE POSTE QUOTIDIENNE (tournée + véhicule + checklist)
-- ------------------------------------------------------------
create table daily_assignments (
  id uuid primary key default uuid_generate_v4(),
  driver_id uuid references profiles(id),
  vehicle_id uuid references vehicles(id),
  tournee_id uuid references tournees(id),
  date date not null default current_date,
  heure_debut time,
  checklist jsonb,               -- {pneus:true, niveaux:true, feux:true, proprete:true}
  created_at timestamptz default now()
);

-- ------------------------------------------------------------
-- 6. TÂCHES
-- ------------------------------------------------------------
create table tasks (
  id uuid primary key default uuid_generate_v4(),
  label text not null,
  category text not null,        -- chauffeur / vehicule / dispatcher
  assigned_driver_id uuid references profiles(id),
  assigned_vehicle_id uuid references vehicles(id),
  due_date date,
  done boolean default false,
  created_at timestamptz default now()
);

-- ------------------------------------------------------------
-- 7. COMMUNICATIONS (visibles par les chauffeurs)
-- ------------------------------------------------------------
create table communications (
  id uuid primary key default uuid_generate_v4(),
  categorie text not null,        -- taches / plan / resultats
  texte text not null,
  destinataire text default 'tous', -- 'tous' ou id chauffeur
  created_by uuid references profiles(id),
  created_at timestamptz default now()
);

-- ------------------------------------------------------------
-- 8. BILANS (rendement / félicitations / plans d'action)
-- ------------------------------------------------------------
create table bilans (
  id uuid primary key default uuid_generate_v4(),
  driver_id uuid references profiles(id),
  periode_type text not null,     -- jour / semaine / mois
  periode_label text,
  felicitations text,
  ameliorer text,
  plan_action text,
  created_by uuid references profiles(id),
  created_at timestamptz default now()
);

-- ------------------------------------------------------------
-- 9. SIGNALEMENTS (chauffeur -> admin)
-- ------------------------------------------------------------
create table signalements (
  id uuid primary key default uuid_generate_v4(),
  driver_id uuid references profiles(id),
  categorie text not null,        -- vehicule / tournee / client / autre
  texte text not null,
  statut text default 'Envoyé',   -- Envoyé / En cours de traitement / Traité
  created_at timestamptz default now()
);

-- ------------------------------------------------------------
-- 10. DEMANDES DE CONGÉ
-- ------------------------------------------------------------
create table conges (
  id uuid primary key default uuid_generate_v4(),
  driver_id uuid references profiles(id),
  date_debut date not null,
  date_fin date not null,
  motif text,
  statut text default 'En attente', -- En attente / Validé / Refusé
  created_at timestamptz default now()
);

-- ------------------------------------------------------------
-- 11. MESSAGES DE CHAT (admin <-> chauffeur)
-- ------------------------------------------------------------
create table chat_messages (
  id uuid primary key default uuid_generate_v4(),
  sender_id uuid references profiles(id),
  receiver_id uuid references profiles(id),
  texte text not null,
  created_at timestamptz default now()
);

-- ------------------------------------------------------------
-- 12. COFFRE-FORT DOCUMENTS SOCIÉTÉ / VÉHICULES / DONNEURS D'ORDRE
--     (admin uniquement)
-- ------------------------------------------------------------
create table company_documents (
  id uuid primary key default uuid_generate_v4(),
  categorie text not null,       -- societe / vehicule / donneur_ordre
  nom text not null,
  concerne text,
  expiration date,
  status text default 'green',
  file_url text,
  created_at timestamptz default now()
);

-- ------------------------------------------------------------
-- 13. INFOS SOCIÉTÉ (une seule ligne)
-- ------------------------------------------------------------
create table company_info (
  id int primary key default 1,
  raison_sociale text,
  siret text,
  licence_transport text,
  adresse text,
  flotte_max int default 50,
  constraint single_row check (id = 1)
);

-- ============================================================
-- SÉCURITÉ (Row Level Security) — ébauche à affiner
-- Principe : un chauffeur ne voit que ses propres données ;
-- l'admin voit tout.
-- ============================================================
alter table profiles enable row level security;
alter table driver_documents enable row level security;
alter table daily_assignments enable row level security;
alter table tasks enable row level security;
alter table signalements enable row level security;
alter table conges enable row level security;
alter table chat_messages enable row level security;
alter table company_documents enable row level security;
alter table company_info enable row level security;
alter table vehicles enable row level security;
alter table communications enable row level security;
alter table bilans enable row level security;
alter table vehicle_maintenance enable row level security;
alter table tournees enable row level security;

-- Exemple de politique : un chauffeur ne voit que son propre profil,
-- l'admin voit tous les profils.
create policy "Profils visibles selon rôle" on profiles
  for select using (
    auth.uid() = id
    or exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin')
  );

-- Un chauffeur voit/insère ses propres prises de poste ; l'admin voit tout.
create policy "Prises de poste - lecture" on daily_assignments
  for select using (
    driver_id = auth.uid()
    or exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin')
  );
create policy "Prises de poste - création" on daily_assignments
  for insert with check (driver_id = auth.uid());

-- Un chauffeur voit/modifie ses tâches assignées ; l'admin gère tout.
create policy "Tâches - lecture" on tasks
  for select using (
    assigned_driver_id = auth.uid()
    or exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin')
  );
create policy "Tâches - mise à jour" on tasks
  for update using (
    assigned_driver_id = auth.uid()
    or exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin')
  );
create policy "Tâches - création admin" on tasks
  for insert with check (exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin'));

-- Un chauffeur crée/voit ses propres signalements ; l'admin voit/traite tout.
create policy "Signalements - lecture" on signalements
  for select using (
    driver_id = auth.uid()
    or exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin')
  );
create policy "Signalements - création" on signalements
  for insert with check (driver_id = auth.uid());
create policy "Signalements - traitement admin" on signalements
  for update using (exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin'));

-- Congés : même logique que les signalements.
create policy "Congés - lecture" on conges
  for select using (
    driver_id = auth.uid()
    or exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin')
  );
create policy "Congés - création" on conges
  for insert with check (driver_id = auth.uid());
create policy "Congés - validation admin" on conges
  for update using (exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin'));

-- Documents chauffeur : lecture par le chauffeur concerné + admin ; écriture admin uniquement.
create policy "Documents chauffeur - lecture" on driver_documents
  for select using (
    driver_id = auth.uid()
    or exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin')
  );
create policy "Documents chauffeur - gestion admin" on driver_documents
  for all using (exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin'));

-- Chat : chacun voit les messages où il est expéditeur ou destinataire.
create policy "Chat - lecture" on chat_messages
  for select using (auth.uid() = sender_id or auth.uid() = receiver_id);
create policy "Chat - envoi" on chat_messages
  for insert with check (auth.uid() = sender_id);

-- Coffre-fort société : admin uniquement, aucun accès chauffeur.
create policy "Coffre-fort - admin uniquement" on company_documents
  for all using (exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin'));
create policy "Infos société - admin uniquement" on company_info
  for all using (exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin'));

-- Véhicules : lecture par tout utilisateur connecté (admin + chauffeurs),
-- écriture réservée à l'admin.
create policy "Véhicules - lecture tous" on vehicles
  for select using (auth.uid() is not null);
create policy "Véhicules - écriture admin" on vehicles
  for insert with check (exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin'));
create policy "Véhicules - modification admin" on vehicles
  for update using (exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin'));
create policy "Véhicules - suppression admin" on vehicles
  for delete using (exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin'));

-- Communications et bilans : lecture par tous les connectés, écriture admin.
create policy "Communications - lecture tous" on communications
  for select using (auth.uid() is not null);
create policy "Communications - création admin" on communications
  for insert with check (exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin'));
create policy "Bilans - lecture concernée" on bilans
  for select using (
    driver_id = auth.uid()
    or exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin')
  );
create policy "Bilans - création admin" on bilans
  for insert with check (exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin'));

-- Historique d'entretien : lecture par tous les connectés, écriture admin.
create policy "Entretien - lecture tous" on vehicle_maintenance
  for select using (auth.uid() is not null);
create policy "Entretien - écriture admin" on vehicle_maintenance
  for insert with check (exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin'));

-- Tournées : lecture par tous les connectés, gestion (ajout/suppression) par l'admin.
create policy "Tournées - lecture tous" on tournees
  for select using (auth.uid() is not null);
create policy "Tournées - gestion admin" on tournees
  for all using (exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin'));
