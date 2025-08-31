import OpenAI from "openai";

// the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY_ENV_VAR || "default_key"
});

export class OpenAIService {
  async generateDocumentation(
    platform: string, 
    inputData: any, 
    inputType: 'transcript' | 'questionnaire'
  ): Promise<any> {
    try {
      const prompt = this.buildDocumentationPrompt(platform, inputData, inputType);

      const response = await openai.chat.completions.create({
        model: "gpt-5",
        messages: [
          {
            role: "system",
            content: "You are an expert IAM architect. Generate comprehensive architecture design documents in structured JSON format."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        response_format: { type: "json_object" },
        max_tokens: 4000
      });

      return JSON.parse(response.choices[0].message.content!);
    } catch (error: any) {
      throw new Error(`Documentation generation failed: ${error.message}`);
    }
  }

  async generateApiPayloads(
    platform: string,
    feature: string,
    inputData: any,
    inputType: 'transcript' | 'questionnaire',
    apiReference: any
  ): Promise<any> {
    try {
      const prompt = this.buildApiPayloadPrompt(platform, feature, inputData, inputType, apiReference);

      const response = await openai.chat.completions.create({
        model: "gpt-5",
        messages: [
          {
            role: "system",
            content: "You are an expert IAM engineer. Generate valid API request payloads based on platform documentation and user requirements. Return only JSON."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        response_format: { type: "json_object" },
        max_tokens: 3000
      });

      return JSON.parse(response.choices[0].message.content!);
    } catch (error: any) {
      throw new Error(`API payload generation failed: ${error.message}`);
    }
  }

  private buildDocumentationPrompt(platform: string, inputData: any, inputType: string): string {
    const inputText = inputType === 'transcript' ? inputData.content : JSON.stringify(inputData);
    
    return `Generate an IAM Architecture Design Document for ${platform} using the following ${inputType}: 

${inputText}

Please generate a comprehensive document with the following structure in JSON format:
{
  "title": "Architecture Design Document Title",
  "executiveSummary": "Executive summary text",
  "scope": "Project scope and objectives",
  "stakeholders": ["list", "of", "stakeholders"],
  "timeline": "Implementation timeline",
  "technicalArchitecture": {
    "overview": "Technical overview",
    "components": ["list", "of", "components"],
    "integrations": ["list", "of", "integrations"],
    "dataFlow": "Data flow description"
  },
  "securityConsiderations": ["security", "requirements"],
  "riskAssessment": {
    "risks": ["identified", "risks"],
    "mitigations": ["mitigation", "strategies"]
  },
  "implementationPlan": {
    "phases": [
      {
        "name": "Phase name",
        "duration": "Duration",
        "activities": ["activities"]
      }
    ]
  },
  "resourceRequirements": {
    "technical": ["technical", "resources"],
    "human": ["human", "resources"]
  }
}`;
  }

  private buildApiPayloadPrompt(platform: string, feature: string, inputData: any, inputType: string, apiReference: any): string {
    const inputText = inputType === 'transcript' ? inputData.content : JSON.stringify(inputData);
    const apiDocs = apiReference ? JSON.stringify(apiReference) : 'No API reference available';
    
    return `Generate valid API request payloads for ${platform} → ${feature} based on these ${inputType}: 

${inputText}

Use this API reference: ${apiDocs}

Please generate API payloads in this JSON format:
{
  "requests": [
    {
      "method": "HTTP_METHOD",
      "endpoint": "/api/endpoint",
      "headers": {
        "Content-Type": "application/json",
        "Authorization": "Bearer {token}"
      },
      "payload": {
        // Actual request body
      },
      "description": "What this API call does"
    }
  ]
}

Return only valid JSON request bodies that can be executed against the ${platform} APIs.`;
  }
}

export const openaiService = new OpenAIService();
