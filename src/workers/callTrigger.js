import AWS from 'aws-sdk';
import axios from 'axios';
import dotenv from 'dotenv';
import qs from 'qs'; // Ensure you have installed 'qs' (npm install qs)
import { registerCall } from '../services/voiceHandler.js';

dotenv.config();

// Configure AWS
AWS.config.update({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION_INDIA || 'ap-south-1',
});

const sqs = new AWS.SQS({ apiVersion: '2012-11-05' });
const SQS_QUEUE_URL = process.env.SQS_QUEUE_URL;

const EXOTEL_SID = process.env.EXOTEL_SID;
const EXOTEL_API_KEY = process.env.EXOTEL_API_KEY;
const EXOTEL_API_TOKEN = process.env.EXOTEL_API_TOKEN;
const EXOTEL_SUBDOMAIN = process.env.EXOTEL_SUBDOMAIN; // e.g. "api" or your account name
const EXOTEL_VIRTUAL_NUMBER = process.env.EXOTEL_VIRTUAL_NUMBER;
const EXOTEL_FLOW_ID = process.env.EXOTEL_FLOW_ID; // Your Flow ID: 1143395

const triggerExotelCall = async (phoneNumber) => {
    try {
        const url = `https://${EXOTEL_SUBDOMAIN}.exotel.com/v1/Accounts/${EXOTEL_SID}/Calls/connect`;
        
        // --- THE FIX IS HERE ---
        const data = qs.stringify({
            'From': phoneNumber, // The person you are calling
            'To': EXOTEL_VIRTUAL_NUMBER, // Your Exophone
            'CallerId': EXOTEL_VIRTUAL_NUMBER, // <--- CRITICAL: Mandatory field you were missing!
            'Url': `http://my.exotel.com/${EXOTEL_SID}/exoml/start_voice/${EXOTEL_FLOW_ID}`, // <--- CRITICAL: Point to Flow, NOT your /exoml
            'CallType': 'trans'
        });

        const config = {
            method: 'post',
            url: url,
            headers: { 
                'Content-Type': 'application/x-www-form-urlencoded',
                'Authorization': 'Basic ' + Buffer.from(`${EXOTEL_API_KEY}:${EXOTEL_API_TOKEN}`).toString('base64')
            },
            data : data
        };

        const response = await axios(config);
        console.log(`Exotel Call Triggered for ${phoneNumber}:`, JSON.stringify(response.data));
    } catch (error) {
        console.error(`Error triggering Exotel call for ${phoneNumber}:`, error.message);
        if (error.response) {
            console.error(error.response.data);
        }
    }
};

const pollQueue = async () => {
    console.log('Call Worker started polling...');
    
    const params = {
        QueueUrl: SQS_QUEUE_URL,
        MaxNumberOfMessages: 1, 
        WaitTimeSeconds: 5, 
        VisibilityTimeout: 20 
    };

    while (true) {
        try {
            const data = await sqs.receiveMessage(params).promise();

            if (data.Messages && data.Messages.length > 0) {
                const message = data.Messages[0];
                const receiptHandle = message.ReceiptHandle;
                const body = JSON.parse(message.Body);

                console.log('Message Received:', body);
                
               if (body && body.phoneNumber) {
    registerCall(body.phoneNumber, {
        patientName: body.patientName || "Parent",
        medicineName: body.medicineName || "Medicine",
        // FIX: Ensure dosage is a string or empty, NOT undefined
        dosage: body.dosage || "", 
    });

    await triggerExotelCall(body.phoneNumber);
                    
                    // Cleanup
                    await sqs.deleteMessage({
                        QueueUrl: SQS_QUEUE_URL,
                        ReceiptHandle: receiptHandle
                    }).promise();
                    console.log('Message deleted from queue');
                } else {
                    console.error('Invalid message format received');
                }
            }
        } catch (error) {
            console.error('Error polling SQS:', error);
            await new Promise(resolve => setTimeout(resolve, 5000));
        }
    }
};

export default pollQueue;