import { createClient, LiveTranscriptionEvents } from "@deepgram/sdk";
// import { ChatGoogleGenerativeAI } from "@langchain/google-genai"; // Moved to aiBrain.js
import dotenv from 'dotenv';
import fetch from 'node-fetch';
import https from 'https'; // Import HTTPS module
import Conversation from '../models/Conversation.js'; // Import Conversation Model

dotenv.config();

// --- OPTIMIZATION: Keep-Alive Agent ---
// This keeps the connection to Deepgram open, preventing timeouts
const httpsAgent = new https.Agent({
    keepAlive: true,
    timeout: 30000, // Wait up to 30 seconds before failing
});

const normalizePhoneNumber = (phone) => {
    if (!phone) return "";
    const p = phone.toString().replace(/\D/g, ''); 
    return p.slice(-10); 
};

export const activeCalls = {};

export const registerCall = (phoneNumber, context) => {
    const normalized = normalizePhoneNumber(phoneNumber);
    activeCalls[normalized] = context;
    console.log(`[Context] Registered for ${normalized}:`, context);
};

// Import the Brain
import { processResponse } from './aiBrain.js';

// ... (activeCalls and registerCall remain same) ...

const handleConnection = (ws) => {
    console.log('New Client Connected to Voice Stream');

    let streamSid = null;
    let isAIProcessing = false;
    let callStartTime = new Date();
    let conversationLogs = []; // Array to store { speaker, text, timestamp }
    
    let callContext = { 
        patientName: "Parent", 
        medicineName: "your medicine", 
        dosage: "",
        phoneNumber: "" // Ensure we track this
    }; 

    const deepgram = createClient(process.env.DEEPGRAM_API_KEY);
    
    const connection = deepgram.listen.live({
        model: "nova-2-phonecall",
        encoding: "linear16",
        sample_rate: 8000,
        channels: 1,
        endpointing: 300,
        smart_format: true,
    });

    connection.on(LiveTranscriptionEvents.Open, () => console.log("Deepgram STT Open"));
    
    connection.on(LiveTranscriptionEvents.Error, (err) => {
        console.error("Deepgram Connection Error:", err);
    });

    connection.on(LiveTranscriptionEvents.Close, () => {
        console.log("Deepgram Connection Closed");
    });
    
    connection.on(LiveTranscriptionEvents.Transcript, async (data) => {
        const transcript = data.channel.alternatives[0].transcript;
        if (transcript && data.is_final) {
            console.log(`User Said: ${transcript}`);
            // Log User Message
            conversationLogs.push({
                speaker: 'User',
                text: transcript,
                timestamp: new Date()
            });
            await processAIResponse(transcript);
        }
    });

    const processAIResponse = async (text) => {
        if (!text.trim() || isAIProcessing) return;
        isAIProcessing = true;

        try {
            // Update History
            if (!callContext.history) callContext.history = [];
            callContext.history.push(`User: ${text}`);

            // Call the shared AI Brain
            const result = await processResponse(text, callContext, callContext.history);
            
            const aiText = result.textResponse;
            const action = result.action; // Can be used for database updates later

            console.log(`Brain Action: ${action} | Response: ${aiText}`);

            // Log AI Message
            conversationLogs.push({
                speaker: 'AI',
                text: aiText,
                timestamp: new Date()
            });

            // Add AI response to history
            callContext.history.push(`AI: ${aiText}`);

            await sendAudioWithRetry(aiText);
            
            // Optional: End call if action is final
            if (action === 'CONFIRM' || action === 'REMIND_LATER') {
               // We could trigger a polite hangup or database update here
               console.log(`Action ${action} detected.`);
            }

        } catch (error) {
            console.error("AI Loop Error:", error);
        } finally {
            isAIProcessing = false;
        }
    };

    const introduceAI = async () => {
        console.log("Initiating Conversation...");
        try {
            // Reset History
            callContext.history = [];
            
            const doseText = callContext.dosage ? `, ${callContext.dosage}` : "";
            const greetingText = `Hello ${callContext.patientName}, this is a reminder to take your ${callContext.medicineName}${doseText}. Have you taken it?`;
            
            callContext.history.push(`AI: ${greetingText}`);
            
            // Log Greeting
            conversationLogs.push({
                speaker: 'AI',
                text: greetingText,
                timestamp: new Date()
            });
            
            console.log(`AI Greeting: ${greetingText}`);
            await sendAudioWithRetry(greetingText);
        } catch (error) {
            console.error("Introduction Error:", error);
        }
    };

    const sendAudioWithRetry = async (text, retries = 3) => {
        const url = `https://api.deepgram.com/v1/speak?model=aura-asteria-en&encoding=linear16&sample_rate=8000&container=none`;
        
        for (let i = 0; i < retries; i++) {
            try {
                const response = await fetch(url, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Token ${process.env.DEEPGRAM_API_KEY}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ text }),
                    agent: httpsAgent // <--- USE THE OPTIMIZED AGENT
                });

                if (response.ok) {
                    const arrayBuffer = await response.arrayBuffer();
                    const buffer = Buffer.from(arrayBuffer);
                    const base64Audio = buffer.toString('base64');

                    const mediaMessage = {
                        event: "media",
                        stream_sid: streamSid,
                        media: { payload: base64Audio }
                    };
                    
                    if (ws.readyState === ws.OPEN) {
                        ws.send(JSON.stringify(mediaMessage));
                        console.log(`Sent Audio (Attempt ${i + 1})`);
                        return;
                    }
                } else {
                    console.warn(`TTS Attempt ${i + 1} Failed: ${response.statusText}`);
                }
            } catch (err) {
                console.warn(`TTS Network Error (Attempt ${i + 1}):`, err.code || err.message);
                await new Promise(r => setTimeout(r, 800)); // Increased wait time slightly
            }
        }
        console.error("TTS Failed after all retries.");
    };
    
    const saveConversation = async () => {
        try {
            if (conversationLogs.length === 0) return;

            const endTime = new Date();
            const durationSeconds = Math.round((endTime - callStartTime) / 1000);

            const conversationData = {
                patientName: callContext.patientName || "Unknown",
                phoneNumber: callContext.phoneNumber || "Unknown", // Assuming context has this
                medicineName: callContext.medicineName || "Unknown",
                startTime: callContext.startTime || callStartTime,
                endTime: endTime,
                durationSeconds: durationSeconds,
                status: 'completed',
                logs: conversationLogs
            };

            const savedConv = await Conversation.create(conversationData);
            console.log(`[Conversation] Saved to DB: ${savedConv._id}`);
        } catch (error) {
            console.error("[Conversation] Save Error:", error);
        }
    };

    ws.on('message', (message) => {
        try {
            const msgString = message.toString();
            const msg = JSON.parse(msgString);
            
            switch (msg.event) {
                case 'start':
                    streamSid = msg.stream_sid;
                    const rawFrom = msg.start?.custom_parameters?.From || msg.start?.from;
                    if (rawFrom) {
                        const normalizedFrom = normalizePhoneNumber(rawFrom);
                        if (activeCalls[normalizedFrom]) {
                            callContext = {
                                ...activeCalls[normalizedFrom],
                                phoneNumber: normalizedFrom // Ensure phone is captured
                            };
                            console.log(`✅ Context Loaded:`, callContext);
                        }
                    }
                    introduceAI();
                    break;

                case 'media':
                    if (msg.media && msg.media.payload) {
                        const audioBuffer = Buffer.from(msg.media.payload, 'base64');
                        if (connection.getReadyState() === 1) connection.send(audioBuffer);
                    }
                    break;
                case 'stop':
                    connection.finish();
                    console.log("Call Stopped. Saving Conversation...");
                    saveConversation();
                    break;
            }
        } catch (error) {
            console.error('WS Error:', error);
        }
    });

    ws.on('close', () => {
        if (connection) connection.finish();
        console.log("WS Closed. Saving Conversation...");
        saveConversation();
    });
};

export default handleConnection;