import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { z } from "zod";
import { insertProjectSchema, insertCredentialsSchema, insertExecutionSchema } from "@shared/schema";
import { openaiService } from "./services/openai";
import { iamPlatformService } from "./services/iam-platforms";
import { documentExportService } from "./services/document-export";
import multer from "multer";
import crypto from "crypto";

const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

// Encryption utilities
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || crypto.randomBytes(32);

function encrypt(text: string): string {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipher('aes-256-cbc', ENCRYPTION_KEY);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return iv.toString('hex') + ':' + encrypted;
}

function decrypt(text: string): string {
  const textParts = text.split(':');
  const iv = Buffer.from(textParts.shift()!, 'hex');
  const encryptedText = textParts.join(':');
  const decipher = crypto.createDecipher('aes-256-cbc', ENCRYPTION_KEY);
  let decrypted = decipher.update(encryptedText, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Initialize platforms if they don't exist
  await iamPlatformService.initializePlatforms();

  // Get all IAM platforms
  app.get("/api/platforms", async (req, res) => {
    try {
      const platforms = await storage.getPlatforms();
      res.json(platforms);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch platforms" });
    }
  });

  // Get platform by ID
  app.get("/api/platforms/:id", async (req, res) => {
    try {
      const platform = await storage.getPlatform(req.params.id);
      if (!platform) {
        return res.status(404).json({ message: "Platform not found" });
      }
      res.json(platform);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch platform" });
    }
  });

  // Save platform credentials
  app.post("/api/credentials", async (req, res) => {
    try {
      const validatedData = insertCredentialsSchema.parse(req.body);
      
      // Encrypt sensitive fields
      const encryptedCredentials = {
        ...validatedData,
        password: validatedData.password ? encrypt(validatedData.password) : null,
        apiToken: validatedData.apiToken ? encrypt(validatedData.apiToken) : null,
        clientSecret: validatedData.clientSecret ? encrypt(validatedData.clientSecret) : null,
      };

      const credentials = await storage.saveCredentials(encryptedCredentials);
      res.json(credentials);
    } catch (error) {
      res.status(400).json({ message: "Invalid credentials data" });
    }
  });

  // Get user credentials
  app.get("/api/credentials/:userId", async (req, res) => {
    try {
      const credentials = await storage.getUserCredentials(req.params.userId);
      // Decrypt sensitive fields for display (masked)
      const maskedCredentials = credentials.map(cred => ({
        ...cred,
        password: cred.password ? "••••••••" : null,
        apiToken: cred.apiToken ? "••••••••" : null,
        clientSecret: cred.clientSecret ? "••••••••" : null,
      }));
      res.json(maskedCredentials);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch credentials" });
    }
  });

  // Test platform connection
  app.post("/api/credentials/test", async (req, res) => {
    try {
      const { platformId, tenantUrl, username, password, apiToken } = req.body;
      const platform = await storage.getPlatform(platformId);
      
      if (!platform) {
        return res.status(404).json({ message: "Platform not found" });
      }

      console.log(`[DEBUG] Testing connection for platform: ${platform.name}`);
      console.log('Request credentials:', {
        tenantUrl,
        username: username?.substring(0, 8) + '...',
        hasPassword: !!password,
        hasApiToken: !!apiToken
      });

      // Test connection based on platform type
      const testResult = await iamPlatformService.testConnection(platform.name, {
        tenantUrl,
        username,
        password,
        apiToken
      });

      console.log('Connection test result:', testResult);
      res.json(testResult);
    } catch (error: any) {
      console.error('Connection test error:', error);
      res.status(500).json({ message: "Connection test failed", error: error.message });
    }
  });

  // Create project
  app.post("/api/projects", async (req, res) => {
    try {
      const validatedData = insertProjectSchema.parse(req.body);
      const project = await storage.createProject(validatedData);
      res.json(project);
    } catch (error) {
      res.status(400).json({ message: "Invalid project data" });
    }
  });

  // Get user projects
  app.get("/api/projects/:userId", async (req, res) => {
    try {
      const projects = await storage.getProjects(req.params.userId);
      res.json(projects);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch projects" });
    }
  });

  // Upload file for project
  app.post("/api/projects/:projectId/upload", upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const content = req.file.buffer.toString('utf8');
      
      const fileData = {
        projectId: req.params.projectId,
        filename: `${Date.now()}_${req.file.originalname}`,
        originalName: req.file.originalname,
        mimeType: req.file.mimetype,
        size: req.file.size.toString(),
        content: content
      };

      const savedFile = await storage.saveFile(fileData);
      res.json(savedFile);
    } catch (error) {
      res.status(500).json({ message: "File upload failed" });
    }
  });

  // Generate documentation
  app.post("/api/generate/documentation", async (req, res) => {
    try {
      const { platformId, inputData, inputType } = req.body;
      
      const platform = await storage.getPlatform(platformId);
      if (!platform) {
        return res.status(404).json({ message: "Platform not found" });
      }

      const documentation = await openaiService.generateDocumentation(
        platform.name,
        inputData,
        inputType
      );

      res.json(documentation);
    } catch (error: any) {
      res.status(500).json({ message: "Documentation generation failed", error: error.message });
    }
  });

  // Generate API payloads
  app.post("/api/generate/api-payloads", async (req, res) => {
    try {
      const { platformId, feature, inputData, inputType } = req.body;
      
      const platform = await storage.getPlatform(platformId);
      if (!platform) {
        return res.status(404).json({ message: "Platform not found" });
      }

      const payloads = await openaiService.generateApiPayloads(
        platform.name,
        feature,
        inputData,
        inputType,
        platform.apiReference
      );

      res.json(payloads);
    } catch (error: any) {
      res.status(500).json({ message: "API payload generation failed", error: error.message });
    }
  });

  // Execute API call
  app.post("/api/execute", async (req, res) => {
    try {
      const { projectId, platformId, feature, method, endpoint, payload, credentials } = req.body;

      const platform = await storage.getPlatform(platformId);
      if (!platform) {
        return res.status(404).json({ message: "Platform not found" });
      }

      // Decrypt credentials for execution
      const decryptedCredentials = {
        ...credentials,
        password: credentials.password ? decrypt(credentials.password) : null,
        apiToken: credentials.apiToken ? decrypt(credentials.apiToken) : null,
        clientSecret: credentials.clientSecret ? decrypt(credentials.clientSecret) : null,
      };

      const startTime = Date.now();
      const result = await iamPlatformService.executeApiCall(
        platform.name,
        method,
        endpoint,
        payload,
        decryptedCredentials
      );
      const executionTime = `${Date.now() - startTime}ms`;

      // Log execution
      const execution = await storage.createExecution({
        projectId,
        platformId,
        feature,
        method,
        endpoint,
        requestPayload: payload,
        responsePayload: result.data,
        statusCode: result.status.toString(),
        success: result.success,
        executionTime
      });

      res.json({ execution, result });
    } catch (error: any) {
      res.status(500).json({ message: "API execution failed", error: error.message });
    }
  });

  // Export document
  app.post("/api/export/:format", async (req, res) => {
    try {
      const { format } = req.params;
      const { content, filename } = req.body;

      if (!['pdf', 'docx'].includes(format)) {
        return res.status(400).json({ message: "Invalid export format" });
      }

      const exportedFile = await documentExportService.exportDocument(content, format as 'pdf' | 'docx', filename);
      
      res.setHeader('Content-Type', format === 'pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}.${format}"`);
      res.send(exportedFile);
    } catch (error: any) {
      res.status(500).json({ message: "Export failed", error: error.message });
    }
  });

  // Get execution logs
  app.get("/api/executions/:projectId", async (req, res) => {
    try {
      const executions = await storage.getExecutions(req.params.projectId);
      res.json(executions);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch executions" });
    }
  });

  // Get application logs for troubleshooting
  app.get("/api/logs", async (req, res) => {
    try {
      // Return collected logs from memory store
      const logs = global.appLogs || [];
      res.json(logs);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch logs" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
