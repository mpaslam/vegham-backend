
const express = require('express');

const {
      getAllShops,
      approveShop,
      rejectShop,
      updateShopActiveStatus,
} = require('../controllers/adminController');

const {
      protect,
      authorize,
} = require('../middleware/authMiddleware');

const router = express.Router();

// All routes require admin authentication
router.use(protect, authorize('admin'));

router.get('/shops', getAllShops);
router.patch('/shops/:id/approve', approveShop);
router.patch('/shops/:id/reject', rejectShop);
router.patch('/shops/:id/active-status', updateShopActiveStatus);

module.exports = router;
