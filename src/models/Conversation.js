import mongoose from 'mongoose';

const conversationSchema = new mongoose.Schema({
    patientName: { type: String, required: true },
    phoneNumber: { type: String, required: true },
    medicineName: { type: String },
    startTime: { type: Date, default: Date.now },
    endTime: { type: Date },
    durationSeconds: { type: Number },
    status: { 
        type: String, 
        enum: ['completed', 'failed', 'ongoing', 'interrupted'],
        default: 'ongoing'
    },
    logs: [{
        speaker: { type: String, enum: ['AI', 'User'], required: true },
        text: { type: String, required: true },
        timestamp: { type: Date, default: Date.now }
    }]
});

export default mongoose.model('Conversation', conversationSchema);
