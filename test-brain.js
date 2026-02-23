import readline from 'readline';
import { processResponse } from './src/services/aiBrain.js';
import dotenv from 'dotenv';

dotenv.config();

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

const patientContext = {
    patientName: "Parent Demo",
    medicineName: "Aspirin"
};

console.log(`\n--- AI Brain Test Mode ---`);
console.log(`Context: Patient=${patientContext.patientName}, Medicine=${patientContext.medicineName}`);
console.log(`Type your response as if you are the patient. Press Ctrl+C to exit.\n`);

const askQuestion = () => {
    rl.question('You: ', async (userInput) => {
        if (!userInput) {
            askQuestion();
            return;
        }

        console.log('Thinking...');
        try {
            const result = await processResponse(userInput, patientContext);
            console.log('\nAI Output:');
            console.log(JSON.stringify(result, null, 2));
            console.log('--------------------------------------------------\n');
        } catch (error) {
            console.error("Error:", error);
        }

        askQuestion();
    });
};

askQuestion();
