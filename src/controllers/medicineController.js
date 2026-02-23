import * as medicineService from '../services/medicineService.js';

export const createMedicine = async (req, res) => {
  try {
    const medicine = await medicineService.createMedicine(req.body);
    res.status(201).json(medicine);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const getAllMedicines = async (req, res) => {
  try {
    const medicines = await medicineService.getAllMedicines();
    res.status(200).json(medicines);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getMedicineById = async (req, res) => {
  try {
    const medicine = await medicineService.getMedicineById(req.params.id);
    if (!medicine) return res.status(404).json({ message: 'Medicine not found' });
    res.status(200).json(medicine);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateMedicine = async (req, res) => {
  try {
    const medicine = await medicineService.updateMedicine(req.params.id, req.body);
    if (!medicine) return res.status(404).json({ message: 'Medicine not found' });
    res.status(200).json(medicine);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const deleteMedicine = async (req, res) => {
  try {
    const medicine = await medicineService.deleteMedicine(req.params.id);
    if (!medicine) return res.status(404).json({ message: 'Medicine not found' });
    res.status(200).json({ message: 'Medicine deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
