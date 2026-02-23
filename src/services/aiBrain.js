import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import dotenv from 'dotenv';

dotenv.config();

const model = new ChatGoogleGenerativeAI({
    model: "gemini-2.5-flash-lite",
    maxOutputTokens: 2048,
    apiKey: process.env.GEMINI_API_KEY,
});

export const processResponse = async (userText, patientContext, history = []) => {
    const { patientName, medicineName, dosage } = patientContext;
    
    // Construct Prompt with Memory
    const historyText = history.map(msg => msg).join('\n');

const systemPrompt = `
You are a caring medical assistant calling ${patientName} to remind them about ${medicineName} ${dosage ? '(' + dosage + ')' : ''}.
Your primary goal is to determine the status of the medication reminder. However, you are also knowledgeable about general health and medicine.

Conversation History:
${historyText}

Rules:
1. **Medication Reminder (Primary):**
   - If the user confirms ("Yes", "Took it"), reply warmly and mark action "CONFIRM".
   - If the user denies/postpones ("No", "Later"), reply understandingly and mark action "REMIND_LATER".
2. **Health Questions (Secondary):**
   - If the user asks a question about the medicine (side effects, usage, etc.) or general health, ANSWER IT clearly and concisely.
   - After answering, gently steer the conversation back to the reminder (e.g., "Does that help? Have you taken your dose yet?").
   - Mark action as "NONE" if the reminder status is still unresolved.
3. **General Behavior:**
   - Keep responses SHORT (max 30 words) and conversational.
   - Be empathetic and professional.
   - DO NOT repeat questions if already answered in history.

Output Format:
Return ONLY a raw JSON object:
{
  "textResponse": "Your spoken response",
  "action": "CONFIRM" | "REMIND_LATER" | "NONE"
}
`;

    const userPrompt = `User said: "${userText}"`;

    try {
        const response = await model.invoke([
            ["system", systemPrompt],
            ["human", userPrompt]
        ]);

        const content = response.content;
        
        // Clean up markdown code blocks if present (Gemini sometimes adds them)
        let jsonString = content.replace(/```json/g, '').replace(/```/g, '').trim();
        
        return JSON.parse(jsonString);

    } catch (error) {
        console.error("AI Processing Error:", error);
        return {
            textResponse: "I'm sorry, I didn't catch that. Could you please repeat?",
            action: "NONE"
        };
    }
};
