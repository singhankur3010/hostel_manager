const express = require('express');
const router = express.Router();
const floorController = require('../controllers/floorController');
const { handleValidationErrors } = require('../middleware/validate');
const { createFloorRules, updateFloorRules, deleteFloorRules } = require('../validators/floorValidator');

router.get('/', floorController.getAllFloors);
router.post('/', createFloorRules, handleValidationErrors, floorController.createFloor);
router.put('/:id', updateFloorRules, handleValidationErrors, floorController.updateFloor);
router.delete('/:id', deleteFloorRules, handleValidationErrors, floorController.deleteFloor);

module.exports = router;
