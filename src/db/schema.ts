import {
  mysqlTable,
  int,
  text,
  boolean,
  timestamp,
  varchar,
  longtext, // Added to handle heavy base64 data strings safely
  date,
} from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: int("id").primaryKey().autoincrement(),
  name: text("name").notNull(),
  phone: varchar("phone", { length: 50 }),
  username: varchar("username", { length: 100 }).notNull().unique(),
  passwordHash: text("password").notNull(),
  role: varchar("role", { length: 50 }).notNull().default("ADMIN"), // ADMIN, CHECK_IN_STAFF, VIEWER
  entranceId: int("entrance_id"),
  status: varchar("status", { length: 50 }).notNull().default("ACTIVE"), // ACTIVE, INACTIVE
  mustChangePassword: boolean("must_change_password").notNull().default(true),
  // TOTP two-factor auth. totpSecret is written as soon as setup starts, but
  // totpEnabled only flips to true once the user proves they scanned it correctly.
  totpSecret: varchar("totp_secret", { length: 255 }),
  totpEnabled: boolean("totp_enabled").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const events = mysqlTable("events", {
  id: int("id").primaryKey().autoincrement(),
  name: text("name").notNull(),
  honoree: text("honoree").notNull(),
  date: text("date").notNull(),
  time: text("time").notNull(),
  venue: text("venue").notNull(),
  dressCode: text("dress_code").notNull(),
  contact1: text("contact_1").notNull(),
  contact2: text("contact_2").notNull(),
  logo: text("logo"),
  status: varchar("status", { length: 50 }).notNull().default("ACTIVE"), // ACTIVE, COMPLETED, ARCHIVED
  // Structured date used for reminder scheduling math; `date`/`time` above stay free-text for display.
  eventDateValue: date("event_date_value", { mode: "string" }),
  reminderDaysBefore: int("reminder_days_before").notNull().default(3),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const entrances = mysqlTable("entrances", {
  id: int("id").primaryKey().autoincrement(),
  eventId: int("event_id").notNull(),
  name: text("name").notNull(), // Main Entrance, VIP Entrance, etc.
  location: text("location"),
  status: varchar("status", { length: 50 }).notNull().default("ACTIVE"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const guests = mysqlTable("guests", {
  id: int("id").primaryKey().autoincrement(),
  eventId: int("event_id").notNull(),
  name: text("name").notNull(),
  phone: varchar("phone", { length: 50 }),
  email: varchar("email", { length: 100 }),
  category: varchar("category", { length: 100 }).notNull().default("Guest"), // Guest, Family, VIP, Friend, Special Guest
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const invitationTemplates = mysqlTable("invitation_templates", {
  id: int("id").primaryKey().autoincrement(),
  eventId: int("event_id").notNull(),
  name: text("name").notNull(),
  description: text("description"),
  backgroundPath: longtext("background_path"), // Upgraded to longtext for base64 background canvas items
  width: int("width").notNull().default(1080),
  height: int("height").notNull().default(1350),
  orientation: varchar("orientation", { length: 50 })
    .notNull()
    .default("PORTRAIT"), // PORTRAIT, LANDSCAPE
  canvasJson: longtext("canvas_json").notNull(), // Upgraded to longtext to safely store large element layouts
  isActive: boolean("is_active").notNull().default(false),
  createdBy: int("created_by"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const invitations = mysqlTable("invitations", {
  id: int("id").primaryKey().autoincrement(),
  guestId: int("guest_id").notNull(),
  eventId: int("event_id").notNull(),
  templateId: int("template_id"),
  invitationNumber: varchar("invitation_number", { length: 100 })
    .notNull()
    .unique(),
  invitationType: varchar("invitation_type", { length: 50 })
    .notNull()
    .default("Single"), // Single, Double, Triple, Family, VIP
  seats: int("seats").notNull().default(1),
  customFields: text("custom_fields"), // JSON string e.g. {"TABLE_NUMBER": "A-1"}
  tokenRaw: varchar("token_raw", { length: 255 }).notNull(), // Swapped to varchar to allow indexing/handling safely
  tokenHash: text("token_hash").notNull(),
  status: varchar("status", { length: 50 }).notNull().default("VALID"), // VALID, CHECKED_IN, REVOKED, EXPIRED
  expiresAt: timestamp("expires_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const checkIns = mysqlTable("check_ins", {
  id: int("id").primaryKey().autoincrement(),
  invitationId: int("invitation_id").notNull().unique(), // Ensures 1 check-in per invitation
  staffId: int("staff_id"),
  entranceId: int("entrance_id"),
  checkedInAt: timestamp("checked_in_at").defaultNow().notNull(),
  deviceInfo: text("device_info"),
  ipAddress: varchar("ip_address", { length: 45 }), // 45 accounts safely for IPv6 structures
});

export const auditLogs = mysqlTable("audit_logs", {
  id: int("id").primaryKey().autoincrement(),
  userId: int("user_id"),
  action: text("action").notNull(),
  entityType: varchar("entity_type", { length: 100 }),
  entityId: int("entity_id"),
  metadata: text("metadata"),
  ipAddress: varchar("ip_address", { length: 45 }),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const contributions = mysqlTable("contributions", {
  id: int("id").primaryKey().autoincrement(),
  eventId: int("event_id").notNull(),
  guestId: int("guest_id").notNull(),
  amountPledged: int("amount_pledged").notNull().default(0), // whole-unit currency (e.g. TZS, no cents)
  amountPaid: int("amount_paid").notNull().default(0),
  currency: varchar("currency", { length: 10 }).notNull().default("TZS"),
  dueDate: date("due_date", { mode: "string" }),
  notes: text("notes"),
  status: varchar("status", { length: 20 }).notNull().default("PLEDGED"), // PLEDGED, PARTIAL, PAID, WAIVED
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const rateLimits = mysqlTable("rate_limits", {
  id: int("id").primaryKey().autoincrement(),
  // Bucket identity, e.g. "login:203.0.113.4" — see src/lib/rate-limit.ts.
  rlKey: varchar("rl_key", { length: 255 }).notNull().unique(),
  count: int("count").notNull().default(1),
  resetAt: timestamp("reset_at").notNull(),
});

export const messageLogs = mysqlTable("message_logs", {
  id: int("id").primaryKey().autoincrement(),
  eventId: int("event_id"),
  guestId: int("guest_id"),
  invitationId: int("invitation_id"),
  channel: varchar("channel", { length: 20 }).notNull(), // WHATSAPP, SMS
  messageType: varchar("message_type", { length: 30 }).notNull(), // INVITATION, EVENT_REMINDER, CONTRIBUTION_REMINDER
  recipient: varchar("recipient", { length: 50 }),
  status: varchar("status", { length: 20 }).notNull(), // SENT, FAILED, NOT_CONFIGURED
  providerMessageId: varchar("provider_message_id", { length: 255 }),
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
