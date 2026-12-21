
const Product = require('../models/Product');
const Shop = require('../models/Shop');
const { deleteProductImageIfOwned } = require('../config/gridfs');

const isBase64ImageData = (value) =>
      typeof value === 'string' && value.trim().toLowerCase().startsWith('data:image/');

// Helper: Find the owner's approved and active shop
const getActiveOwnerShop = async (ownerId) => {
      return Shop.findOne({
            owner: ownerId,
            status: 'approved',
            isActive: true,
      });
};

// Add product
const createProduct = async (req, res) => {
      try {
            const {
                  name,
                  image,
                  category,
                  sellingPrice,
                  offerPrice,
                  unit,
                  quantity,
                  description,
                  isAvailable,
            } = req.body;

            if (!name || !category || sellingPrice === undefined || !unit) {
                  return res.status(400).json({
                        success: false,
                        message: 'Name, category, selling price and unit are required',
                  });
            }

            if (isBase64ImageData(image)) {
                  return res.status(400).json({
                        success: false,
                        message: 'Base64 image data is not supported. Upload the image first and pass imageUrl',
                  });
            }

            const price = Number(sellingPrice);
            const offer = offerPrice === undefined || offerPrice === null || offerPrice === ''
                  ? null
                  : Number(offerPrice);

            if (!Number.isFinite(price) || price < 0) {
                  return res.status(400).json({
                        success: false,
                        message: 'Selling price must be a valid non-negative number',
                  });
            }

            if (offer !== null && (!Number.isFinite(offer) || offer < 0 || offer > price)) {
                  return res.status(400).json({
                        success: false,
                        message: 'Offer price must be between zero and selling price',
                  });
            }

            const shop = await getActiveOwnerShop(req.user._id);

            if (!shop) {
                  return res.status(403).json({
                        success: false,
                        message: 'Your shop must be approved and active to manage products',
                  });
            }

            const product = await Product.create({
                  shop: shop._id,
                  name: name.trim(),
                  image: image || '',
                  category: category.trim(),
                  sellingPrice: price,
                  offerPrice: offer,
                  unit: unit.trim(),
                  quantity: Number(quantity) || 0,
                  description: description || '',
                  isAvailable: isAvailable !== undefined ? isAvailable : true,
            });

            return res.status(201).json({
                  success: true,
                  message: 'Product created successfully',
                  product,
            });
      } catch (error) {
            console.error('Create product error:', error);

            return res.status(500).json({
                  success: false,
                  message: 'Failed to create product',
            });
      }
};

// Get owner's products
const getMyProducts = async (req, res) => {
      try {
            const shop = await Shop.findOne({
                  owner: req.user._id,
            });

            if (!shop) {
                  return res.status(404).json({
                        success: false,
                        message: 'Shop not found',
                  });
            }

            const products = await Product.find({
                  shop: shop._id,
            }).sort({ createdAt: -1 });

            return res.status(200).json({
                  success: true,
                  count: products.length,
                  products,
            });
      } catch (error) {
            console.error('Get products error:', error);

            return res.status(500).json({
                  success: false,
                  message: 'Failed to fetch products',
            });
      }
};

// Update owner's product
const updateProduct = async (req, res) => {
      try {
            const shop = await Shop.findOne({
                  owner: req.user._id,
                  status: 'approved',
                  isActive: true,
            });

            if (!shop) {
                  return res.status(403).json({
                        success: false,
                        message: 'Your shop must be approved and active',
                  });
            }

            const allowedFields = [
                  'name',
                  'image',
                  'category',
                  'sellingPrice',
                  'offerPrice',
                  'unit',
                  'quantity',
                  'description',
                  'isAvailable',
            ];

            const updates = {};

            for (const field of allowedFields) {
                  if (req.body[field] !== undefined) {
                        updates[field] = req.body[field];
                  }
            }

            if (Object.keys(updates).length === 0) {
                  return res.status(400).json({
                        success: false,
                        message: 'No valid fields provided for update',
                  });
            }

            if (updates.name !== undefined) {
                  if (typeof updates.name !== 'string' || !updates.name.trim()) {
                        return res.status(400).json({
                              success: false,
                              message: 'Product name is invalid',
                        });
                  }
                  updates.name = updates.name.trim();
            }

            if (updates.sellingPrice !== undefined) {
                  updates.sellingPrice = Number(updates.sellingPrice);
                  if (!Number.isFinite(updates.sellingPrice) || updates.sellingPrice < 0) {
                        return res.status(400).json({
                              success: false,
                              message: 'Selling price is invalid',
                        });
                  }
            }

            if (updates.offerPrice !== undefined && updates.offerPrice !== null && updates.offerPrice !== '') {
                  updates.offerPrice = Number(updates.offerPrice);
                  const comparisonPrice = updates.sellingPrice ??
                        (await Product.findOne({ _id: req.params.id, shop: shop._id }))?.sellingPrice;

                  if (
                        !Number.isFinite(updates.offerPrice) ||
                        updates.offerPrice < 0 ||
                        comparisonPrice === undefined ||
                        updates.offerPrice > comparisonPrice
                  ) {
                        return res.status(400).json({
                              success: false,
                              message: 'Offer price is invalid',
                        });
                  }
            }

            if (updates.quantity !== undefined) {
                  updates.quantity = Number(updates.quantity);
                  if (!Number.isFinite(updates.quantity) || updates.quantity < 0) {
                        return res.status(400).json({
                              success: false,
                              message: 'Quantity is invalid',
                        });
                  }
            }

            if (updates.isAvailable !== undefined && typeof updates.isAvailable !== 'boolean') {
                  return res.status(400).json({
                        success: false,
                        message: 'isAvailable must be true or false',
                  });
            }

            if (updates.image !== undefined && isBase64ImageData(updates.image)) {
                  return res.status(400).json({
                        success: false,
                        message: 'Base64 image data is not supported. Upload the image first and pass imageUrl',
                  });
            }

            const existingProduct = await Product.findOne({
                  _id: req.params.id,
                  shop: shop._id,
            });

            if (!existingProduct) {
                  return res.status(404).json({
                        success: false,
                        message: 'Product not found',
                  });
            }

            const product = await Product.findOneAndUpdate(
                  {
                        _id: req.params.id,
                        shop: shop._id,
                  },
                  updates,
                  {
                        new: true,
                        runValidators: true,
                  }
            );

            if (!product) {
                  return res.status(404).json({
                        success: false,
                        message: 'Product not found',
                  });
            }

            if (
                  updates.image !== undefined &&
                  existingProduct.image &&
                  existingProduct.image !== product.image
            ) {
                  await deleteProductImageIfOwned(existingProduct.image, shop._id);
            }

            return res.status(200).json({
                  success: true,
                  message: 'Product updated successfully',
                  product,
            });
      } catch (error) {
            console.error('Update product error:', error);

            return res.status(500).json({
                  success: false,
                  message: 'Failed to update product',
            });
      }
};

// Delete owner's product
const deleteProduct = async (req, res) => {
      try {
            const shop = await Shop.findOne({
                  owner: req.user._id,
                  status: 'approved',
                  isActive: true,
            });

            if (!shop) {
                  return res.status(403).json({
                        success: false,
                        message: 'Your shop must be approved and active',
                  });
            }

            const product = await Product.findOneAndDelete({
                  _id: req.params.id,
                  shop: shop._id,
            });

            if (!product) {
                  return res.status(404).json({
                        success: false,
                        message: 'Product not found',
                  });
            }

            if (product.image) {
                  await deleteProductImageIfOwned(product.image, shop._id);
            }

            return res.status(200).json({
                  success: true,
                  message: 'Product deleted successfully',
            });
      } catch (error) {
            console.error('Delete product error:', error);

            return res.status(500).json({
                  success: false,
                  message: 'Failed to delete product',
            });
      }
};

module.exports = {
      createProduct,
      getMyProducts,
      updateProduct,
      deleteProduct,
};
