
const express = require('express');

const {
      registerShop,
      getMyShop,
} = require('../controllers/shopController');

const {
      protect,
      authorize,
} = require('../middleware/authMiddleware');

const router = express.Router();

// Only authenticated shop owners can register shops
router.post('/', protect, authorize('owner'), registerShop);

// Get logged-in owner's shop
router.get('/my-shop', protect, authorize('owner'), getMyShop);

module.exports = router;
