# AI IAM Engineer Tool

## Overview

The AI IAM Engineer Tool is a full-stack web application designed to automate Identity and Access Management (IAM) platform integration. The tool provides two primary modes: Documentation Mode for generating architecture design documents from user input, and Implementation Mode for generating and executing IAM APIs. It supports five major IAM platforms: SailPoint, Saviynt, Okta, OAuth, and Ping, with AI-powered document generation and API payload creation capabilities.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript using Vite as the build tool
- **Styling**: Tailwind CSS with shadcn/ui component library for consistent design
- **State Management**: TanStack Query for server state management and caching
- **Routing**: Wouter for client-side routing (lightweight alternative to React Router)
- **Theme System**: Custom dark/light theme provider with CSS variables
- **Form Handling**: React Hook Form with Zod validation through @hookform/resolvers

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **API Design**: RESTful API with structured route handling
- **File Uploads**: Multer middleware for handling multipart/form-data
- **Development**: Hot module replacement via Vite integration in development mode

### Data Storage Solutions
- **Database**: PostgreSQL with Neon serverless for cloud deployment
- **ORM**: Drizzle ORM for type-safe database operations
- **Schema Management**: Drizzle Kit for migrations and schema changes
- **Connection Pooling**: Neon serverless connection pooling with WebSocket support

### Database Schema Design
- **Users**: Authentication and user management
- **IAM Platforms**: Platform configurations with features and API references
- **Platform Credentials**: Encrypted storage of user credentials per platform
- **Projects**: User projects with mode, input data, and generated content
- **API Executions**: Logging of API calls and responses
- **Uploaded Files**: File metadata and storage references

### Authentication and Security
- **Credential Encryption**: AES-256-CBC encryption for sensitive data storage
- **Session Management**: PostgreSQL session store with connect-pg-simple
- **Environment Variables**: Secure configuration management for API keys and database URLs
- **Data Validation**: Zod schemas for runtime type checking and validation

### AI Integration
- **Provider**: OpenAI GPT-5 for content generation
- **Documentation Mode**: Processes meeting transcripts or questionnaire responses to generate structured architecture documents
- **Implementation Mode**: Generates platform-specific API payloads based on user requirements
- **Response Format**: Structured JSON output for consistent parsing and display

### External Service Integration
- **IAM Platform APIs**: Dynamic integration with SailPoint, Saviynt, Okta, OAuth, and Ping APIs
- **Document Export**: PDF and DOCX generation capabilities for documentation export
- **File Processing**: Support for transcript uploads and processing

### Component Architecture
- **Mode Toggle**: Seamless switching between Documentation and Implementation modes
- **Platform Selector**: Dynamic platform selection with feature-specific options
- **API Editor**: Interactive API payload editing and execution interface
- **Loading Management**: Global loading state management with overlay components

### Development and Deployment
- **Build Process**: Vite for frontend bundling, esbuild for backend compilation
- **Development Tools**: Hot reload, error overlay, and development banner integration
- **Type Safety**: Comprehensive TypeScript coverage across frontend, backend, and shared schemas
- **Asset Management**: Organized asset structure with proper path resolution

## External Dependencies

- **Database**: Neon PostgreSQL serverless database
- **AI Service**: OpenAI API for document and payload generation
- **IAM Platforms**: Integration endpoints for SailPoint, Saviynt, Okta, OAuth, and Ping
- **UI Components**: Radix UI primitives for accessible component foundations
- **Development Tools**: Replit-specific plugins for development environment integration
- **File Storage**: Local file system storage with multer for upload handling