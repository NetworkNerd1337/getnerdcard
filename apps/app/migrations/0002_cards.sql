CREATE TABLE IF NOT EXISTS cards (
  id CHAR(36) NOT NULL,
  user_id CHAR(36) NOT NULL,
  slug VARCHAR(40) NOT NULL,
  label VARCHAR(80) NOT NULL DEFAULT 'Card',
  is_default TINYINT(1) NOT NULL DEFAULT 0,
  status VARCHAR(16) NOT NULL DEFAULT 'active',
  first_name VARCHAR(80) NOT NULL DEFAULT '',
  last_name VARCHAR(80) NOT NULL DEFAULT '',
  display_name VARCHAR(120) NOT NULL DEFAULT '',
  pronouns VARCHAR(40) NOT NULL DEFAULT '',
  job_title VARCHAR(120) NOT NULL DEFAULT '',
  company VARCHAR(120) NOT NULL DEFAULT '',
  bio VARCHAR(600) NOT NULL DEFAULT '',
  location VARCHAR(255) NOT NULL DEFAULT '',
  address_json JSON NULL,
  phones_json JSON NULL,
  websites_json JSON NULL,
  socials_json JSON NULL,
  visibility_json JSON NULL,
  card_theme_json JSON NULL,
  public_profile TINYINT(1) NOT NULL DEFAULT 1,
  avatar_updated_at DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL,
  updated_at DATETIME(3) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY cards_user_slug (user_id, slug),
  KEY cards_user_default (user_id, is_default),
  CONSTRAINT cards_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS card_images (
  card_id CHAR(36) NOT NULL,
  mime VARCHAR(64) NOT NULL,
  bytes MEDIUMBLOB NOT NULL,
  updated_at DATETIME(3) NOT NULL,
  PRIMARY KEY (card_id),
  CONSTRAINT card_images_card FOREIGN KEY (card_id) REFERENCES cards (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS subscriptions (
  user_id CHAR(36) NOT NULL,
  comp_plan VARCHAR(16) NULL,
  stripe_plan VARCHAR(16) NOT NULL DEFAULT 'free',
  status VARCHAR(32) NOT NULL DEFAULT 'none',
  stripe_customer_id VARCHAR(64) NULL,
  stripe_subscription_id VARCHAR(64) NULL,
  stripe_price_id VARCHAR(64) NULL,
  current_period_end DATETIME(3) NULL,
  cancel_at_period_end TINYINT(1) NOT NULL DEFAULT 0,
  updated_at DATETIME(3) NOT NULL,
  PRIMARY KEY (user_id),
  UNIQUE KEY subscriptions_customer (stripe_customer_id),
  UNIQUE KEY subscriptions_stripe (stripe_subscription_id),
  CONSTRAINT subscriptions_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS stripe_events (
  id VARCHAR(64) NOT NULL,
  event_type VARCHAR(64) NOT NULL,
  processed_at DATETIME(3) NOT NULL,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE analytics_events
  ADD COLUMN card_id CHAR(36) NULL AFTER user_id;

ALTER TABLE analytics_events
  ADD KEY analytics_card (card_id, event_type, created_at);

ALTER TABLE users
  ADD COLUMN terms_accepted_at DATETIME(3) NULL,
  ADD COLUMN terms_version VARCHAR(32) NULL;
