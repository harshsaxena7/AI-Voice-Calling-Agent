# Parenting Care Voice Agent

A backend service for a Parenting Care Voice Agent, designed to provide voice-based assistance and monitoring for parenting and elderly care. This service integrates multiple AI models, voice processing SDKs, and data persistence to create a comprehensive caregiving ecosystem.

## 🚀 Features

- **Voice Interaction**: Integration with Deepgram for high-quality speech-to-text and voice processing.
- **AI-Powered Brain**: Leverages Google Generative AI (Gemini) and LangChain for intelligent conversation handling and decision-making.
- **Health Monitoring**: Services for tracking medicine schedules, conversation logs, and health metrics.
- **Scheduled Tasks**: Automated triggers for calls and health checks using `node-cron`.
- **Cloud Integration**: AWS SDK for cloud-based storage and services.
- **Real-time Communication**: WebSocket support for low-latency interactions.

## 🛠️ Technology Stack

- **Runtime**: Node.js (ES Modules)
- **Framework**: Express.js
- **Database**: MongoDB (via Mongoose)
- **AI/LLM**: Google Gemini, LangChain, OpenAI
- **Voice**: Deepgram SDK
- **Task Scheduling**: Node-cron

## 📦 Installation

1. **Clone the repository**:
   ```bash
   git clone <repository-url>
   cd parenting-care-voice-agent
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Environment Setup**:
   Create a `.env` file in the root directory and add the necessary environment variables:
   ```env
   # Example variables (add yours)
   PORT=3000
   MONGODB_URI=your_mongodb_uri
   DEEPGRAM_API_KEY=your_deepgram_key
   GEMINI_API_KEY=your_gemini_key
   ```

## 🚀 Usage

To start the server in development mode:
```bash
npm start
```

## 📂 Project Structure

- `src/services/`: Core business logic (AI Brain, scheduler, health services).
- `src/models/`: Mongoose schemas for data persistence.
- `src/workers/`: Background tasks and event-driven triggers.
- `src/controllers/`: API request handlers.
- `src/routes/`: Express API route definitions.
- `server.js`: Application entry point and server configuration.

## 📄 License

This project is licensed under the [ISC License](LICENSE).
