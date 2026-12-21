const express = require('express');

const {
      getAllProducts,
      getProductById,
      updateProductAvailability,
      deleteProductByAdmin,
} = require('../controllers/adminProductController');

const {
      protect,
      authorize,
} = require('../middleware/authMiddleware');

const router = express.Router();

// All routes require admin authentication
router.use(protect, authorize('admin'));

router.get('/', getAllProducts);
router.get('/:id', getProductById);
router.patch('/:id/availability', updateProductAvailability);
router.delete('/:id', deleteProductByAdmin);

module.exports = router;
