import Medicine from '../models/Medicine.js';

export const createMedicine = async (data) => {
  const medicine = new Medicine(data);
  return await medicine.save();
};

export const getAllMedicines = async () => {
  return await Medicine.find().sort({ createdAt: -1 });
};

export const getMedicineById = async (id) => {
  return await Medicine.findById(id);
};

export const updateMedicine = async (id, data) => {
  return await Medicine.findByIdAndUpdate(id, data, { new: true, runValidators: true });
};

export const deleteMedicine = async (id) => {
  return await Medicine.findByIdAndDelete(id);
};
