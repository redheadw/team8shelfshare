
-- ShelfShare database schema (PostgreSQL / Neon).
-- Matches the data model agreed upon by the team.
-- Safe to re-run for creating missing tables and indexes.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- People who lend and borrow (used by Auth.js).
CREATE TABLE IF NOT EXISTS users (
  id            UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT         NOT NULL,
  neighborhood  VARCHAR(100) NOT NULL DEFAULT 'Lake Valley',
  bio           TEXT,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- Categories for listed items.
CREATE TABLE IF NOT EXISTS categories (
  id          SERIAL      PRIMARY KEY,
  name        VARCHAR(50) NOT NULL UNIQUE,
  description TEXT
);

-- Things people list to lend. deleted_at is the soft delete.
CREATE TABLE IF NOT EXISTS items (
  id           UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id     UUID         NOT NULL REFERENCES users(id),
  category_id  INT          NOT NULL REFERENCES categories(id),
  title        VARCHAR(120) NOT NULL,
  description  TEXT,
  condition    VARCHAR(20)  NOT NULL
               CHECK (condition IN ('new', 'good', 'fair', 'worn')),
  image_url    TEXT,
  is_available BOOLEAN      NOT NULL DEFAULT true,
  deleted_at   TIMESTAMPTZ,
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- A borrower asking an owner to borrow an item.
-- The owner is found through the item, so it is not stored twice.
CREATE TABLE IF NOT EXISTS borrow_requests (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id     UUID        NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  borrower_id UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  start_date  DATE        NOT NULL,
  due_date    DATE        NOT NULL,
  message     TEXT,
  status      VARCHAR(20) NOT NULL DEFAULT 'pending'
              CHECK (status IN ('pending', 'approved', 'declined', 'returned', 'cancelled')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (due_date >= start_date)
);

-- Indexes for common listing queries.
CREATE INDEX IF NOT EXISTS idx_items_owner_id
  ON items(owner_id);

CREATE INDEX IF NOT EXISTS idx_items_category_id
  ON items(category_id);

CREATE INDEX IF NOT EXISTS idx_items_available
  ON items(is_available)
  WHERE deleted_at IS NULL;

-- In-app notifications (issue #7).
-- Each row identifies the recipient, borrow request, and event.
-- Message text is built when displayed.
CREATE TABLE IF NOT EXISTS notifications (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  request_id UUID        NOT NULL REFERENCES borrow_requests(id) ON DELETE CASCADE,
  type       VARCHAR(30) NOT NULL
             CHECK (type IN ('request_received', 'request_approved',
                             'request_declined', 'due_soon', 'due_today', 'overdue')),
  read_at    TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (request_id, type)
);

-- The notifications page lists one user's notifications, newest first.
CREATE INDEX IF NOT EXISTS notifications_user_created_idx
  ON notifications (user_id, created_at DESC);
