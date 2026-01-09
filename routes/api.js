const express = require("express");
const { Conversation, Response } = require("../models");
const LLMService = require("../services/llmService");

const router = express.Router();
const llmService = new LLMService();

// Middleware to validate request body
const validateRequest = (req, res, next) => {
  const { prompt, mode } = req.body;

  if (!prompt || typeof prompt !== "string" || prompt.trim().length === 0) {
    return res.status(400).json({
      success: false,
      error: "Prompt is required and must be a non-empty string",
    });
  }

  if (!mode || !["single", "optimized"].includes(mode)) {
    return res.status(400).json({
      success: false,
      error: 'Mode is required and must be either "single" or "optimized"',
    });
  }

  next();
};

// POST /api/chat - Main chat endpoint
router.post("/chat", validateRequest, async (req, res) => {
  try {
    const { prompt, mode, userId = "anonymous" } = req.body;

    // Create conversation record
    const conversation = new Conversation({
      userId,
      prompt,
      mode,
    });
    await conversation.save();

    let response;

    if (mode === "single") {
      // Single-shot mode: Get responses from all models simultaneously
      const results = await llmService.callAllModels(prompt);

      // Save all responses to database
      const responsePromises = Object.values(results).map((result, index) => {
        const response = new Response({
          conversationId: conversation._id,
          model: result.model,
          modelId: result.modelId,
          response: result.response,
          sequence: index + 1,
        });
        return response.save();
      });

      await Promise.all(responsePromises);

      response = {
        success: true,
        conversationId: conversation._id,
        mode: "single",
        responses: results,
        timestamp: new Date().toISOString(),
      };
    } else if (mode === "optimized") {
      // Optimized mode: Sequential processing through all models
      const optimizationResult = await llmService.getOptimizedResponse(prompt);

      // Save the optimization flow responses
      const xiaomiResponse = new Response({
        conversationId: conversation._id,
        model: "xiaomi",
        modelId: optimizationResult.xiaomi.modelId,
        response: optimizationResult.xiaomi.response,
        sequence: 1,
      });

      const nvidiaResponse = new Response({
        conversationId: conversation._id,
        model: "nvidia",
        modelId: optimizationResult.nvidia.modelId,
        response: optimizationResult.nvidia.response,
        sequence: 2,
      });

      const mistralResponse = new Response({
        conversationId: conversation._id,
        model: "mistral",
        modelId: optimizationResult.mistral.modelId,
        response: optimizationResult.mistral.response,
        sequence: 3,
      });

      await Promise.all([
        xiaomiResponse.save(),
        nvidiaResponse.save(),
        mistralResponse.save(),
      ]);

      response = {
        success: true,
        conversationId: conversation._id,
        mode: "optimized",
        optimizationFlow: {
          xiaomi: optimizationResult.xiaomi,
          nvidia: optimizationResult.nvidia,
          mistral: optimizationResult.mistral,
        },
        finalResponse: optimizationResult.finalResponse,
        timestamp: new Date().toISOString(),
      };
    }

    res.json(response);
  } catch (error) {
    console.error("Error processing chat request:", error);
    res.status(500).json({
      success: false,
      error: "Internal server error. Please try again later.",
      details:
        process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
});

// GET /api/conversations - Get conversation history
router.get("/conversations", async (req, res) => {
  try {
    const { userId = "anonymous", limit = 10, skip = 0 } = req.query;

    const conversations = await Conversation.find({ userId })
      .sort({ timestamp: -1 })
      .skip(parseInt(skip))
      .limit(parseInt(limit))
      .lean();

    // Get responses for each conversation
    const conversationIds = conversations.map((c) => c._id);
    const responses = await Response.find({
      conversationId: { $in: conversationIds },
    })
      .sort({ sequence: 1 })
      .lean();

    // Group responses by conversation
    const responsesByConversation = responses.reduce((acc, response) => {
      if (!acc[response.conversationId.toString()]) {
        acc[response.conversationId.toString()] = [];
      }
      acc[response.conversationId.toString()].push(response);
      return acc;
    }, {});

    // Attach responses to conversations
    const result = conversations.map((conversation) => ({
      ...conversation,
      responses: responsesByConversation[conversation._id.toString()] || [],
    }));

    res.json({
      success: true,
      conversations: result,
      count: result.length,
    });
  } catch (error) {
    console.error("Error fetching conversations:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch conversations",
    });
  }
});

// GET /api/conversations/:id - Get specific conversation details
router.get("/conversations/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const conversation = await Conversation.findById(id).lean();
    if (!conversation) {
      return res.status(404).json({
        success: false,
        error: "Conversation not found",
      });
    }

    const responses = await Response.find({ conversationId: id })
      .sort({ sequence: 1 })
      .lean();

    res.json({
      success: true,
      conversation,
      responses,
    });
  } catch (error) {
    console.error("Error fetching conversation details:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch conversation details",
    });
  }
});

module.exports = router;
