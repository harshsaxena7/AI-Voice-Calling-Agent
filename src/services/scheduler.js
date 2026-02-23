import cron from 'node-cron';
import AWS from 'aws-sdk';
import Medicine from '../models/Medicine.js';
import dotenv from 'dotenv';

dotenv.config();

// Configure AWS
AWS.config.update({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION_INDIA || 'ap-south-1',
});

const sqs = new AWS.SQS({ apiVersion: '2012-11-05' });
const SQS_QUEUE_URL = process.env.SQS_QUEUE_URL;

const scheduleMedicines = () => {
    // Run every minute
    cron.schedule('* * * * *', async () => {
        const now = new Date();
        const hours = String(now.getHours()).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');
        const currentTimeString = `${hours}:${minutes}`;

        console.log(`Running scheduler for time: ${currentTimeString}`);
        
        try {
            const medicines = await Medicine.find({
                time: currentTimeString,
                status: 'active'
            });

            if (medicines.length > 0) {
                console.log(`Found ${medicines.length} medicines due at ${currentTimeString}`);
                
                for (const med of medicines) {
                    const messageBody = JSON.stringify({
                        phoneNumber: med.phoneNumber,
                        patientName: med.patientName,
                        medicineName: med.medicineName
                    });

                    const params = {
                        MessageBody: messageBody,
                        QueueUrl: SQS_QUEUE_URL,
                        MessageGroupId: 'MedicineReminders', // Required for FIFO queues
                        MessageDeduplicationId: `${med._id}-${new Date().getTime()}` // Simple deduplication
                    };

                    // Check if queue is FIFO or Standard. If standard, remove FIFO params
                    if (!SQS_QUEUE_URL.endsWith('.fifo')) {
                        delete params.MessageGroupId;
                        delete params.MessageDeduplicationId;
                    }

                    try {
                        const data = await sqs.sendMessage(params).promise();
                        console.log(`Reminder queued for ${med.phoneNumber}. MessageID: ${data.MessageId}`);
                    } catch (err) {
                        console.error("Error sending message to SQS", err);
                    }
                }
            }
        } catch (error) {
            console.error("Error in scheduler:", error);
        }
    });
};

export default scheduleMedicines;
