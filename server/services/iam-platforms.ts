import { storage } from "../storage";
import { type InsertPlatform } from "@shared/schema";
import axios from "axios";

export class IamPlatformService {
  async initializePlatforms(): Promise<void> {
    const existingPlatforms = await storage.getPlatforms();
    
    if (existingPlatforms.length === 0) {
      const defaultPlatforms: InsertPlatform[] = [
        {
          name: "sailpoint",
          displayName: "SailPoint",
          description: "Identity Governance",
          iconClass: "fas fa-shield-alt",
          features: ["Application Onboarding", "Workflow Creation", "Report Creation", "SOD & Roles"],
          apiReference: {
            baseUrl: "/identityiq/rest",
            endpoints: {
              applications: "/applications",
              workflows: "/workflows",
              reports: "/reports",
              roles: "/roles"
            }
          }
        },
        {
          name: "saviynt",
          displayName: "Saviynt",
          description: "Identity Management",
          iconClass: "fas fa-users",
          features: ["Entitlement Management", "Provisioning Jobs", "Connectors", "Reports"],
          apiReference: {
            baseUrl: "/ECM/api",
            endpoints: {
              entitlements: "/v23/entitlements",
              jobs: "/v5/jobs",
              connectors: "/v5/connectors",
              reports: "/v5/reports"
            }
          }
        },
        {
          name: "okta",
          displayName: "Okta",
          description: "Identity & Access",
          iconClass: "fas fa-key",
          features: ["Lifecycle Management", "Group Assignment", "Policies", "MFA Setup"],
          apiReference: {
            baseUrl: "/api/v1",
            endpoints: {
              users: "/users",
              groups: "/groups",
              policies: "/policies",
              factors: "/users/{userId}/factors"
            }
          }
        },
        {
          name: "oauth",
          displayName: "OAuth",
          description: "Authorization",
          iconClass: "fas fa-lock",
          features: ["Token Management", "App Registration", "Access Policy"],
          apiReference: {
            baseUrl: "/oauth2",
            endpoints: {
              token: "/token",
              authorize: "/authorize",
              apps: "/apps",
              policies: "/policies"
            }
          }
        },
        {
          name: "ping",
          displayName: "Ping",
          description: "Federation",
          iconClass: "fas fa-fingerprint",
          features: ["Federation Setup", "MFA", "Policy Creation", "Directory Integration"],
          apiReference: {
            baseUrl: "/pf-admin-api/v1",
            endpoints: {
              idpConnections: "/idpConnections",
              spConnections: "/spConnections",
              authPolicies: "/authPolicies",
              directories: "/dataStores"
            }
          }
        }
      ];

      for (const platform of defaultPlatforms) {
        await storage.createPlatform(platform);
      }
    }
  }

  async testConnection(platform: string, credentials: any): Promise<{ success: boolean; message: string; details?: any }> {
    try {
      let testEndpoint = "";
      let headers: any = {};

      switch (platform) {
        case "sailpoint":
          testEndpoint = `${credentials.tenantUrl}/identityiq/rest/version`;
          headers = {
            'Authorization': `Basic ${Buffer.from(`${credentials.username}:${credentials.password}`).toString('base64')}`
          };
          break;
        
        case "saviynt":
          testEndpoint = `${credentials.tenantUrl}/ECM/api/v5/login`;
          break;
        
        case "okta":
          testEndpoint = `${credentials.tenantUrl}/api/v1/meta/schemas/user/default`;
          headers = {
            'Authorization': `SSWS ${credentials.apiToken}`
          };
          break;
        
        case "oauth":
          // For Auth0 Management API, test the /users endpoint with proper auth
          testEndpoint = `${credentials.tenantUrl}/users?per_page=1`;
          headers = {
            'Authorization': `Bearer ${credentials.apiToken}`,
            'Content-Type': 'application/json'
          };
          break;
        
        case "ping":
          testEndpoint = `${credentials.tenantUrl}/pf-admin-api/v1/version`;
          headers = {
            'Authorization': `Basic ${Buffer.from(`${credentials.username}:${credentials.password}`).toString('base64')}`
          };
          break;
        
        default:
          throw new Error("Unsupported platform");
      }

      const response = await axios.get(testEndpoint, { 
        headers,
        timeout: 10000,
        validateStatus: (status) => status < 500 // Accept 4xx as valid responses
      });

      return {
        success: response.status < 400,
        message: response.status < 400 ? "Connection successful" : "Authentication failed",
        details: {
          status: response.status,
          responseTime: `${Date.now()}ms`
        }
      };
    } catch (error) {
      return {
        success: false,
        message: `Connection failed: ${(error as any).message}`,
        details: { error: (error as any).message }
      };
    }
  }

  async executeApiCall(
    platform: string,
    method: string,
    endpoint: string,
    payload: any,
    credentials: any
  ): Promise<{ success: boolean; status: number; data: any }> {
    try {
      const fullUrl = `${credentials.tenantUrl}${endpoint}`;
      let headers: any = { 'Content-Type': 'application/json' };

      // Set authentication headers based on platform
      switch (platform) {
        case "sailpoint":
        case "ping":
          headers['Authorization'] = `Basic ${Buffer.from(`${credentials.username}:${credentials.password}`).toString('base64')}`;
          break;
        
        case "okta":
          headers['Authorization'] = `SSWS ${credentials.apiToken}`;
          break;
        
        case "saviynt":
          // Saviynt uses session-based auth, would need login first
          break;
        
        case "oauth":
          headers['Authorization'] = `Bearer ${credentials.apiToken}`;
          break;
      }

      const response = await axios({
        method: method.toLowerCase(),
        url: fullUrl,
        data: payload,
        headers,
        timeout: 30000,
        validateStatus: () => true // Don't throw on any status
      });

      return {
        success: response.status >= 200 && response.status < 300,
        status: response.status,
        data: response.data
      };
    } catch (error) {
      return {
        success: false,
        status: 500,
        data: { error: (error as any).message }
      };
    }
  }
}

export const iamPlatformService = new IamPlatformService();
