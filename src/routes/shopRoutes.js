const express = require('express');

const {
      registerShop,
      getMyShop,
      updateMyShop,
} = require('../controllers/shopController');

const {
      uploadShopImage,
      getShopImage,
} = require('../controllers/imageController');

const {
      uploadProductImageMiddleware,
} = require('../middleware/uploadMiddleware');

const {
      protect,
      authorize,
} = require('../middleware/authMiddleware');

const router = express.Router();

// Public shop image retrieval
router.get('/images/:fileId', getShopImage);

// Owner-only routes
router.post('/upload-image', protect, authorize('owner'), uploadProductImageMiddleware, uploadShopImage);
router.post('/', protect, authorize('owner'), registerShop);
router.get('/my-shop', protect, authorize('owner'), getMyShop);
router.patch('/my-shop', protect, authorize('owner'), updateMyShop);

module.exports = router;
