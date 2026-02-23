import express from 'express';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import cors from 'cors';
import http from 'http';
import { WebSocketServer } from 'ws';
import scheduleMedicines from './src/services/scheduler.js';
import medicineRoutes from './src/routes/medicineRoutes.js';
import pollQueue from './src/workers/callTrigger.js';
import handleConnection from './src/services/voiceHandler.js';

dotenv.config();

const app = express();
// Default to 3000 if not in .env
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/medicines', medicineRoutes);

// Debug: Log all incoming requests
app.use((req, res, next) => {
    console.log(`[HTTP] ${req.method} ${req.url}`);
    next();
});

// Create HTTP Server
const server = http.createServer(app);

// Initialize WebSocket Server
const wss = new WebSocketServer({ noServer: true });

// --- FIXED: Flexible Upgrade Logic ---
server.on('upgrade', (request, socket, head) => {
    console.log(`[Upgrade Request] URL: ${request.url}`);
    
    // FIX: Use .startsWith() because Exotel adds query params!
    if (request.url.startsWith('/media-stream')) {
        wss.handleUpgrade(request, socket, head, (ws) => {
            console.log('[WebSocket] Upgrade Successful! Connected.');
            wss.emit('connection', ws, request);
        });
    } else {
        console.log(`[WebSocket] Rejected. Path mismatch: ${request.url}`);
        socket.destroy();
    }
});

wss.on('connection', (ws) => {
    handleConnection(ws);
});

// Database Connection (Non-blocking)
const connectDB = async () => {
    if (!process.env.MONGO_URI) {
        console.warn('! No MONGO_URI found. Skipping DB connection.');
        return;
    }
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log(`MongoDB Connected`);
        scheduleMedicines();
        pollQueue();
    } catch (error) {
        console.error(`DB Error: ${error.message}`);
    }
};

// --- STARTUP LOGIC ---
// 1. Start Server FIRST (so Ngrok sees it immediately)
server.listen(PORT, '0.0.0.0', () => {
    console.log(`\n=========================================`);
    console.log(`🚀 SERVER RUNNING on Port ${PORT}`);
    console.log(`   Listening on: http://localhost:${PORT}`);
    console.log(`   Waiting for Exotel...`);
    console.log(`=========================================\n`);
    
    // 2. Connect to DB in background
    connectDB();
});