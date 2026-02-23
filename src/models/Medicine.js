import mongoose from 'mongoose';

const medicineSchema = new mongoose.Schema({
  patientName: {
    type: String,
    required: true,
  },
  medicineName: {
    type: String,
    required: true,
  },
  dosage: {
    type: String,
    required: true,
  },
  time: {
    type: String, // Format: 'HH:mm'
    required: true,
  },
  phoneNumber: {
    type: String,
    required: true,
  },
  status: {
    type: String,
    default: 'active',
  },
}, {
  timestamps: true,
});

const Medicine = mongoose.model('Medicine', medicineSchema);

export default Medicine;
