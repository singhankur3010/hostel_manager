const express = require('express');
const router = express.Router();
const roomController = require('../controllers/roomController');
const { handleValidationErrors } = require('../middleware/validate');
const { createRoomRules, updateRoomRules, deleteRoomRules } = require('../validators/roomValidator');

router.get('/', roomController.getAllRooms);
router.get('/:id', roomController.getRoomById);
router.post('/', createRoomRules, handleValidationErrors, roomController.createRoom);
router.put('/:id', updateRoomRules, handleValidationErrors, roomController.updateRoom);
router.delete('/:id', deleteRoomRules, handleValidationErrors, roomController.deleteRoom);

module.exports = router;
