const mongoose = require('mongoose');
const Product = require('../models/Product');

const PRODUCT_IMAGE_BUCKET_NAME = 'productImages';
const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Return the GridFSBucket instance for product images using the active Mongoose connection.
 */
const getProductImagesBucket = () => {
      if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
            throw new Error('MongoDB connection is not ready for GridFS');
      }

      return new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
            bucketName: PRODUCT_IMAGE_BUCKET_NAME,
      });
};

/**
 * Extract a valid GridFS ObjectId from a product image URL if it points to /api/products/images/:fileId.
 */
const extractGridFSFileId = (imageUrl) => {
      if (!imageUrl || typeof imageUrl !== 'string') {
            return null;
      }

      const match = imageUrl.trim().match(/\/api\/products\/images\/([a-fA-F0-9]{24})(?:[?#].*)?$/);
      if (!match) {
            return null;
      }

      const fileId = match[1];
      return mongoose.Types.ObjectId.isValid(fileId) ? fileId : null;
};

/**
 * Safely delete a GridFS product image only when it belongs to the given shop
 * and is not referenced by any other product document.
 */
const deleteProductImageIfOwned = async (imageUrl, shopId) => {
      try {
            const fileId = extractGridFSFileId(imageUrl);
            if (!fileId || !shopId) {
                  return { deleted: false, reason: 'not-gridfs-url' };
            }

            const bucket = getProductImagesBucket();
            const objectId = new mongoose.Types.ObjectId(fileId);

            const files = await bucket.find({ _id: objectId }).limit(1).toArray();
            if (!files || files.length === 0) {
                  return { deleted: false, reason: 'file-not-found' };
            }

            const file = files[0];
            const ownerShopId = file.metadata && file.metadata.shopId
                  ? String(file.metadata.shopId)
                  : null;

            if (!ownerShopId || ownerShopId !== String(shopId)) {
                  return { deleted: false, reason: 'shop-mismatch' };
            }

            const remainingRefs = await Product.countDocuments({
                  image: { $regex: new RegExp(`/api/products/images/${fileId}(?:[?#].*)?$`) },
            });

            if (remainingRefs > 0) {
                  return { deleted: false, reason: 'still-referenced' };
            }

            await bucket.delete(objectId);
            return { deleted: true };
      } catch (error) {
            console.error('GridFS image cleanup error:', error);
            return { deleted: false, reason: 'cleanup-error' };
      }
};

module.exports = {
      PRODUCT_IMAGE_BUCKET_NAME,
      ALLOWED_IMAGE_MIME_TYPES,
      MAX_IMAGE_SIZE_BYTES,
      getProductImagesBucket,
      extractGridFSFileId,
      deleteProductImageIfOwned,
};
