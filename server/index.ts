import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";

// Global log storage for troubleshooting
interface LogEntry {
  timestamp: string;
  level: 'info' | 'error' | 'debug' | 'warn';
  message: string;
  details?: any;
}

declare global {
  var appLogs: LogEntry[];
}

global.appLogs = [];

// Enhanced logging function
function logToMemory(level: 'info' | 'error' | 'debug' | 'warn', message: string, details?: any) {
  const logEntry: LogEntry = {
    timestamp: new Date().toISOString(),
    level,
    message,
    details
  };
  
  global.appLogs.unshift(logEntry);
  
  // Keep only last 1000 log entries
  if (global.appLogs.length > 1000) {
    global.appLogs = global.appLogs.slice(0, 1000);
  }
}

// Override console methods to capture logs
const originalConsoleLog = console.log;
const originalConsoleError = console.error;
const originalConsoleWarn = console.warn;

console.log = (...args) => {
  const message = args.join(' ');
  // Only capture logs that are actual debug/info messages, not express route logs
  if (!message.includes('[express]') && !message.includes('[vite]')) {
    logToMemory('info', message);
  }
  originalConsoleLog(...args);
};

console.error = (...args) => {
  const message = args.join(' ');
  logToMemory('error', message);
  originalConsoleError(...args);
};

console.warn = (...args) => {
  const message = args.join(' ');
  logToMemory('warn', message);
  originalConsoleWarn(...args);
};

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  const server = await registerRoutes(app);

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
    throw err;
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // ALWAYS serve the app on the port specified in the environment variable PORT
  // Other ports are firewalled. Default to 5000 if not specified.
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = parseInt(process.env.PORT || '5000', 10);
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true,
  }, () => {
    log(`serving on port ${port}`);
  });
})();
