import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, jsonb, boolean, uuid } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const iamPlatforms = pgTable("iam_platforms", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(), // SailPoint, Saviynt, Okta, OAuth, Ping
  displayName: text("display_name").notNull(),
  description: text("description"),
  iconClass: text("icon_class").notNull(),
  features: jsonb("features").notNull(), // Array of available features
  apiReference: jsonb("api_reference"), // Static API documentation
});

export const platformCredentials = pgTable("platform_credentials", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").references(() => users.id).notNull(),
  platformId: uuid("platform_id").references(() => iamPlatforms.id).notNull(),
  tenantUrl: text("tenant_url").notNull(),
  username: text("username"),
  password: text("password"), // encrypted
  apiToken: text("api_token"), // encrypted
  clientId: text("client_id"),
  clientSecret: text("client_secret"), // encrypted
  apiVersion: text("api_version"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const projects = pgTable("projects", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").references(() => users.id).notNull(),
  name: text("name").notNull(),
  description: text("description"),
  platformId: uuid("platform_id").references(() => iamPlatforms.id).notNull(),
  mode: text("mode").notNull(), // 'documentation' | 'implementation'
  inputType: text("input_type"), // 'transcript' | 'questionnaire'
  inputData: jsonb("input_data"), // Meeting transcript or questionnaire responses
  generatedContent: jsonb("generated_content"), // AI generated document or API payloads
  status: text("status").default('draft'), // 'draft' | 'processing' | 'completed' | 'error'
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const apiExecutions = pgTable("api_executions", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  projectId: uuid("project_id").references(() => projects.id).notNull(),
  platformId: uuid("platform_id").references(() => iamPlatforms.id).notNull(),
  feature: text("feature").notNull(),
  method: text("method").notNull(), // GET, POST, PUT, DELETE
  endpoint: text("endpoint").notNull(),
  requestPayload: jsonb("request_payload"),
  responsePayload: jsonb("response_payload"),
  statusCode: text("status_code"),
  success: boolean("success").notNull(),
  executedAt: timestamp("executed_at").defaultNow(),
  executionTime: text("execution_time"), // Response time
});

export const uploadedFiles = pgTable("uploaded_files", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  projectId: uuid("project_id").references(() => projects.id).notNull(),
  filename: text("filename").notNull(),
  originalName: text("original_name").notNull(),
  mimeType: text("mime_type").notNull(),
  size: text("size").notNull(),
  content: text("content"), // Extracted text content
  uploadedAt: timestamp("uploaded_at").defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  credentials: many(platformCredentials),
  projects: many(projects),
}));

export const platformsRelations = relations(iamPlatforms, ({ many }) => ({
  credentials: many(platformCredentials),
  projects: many(projects),
  executions: many(apiExecutions),
}));

export const credentialsRelations = relations(platformCredentials, ({ one }) => ({
  user: one(users, { fields: [platformCredentials.userId], references: [users.id] }),
  platform: one(iamPlatforms, { fields: [platformCredentials.platformId], references: [iamPlatforms.id] }),
}));

export const projectsRelations = relations(projects, ({ one, many }) => ({
  user: one(users, { fields: [projects.userId], references: [users.id] }),
  platform: one(iamPlatforms, { fields: [projects.platformId], references: [iamPlatforms.id] }),
  executions: many(apiExecutions),
  files: many(uploadedFiles),
}));

export const executionsRelations = relations(apiExecutions, ({ one }) => ({
  project: one(projects, { fields: [apiExecutions.projectId], references: [projects.id] }),
  platform: one(iamPlatforms, { fields: [apiExecutions.platformId], references: [iamPlatforms.id] }),
}));

export const filesRelations = relations(uploadedFiles, ({ one }) => ({
  project: one(projects, { fields: [uploadedFiles.projectId], references: [projects.id] }),
}));

// Insert Schemas
export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true });
export const insertPlatformSchema = createInsertSchema(iamPlatforms).omit({ id: true });
export const insertCredentialsSchema = createInsertSchema(platformCredentials).omit({ id: true, createdAt: true, updatedAt: true });
export const insertProjectSchema = createInsertSchema(projects).omit({ id: true, createdAt: true, updatedAt: true });
export const insertExecutionSchema = createInsertSchema(apiExecutions).omit({ id: true, executedAt: true });
export const insertFileSchema = createInsertSchema(uploadedFiles).omit({ id: true, uploadedAt: true });

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type IamPlatform = typeof iamPlatforms.$inferSelect;
export type InsertPlatform = z.infer<typeof insertPlatformSchema>;
export type PlatformCredentials = typeof platformCredentials.$inferSelect;
export type InsertCredentials = z.infer<typeof insertCredentialsSchema>;
export type Project = typeof projects.$inferSelect;
export type InsertProject = z.infer<typeof insertProjectSchema>;
export type ApiExecution = typeof apiExecutions.$inferSelect;
export type InsertExecution = z.infer<typeof insertExecutionSchema>;
export type UploadedFile = typeof uploadedFiles.$inferSelect;
export type InsertFile = z.infer<typeof insertFileSchema>;
