CREATE TABLE IF NOT EXISTS card_logos (
  card_id CHAR(36) NOT NULL,
  mime VARCHAR(64) NOT NULL,
  bytes MEDIUMBLOB NOT NULL,
  updated_at DATETIME(3) NOT NULL,
  PRIMARY KEY (card_id),
  CONSTRAINT card_logos_card FOREIGN KEY (card_id) REFERENCES cards (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE cards
  ADD COLUMN logo_updated_at DATETIME(3) NULL,
  ADD COLUMN blocked_at DATETIME(3) NULL;
