CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Constituencies table
CREATE TABLE IF NOT EXISTS constituencies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  state TEXT NOT NULL,
  region_code TEXT UNIQUE NOT NULL,
  aadhaar_range_start BIGINT NOT NULL,
  aadhaar_range_end BIGINT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Users table with biometric fields
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'voter',
  aadhaar_hash TEXT UNIQUE NOT NULL,
  aadhaar_number BIGINT,
  is_verified BOOLEAN NOT NULL DEFAULT false,
  has_voted JSONB NOT NULL DEFAULT '{}',
  party_id UUID,
  constituency_id UUID,
  fingerprint_hash TEXT,
  photo_path TEXT,
  aadhaar_verified_at TIMESTAMPTZ,
  is_biometric_registered BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('voter','admin','party'));

ALTER TABLE users ADD COLUMN IF NOT EXISTS party_id UUID;
ALTER TABLE users ADD COLUMN IF NOT EXISTS constituency_id UUID;
ALTER TABLE users ADD COLUMN IF NOT EXISTS fingerprint_hash TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS photo_path TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS aadhaar_verified_at TIMESTAMPTZ;
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_biometric_registered BOOLEAN DEFAULT false;
ALTER TABLE users ADD COLUMN IF NOT EXISTS aadhaar_number BIGINT;

CREATE TABLE IF NOT EXISTS parties (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  symbol TEXT NOT NULL,
  description TEXT,
  leader_name TEXT NOT NULL,
  leader_email TEXT NOT NULL,
  registration_number TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  created_by UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE parties ADD COLUMN IF NOT EXISTS headquarters_address TEXT;
ALTER TABLE parties ADD COLUMN IF NOT EXISTS contact_phone TEXT;
ALTER TABLE parties ADD COLUMN IF NOT EXISTS contact_email TEXT;
ALTER TABLE parties ADD COLUMN IF NOT EXISTS logo_url TEXT;
ALTER TABLE parties ADD COLUMN IF NOT EXISTS slogan TEXT;
ALTER TABLE parties ADD COLUMN IF NOT EXISTS office_bearers JSONB NOT NULL DEFAULT '[]';
ALTER TABLE parties ADD COLUMN IF NOT EXISTS office_bearer_affidavits TEXT;
ALTER TABLE parties ADD COLUMN IF NOT EXISTS constitution_text TEXT;
ALTER TABLE parties ADD COLUMN IF NOT EXISTS internal_democracy_notes TEXT;
ALTER TABLE parties ADD COLUMN IF NOT EXISTS membership_rules TEXT;
ALTER TABLE parties ADD COLUMN IF NOT EXISTS meeting_procedures TEXT;
ALTER TABLE parties ADD COLUMN IF NOT EXISTS membership_count INT NOT NULL DEFAULT 0;
ALTER TABLE parties ADD COLUMN IF NOT EXISTS registered_voter_members_count INT NOT NULL DEFAULT 0;
ALTER TABLE parties ADD COLUMN IF NOT EXISTS membership_proof TEXT;
ALTER TABLE parties ADD COLUMN IF NOT EXISTS ideology TEXT;
ALTER TABLE parties ADD COLUMN IF NOT EXISTS objectives TEXT;
ALTER TABLE parties ADD COLUMN IF NOT EXISTS constitutional_commitment TEXT;
ALTER TABLE parties ADD COLUMN IF NOT EXISTS declarations JSONB NOT NULL DEFAULT '{}';
ALTER TABLE parties ADD COLUMN IF NOT EXISTS bank_account_details TEXT;
ALTER TABLE parties ADD COLUMN IF NOT EXISTS pan_number TEXT;
ALTER TABLE parties ADD COLUMN IF NOT EXISTS funding_sources TEXT;
ALTER TABLE parties ADD COLUMN IF NOT EXISTS preferred_symbols JSONB NOT NULL DEFAULT '[]';
ALTER TABLE parties ADD COLUMN IF NOT EXISTS publication_notice TEXT;
ALTER TABLE parties ADD COLUMN IF NOT EXISTS application_fee_amount NUMERIC(12, 2) NOT NULL DEFAULT 10000;
ALTER TABLE parties ADD COLUMN IF NOT EXISTS application_fee_status TEXT NOT NULL DEFAULT 'pending';
ALTER TABLE parties ADD COLUMN IF NOT EXISTS approval_notes TEXT;
ALTER TABLE parties ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_users_constituency'
      AND table_name = 'users'
  ) THEN
    ALTER TABLE users
      ADD CONSTRAINT fk_users_constituency
      FOREIGN KEY (constituency_id)
      REFERENCES constituencies(id)
      ON DELETE SET NULL;
  END IF;
END $$;

-- Candidates table (party members per constituency)
CREATE TABLE IF NOT EXISTS candidates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  party_id UUID NOT NULL REFERENCES parties(id) ON DELETE CASCADE,
  constituency_id UUID NOT NULL REFERENCES constituencies(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  symbol TEXT,
  description TEXT,
  biography TEXT,
  added_by UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Campaigns table (propaganda/content)
CREATE TABLE IF NOT EXISTS campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  candidate_id UUID NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  content TEXT,
  image_paths JSONB NOT NULL DEFAULT '[]',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS elections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  candidates JSONB NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft','active','closed','tallied')),
  election_type TEXT NOT NULL DEFAULT 'regional' CHECK (election_type IN ('regional', 'national')),
  constituency_ids JSONB NOT NULL DEFAULT '[]',
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  merkle_root TEXT,
  total_votes INT NOT NULL DEFAULT 0,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE elections ADD COLUMN IF NOT EXISTS constituency_id UUID REFERENCES constituencies(id) ON DELETE SET NULL;
ALTER TABLE elections ADD COLUMN IF NOT EXISTS result_date TIMESTAMPTZ;
ALTER TABLE elections ADD COLUMN IF NOT EXISTS party_ids JSONB NOT NULL DEFAULT '[]';
ALTER TABLE elections ADD COLUMN IF NOT EXISTS approved_party_ids JSONB NOT NULL DEFAULT '[]';
ALTER TABLE elections ADD COLUMN IF NOT EXISTS result_payload JSONB;
ALTER TABLE elections ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS party_election_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  party_id UUID NOT NULL REFERENCES parties(id) ON DELETE CASCADE,
  election_id UUID NOT NULL REFERENCES elections(id) ON DELETE CASCADE,
  candidate_name TEXT NOT NULL,
  candidate_symbol TEXT NOT NULL,
  manifesto TEXT,
  propaganda TEXT,
  headquarters_address TEXT,
  contact_phone TEXT,
  contact_email TEXT,
  office_bearers JSONB NOT NULL DEFAULT '[]',
  office_bearer_affidavits TEXT,
  constitution_text TEXT,
  internal_democracy_notes TEXT,
  membership_rules TEXT,
  meeting_procedures TEXT,
  membership_count INT NOT NULL DEFAULT 0,
  membership_proof TEXT,
  ideology TEXT,
  objectives TEXT,
  constitutional_commitment TEXT,
  declarations JSONB NOT NULL DEFAULT '{}',
  bank_account_details TEXT,
  pan_number TEXT,
  funding_sources TEXT,
  preferred_symbols JSONB NOT NULL DEFAULT '[]',
  publication_notice TEXT,
  application_fee_amount NUMERIC(12, 2) NOT NULL DEFAULT 10000,
  application_fee_status TEXT NOT NULL DEFAULT 'pending',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  review_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (party_id, election_id)
);

ALTER TABLE party_election_submissions ADD COLUMN IF NOT EXISTS headquarters_address TEXT;
ALTER TABLE party_election_submissions ADD COLUMN IF NOT EXISTS contact_phone TEXT;
ALTER TABLE party_election_submissions ADD COLUMN IF NOT EXISTS contact_email TEXT;
ALTER TABLE party_election_submissions ADD COLUMN IF NOT EXISTS office_bearers JSONB NOT NULL DEFAULT '[]';
ALTER TABLE party_election_submissions ADD COLUMN IF NOT EXISTS office_bearer_affidavits TEXT;
ALTER TABLE party_election_submissions ADD COLUMN IF NOT EXISTS constitution_text TEXT;
ALTER TABLE party_election_submissions ADD COLUMN IF NOT EXISTS internal_democracy_notes TEXT;
ALTER TABLE party_election_submissions ADD COLUMN IF NOT EXISTS membership_rules TEXT;
ALTER TABLE party_election_submissions ADD COLUMN IF NOT EXISTS meeting_procedures TEXT;
ALTER TABLE party_election_submissions ADD COLUMN IF NOT EXISTS membership_count INT NOT NULL DEFAULT 0;
ALTER TABLE party_election_submissions ADD COLUMN IF NOT EXISTS membership_proof TEXT;
ALTER TABLE party_election_submissions ADD COLUMN IF NOT EXISTS ideology TEXT;
ALTER TABLE party_election_submissions ADD COLUMN IF NOT EXISTS objectives TEXT;
ALTER TABLE party_election_submissions ADD COLUMN IF NOT EXISTS constitutional_commitment TEXT;
ALTER TABLE party_election_submissions ADD COLUMN IF NOT EXISTS declarations JSONB NOT NULL DEFAULT '{}';
ALTER TABLE party_election_submissions ADD COLUMN IF NOT EXISTS bank_account_details TEXT;
ALTER TABLE party_election_submissions ADD COLUMN IF NOT EXISTS pan_number TEXT;
ALTER TABLE party_election_submissions ADD COLUMN IF NOT EXISTS funding_sources TEXT;
ALTER TABLE party_election_submissions ADD COLUMN IF NOT EXISTS preferred_symbols JSONB NOT NULL DEFAULT '[]';
ALTER TABLE party_election_submissions ADD COLUMN IF NOT EXISTS publication_notice TEXT;
ALTER TABLE party_election_submissions ADD COLUMN IF NOT EXISTS application_fee_amount NUMERIC(12, 2) NOT NULL DEFAULT 10000;
ALTER TABLE party_election_submissions ADD COLUMN IF NOT EXISTS application_fee_status TEXT NOT NULL DEFAULT 'pending';

CREATE TABLE IF NOT EXISTS votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  election_id UUID NOT NULL REFERENCES elections(id),
  voter_id UUID,
  constituency_id UUID,
  encrypted_vote TEXT NOT NULL,
  voter_token_hash TEXT NOT NULL,
  block_hash TEXT NOT NULL,
  previous_hash TEXT NOT NULL,
  nonce TEXT NOT NULL,
  receipt_id UUID UNIQUE NOT NULL DEFAULT gen_random_uuid(),
  fingerprint_hash TEXT,
  photo_path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Add FK constraints if they don't exist
ALTER TABLE votes ADD COLUMN IF NOT EXISTS voter_id UUID;
ALTER TABLE votes ADD COLUMN IF NOT EXISTS constituency_id UUID;
ALTER TABLE votes ADD COLUMN IF NOT EXISTS fingerprint_hash TEXT;
ALTER TABLE votes ADD COLUMN IF NOT EXISTS photo_path TEXT;

-- Add foreign key constraints
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'fk_votes_voter' AND table_name = 'votes'
  ) THEN
    ALTER TABLE votes ADD CONSTRAINT fk_votes_voter FOREIGN KEY (voter_id) REFERENCES users(id);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'fk_votes_constituency' AND table_name = 'votes'
  ) THEN
    ALTER TABLE votes ADD CONSTRAINT fk_votes_constituency FOREIGN KEY (constituency_id) REFERENCES constituencies(id);
  END IF;
END $$;

-- Party Members table
CREATE TABLE IF NOT EXISTS party_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  party_id UUID NOT NULL REFERENCES parties(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  age INT,
  gender TEXT,
  address TEXT,
  state TEXT,
  district TEXT,
  constituency_id UUID REFERENCES constituencies(id),
  role TEXT NOT NULL DEFAULT 'Member',
  join_date DATE NOT NULL DEFAULT CURRENT_DATE,
  membership_id TEXT UNIQUE,
  aadhaar_number BIGINT,
  pan_number TEXT,
  voter_id TEXT,
  photo_path TEXT,
  id_proof_path TEXT,
  previous_experience TEXT,
  criminal_record BOOLEAN DEFAULT false,
  assets_declaration TEXT,
  affidavit_path TEXT,
  membership_type TEXT DEFAULT 'Core Member' CHECK (membership_type IN ('Core Member', 'Volunteer', 'Office Bearer', 'Candidate')),
  active_status TEXT DEFAULT 'Active' CHECK (active_status IN ('Active', 'Inactive')),
  created_by UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  action TEXT NOT NULL,
  actor_token TEXT,
  election_id UUID,
  metadata JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE users DROP CONSTRAINT IF EXISTS fk_users_party;
ALTER TABLE users DROP CONSTRAINT IF EXISTS fk_users_party_id;
ALTER TABLE parties DROP CONSTRAINT IF EXISTS fk_parties_created_by;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_users_party'
      AND table_name = 'users'
  ) THEN
    ALTER TABLE users
      ADD CONSTRAINT fk_users_party
      FOREIGN KEY (party_id)
      REFERENCES parties(id);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_users_party_id'
      AND table_name = 'users'
  ) THEN
    ALTER TABLE users
      ADD CONSTRAINT fk_users_party_id
      FOREIGN KEY (party_id)
      REFERENCES parties(id)
      DEFERRABLE INITIALLY DEFERRED;
  END IF;
END $$;

-- Add FK constraint for users to parties (if not already exists)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_parties_created_by'
      AND table_name = 'parties'
  ) THEN
    ALTER TABLE parties
      ADD CONSTRAINT fk_parties_created_by
      FOREIGN KEY (created_by)
      REFERENCES users(id)
      ON DELETE SET NULL;
  END IF;
END $$;

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_votes_election ON votes(election_id);
CREATE INDEX IF NOT EXISTS idx_votes_receipt ON votes(receipt_id);
CREATE INDEX IF NOT EXISTS idx_votes_voter ON votes(voter_id);
CREATE INDEX IF NOT EXISTS idx_votes_constituency ON votes(constituency_id);
CREATE INDEX IF NOT EXISTS idx_votes_election_voter ON votes(election_id, voter_id);
CREATE INDEX IF NOT EXISTS idx_votes_election_constituency ON votes(election_id, constituency_id);
CREATE INDEX IF NOT EXISTS idx_audit_election ON audit_logs(election_id);
CREATE INDEX IF NOT EXISTS idx_audit_action ON audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_users_party ON users(party_id);
CREATE INDEX IF NOT EXISTS idx_users_constituency ON users(constituency_id);
CREATE INDEX IF NOT EXISTS idx_parties_status ON parties(status);
CREATE INDEX IF NOT EXISTS idx_candidates_party ON candidates(party_id);
CREATE INDEX IF NOT EXISTS idx_candidates_constituency ON candidates(constituency_id);
CREATE INDEX IF NOT EXISTS idx_campaigns_candidate ON campaigns(candidate_id);
CREATE INDEX IF NOT EXISTS idx_constituencies_region ON constituencies(region_code);
CREATE INDEX IF NOT EXISTS idx_elections_constituency ON elections(constituency_id);
CREATE INDEX IF NOT EXISTS idx_elections_published_at ON elections(published_at);
CREATE INDEX IF NOT EXISTS idx_party_election_submissions_party ON party_election_submissions(party_id);
CREATE INDEX IF NOT EXISTS idx_party_election_submissions_election ON party_election_submissions(election_id);
