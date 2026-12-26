-- =============================================================================
-- Solara DMC — Production PostgreSQL Schema Reference
-- Runtime dev/demo uses embedded SQLite (node:sqlite) with identical semantics.
-- Use this DDL with PostgreSQL 15+ (pgcrypto/uuid-ossp optional).
-- =============================================================================

CREATE TABLE users (
  id                TEXT PRIMARY KEY,
  email             TEXT NOT NULL UNIQUE,
  password_hash     TEXT NOT NULL,
  first_name        TEXT NOT NULL,
  last_name         TEXT NOT NULL,
  phone             TEXT,
  nationality       TEXT,
  passport_number   TEXT,
  preferred_currency CHAR(3) NOT NULL DEFAULT 'USD',
  role              TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer','admin','agent')),
  loyalty_points    INTEGER NOT NULL DEFAULT 0,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE destinations (
  id                TEXT PRIMARY KEY,
  slug              TEXT NOT NULL UNIQUE,
  name              TEXT NOT NULL,
  country           TEXT NOT NULL,
  region            TEXT NOT NULL,
  iata_code         CHAR(3),
  description       TEXT NOT NULL,
  hero_image        TEXT NOT NULL,
  thumbnail         TEXT NOT NULL,
  tagline           TEXT NOT NULL,
  best_season       TEXT NOT NULL,
  currency_code     CHAR(3) NOT NULL DEFAULT 'USD',
  timezone          TEXT NOT NULL DEFAULT 'UTC',
  tax_rate          NUMERIC(5,4) NOT NULL DEFAULT 0.0500,
  is_featured       BOOLEAN NOT NULL DEFAULT FALSE,
  popularity_score  INTEGER NOT NULL DEFAULT 50,
  highlights_json   JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE TABLE suppliers (
  id                TEXT PRIMARY KEY,
  code              TEXT NOT NULL UNIQUE,
  name              TEXT NOT NULL,
  type              TEXT NOT NULL CHECK (type IN ('direct','third_party')),
  categories_json   JSONB NOT NULL,
  adapter_key       TEXT NOT NULL,
  api_endpoint      TEXT,
  status            TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','paused','degraded')),
  priority          INTEGER NOT NULL DEFAULT 10,
  default_currency  CHAR(3) NOT NULL DEFAULT 'USD',
  avg_latency_ms    INTEGER NOT NULL DEFAULT 120,
  commission_rate   NUMERIC(5,2) NOT NULL DEFAULT 0,
  notes             TEXT,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE hotels (
  id                TEXT PRIMARY KEY,
  destination_id    TEXT NOT NULL REFERENCES destinations(id) ON DELETE CASCADE,
  slug              TEXT NOT NULL UNIQUE,
  name              TEXT NOT NULL,
  star_rating       SMALLINT NOT NULL,
  guest_rating      NUMERIC(3,2) NOT NULL DEFAULT 4.5,
  review_count      INTEGER NOT NULL DEFAULT 120,
  address           TEXT NOT NULL,
  district          TEXT NOT NULL,
  latitude          NUMERIC(9,6) NOT NULL DEFAULT 0,
  longitude         NUMERIC(9,6) NOT NULL DEFAULT 0,
  short_description TEXT NOT NULL,
  description       TEXT NOT NULL,
  property_type     TEXT NOT NULL DEFAULT 'Hotel',
  check_in_time     TEXT NOT NULL DEFAULT '15:00',
  check_out_time    TEXT NOT NULL DEFAULT '12:00',
  images_json       JSONB NOT NULL,
  facilities_json   JSONB NOT NULL,
  highlights_json   JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_popular        BOOLEAN NOT NULL DEFAULT FALSE,
  badge             TEXT,
  status            TEXT NOT NULL DEFAULT 'active'
);

CREATE TABLE hotel_rooms (
  id                TEXT PRIMARY KEY,
  hotel_id          TEXT NOT NULL REFERENCES hotels(id) ON DELETE CASCADE,
  name              TEXT NOT NULL,
  code              TEXT NOT NULL,
  description       TEXT NOT NULL,
  bed_type          TEXT NOT NULL,
  size_sqm          INTEGER NOT NULL,
  max_adults        SMALLINT NOT NULL,
  max_children      SMALLINT NOT NULL,
  max_occupancy     SMALLINT NOT NULL,
  amenities_json    JSONB NOT NULL,
  images_json       JSONB NOT NULL,
  view_type         TEXT NOT NULL DEFAULT 'City View'
);

CREATE TABLE room_rates (
  id                  TEXT PRIMARY KEY,
  hotel_id            TEXT NOT NULL REFERENCES hotels(id) ON DELETE CASCADE,
  room_id             TEXT NOT NULL REFERENCES hotel_rooms(id) ON DELETE CASCADE,
  supplier_id         TEXT NOT NULL REFERENCES suppliers(id),
  supplier_hotel_ref  TEXT NOT NULL,
  supplier_room_ref   TEXT NOT NULL,
  rate_plan_name      TEXT NOT NULL,
  board_basis         TEXT NOT NULL,
  is_refundable       BOOLEAN NOT NULL DEFAULT TRUE,
  cancellation_days   INTEGER NOT NULL DEFAULT 3,
  cancellation_policy TEXT NOT NULL,
  net_price_usd       NUMERIC(12,2) NOT NULL,
  rooms_available     INTEGER NOT NULL DEFAULT 8,
  meal_plan_detail    TEXT NOT NULL DEFAULT '',
  promo_tag           TEXT,
  is_direct_contract  BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE transfers (
  id                    TEXT PRIMARY KEY,
  destination_id        TEXT NOT NULL REFERENCES destinations(id) ON DELETE CASCADE,
  supplier_id           TEXT NOT NULL REFERENCES suppliers(id),
  supplier_vehicle_ref  TEXT NOT NULL,
  name                  TEXT NOT NULL,
  transfer_type         TEXT NOT NULL CHECK (transfer_type IN ('airport','hotel','point_to_point','intercity')),
  service_mode          TEXT NOT NULL CHECK (service_mode IN ('private','shared')),
  vehicle_category      TEXT NOT NULL,
  vehicle_model         TEXT NOT NULL,
  pickup_location       TEXT NOT NULL,
  dropoff_location      TEXT NOT NULL,
  duration_minutes      INTEGER NOT NULL,
  distance_km           NUMERIC(8,2) NOT NULL,
  max_passengers        SMALLINT NOT NULL,
  max_luggage           SMALLINT NOT NULL,
  net_price_usd         NUMERIC(12,2) NOT NULL,
  return_discount_pct   NUMERIC(5,2) NOT NULL DEFAULT 8,
  image                 TEXT NOT NULL,
  features_json         JSONB NOT NULL,
  cancellation_days     INTEGER NOT NULL DEFAULT 1,
  cancellation_policy   TEXT NOT NULL,
  is_direct_contract    BOOLEAN NOT NULL DEFAULT FALSE,
  status                TEXT NOT NULL DEFAULT 'active'
);

CREATE TABLE activities (
  id                    TEXT PRIMARY KEY,
  destination_id        TEXT NOT NULL REFERENCES destinations(id) ON DELETE CASCADE,
  supplier_id           TEXT NOT NULL REFERENCES suppliers(id),
  supplier_activity_ref TEXT NOT NULL,
  slug                  TEXT NOT NULL UNIQUE,
  name                  TEXT NOT NULL,
  category              TEXT NOT NULL,
  tour_type             TEXT NOT NULL CHECK (tour_type IN ('private','shared','ticket')),
  duration_hours        NUMERIC(4,1) NOT NULL,
  rating                NUMERIC(3,2) NOT NULL DEFAULT 4.7,
  review_count          INTEGER NOT NULL DEFAULT 85,
  short_description     TEXT NOT NULL,
  description           TEXT NOT NULL,
  meeting_point         TEXT NOT NULL,
  images_json           JSONB NOT NULL,
  inclusions_json       JSONB NOT NULL,
  exclusions_json       JSONB NOT NULL,
  highlights_json       JSONB NOT NULL,
  child_age_min         SMALLINT NOT NULL DEFAULT 3,
  child_age_max         SMALLINT NOT NULL DEFAULT 11,
  age_restriction       TEXT NOT NULL DEFAULT 'All ages welcome',
  cancellation_days     INTEGER NOT NULL DEFAULT 1,
  cancellation_policy   TEXT NOT NULL,
  instant_confirmation  BOOLEAN NOT NULL DEFAULT TRUE,
  is_popular            BOOLEAN NOT NULL DEFAULT FALSE,
  badge                 TEXT,
  status                TEXT NOT NULL DEFAULT 'active'
);

CREATE TABLE activity_tickets (
  id                TEXT PRIMARY KEY,
  activity_id       TEXT NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
  name              TEXT NOT NULL,
  description       TEXT NOT NULL,
  time_slots_json   JSONB NOT NULL,
  adult_net_usd     NUMERIC(12,2) NOT NULL,
  child_net_usd     NUMERIC(12,2) NOT NULL,
  daily_capacity    INTEGER NOT NULL DEFAULT 40,
  is_default        BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE product_mappings (
  id                    TEXT PRIMARY KEY,
  category              TEXT NOT NULL CHECK (category IN ('hotel','transfer','activity')),
  supplier_id           TEXT NOT NULL REFERENCES suppliers(id),
  supplier_product_id   TEXT NOT NULL,
  supplier_product_name TEXT NOT NULL,
  internal_product_id   TEXT NOT NULL,
  internal_product_name TEXT NOT NULL,
  destination_id        TEXT NOT NULL REFERENCES destinations(id),
  mapping_metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  confidence_score      NUMERIC(4,3) NOT NULL DEFAULT 1.000,
  status                TEXT NOT NULL DEFAULT 'mapped' CHECK (status IN ('mapped','pending','conflict')),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (category, supplier_id, supplier_product_id)
);

CREATE TABLE markup_rules (
  id              TEXT PRIMARY KEY,
  name            TEXT NOT NULL,
  scope           TEXT NOT NULL CHECK (scope IN ('global','category','destination','supplier','product')),
  category        TEXT CHECK (category IN ('hotel','transfer','activity')),
  destination_id  TEXT REFERENCES destinations(id) ON DELETE SET NULL,
  supplier_id     TEXT REFERENCES suppliers(id) ON DELETE SET NULL,
  product_id      TEXT,
  markup_type     TEXT NOT NULL CHECK (markup_type IN ('percentage','fixed')),
  markup_value    NUMERIC(12,2) NOT NULL,
  min_margin_usd  NUMERIC(12,2) NOT NULL DEFAULT 0,
  priority        INTEGER NOT NULL DEFAULT 100,
  valid_from      DATE,
  valid_to        DATE,
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  description     TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE promo_codes (
  id                  TEXT PRIMARY KEY,
  code                TEXT NOT NULL UNIQUE,
  title               TEXT NOT NULL,
  description         TEXT NOT NULL,
  discount_type       TEXT NOT NULL CHECK (discount_type IN ('percentage','fixed')),
  discount_value      NUMERIC(12,2) NOT NULL,
  max_discount_usd    NUMERIC(12,2),
  min_spend_usd       NUMERIC(12,2) NOT NULL DEFAULT 0,
  applicable_category TEXT CHECK (applicable_category IN ('hotel','transfer','activity')),
  usage_limit         INTEGER NOT NULL DEFAULT 1000,
  used_count          INTEGER NOT NULL DEFAULT 0,
  valid_from          DATE NOT NULL,
  valid_to            DATE NOT NULL,
  is_active           BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE carts (
  id              TEXT PRIMARY KEY,
  session_id      TEXT NOT NULL,
  user_id         TEXT REFERENCES users(id) ON DELETE SET NULL,
  promo_code      TEXT,
  currency        CHAR(3) NOT NULL DEFAULT 'USD',
  status          TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','abandoned','converted','expired')),
  customer_email  TEXT,
  notes           TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at      TIMESTAMPTZ NOT NULL
);

CREATE TABLE cart_items (
  id                    TEXT PRIMARY KEY,
  cart_id               TEXT NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
  category              TEXT NOT NULL CHECK (category IN ('hotel','transfer','activity')),
  supplier_id           TEXT NOT NULL,
  supplier_product_ref  TEXT NOT NULL,
  internal_product_id   TEXT NOT NULL,
  rate_or_option_id     TEXT NOT NULL,
  product_name          TEXT NOT NULL,
  subtitle              TEXT NOT NULL,
  image                 TEXT NOT NULL,
  destination_id        TEXT NOT NULL,
  destination_name      TEXT NOT NULL,
  travel_date           DATE NOT NULL,
  end_date              DATE,
  quantity              INTEGER NOT NULL DEFAULT 1,
  details_json          JSONB NOT NULL,
  guests_json           JSONB NOT NULL DEFAULT '{}'::jsonb,
  unit_net_usd          NUMERIC(12,2) NOT NULL,
  net_price_usd         NUMERIC(12,2) NOT NULL,
  markup_usd            NUMERIC(12,2) NOT NULL,
  selling_price_usd     NUMERIC(12,2) NOT NULL,
  tax_usd               NUMERIC(12,2) NOT NULL,
  currency              CHAR(3) NOT NULL DEFAULT 'USD',
  cancellation_policy   TEXT NOT NULL,
  is_refundable         BOOLEAN NOT NULL DEFAULT TRUE,
  cancellation_days     INTEGER NOT NULL DEFAULT 1,
  availability_ref      TEXT NOT NULL,
  pricing_audit_json    JSONB NOT NULL DEFAULT '[]'::jsonb,
  booking_status        TEXT NOT NULL DEFAULT 'in_cart',
  last_validated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE bookings (
  id                    TEXT PRIMARY KEY,
  booking_reference     TEXT NOT NULL UNIQUE,
  user_id               TEXT REFERENCES users(id) ON DELETE SET NULL,
  cart_id               TEXT,
  status                TEXT NOT NULL,
  currency              CHAR(3) NOT NULL,
  fx_rate               NUMERIC(12,6) NOT NULL DEFAULT 1.0,
  subtotal_net_usd      NUMERIC(12,2) NOT NULL,
  total_markup_usd      NUMERIC(12,2) NOT NULL,
  subtotal_selling_usd  NUMERIC(12,2) NOT NULL,
  promo_code            TEXT,
  discount_usd          NUMERIC(12,2) NOT NULL DEFAULT 0,
  tax_usd               NUMERIC(12,2) NOT NULL,
  total_usd             NUMERIC(12,2) NOT NULL,
  total_display         NUMERIC(12,2) NOT NULL,
  customer_json         JSONB NOT NULL,
  passengers_json       JSONB NOT NULL,
  special_requests      TEXT,
  payment_status        TEXT NOT NULL DEFAULT 'unpaid',
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE booking_items (
  id                    TEXT PRIMARY KEY,
  booking_id            TEXT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  category              TEXT NOT NULL,
  supplier_id           TEXT NOT NULL,
  supplier_name         TEXT NOT NULL,
  supplier_booking_ref  TEXT NOT NULL,
  internal_product_id   TEXT NOT NULL,
  product_name          TEXT NOT NULL,
  subtitle              TEXT NOT NULL,
  image                 TEXT NOT NULL,
  destination_name      TEXT NOT NULL,
  travel_date           DATE NOT NULL,
  end_date              DATE,
  quantity              INTEGER NOT NULL,
  details_json          JSONB NOT NULL,
  guests_json           JSONB NOT NULL,
  net_price_usd         NUMERIC(12,2) NOT NULL,
  markup_usd            NUMERIC(12,2) NOT NULL,
  selling_price_usd     NUMERIC(12,2) NOT NULL,
  tax_usd               NUMERIC(12,2) NOT NULL,
  total_usd             NUMERIC(12,2) NOT NULL,
  cancellation_policy   TEXT NOT NULL,
  is_refundable         BOOLEAN NOT NULL DEFAULT TRUE,
  cancellation_days     INTEGER NOT NULL DEFAULT 1,
  availability_ref      TEXT NOT NULL,
  status                TEXT NOT NULL DEFAULT 'confirmed',
  voucher_code          TEXT NOT NULL,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE payments (
  id                TEXT PRIMARY KEY,
  booking_id        TEXT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  idempotency_key   TEXT UNIQUE,
  method            TEXT NOT NULL,
  provider          TEXT NOT NULL,
  provider_ref      TEXT NOT NULL,
  card_brand        TEXT,
  card_last4        TEXT,
  amount_usd        NUMERIC(12,2) NOT NULL,
  amount_display    NUMERIC(12,2) NOT NULL,
  currency          CHAR(3) NOT NULL,
  status            TEXT NOT NULL,
  metadata_json     JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE cancellation_requests (
  id                    TEXT PRIMARY KEY,
  booking_id            TEXT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  booking_item_id       TEXT REFERENCES booking_items(id) ON DELETE SET NULL,
  user_id               TEXT REFERENCES users(id) ON DELETE SET NULL,
  reason                TEXT NOT NULL,
  notes                 TEXT,
  estimated_penalty_usd NUMERIC(12,2) NOT NULL DEFAULT 0,
  estimated_refund_usd  NUMERIC(12,2) NOT NULL DEFAULT 0,
  status                TEXT NOT NULL DEFAULT 'pending',
  admin_notes           TEXT,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at           TIMESTAMPTZ
);

CREATE TABLE support_tickets (
  id                TEXT PRIMARY KEY,
  ticket_number     TEXT NOT NULL UNIQUE,
  user_id           TEXT REFERENCES users(id) ON DELETE SET NULL,
  name              TEXT NOT NULL,
  email             TEXT NOT NULL,
  booking_reference TEXT,
  subject           TEXT NOT NULL,
  category          TEXT NOT NULL,
  message           TEXT NOT NULL,
  status            TEXT NOT NULL DEFAULT 'open',
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
