const mongoose = require('mongoose');
const Product = require('../models/Product');
const Shop = require('../models/Shop');

const PRODUCT_IMAGE_BUCKET_NAME = 'productImages';
const SHOP_IMAGE_BUCKET_NAME = 'shopImages';
const PRODUCT_IMAGE_URL_PREFIX = '/api/products/images/';
const SHOP_IMAGE_URL_PREFIX = '/api/shops/images/';
const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Return a GridFSBucket instance for the given bucket name using the active Mongoose connection.
 */
const getBucket = (bucketName) => {
      if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
            throw new Error('MongoDB connection is not ready for GridFS');
      }

      return new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
            bucketName,
      });
};

const getProductImagesBucket = () => getBucket(PRODUCT_IMAGE_BUCKET_NAME);
const getShopImagesBucket = () => getBucket(SHOP_IMAGE_BUCKET_NAME);

/**
 * Extract a valid GridFS ObjectId from a relative or absolute image URL matching the given prefix.
 */
const extractGridFSFileId = (imageUrl, prefix = PRODUCT_IMAGE_URL_PREFIX) => {
      if (!imageUrl || typeof imageUrl !== 'string') {
            return null;
      }

      const escapedPrefix = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const match = imageUrl.trim().match(
            new RegExp(`${escapedPrefix}([a-fA-F0-9]{24})(?:[?#].*)?$`)
      );

      if (!match) {
            return null;
      }

      const fileId = match[1];
      return mongoose.Types.ObjectId.isValid(fileId) ? fileId : null;
};

const extractShopImageFileId = (imageUrl) =>
      extractGridFSFileId(imageUrl, SHOP_IMAGE_URL_PREFIX);

/**
 * Safely delete a GridFS image only when ownership is verified and no remaining documents reference it.
 */
const deleteOwnedGridFSImage = async ({
      imageUrl,
      prefix,
      bucketName,
      shopId,
      ownerId = null,
      model,
      fieldName,
}) => {
      try {
            const fileId = extractGridFSFileId(imageUrl, prefix);
            if (!fileId || (!shopId && !ownerId)) {
                  return { deleted: false, reason: 'not-gridfs-url' };
            }

            const bucket = getBucket(bucketName);
            const objectId = new mongoose.Types.ObjectId(fileId);

            const files = await bucket.find({ _id: objectId }).limit(1).toArray();
            if (!files || files.length === 0) {
                  return { deleted: false, reason: 'file-not-found' };
            }

            const metadata = files[0].metadata || {};
            const metaShopId = metadata.shopId ? String(metadata.shopId) : null;
            const metaOwnerId = metadata.ownerId ? String(metadata.ownerId) : null;

            const isOwnedByShop = Boolean(metaShopId && shopId && metaShopId === String(shopId));
            const isPreRegistrationOwnerUpload = Boolean(
                  !metaShopId && metaOwnerId && ownerId && metaOwnerId === String(ownerId)
            );

            if (!isOwnedByShop && !isPreRegistrationOwnerUpload) {
                  return { deleted: false, reason: 'ownership-mismatch' };
            }

            const escapedPrefix = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const remainingRefs = await model.countDocuments({
                  [fieldName]: { $regex: new RegExp(`${escapedPrefix}${fileId}(?:[?#].*)?$`) },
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

const deleteProductImageIfOwned = (imageUrl, shopId) =>
      deleteOwnedGridFSImage({
            imageUrl,
            prefix: PRODUCT_IMAGE_URL_PREFIX,
            bucketName: PRODUCT_IMAGE_BUCKET_NAME,
            shopId,
            model: Product,
            fieldName: 'image',
      });

const deleteShopImageIfOwned = (imageUrl, shopId, ownerId = null) =>
      deleteOwnedGridFSImage({
            imageUrl,
            prefix: SHOP_IMAGE_URL_PREFIX,
            bucketName: SHOP_IMAGE_BUCKET_NAME,
            shopId,
            ownerId,
            model: Shop,
            fieldName: 'shopImage',
      });

module.exports = {
      PRODUCT_IMAGE_BUCKET_NAME,
      SHOP_IMAGE_BUCKET_NAME,
      PRODUCT_IMAGE_URL_PREFIX,
      SHOP_IMAGE_URL_PREFIX,
      ALLOWED_IMAGE_MIME_TYPES,
      MAX_IMAGE_SIZE_BYTES,
      getProductImagesBucket,
      getShopImagesBucket,
      extractGridFSFileId,
      extractShopImageFileId,
      deleteProductImageIfOwned,
      deleteShopImageIfOwned,
};
