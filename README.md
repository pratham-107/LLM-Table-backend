# AI Table Backend

A MERN stack backend for an AI-powered chat application that integrates multiple LLM models with both single-shot and optimized response modes.

## Features

- **Multi-Model Integration**: Supports Xiaomi MIMO V2 Flash, NVIDIA Nemotron-3 Nano, and Mistral AI Devstral models
- **Dual Response Modes**:
  - **Single Mode**: Get responses from all three models simultaneously
  - **Optimized Mode**: Sequential processing where each model optimizes the previous model's response
- **Conversation History**: Persistent storage of chat conversations and responses
- **RESTful API**: Clean API endpoints for frontend integration
- **Error Handling**: Comprehensive error handling and logging
- **CORS Support**: Configurable CORS for frontend integration

## Tech Stack

- **Backend**: Node.js, Express.js
- **Database**: MongoDB with Mongoose ODM
- **API Integration**: Axios for HTTP requests
- **Environment**: dotenv for configuration management
- **CORS**: cors middleware for cross-origin requests

## Installation

### Prerequisites

- Node.js (v14 or higher)
- MongoDB (local or cloud instance)
- API keys for the three LLM models

### Setup Instructions

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd AI-Table/backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Configuration**
   Create a `.env` file in the backend directory and add the following configuration:

   ```env
   # Server Configuration
   PORT=5000
   NODE_ENV=development

   # Database Configuration
   MONGODB_URI=mongodb://localhost:27017/ai_table

   # LLM API Keys and Model IDs
   # Xiaomi MIMO V2 Flash
   XIAOMI_API_KEY=your_xiaomi_api_key_here
   XIAOMI_MODEL_ID=xiaomi/mimo-v2-flash:free

   # NVIDIA Nemotron-3 Nano
   NVIDIA_API_KEY=your_nvidia_api_key_here
   NVIDIA_MODEL_ID=nvidia/nemotron-3-nano-30b-a3b:free

   # Mistral AI Devstral
   MISTRAL_API_KEY=your_mistral_api_key_here
   MISTRAL_MODEL_ID=mistralai/devstral-2512:free

   # CORS Configuration
   CORS_ORIGIN=http://localhost:3000
   ```

4. **Start MongoDB**
   Ensure MongoDB is running on your system or connect to a cloud instance.

5. **Start the server**
   ```bash
   npm start
   ```

   The server will start on `http://localhost:5000`

## API Endpoints

### Health Check
- **GET** `/health`
  - Returns server status and uptime information

### Chat Endpoint
- **POST** `/api/chat`
  - **Request Body**:
    ```json
    {
      "prompt": "Your question or prompt here",
      "mode": "single|optimized",
      "userId": "optional-user-id"
    }
    ```
  - **Response**:
    - **Single Mode**: Returns responses from all three models
    - **Optimized Mode**: Returns the optimization flow and final optimized response

### Conversation History
- **GET** `/api/conversations`
  - **Query Parameters**:
    - `userId`: Filter by user ID (default: 'anonymous')
    - `limit`: Number of conversations to return (default: 10)
    - `skip`: Number of conversations to skip for pagination (default: 0)

- **GET** `/api/conversations/:id`
  - Get specific conversation details with all responses

## Response Modes

### Single Mode
In single mode, the user's prompt is sent to all three models simultaneously. Each model processes the prompt independently and returns its response.

**Use Case**: When you want to compare responses from different models side by side.

### Optimized Mode
In optimized mode, the prompt goes through a sequential optimization process:

1. **Step 1**: Prompt → Xiaomi MIMO V2 Flash model
2. **Step 2**: Xiaomi's response → NVIDIA Nemotron-3 Nano model (optimization)
3. **Step 3**: NVIDIA's optimized response → Mistral AI Devstral model (final optimization)
4. **Result**: Final optimized response from Mistral model

**Use Case**: When you want a single, highly optimized response that benefits from multiple model perspectives.

## Database Schema

### Conversation Model
```javascript
{
  userId: String,        // User identifier
  prompt: String,        // Original user prompt
  timestamp: Date,       // When the conversation was created
  mode: String          // 'single' or 'optimized'
}
```

### Response Model
```javascript
{
  conversationId: ObjectId,  // Reference to parent conversation
  model: String,             // Model name (xiaomi, nvidia, mistral)
  modelId: String,           // Full model identifier
  response: String,          // Model's response text
  timestamp: Date,           // When response was generated
  sequence: Number          // Order in optimization flow
}
```

## Error Handling

The backend includes comprehensive error handling for:
- Invalid request parameters
- Model API failures
- Database connection issues
- Network timeouts

Error responses include:
- Success status
- Error message
- Timestamp
- Stack trace (in development mode only)

## Development

### Running in Development Mode
```bash
npm run dev
```

### Project Structure
```
backend/
├── server.js              # Main server file
├── .env                   # Environment variables
├── package.json           # Dependencies
├── models/                # Database models
│   └── index.js
├── routes/                # API routes
│   └── api.js
├── services/              # Business logic
│   └── llmService.js
└── README.md             # This file
```

## Frontend Integration

The backend is designed to work with a React frontend. Key integration points:

- **CORS Configuration**: Set `CORS_ORIGIN` to your frontend URL
- **API Base URL**: `http://localhost:5000/api`
- **Request Headers**: Include appropriate headers for your frontend framework

## Security Considerations

- API keys are stored in environment variables
- Request validation prevents malformed inputs
- CORS configuration controls cross-origin access
- Error messages don't expose sensitive information in production

## Troubleshooting

### Common Issues

1. **MongoDB Connection Failed**
   - Check if MongoDB is running
   - Verify `MONGODB_URI` in `.env`

2. **Model API Errors**
   - Verify API keys are correct
   - Check model IDs match the service provider
   - Ensure API rate limits aren't exceeded

3. **CORS Errors**
   - Update `CORS_ORIGIN` in `.env` to match your frontend URL
   - Check browser console for specific CORS errors

### Logging
The server logs all requests and errors to the console. For production, consider implementing a logging service like Winston or integrating with cloud logging services.

## License

This project is open source and available under the [MIT License](LICENSE).

## Support

For issues, questions, or contributions, please use the GitHub repository's issue tracker or contact the development team.