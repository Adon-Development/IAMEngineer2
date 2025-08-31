import { 
  users, 
  iamPlatforms, 
  platformCredentials, 
  projects, 
  apiExecutions, 
  uploadedFiles,
  type User, 
  type InsertUser,
  type IamPlatform,
  type InsertPlatform,
  type PlatformCredentials,
  type InsertCredentials,
  type Project,
  type InsertProject,
  type ApiExecution,
  type InsertExecution,
  type UploadedFile,
  type InsertFile,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc } from "drizzle-orm";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // IAM Platforms
  getPlatforms(): Promise<IamPlatform[]>;
  getPlatform(id: string): Promise<IamPlatform | undefined>;
  createPlatform(platform: InsertPlatform): Promise<IamPlatform>;

  // Platform Credentials
  getCredentials(userId: string, platformId: string): Promise<PlatformCredentials | undefined>;
  getUserCredentials(userId: string): Promise<PlatformCredentials[]>;
  saveCredentials(credentials: InsertCredentials): Promise<PlatformCredentials>;
  updateCredentials(id: string, credentials: Partial<InsertCredentials>): Promise<PlatformCredentials>;

  // Projects
  getProjects(userId: string): Promise<Project[]>;
  getProject(id: string): Promise<Project | undefined>;
  createProject(project: InsertProject): Promise<Project>;
  updateProject(id: string, project: Partial<InsertProject>): Promise<Project>;

  // API Executions
  getExecutions(projectId: string): Promise<ApiExecution[]>;
  createExecution(execution: InsertExecution): Promise<ApiExecution>;

  // File Uploads
  getProjectFiles(projectId: string): Promise<UploadedFile[]>;
  saveFile(file: InsertFile): Promise<UploadedFile>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async getPlatforms(): Promise<IamPlatform[]> {
    return await db.select().from(iamPlatforms);
  }

  async getPlatform(id: string): Promise<IamPlatform | undefined> {
    const [platform] = await db.select().from(iamPlatforms).where(eq(iamPlatforms.id, id));
    return platform || undefined;
  }

  async createPlatform(platform: InsertPlatform): Promise<IamPlatform> {
    const [newPlatform] = await db
      .insert(iamPlatforms)
      .values(platform)
      .returning();
    return newPlatform;
  }

  async getCredentials(userId: string, platformId: string): Promise<PlatformCredentials | undefined> {
    const [credentials] = await db
      .select()
      .from(platformCredentials)
      .where(and(
        eq(platformCredentials.userId, userId),
        eq(platformCredentials.platformId, platformId)
      ));
    return credentials || undefined;
  }

  async getUserCredentials(userId: string): Promise<PlatformCredentials[]> {
    return await db
      .select()
      .from(platformCredentials)
      .where(eq(platformCredentials.userId, userId));
  }

  async saveCredentials(credentials: InsertCredentials): Promise<PlatformCredentials> {
    const [newCredentials] = await db
      .insert(platformCredentials)
      .values(credentials)
      .returning();
    return newCredentials;
  }

  async updateCredentials(id: string, credentials: Partial<InsertCredentials>): Promise<PlatformCredentials> {
    const [updated] = await db
      .update(platformCredentials)
      .set({ ...credentials, updatedAt: new Date() })
      .where(eq(platformCredentials.id, id))
      .returning();
    return updated;
  }

  async getProjects(userId: string): Promise<Project[]> {
    return await db
      .select()
      .from(projects)
      .where(eq(projects.userId, userId))
      .orderBy(desc(projects.createdAt));
  }

  async getProject(id: string): Promise<Project | undefined> {
    const [project] = await db.select().from(projects).where(eq(projects.id, id));
    return project || undefined;
  }

  async createProject(project: InsertProject): Promise<Project> {
    const [newProject] = await db
      .insert(projects)
      .values(project)
      .returning();
    return newProject;
  }

  async updateProject(id: string, project: Partial<InsertProject>): Promise<Project> {
    const [updated] = await db
      .update(projects)
      .set({ ...project, updatedAt: new Date() })
      .where(eq(projects.id, id))
      .returning();
    return updated;
  }

  async getExecutions(projectId: string): Promise<ApiExecution[]> {
    return await db
      .select()
      .from(apiExecutions)
      .where(eq(apiExecutions.projectId, projectId))
      .orderBy(desc(apiExecutions.executedAt));
  }

  async createExecution(execution: InsertExecution): Promise<ApiExecution> {
    const [newExecution] = await db
      .insert(apiExecutions)
      .values(execution)
      .returning();
    return newExecution;
  }

  async getProjectFiles(projectId: string): Promise<UploadedFile[]> {
    return await db
      .select()
      .from(uploadedFiles)
      .where(eq(uploadedFiles.projectId, projectId))
      .orderBy(desc(uploadedFiles.uploadedAt));
  }

  async saveFile(file: InsertFile): Promise<UploadedFile> {
    const [newFile] = await db
      .insert(uploadedFiles)
      .values(file)
      .returning();
    return newFile;
  }
}

export const storage = new DatabaseStorage();
