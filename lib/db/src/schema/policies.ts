import {
  pgTable,
  text,
  serial,
  integer,
  boolean,
  timestamp,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const policiesTable = pgTable("policies", {
  id: serial("id").primaryKey(),
  policyId: text("policy_id").notNull().unique(),
  name: text("name").notNull(),
  type: text("type").notNull(),
  serverOrCommand: text("server_or_command").notNull(),
  targetPattern: text("target_pattern").notNull(),
  action: text("action").notNull(),
  stage: text("stage").notNull().default("Draft"),
  cohort: text("cohort"),
  rollbackEnabled: boolean("rollback_enabled").notNull().default(true),
  autoRevertThreshold: integer("auto_revert_threshold"),
  activatedAt: timestamp("activated_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const insertPolicySchema = createInsertSchema(policiesTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertPolicy = z.infer<typeof insertPolicySchema>;
export type Policy = typeof policiesTable.$inferSelect;

export const policyHistoryTable = pgTable("policy_history", {
  id: serial("id").primaryKey(),
  policyDbId: integer("policy_db_id")
    .notNull()
    .references(() => policiesTable.id, { onDelete: "cascade" }),
  policyName: text("policy_name").notNull(),
  policyIdentifier: text("policy_identifier").notNull(),
  fromStage: text("from_stage").notNull(),
  toStage: text("to_stage").notNull(),
  cohort: text("cohort"),
  actor: text("actor").notNull().default("Current User"),
  description: text("description").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const insertPolicyHistorySchema = createInsertSchema(
  policyHistoryTable,
).omit({ id: true, createdAt: true });
export type InsertPolicyHistory = z.infer<typeof insertPolicyHistorySchema>;
export type PolicyHistory = typeof policyHistoryTable.$inferSelect;
