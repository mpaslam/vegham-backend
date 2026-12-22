const crypto = require('crypto');
const { Readable } = require('stream');
const mongoose = require('mongoose');
const Shop = require('../models/Shop');
const {
      ALLOWED_IMAGE_MIME_TYPES,
      PRODUCT_IMAGE_URL_PREFIX,
      SHOP_IMAGE_URL_PREFIX,
      getProductImagesBucket,
      getShopImagesBucket,
} = require('../config/gridfs');

const MIME_TO_EXT = {
      'image/jpeg': '.jpg',
      'image/png': '.png',
      'image/webp': '.webp',
};

const streamUploadToGridFS = async ({ bucket, file, filename, metadata }) => {
      const uploadStream = bucket.openUploadStream(filename, {
            contentType: file.mimetype,
            metadata,
      });

      await new Promise((resolve, reject) => {
            const readable = Readable.from(file.buffer);
            readable.on('error', reject);
            uploadStream.on('error', reject);
            uploadStream.on('finish', resolve);
            readable.pipe(uploadStream);
      });

      return uploadStream.id.toString();
};

const streamDownloadFromGridFS = async ({ bucket, fileId, res }) => {
      if (!mongoose.Types.ObjectId.isValid(fileId)) {
            return res.status(404).json({
                  success: false,
                  message: 'Image not found',
            });
      }

      const objectId = new mongoose.Types.ObjectId(fileId);
      const files = await bucket.find({ _id: objectId }).limit(1).toArray();

      if (!files || files.length === 0) {
            return res.status(404).json({
                  success: false,
                  message: 'Image not found',
            });
      }

      const file = files[0];
      const mimeType = file.contentType || (file.metadata && file.metadata.mimeType);

      if (!mimeType || !ALLOWED_IMAGE_MIME_TYPES.includes(mimeType)) {
            return res.status(400).json({
                  success: false,
                  message: 'Unsupported image content type',
            });
      }

      res.set('Content-Type', mimeType);
      res.set('Cache-Control', 'public, max-age=31536000, immutable');

      const downloadStream = bucket.openDownloadStream(objectId);

      downloadStream.on('error', (streamError) => {
            console.error('GridFS download stream error:', streamError);

            if (!res.headersSent) {
                  return res.status(500).json({
                        success: false,
                        message: 'Failed to retrieve image',
                  });
            }

            res.end();
      });

      return downloadStream.pipe(res);
};

// Verify the owner has an approved and active shop before buffering product image uploads
const verifyApprovedActiveShop = async (req, res, next) => {
      try {
            const shop = await Shop.findOne({ owner: req.user._id });

            if (!shop) {
                  return res.status(404).json({
                        success: false,
                        message: 'Shop not found',
                  });
            }

            if (shop.status !== 'approved' || !shop.isActive) {
                  return res.status(403).json({
                        success: false,
                        message: 'Your shop must be approved and active to upload product images',
                  });
            }

            req.shop = shop;
            return next();
      } catch (error) {
            console.error('Shop verification error for image upload:', error);

            return res.status(500).json({
                  success: false,
                  message: 'Failed to verify shop status',
            });
      }
};

// Upload product image to MongoDB GridFS
const uploadProductImage = async (req, res) => {
      try {
            if (!req.file) {
                  return res.status(400).json({
                        success: false,
                        message: 'Image file is required',
                  });
            }

            const shop = req.shop || (await Shop.findOne({ owner: req.user._id }));

            if (!shop) {
                  return res.status(404).json({
                        success: false,
                        message: 'Shop not found',
                  });
            }

            if (shop.status !== 'approved' || !shop.isActive) {
                  return res.status(403).json({
                        success: false,
                        message: 'Your shop must be approved and active to upload product images',
                  });
            }

            const ext = MIME_TO_EXT[req.file.mimetype] || '';
            const filename = `${shop._id}-${Date.now()}-${crypto.randomUUID()}${ext}`;

            const fileId = await streamUploadToGridFS({
                  bucket: getProductImagesBucket(),
                  file: req.file,
                  filename,
                  metadata: {
                        originalFilename: req.file.originalname,
                        mimeType: req.file.mimetype,
                        category: 'product-image',
                        ownerId: req.user._id.toString(),
                        shopId: shop._id.toString(),
                        uploadDate: new Date(),
                  },
            });

            return res.status(201).json({
                  success: true,
                  message: 'Image uploaded successfully',
                  imageUrl: `${PRODUCT_IMAGE_URL_PREFIX}${fileId}`,
            });
      } catch (error) {
            console.error('Upload product image error:', error);

            return res.status(500).json({
                  success: false,
                  message: 'Failed to upload image',
            });
      }
};

// Stream product image from MongoDB GridFS
const getProductImage = async (req, res) => {
      try {
            return await streamDownloadFromGridFS({
                  bucket: getProductImagesBucket(),
                  fileId: req.params.fileId,
                  res,
            });
      } catch (error) {
            console.error('Get product image error:', error);

            return res.status(500).json({
                  success: false,
                  message: 'Failed to retrieve image',
            });
      }
};

// Upload shop image to MongoDB GridFS (allowed before or after shop registration)
const uploadShopImage = async (req, res) => {
      try {
            if (!req.file) {
                  return res.status(400).json({
                        success: false,
                        message: 'Image file is required',
                  });
            }

            const shop = await Shop.findOne({ owner: req.user._id }).select('_id');
            const ext = MIME_TO_EXT[req.file.mimetype] || '';
            const ownerOrShopPrefix = shop ? shop._id.toString() : req.user._id.toString();
            const filename = `${ownerOrShopPrefix}-${Date.now()}-${crypto.randomUUID()}${ext}`;

            const fileId = await streamUploadToGridFS({
                  bucket: getShopImagesBucket(),
                  file: req.file,
                  filename,
                  metadata: {
                        originalFilename: req.file.originalname,
                        mimeType: req.file.mimetype,
                        category: 'shop-image',
                        ownerId: req.user._id.toString(),
                        shopId: shop ? shop._id.toString() : null,
                        uploadDate: new Date(),
                  },
            });

            return res.status(201).json({
                  success: true,
                  message: 'Shop image uploaded successfully',
                  imageUrl: `${SHOP_IMAGE_URL_PREFIX}${fileId}`,
            });
      } catch (error) {
            console.error('Upload shop image error:', error);

            return res.status(500).json({
                  success: false,
                  message: 'Failed to upload shop image',
            });
      }
};

// Stream shop image from MongoDB GridFS
const getShopImage = async (req, res) => {
      try {
            return await streamDownloadFromGridFS({
                  bucket: getShopImagesBucket(),
                  fileId: req.params.fileId,
                  res,
            });
      } catch (error) {
            console.error('Get shop image error:', error);

            return res.status(500).json({
                  success: false,
                  message: 'Failed to retrieve shop image',
            });
      }
};

module.exports = {
      verifyApprovedActiveShop,
      uploadProductImage,
      getProductImage,
      uploadShopImage,
      getShopImage,
};
