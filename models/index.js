const mongoose = require("mongoose");

const conversationSchema = new mongoose.Schema({
  userId: {
    type: String,
    required: true,
    default: "anonymous",
  },
  prompt: {
    type: String,
    required: true,
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
  mode: {
    type: String,
    enum: ["single", "optimized"],
    required: true,
  },
});

const responseSchema = new mongoose.Schema({
  conversationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Conversation",
    required: true,
  },
  model: {
    type: String,
    required: true,
  },
  modelId: {
    type: String,
    required: true,
  },
  response: {
    type: String,
    required: true,
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
  sequence: {
    type: Number,
    default: 0,
  },
});

const Conversation = mongoose.model("Conversation", conversationSchema);
const Response = mongoose.model("Response", responseSchema);
const User = require("./User");

module.exports = { Conversation, Response, User };
