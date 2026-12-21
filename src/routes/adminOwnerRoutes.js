const express = require('express');

const {
      getAllOwners,
      getOwnerById,
      updateOwnerStatus,
} = require('../controllers/adminOwnerController');

const {
      protect,
      authorize,
} = require('../middleware/authMiddleware');

const router = express.Router();

// All routes require admin authentication
router.use(protect, authorize('admin'));

router.get('/', getAllOwners);
router.get('/:id', getOwnerById);
router.patch('/:id/status', updateOwnerStatus);

module.exports = router;
