const axios = require("axios");
require("dotenv").config();

class LLMService {
  constructor() {
    this.models = {
      xiaomi: {
        apiKey: process.env.XIAOMI_API_KEY,
        modelId: process.env.XIAOMI_MODEL_ID,
        baseUrl: "https://openrouter.ai/api/v1/chat/completions",
      },
      nvidia: {
        apiKey: process.env.NVIDIA_API_KEY,
        modelId: process.env.NVIDIA_MODEL_ID,
        baseUrl: "https://openrouter.ai/api/v1/chat/completions",
      },
      mistral: {
        apiKey: process.env.MISTRAL_API_KEY,
        modelId: process.env.MISTRAL_MODEL_ID,
        baseUrl: "https://openrouter.ai/api/v1/chat/completions",
      },
    };
  }

  async callModel(
    modelName,
    prompt,
    systemPrompt = "You are an expert software engineer. Provide complete, working code solutions with proper structure, error handling, and comments. Always return the full implementation without truncation."
  ) {
    const model = this.models[modelName];

    if (!model) {
      throw new Error(`Model ${modelName} not configured`);
    }

    try {
      const response = await axios.post(
        model.baseUrl,
        {
          model: model.modelId,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: prompt },
          ],
          temperature: 0.7,
          max_tokens: 4096,
          stream: false,
        },
        {
          headers: {
            Authorization: `Bearer ${model.apiKey}`,
            "Content-Type": "application/json",
            "HTTP-Referer": "http://localhost:3000",
            "X-Title": "AI Table",
          },
        }
      );

      const content = response.data.choices[0].message.content;

      // Basic validation to ensure we got a response
      if (!content || content.trim().length === 0) {
        throw new Error("Empty response from model");
      }

      return {
        model: modelName,
        modelId: model.modelId,
        response: content,
        usage: response.data.usage,
      };
    } catch (error) {
      console.error(
        `Error calling ${modelName} model:`,
        error.response?.data || error.message
      );
      throw new Error(`Failed to get response from ${modelName} model`);
    }
  }

  async callAllModels(
    prompt,
    systemPrompt = "You are a helpful AI assistant."
  ) {
    const results = {};

    for (const modelName of Object.keys(this.models)) {
      try {
        const result = await this.callModel(modelName, prompt, systemPrompt);
        results[modelName] = result;
      } catch (error) {
        console.error(
          `Failed to get response from ${modelName}:`,
          error.message
        );
        results[modelName] = {
          model: modelName,
          modelId: this.models[modelName].modelId,
          response: `Error: ${error.message}`,
          error: true,
        };
      }
    }

    return results;
  }

  async getOptimizedResponse(prompt) {
    try {
      // Step 1: Call Xiaomi model first with higher token limit
      const xiaomiResult = await this.callModel("xiaomi", prompt);

      // Step 2: Pass Xiaomi's response to NVIDIA model for optimization
      const nvidiaPrompt = `Please optimize and improve this response while maintaining its core meaning and accuracy:\n\n${xiaomiResult.response}`;
      const nvidiaResult = await this.callModel("nvidia", nvidiaPrompt);

      // Step 3: Pass NVIDIA's optimized response to Mistral for final optimization
      const mistralPrompt = `Please further optimize and refine this response, making it more concise and actionable:\n\n${nvidiaResult.response}`;
      const mistralResult = await this.callModel("mistral", mistralPrompt);

      return {
        xiaomi: xiaomiResult,
        nvidia: nvidiaResult,
        mistral: mistralResult,
        finalResponse: mistralResult.response,
      };
    } catch (error) {
      console.error("Error in optimization flow:", error);
      throw new Error("Failed to get optimized response");
    }
  }
}

module.exports = LLMService;
