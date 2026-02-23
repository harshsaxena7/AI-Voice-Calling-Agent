import express from 'express';
import * as medicineController from '../controllers/medicineController.js';

const router = express.Router();

router.post('/', medicineController.createMedicine);
router.get('/', medicineController.getAllMedicines);
router.get('/:id', medicineController.getMedicineById);
router.put('/:id', medicineController.updateMedicine);
router.delete('/:id', medicineController.deleteMedicine);

export default router;
