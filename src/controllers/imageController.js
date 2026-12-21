const crypto = require('crypto');
const { Readable } = require('stream');
const mongoose = require('mongoose');
const Shop = require('../models/Shop');
const {
      ALLOWED_IMAGE_MIME_TYPES,
      getProductImagesBucket,
} = require('../config/gridfs');

const MIME_TO_EXT = {
      'image/jpeg': '.jpg',
      'image/png': '.png',
      'image/webp': '.webp',
};

// Verify the owner has an approved and active shop before buffering uploads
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

            const bucket = getProductImagesBucket();
            const ext = MIME_TO_EXT[req.file.mimetype] || '';
            const filename = `${shop._id}-${Date.now()}-${crypto.randomUUID()}${ext}`;

            const uploadStream = bucket.openUploadStream(filename, {
                  contentType: req.file.mimetype,
                  metadata: {
                        originalFilename: req.file.originalname,
                        mimeType: req.file.mimetype,
                        category: 'product-image',
                        ownerId: req.user._id.toString(),
                        shopId: shop._id.toString(),
                        uploadDate: new Date(),
                  },
            });

            await new Promise((resolve, reject) => {
                  const readable = Readable.from(req.file.buffer);
                  readable.on('error', reject);
                  uploadStream.on('error', reject);
                  uploadStream.on('finish', resolve);
                  readable.pipe(uploadStream);
            });

            const fileId = uploadStream.id.toString();

            return res.status(201).json({
                  success: true,
                  message: 'Image uploaded successfully',
                  imageUrl: `/api/products/images/${fileId}`,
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
            const { fileId } = req.params;

            if (!mongoose.Types.ObjectId.isValid(fileId)) {
                  return res.status(404).json({
                        success: false,
                        message: 'Image not found',
                  });
            }

            const bucket = getProductImagesBucket();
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
      } catch (error) {
            console.error('Get product image error:', error);

            return res.status(500).json({
                  success: false,
                  message: 'Failed to retrieve image',
            });
      }
};

module.exports = {
      verifyApprovedActiveShop,
      uploadProductImage,
      getProductImage,
};
