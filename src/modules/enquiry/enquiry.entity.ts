import { boolean, jsonb, pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";

export const enquiryEntity = pgTable("enquiries", {
  id: varchar("id", { length: 255 }).primaryKey(),
  active: boolean("active").notNull().default(true),
  email: varchar("email", { length: 255 }).notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  phone: varchar("phone", { length: 50 }),
  summary: text("summary"),
  type: text("type").default("contact_us"),
  file_url: text("file_url"),
  data: jsonb("data").$type<Record<string, unknown>>(),
  created_by: varchar("created_by", { length: 255 }).notNull().default("System"),
  updated_by: varchar("updated_by", { length: 255 }).notNull().default("System"),
  created_at: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updated_at: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type EnquiryEntity = typeof enquiryEntity.$inferSelect;
