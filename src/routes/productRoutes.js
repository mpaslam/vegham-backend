
const express = require('express');

const {
      createProduct,
      getMyProducts,
      updateProduct,
      deleteProduct,
} = require('../controllers/productController');

const {
      verifyApprovedActiveShop,
      uploadProductImage,
      getProductImage,
} = require('../controllers/imageController');

const {
      uploadProductImageMiddleware,
} = require('../middleware/uploadMiddleware');

const {
      protect,
      authorize,
} = require('../middleware/authMiddleware');

const router = express.Router();

// Public image retrieval for owner app and admin dashboard
router.get('/images/:fileId', getProductImage);

router.use(protect, authorize('owner'));

router.post('/upload-image', verifyApprovedActiveShop, uploadProductImageMiddleware, uploadProductImage);
router.post('/', createProduct);
router.get('/my-products', getMyProducts);
router.patch('/:id', updateProduct);

router.delete('/:id', deleteProduct);

module.exports = router;
