const multer = require('multer');
const {
      ALLOWED_IMAGE_MIME_TYPES,
      MAX_IMAGE_SIZE_BYTES,
} = require('../config/gridfs');

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
      if (ALLOWED_IMAGE_MIME_TYPES.includes(file.mimetype)) {
            return cb(null, true);
      }

      const error = new Error('Only JPEG, PNG, and WEBP images are allowed');
      error.code = 'INVALID_IMAGE_TYPE';
      return cb(error, false);
};

const upload = multer({
      storage,
      limits: {
            fileSize: MAX_IMAGE_SIZE_BYTES,
      },
      fileFilter,
});

const uploadProductImageMiddleware = (req, res, next) => {
      upload.single('image')(req, res, (err) => {
            if (!err) {
                  return next();
            }

            if (err.code === 'LIMIT_FILE_SIZE') {
                  return res.status(400).json({
                        success: false,
                        message: 'Image size must not exceed 5 MB',
                  });
            }

            if (err.code === 'INVALID_IMAGE_TYPE') {
                  return res.status(400).json({
                        success: false,
                        message: 'Only JPEG, PNG, and WEBP images are allowed',
                  });
            }

            if (err.code === 'LIMIT_UNEXPECTED_FILE') {
                  return res.status(400).json({
                        success: false,
                        message: 'Image field name must be "image"',
                  });
            }

            return res.status(400).json({
                  success: false,
                  message: err.message || 'Invalid image upload',
            });
      });
};

module.exports = {
      uploadProductImageMiddleware,
};
