import type { DatabaseSync } from 'node:sqlite';

export function createSchema(db: DatabaseSync): void {
  db.exec(`
    -- Users & Auth
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      phone TEXT,
      nationality TEXT,
      passport_number TEXT,
      preferred_currency TEXT NOT NULL DEFAULT 'USD',
      role TEXT NOT NULL DEFAULT 'customer' CHECK(role IN ('customer', 'admin', 'agent')),
      loyalty_points INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS password_resets (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      used_at TEXT,
      created_at TEXT NOT NULL
    );

    -- Destinations
    CREATE TABLE IF NOT EXISTS destinations (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      country TEXT NOT NULL,
      region TEXT NOT NULL,
      iata_code TEXT,
      description TEXT NOT NULL,
      hero_image TEXT NOT NULL,
      thumbnail TEXT NOT NULL,
      tagline TEXT NOT NULL,
      best_season TEXT NOT NULL,
      currency_code TEXT NOT NULL DEFAULT 'USD',
      timezone TEXT NOT NULL DEFAULT 'UTC',
      tax_rate REAL NOT NULL DEFAULT 0.05,
      is_featured INTEGER NOT NULL DEFAULT 0,
      popularity_score INTEGER NOT NULL DEFAULT 50,
      highlights_json TEXT NOT NULL DEFAULT '[]'
    );

    -- Suppliers Registry (Adapter Architecture)
    CREATE TABLE IF NOT EXISTS suppliers (
      id TEXT PRIMARY KEY,
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('direct', 'third_party')),
      categories_json TEXT NOT NULL,
      adapter_key TEXT NOT NULL,
      api_endpoint TEXT,
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'paused', 'degraded')),
      priority INTEGER NOT NULL DEFAULT 10,
      default_currency TEXT NOT NULL DEFAULT 'USD',
      avg_latency_ms INTEGER NOT NULL DEFAULT 120,
      commission_rate REAL NOT NULL DEFAULT 0,
      notes TEXT,
      created_at TEXT NOT NULL
    );

    -- Internal Master Hotels
    CREATE TABLE IF NOT EXISTS hotels (
      id TEXT PRIMARY KEY,
      destination_id TEXT NOT NULL REFERENCES destinations(id) ON DELETE CASCADE,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      star_rating INTEGER NOT NULL,
      guest_rating REAL NOT NULL DEFAULT 4.5,
      review_count INTEGER NOT NULL DEFAULT 120,
      address TEXT NOT NULL,
      district TEXT NOT NULL,
      latitude REAL NOT NULL DEFAULT 0,
      longitude REAL NOT NULL DEFAULT 0,
      short_description TEXT NOT NULL,
      description TEXT NOT NULL,
      property_type TEXT NOT NULL DEFAULT 'Hotel',
      check_in_time TEXT NOT NULL DEFAULT '15:00',
      check_out_time TEXT NOT NULL DEFAULT '12:00',
      images_json TEXT NOT NULL,
      facilities_json TEXT NOT NULL,
      highlights_json TEXT NOT NULL DEFAULT '[]',
      is_popular INTEGER NOT NULL DEFAULT 0,
      badge TEXT,
      status TEXT NOT NULL DEFAULT 'active'
    );

    -- Hotel Master Rooms
    CREATE TABLE IF NOT EXISTS hotel_rooms (
      id TEXT PRIMARY KEY,
      hotel_id TEXT NOT NULL REFERENCES hotels(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      code TEXT NOT NULL,
      description TEXT NOT NULL,
      bed_type TEXT NOT NULL,
      size_sqm INTEGER NOT NULL,
      max_adults INTEGER NOT NULL,
      max_children INTEGER NOT NULL,
      max_occupancy INTEGER NOT NULL,
      amenities_json TEXT NOT NULL,
      images_json TEXT NOT NULL,
      view_type TEXT NOT NULL DEFAULT 'City View'
    );

    -- Room Rate Plans & Inventory (Direct + Supplier-supplied rows)
    CREATE TABLE IF NOT EXISTS room_rates (
      id TEXT PRIMARY KEY,
      hotel_id TEXT NOT NULL REFERENCES hotels(id) ON DELETE CASCADE,
      room_id TEXT NOT NULL REFERENCES hotel_rooms(id) ON DELETE CASCADE,
      supplier_id TEXT NOT NULL REFERENCES suppliers(id),
      supplier_hotel_ref TEXT NOT NULL,
      supplier_room_ref TEXT NOT NULL,
      rate_plan_name TEXT NOT NULL,
      board_basis TEXT NOT NULL,
      is_refundable INTEGER NOT NULL DEFAULT 1,
      cancellation_days INTEGER NOT NULL DEFAULT 3,
      cancellation_policy TEXT NOT NULL,
      net_price_usd REAL NOT NULL,
      rooms_available INTEGER NOT NULL DEFAULT 8,
      meal_plan_detail TEXT NOT NULL DEFAULT '',
      promo_tag TEXT,
      is_direct_contract INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );

    -- Transfers Master Inventory
    CREATE TABLE IF NOT EXISTS transfers (
      id TEXT PRIMARY KEY,
      destination_id TEXT NOT NULL REFERENCES destinations(id) ON DELETE CASCADE,
      supplier_id TEXT NOT NULL REFERENCES suppliers(id),
      supplier_vehicle_ref TEXT NOT NULL,
      name TEXT NOT NULL,
      transfer_type TEXT NOT NULL CHECK(transfer_type IN ('airport', 'hotel', 'point_to_point', 'intercity')),
      service_mode TEXT NOT NULL CHECK(service_mode IN ('private', 'shared')),
      vehicle_category TEXT NOT NULL,
      vehicle_model TEXT NOT NULL,
      pickup_location TEXT NOT NULL,
      dropoff_location TEXT NOT NULL,
      duration_minutes INTEGER NOT NULL,
      distance_km REAL NOT NULL,
      max_passengers INTEGER NOT NULL,
      max_luggage INTEGER NOT NULL,
      net_price_usd REAL NOT NULL,
      return_discount_pct REAL NOT NULL DEFAULT 8,
      image TEXT NOT NULL,
      features_json TEXT NOT NULL,
      cancellation_days INTEGER NOT NULL DEFAULT 1,
      cancellation_policy TEXT NOT NULL,
      is_direct_contract INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'active'
    );

    -- Activities & Attractions Master Inventory
    CREATE TABLE IF NOT EXISTS activities (
      id TEXT PRIMARY KEY,
      destination_id TEXT NOT NULL REFERENCES destinations(id) ON DELETE CASCADE,
      supplier_id TEXT NOT NULL REFERENCES suppliers(id),
      supplier_activity_ref TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      tour_type TEXT NOT NULL CHECK(tour_type IN ('private', 'shared', 'ticket')),
      duration_hours REAL NOT NULL,
      rating REAL NOT NULL DEFAULT 4.7,
      review_count INTEGER NOT NULL DEFAULT 85,
      short_description TEXT NOT NULL,
      description TEXT NOT NULL,
      meeting_point TEXT NOT NULL,
      images_json TEXT NOT NULL,
      inclusions_json TEXT NOT NULL,
      exclusions_json TEXT NOT NULL,
      highlights_json TEXT NOT NULL,
      child_age_min INTEGER NOT NULL DEFAULT 3,
      child_age_max INTEGER NOT NULL DEFAULT 11,
      age_restriction TEXT NOT NULL DEFAULT 'All ages welcome',
      cancellation_days INTEGER NOT NULL DEFAULT 1,
      cancellation_policy TEXT NOT NULL,
      instant_confirmation INTEGER NOT NULL DEFAULT 1,
      is_popular INTEGER NOT NULL DEFAULT 0,
      badge TEXT,
      status TEXT NOT NULL DEFAULT 'active'
    );

    CREATE TABLE IF NOT EXISTS activity_tickets (
      id TEXT PRIMARY KEY,
      activity_id TEXT NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      time_slots_json TEXT NOT NULL,
      adult_net_usd REAL NOT NULL,
      child_net_usd REAL NOT NULL,
      daily_capacity INTEGER NOT NULL DEFAULT 40,
      is_default INTEGER NOT NULL DEFAULT 0
    );

    -- Centralized Product Mapping Engine
    CREATE TABLE IF NOT EXISTS product_mappings (
      id TEXT PRIMARY KEY,
      category TEXT NOT NULL CHECK(category IN ('hotel', 'transfer', 'activity')),
      supplier_id TEXT NOT NULL REFERENCES suppliers(id),
      supplier_product_id TEXT NOT NULL,
      supplier_product_name TEXT NOT NULL,
      internal_product_id TEXT NOT NULL,
      internal_product_name TEXT NOT NULL,
      destination_id TEXT NOT NULL REFERENCES destinations(id),
      mapping_metadata_json TEXT NOT NULL DEFAULT '{}',
      confidence_score REAL NOT NULL DEFAULT 1.0,
      status TEXT NOT NULL DEFAULT 'mapped' CHECK(status IN ('mapped', 'pending', 'conflict')),
      updated_at TEXT NOT NULL,
      UNIQUE(category, supplier_id, supplier_product_id)
    );

    -- Centralized Pricing & Markup Rules Engine
    CREATE TABLE IF NOT EXISTS markup_rules (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      scope TEXT NOT NULL CHECK(scope IN ('global', 'category', 'destination', 'supplier', 'product')),
      category TEXT CHECK(category IN ('hotel', 'transfer', 'activity') OR category IS NULL),
      destination_id TEXT REFERENCES destinations(id) ON DELETE SET NULL,
      supplier_id TEXT REFERENCES suppliers(id) ON DELETE SET NULL,
      product_id TEXT,
      markup_type TEXT NOT NULL CHECK(markup_type IN ('percentage', 'fixed')),
      markup_value REAL NOT NULL,
      min_margin_usd REAL NOT NULL DEFAULT 0,
      priority INTEGER NOT NULL DEFAULT 100,
      valid_from TEXT,
      valid_to TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      description TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    -- Promotional Codes
    CREATE TABLE IF NOT EXISTS promo_codes (
      id TEXT PRIMARY KEY,
      code TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      discount_type TEXT NOT NULL CHECK(discount_type IN ('percentage', 'fixed')),
      discount_value REAL NOT NULL,
      max_discount_usd REAL,
      min_spend_usd REAL NOT NULL DEFAULT 0,
      applicable_category TEXT CHECK(applicable_category IN ('hotel', 'transfer', 'activity') OR applicable_category IS NULL),
      usage_limit INTEGER NOT NULL DEFAULT 1000,
      used_count INTEGER NOT NULL DEFAULT 0,
      valid_from TEXT NOT NULL,
      valid_to TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1
    );

    -- Special Offers / Banners (Homepage)
    CREATE TABLE IF NOT EXISTS special_offers (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL,
      promo_code TEXT,
      badge TEXT NOT NULL,
      category TEXT,
      destination_slug TEXT,
      discount_label TEXT NOT NULL,
      image TEXT NOT NULL,
      cta_label TEXT NOT NULL,
      cta_link TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1
    );

    -- Search Cache
    CREATE TABLE IF NOT EXISTS search_cache (
      cache_key TEXT PRIMARY KEY,
      category TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );

    -- Recently Viewed Products
    CREATE TABLE IF NOT EXISTS recently_viewed (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      user_id TEXT,
      category TEXT NOT NULL,
      product_id TEXT NOT NULL,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL,
      image TEXT NOT NULL,
      price_from_usd REAL NOT NULL,
      link TEXT NOT NULL,
      viewed_at TEXT NOT NULL
    );

    -- Unified Multi-Category Shopping Cart
    CREATE TABLE IF NOT EXISTS carts (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      promo_code TEXT,
      currency TEXT NOT NULL DEFAULT 'USD',
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'abandoned', 'converted', 'expired')),
      customer_email TEXT,
      notes TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      expires_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS cart_items (
      id TEXT PRIMARY KEY,
      cart_id TEXT NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
      category TEXT NOT NULL CHECK(category IN ('hotel', 'transfer', 'activity')),
      supplier_id TEXT NOT NULL,
      supplier_product_ref TEXT NOT NULL,
      internal_product_id TEXT NOT NULL,
      rate_or_option_id TEXT NOT NULL,
      product_name TEXT NOT NULL,
      subtitle TEXT NOT NULL,
      image TEXT NOT NULL,
      destination_id TEXT NOT NULL,
      destination_name TEXT NOT NULL,
      travel_date TEXT NOT NULL,
      end_date TEXT,
      quantity INTEGER NOT NULL DEFAULT 1,
      details_json TEXT NOT NULL,
      guests_json TEXT NOT NULL DEFAULT '{}',
      unit_net_usd REAL NOT NULL,
      net_price_usd REAL NOT NULL,
      markup_usd REAL NOT NULL,
      selling_price_usd REAL NOT NULL,
      tax_usd REAL NOT NULL,
      currency TEXT NOT NULL DEFAULT 'USD',
      cancellation_policy TEXT NOT NULL,
      is_refundable INTEGER NOT NULL DEFAULT 1,
      cancellation_days INTEGER NOT NULL DEFAULT 1,
      availability_ref TEXT NOT NULL,
      pricing_audit_json TEXT NOT NULL DEFAULT '[]',
      booking_status TEXT NOT NULL DEFAULT 'in_cart',
      last_validated_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    -- Bookings & Booking Line Items
    CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY,
      booking_reference TEXT NOT NULL UNIQUE,
      user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      cart_id TEXT,
      status TEXT NOT NULL CHECK(status IN ('pending_payment', 'confirmed', 'partially_cancelled', 'cancelled', 'cancellation_requested', 'failed')),
      currency TEXT NOT NULL,
      fx_rate REAL NOT NULL DEFAULT 1.0,
      subtotal_net_usd REAL NOT NULL,
      total_markup_usd REAL NOT NULL,
      subtotal_selling_usd REAL NOT NULL,
      promo_code TEXT,
      discount_usd REAL NOT NULL DEFAULT 0,
      tax_usd REAL NOT NULL,
      total_usd REAL NOT NULL,
      total_display REAL NOT NULL,
      customer_json TEXT NOT NULL,
      passengers_json TEXT NOT NULL,
      special_requests TEXT,
      payment_status TEXT NOT NULL DEFAULT 'unpaid' CHECK(payment_status IN ('unpaid', 'authorized', 'paid', 'refunded', 'partially_refunded', 'failed')),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS booking_items (
      id TEXT PRIMARY KEY,
      booking_id TEXT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
      category TEXT NOT NULL CHECK(category IN ('hotel', 'transfer', 'activity')),
      supplier_id TEXT NOT NULL,
      supplier_name TEXT NOT NULL,
      supplier_booking_ref TEXT NOT NULL,
      internal_product_id TEXT NOT NULL,
      product_name TEXT NOT NULL,
      subtitle TEXT NOT NULL,
      image TEXT NOT NULL,
      destination_name TEXT NOT NULL,
      travel_date TEXT NOT NULL,
      end_date TEXT,
      quantity INTEGER NOT NULL,
      details_json TEXT NOT NULL,
      guests_json TEXT NOT NULL,
      net_price_usd REAL NOT NULL,
      markup_usd REAL NOT NULL,
      selling_price_usd REAL NOT NULL,
      tax_usd REAL NOT NULL,
      total_usd REAL NOT NULL,
      cancellation_policy TEXT NOT NULL,
      is_refundable INTEGER NOT NULL DEFAULT 1,
      cancellation_days INTEGER NOT NULL DEFAULT 1,
      availability_ref TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'confirmed' CHECK(status IN ('confirmed', 'cancellation_requested', 'cancelled', 'failed')),
      voucher_code TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    -- Payments
    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      booking_id TEXT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
      idempotency_key TEXT UNIQUE,
      method TEXT NOT NULL CHECK(method IN ('card', 'upi', 'wallet', 'bank_transfer')),
      provider TEXT NOT NULL DEFAULT 'SolaraPay Gateway (Sandbox)',
      provider_ref TEXT NOT NULL,
      card_brand TEXT,
      card_last4 TEXT,
      amount_usd REAL NOT NULL,
      amount_display REAL NOT NULL,
      currency TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('succeeded', 'failed', 'refunded', 'pending')),
      metadata_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL
    );

    -- Cancellation Requests
    CREATE TABLE IF NOT EXISTS cancellation_requests (
      id TEXT PRIMARY KEY,
      booking_id TEXT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
      booking_item_id TEXT REFERENCES booking_items(id) ON DELETE SET NULL,
      user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      reason TEXT NOT NULL,
      notes TEXT,
      estimated_penalty_usd REAL NOT NULL DEFAULT 0,
      estimated_refund_usd REAL NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'approved', 'rejected', 'completed')),
      admin_notes TEXT,
      created_at TEXT NOT NULL,
      resolved_at TEXT
    );

    -- Support Tickets
    CREATE TABLE IF NOT EXISTS support_tickets (
      id TEXT PRIMARY KEY,
      ticket_number TEXT NOT NULL UNIQUE,
      user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      booking_reference TEXT,
      subject TEXT NOT NULL,
      category TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open', 'in_progress', 'resolved', 'closed')),
      created_at TEXT NOT NULL
    );

    -- Notifications / Email Outbox Log
    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      recipient TEXT NOT NULL,
      channel TEXT NOT NULL DEFAULT 'email',
      template TEXT NOT NULL,
      subject TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    -- Indexes for fast searches & lookups
    CREATE INDEX IF NOT EXISTS idx_hotels_dest ON hotels(destination_id);
    CREATE INDEX IF NOT EXISTS idx_room_rates_hotel ON room_rates(hotel_id);
    CREATE INDEX IF NOT EXISTS idx_transfers_dest ON transfers(destination_id);
    CREATE INDEX IF NOT EXISTS idx_activities_dest ON activities(destination_id);
    CREATE INDEX IF NOT EXISTS idx_cart_items_cart ON cart_items(cart_id);
    CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings(user_id);
    CREATE INDEX IF NOT EXISTS idx_bookings_ref ON bookings(booking_reference);
    CREATE INDEX IF NOT EXISTS idx_recently_viewed_session ON recently_viewed(session_id, viewed_at DESC);
    CREATE INDEX IF NOT EXISTS idx_product_mappings_internal ON product_mappings(category, internal_product_id);
  `);
}
