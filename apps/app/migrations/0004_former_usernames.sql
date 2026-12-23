ALTER TABLE reserved_usernames
  ADD COLUMN user_id CHAR(36) NULL,
  ADD KEY reserved_usernames_user (user_id),
  ADD CONSTRAINT reserved_usernames_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE;
