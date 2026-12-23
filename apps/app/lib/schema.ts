import {
  bigint,
  boolean,
  char,
  customType,
  datetime,
  index,
  int,
  json,
  mysqlTable,
  text,
  tinyint,
  varchar,
} from "drizzle-orm/mysql-core";

const mediumblob = customType<{ data: Buffer; driverData: Buffer }>({
  dataType() {
    return "mediumblob";
  },
});

const ts = (name: string) => datetime(name, { mode: "string", fsp: 3 });

export const users = mysqlTable(
  "users",
  {
    id: char("id", { length: 36 }).primaryKey(),
    email: varchar("email", { length: 255 }).notNull(),
    pendingEmail: varchar("pending_email", { length: 255 }),
    emailVerifiedAt: ts("email_verified_at"),
    username: varchar("username", { length: 30 }).notNull(),
    passwordHash: varchar("password_hash", { length: 512 }),
    role: varchar("role", { length: 32 }).notNull().default("user"),
    status: varchar("status", { length: 32 }).notNull().default("active"),
    bootstrapKind: varchar("bootstrap_kind", { length: 32 }),
    mfaRequired: boolean("mfa_required").notNull().default(false),
    firstName: varchar("first_name", { length: 80 }).notNull().default(""),
    lastName: varchar("last_name", { length: 80 }).notNull().default(""),
    displayName: varchar("display_name", { length: 120 }).notNull().default(""),
    pronouns: varchar("pronouns", { length: 40 }).notNull().default(""),
    jobTitle: varchar("job_title", { length: 120 }).notNull().default(""),
    company: varchar("company", { length: 120 }).notNull().default(""),
    bio: varchar("bio", { length: 600 }).notNull().default(""),
    location: varchar("location", { length: 255 }).notNull().default(""),
    addressJson: json("address_json").$type<AddressValue | null>(),
    phonesJson: json("phones_json").$type<PhoneValue[] | null>(),
    websitesJson: json("websites_json").$type<WebsiteValue[] | null>(),
    socialsJson: json("socials_json").$type<Record<string, string> | null>(),
    visibilityJson: json("visibility_json").$type<Partial<Visibility> | null>(),
    cardThemeJson: json("card_theme_json").$type<{ accent?: string } | null>(),
    preferencesJson: json("preferences_json").$type<{ productEmail?: boolean } | null>(),
    publicProfile: boolean("public_profile").notNull().default(true),
    mfaMethod: varchar("mfa_method", { length: 16 }),
    totpSecretEnc: text("totp_secret_enc"),
    totpPendingEnc: text("totp_pending_enc"),
    totpLastStep: int("totp_last_step"),
    avatarUpdatedAt: ts("avatar_updated_at"),
    termsAcceptedAt: ts("terms_accepted_at"),
    termsVersion: varchar("terms_version", { length: 32 }),
    planOverride: varchar("plan_override", { length: 16 }),
    createdAt: ts("created_at").notNull(),
    updatedAt: ts("updated_at").notNull(),
  },
  (t) => [index("users_role_status").on(t.role, t.status)],
);

export const profileImages = mysqlTable("profile_images", {
  userId: char("user_id", { length: 36 }).primaryKey(),
  mime: varchar("mime", { length: 64 }).notNull(),
  bytes: mediumblob("bytes").notNull(),
  updatedAt: ts("updated_at").notNull(),
});

export const sessions = mysqlTable(
  "sessions",
  {
    id: char("id", { length: 36 }).primaryKey(),
    userId: char("user_id", { length: 36 }).notNull(),
    tokenHash: char("token_hash", { length: 64 }).notNull(),
    createdAt: ts("created_at").notNull(),
    lastSeenAt: ts("last_seen_at").notNull(),
    expiresAt: ts("expires_at").notNull(),
    ip: varchar("ip", { length: 64 }),
    userAgent: varchar("user_agent", { length: 512 }),
    revokedAt: ts("revoked_at"),
  },
  (t) => [index("sessions_user").on(t.userId, t.revokedAt)],
);

export const emailTokens = mysqlTable(
  "email_tokens",
  {
    id: char("id", { length: 36 }).primaryKey(),
    userId: char("user_id", { length: 36 }).notNull(),
    purpose: varchar("purpose", { length: 32 }).notNull(),
    tokenHash: char("token_hash", { length: 64 }).notNull(),
    payload: varchar("payload", { length: 255 }),
    expiresAt: ts("expires_at").notNull(),
    usedAt: ts("used_at"),
    createdAt: ts("created_at").notNull(),
  },
  (t) => [index("email_tokens_user").on(t.userId, t.purpose)],
);

export const loginChallenges = mysqlTable("login_challenges", {
  id: char("id", { length: 36 }).primaryKey(),
  userId: char("user_id", { length: 36 }).notNull(),
  tokenHash: char("token_hash", { length: 64 }).notNull(),
  codeHash: char("code_hash", { length: 64 }),
  expiresAt: ts("expires_at").notNull(),
  createdAt: ts("created_at").notNull(),
  attempts: int("attempts").notNull().default(0),
});

export const backupCodes = mysqlTable("backup_codes", {
  id: char("id", { length: 36 }).primaryKey(),
  userId: char("user_id", { length: 36 }).notNull(),
  codeHash: char("code_hash", { length: 64 }).notNull(),
  usedAt: ts("used_at"),
  createdAt: ts("created_at").notNull(),
});

export const rateLimits = mysqlTable("rate_limits", {
  bucketKey: varchar("bucket_key", { length: 190 }).primaryKey(),
  hits: int("hits").notNull(),
  windowStart: ts("window_start").notNull(),
  lockedUntil: ts("locked_until"),
});

export const auditEvents = mysqlTable(
  "audit_events",
  {
    id: bigint("id", { mode: "number", unsigned: true }).primaryKey().autoincrement(),
    userId: char("user_id", { length: 36 }),
    actorId: char("actor_id", { length: 36 }),
    action: varchar("action", { length: 64 }).notNull(),
    ip: varchar("ip", { length: 64 }),
    userAgent: varchar("user_agent", { length: 512 }),
    metadataJson: json("metadata_json").$type<Record<string, unknown> | null>(),
    createdAt: ts("created_at").notNull(),
  },
  (t) => [index("audit_user").on(t.userId, t.createdAt), index("audit_action").on(t.action, t.createdAt)],
);

export const analyticsEvents = mysqlTable(
  "analytics_events",
  {
    id: bigint("id", { mode: "number", unsigned: true }).primaryKey().autoincrement(),
    userId: char("user_id", { length: 36 }).notNull(),
    cardId: char("card_id", { length: 36 }),
    eventType: varchar("event_type", { length: 32 }).notNull(),
    target: varchar("target", { length: 191 }),
    visitorHash: char("visitor_hash", { length: 64 }),
    createdAt: ts("created_at").notNull(),
  },
  (t) => [index("analytics_user").on(t.userId, t.eventType, t.createdAt)],
);

export const reservedUsernames = mysqlTable("reserved_usernames", {
  name: varchar("name", { length: 30 }).primaryKey(),
  reason: varchar("reason", { length: 255 }).notNull().default(""),
  isSystem: tinyint("is_system").notNull().default(0),
  /** Set on a name this person used before. Only they can take it back. */
  userId: char("user_id", { length: 36 }),
});

export const appSecrets = mysqlTable("app_secrets", {
  name: varchar("name", { length: 64 }).primaryKey(),
  value: text("value").notNull(),
  createdAt: ts("created_at").notNull(),
});

export const cards = mysqlTable(
  "cards",
  {
    id: char("id", { length: 36 }).primaryKey(),
    userId: char("user_id", { length: 36 }).notNull(),
    slug: varchar("slug", { length: 40 }).notNull(),
    label: varchar("label", { length: 80 }).notNull().default("Card"),
    isDefault: boolean("is_default").notNull().default(false),
    status: varchar("status", { length: 16 }).notNull().default("active"),
    firstName: varchar("first_name", { length: 80 }).notNull().default(""),
    lastName: varchar("last_name", { length: 80 }).notNull().default(""),
    displayName: varchar("display_name", { length: 120 }).notNull().default(""),
    pronouns: varchar("pronouns", { length: 40 }).notNull().default(""),
    jobTitle: varchar("job_title", { length: 120 }).notNull().default(""),
    company: varchar("company", { length: 120 }).notNull().default(""),
    bio: varchar("bio", { length: 600 }).notNull().default(""),
    location: varchar("location", { length: 255 }).notNull().default(""),
    addressJson: json("address_json").$type<AddressValue | null>(),
    phonesJson: json("phones_json").$type<PhoneValue[] | null>(),
    websitesJson: json("websites_json").$type<WebsiteValue[] | null>(),
    socialsJson: json("socials_json").$type<Record<string, string> | null>(),
    visibilityJson: json("visibility_json").$type<Partial<Visibility> | null>(),
    cardThemeJson: json("card_theme_json").$type<{ accent?: string } | null>(),
    publicProfile: boolean("public_profile").notNull().default(true),
    avatarUpdatedAt: ts("avatar_updated_at"),
    logoUpdatedAt: ts("logo_updated_at"),
    /** Set when an administrator disabled the card. The owner cannot undo it. Separate from `status`, which follows the plan. */
    blockedAt: ts("blocked_at"),
    createdAt: ts("created_at").notNull(),
    updatedAt: ts("updated_at").notNull(),
  },
  (t) => [index("cards_user_default").on(t.userId, t.isDefault)],
);

export const cardImages = mysqlTable("card_images", {
  cardId: char("card_id", { length: 36 }).primaryKey(),
  mime: varchar("mime", { length: 64 }).notNull(),
  bytes: mediumblob("bytes").notNull(),
  updatedAt: ts("updated_at").notNull(),
});

export const cardLogos = mysqlTable("card_logos", {
  cardId: char("card_id", { length: 36 }).primaryKey(),
  mime: varchar("mime", { length: 64 }).notNull(),
  bytes: mediumblob("bytes").notNull(),
  updatedAt: ts("updated_at").notNull(),
});

export const subscriptions = mysqlTable("subscriptions", {
  userId: char("user_id", { length: 36 }).primaryKey(),
  compPlan: varchar("comp_plan", { length: 16 }),
  stripePlan: varchar("stripe_plan", { length: 16 }).notNull().default("free"),
  status: varchar("status", { length: 32 }).notNull().default("none"),
  stripeCustomerId: varchar("stripe_customer_id", { length: 64 }),
  stripeSubscriptionId: varchar("stripe_subscription_id", { length: 64 }),
  stripePriceId: varchar("stripe_price_id", { length: 64 }),
  currentPeriodEnd: ts("current_period_end"),
  cancelAtPeriodEnd: boolean("cancel_at_period_end").notNull().default(false),
  updatedAt: ts("updated_at").notNull(),
});

export const stripeEvents = mysqlTable("stripe_events", {
  id: varchar("id", { length: 64 }).primaryKey(),
  eventType: varchar("event_type", { length: 64 }).notNull(),
  processedAt: ts("processed_at").notNull(),
});

export const appMeta = mysqlTable("app_meta", {
  name: varchar("name", { length: 64 }).primaryKey(),
  value: text("value").notNull(),
  updatedAt: ts("updated_at").notNull(),
});

export type UserRow = typeof users.$inferSelect;
export type SessionRow = typeof sessions.$inferSelect;
export type CardRow = typeof cards.$inferSelect;
export type SubscriptionRow = typeof subscriptions.$inferSelect;

export type PhoneValue = { label: string; number: string };
export type WebsiteValue = { label: string; url: string };
export type AddressValue = {
  street: string;
  city: string;
  region: string;
  postalCode: string;
  country: string;
};
export type Visibility = {
  email: boolean;
  phone: boolean;
  website: boolean;
  location: boolean;
  address: boolean;
  company: boolean;
  title: boolean;
  bio: boolean;
  socials: boolean;
  pronouns: boolean;
};
