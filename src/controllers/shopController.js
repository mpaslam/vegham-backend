const Shop = require('../models/Shop');
const {
      extractShopImageFileId,
      deleteShopImageIfOwned,
} = require('../config/gridfs');
const {
      getDefaultBusinessHours,
      validateAndMergeBusinessHours,
} = require('../utils/businessHours');

const REQUIRED_STRING_FIELDS = [
      'shopName',
      'ownerName',
      'phone',
      'category',
      'address',
      'deliveryZone',
];

const validateShopImageField = (shopImage) => {
      if (shopImage === undefined || shopImage === null || shopImage === '') {
            return { value: '' };
      }

      if (typeof shopImage !== 'string') {
            return { error: 'shopImage must be a valid shop image URL' };
      }

      const trimmed = shopImage.trim();
      if (!trimmed) {
            return { value: '' };
      }

      if (!extractShopImageFileId(trimmed)) {
            return {
                  error: 'shopImage must be a valid uploaded shop image URL (/api/shops/images/:fileId)',
            };
      }

      return { value: trimmed };
};

const validateLocationField = (location) => {
      if (location === undefined || location === null) {
            return { value: undefined };
      }

      if (typeof location !== 'object' || Array.isArray(location)) {
            return { error: 'location must be an object with latitude and longitude' };
      }

      const lat = Number(location.latitude);
      const lng = Number(location.longitude);

      if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
            return { error: 'location latitude and longitude must be valid numbers' };
      }

      return {
            value: {
                  latitude: lat,
                  longitude: lng,
            },
      };
};

// Register a shop
const registerShop = async (req, res) => {
      try {
            const {
                  shopName,
                  ownerName,
                  phone,
                  email,
                  category,
                  address,
                  deliveryZone,
                  shopImage,
                  location,
                  businessHours,
            } = req.body;

            // Validate required fields
            if (
                  !shopName ||
                  !ownerName ||
                  !phone ||
                  !category ||
                  !address ||
                  !deliveryZone
            ) {
                  return res.status(400).json({
                        success: false,
                        message: 'Please provide all required shop details',
                  });
            }

            const imageResult = validateShopImageField(shopImage);
            if (imageResult.error) {
                  return res.status(400).json({
                        success: false,
                        message: imageResult.error,
                  });
            }

            const locationResult = validateLocationField(location);
            if (locationResult.error) {
                  return res.status(400).json({
                        success: false,
                        message: locationResult.error,
                  });
            }

            let resolvedBusinessHours = getDefaultBusinessHours();
            if (businessHours !== undefined) {
                  const hoursResult = validateAndMergeBusinessHours(businessHours, null);
                  if (hoursResult.error) {
                        return res.status(400).json({
                              success: false,
                              message: hoursResult.error,
                        });
                  }
                  resolvedBusinessHours = hoursResult.businessHours;
            }

            // Check whether this owner already has a shop
            const existingShop = await Shop.findOne({
                  owner: req.user._id,
            });

            if (existingShop) {
                  return res.status(409).json({
                        success: false,
                        message: 'You have already registered a shop',
                  });
            }

            const shop = await Shop.create({
                  owner: req.user._id,
                  shopName: String(shopName).trim(),
                  ownerName: String(ownerName).trim(),
                  phone: String(phone).trim(),
                  email: typeof email === 'string' ? email.trim().toLowerCase() : undefined,
                  category: String(category).trim(),
                  address: String(address).trim(),
                  deliveryZone: String(deliveryZone).trim(),
                  shopImage: imageResult.value,
                  location: locationResult.value,
                  businessHours: resolvedBusinessHours,
                  status: 'pending',
                  isActive: true,
            });

            return res.status(201).json({
                  success: true,
                  message: 'Shop registered successfully. Waiting for admin approval.',
                  shop,
            });
      } catch (error) {
            console.error('Shop registration error:', error);

            // Handle duplicate owner index
            if (error.code === 11000) {
                  return res.status(409).json({
                        success: false,
                        message: 'A shop is already registered for this owner',
                  });
            }

            return res.status(500).json({
                  success: false,
                  message: 'Failed to register shop',
            });
      }
};

// Get logged-in owner's shop
const getMyShop = async (req, res) => {
      try {
            const shop = await Shop.findOne({
                  owner: req.user._id,
            });

            if (!shop) {
                  return res.status(404).json({
                        success: false,
                        message: 'No shop found for this account',
                  });
            }

            return res.status(200).json({
                  success: true,
                  shop,
            });
      } catch (error) {
            console.error('Get shop error:', error);

            return res.status(500).json({
                  success: false,
                  message: 'Failed to fetch shop details',
            });
      }
};

// Update logged-in owner's shop details and business hours
const updateMyShop = async (req, res) => {
      try {
            const existingShop = await Shop.findOne({
                  owner: req.user._id,
            });

            if (!existingShop) {
                  return res.status(404).json({
                        success: false,
                        message: 'No shop found for this account',
                  });
            }

            const updates = {};

            for (const field of REQUIRED_STRING_FIELDS) {
                  if (req.body[field] !== undefined) {
                        if (typeof req.body[field] !== 'string' || !req.body[field].trim()) {
                              return res.status(400).json({
                                    success: false,
                                    message: `${field} must be a non-empty string`,
                              });
                        }
                        updates[field] = req.body[field].trim();
                  }
            }

            if (req.body.email !== undefined) {
                  if (req.body.email === null || req.body.email === '') {
                        updates.email = '';
                  } else if (typeof req.body.email !== 'string') {
                        return res.status(400).json({
                              success: false,
                              message: 'email must be a valid string',
                        });
                  } else {
                        updates.email = req.body.email.trim().toLowerCase();
                  }
            }

            if (req.body.shopImage !== undefined) {
                  const imageResult = validateShopImageField(req.body.shopImage);
                  if (imageResult.error) {
                        return res.status(400).json({
                              success: false,
                              message: imageResult.error,
                        });
                  }
                  updates.shopImage = imageResult.value;
            }

            if (req.body.location !== undefined) {
                  const locationResult = validateLocationField(req.body.location);
                  if (locationResult.error) {
                        return res.status(400).json({
                              success: false,
                              message: locationResult.error,
                        });
                  }
                  if (locationResult.value !== undefined) {
                        updates.location = locationResult.value;
                  }
            }

            if (req.body.businessHours !== undefined) {
                  const hoursResult = validateAndMergeBusinessHours(
                        req.body.businessHours,
                        existingShop.businessHours
                  );
                  if (hoursResult.error) {
                        return res.status(400).json({
                              success: false,
                              message: hoursResult.error,
                        });
                  }
                  updates.businessHours = hoursResult.businessHours;
            }

            if (Object.keys(updates).length === 0) {
                  return res.status(400).json({
                        success: false,
                        message: 'No valid fields provided for update',
                  });
            }

            const updatedShop = await Shop.findOneAndUpdate(
                  {
                        _id: existingShop._id,
                        owner: req.user._id,
                  },
                  { $set: updates },
                  {
                        new: true,
                        runValidators: true,
                  }
            );

            if (!updatedShop) {
                  return res.status(404).json({
                        success: false,
                        message: 'No shop found for this account',
                  });
            }

            if (
                  updates.shopImage !== undefined &&
                  existingShop.shopImage &&
                  existingShop.shopImage !== updatedShop.shopImage
            ) {
                  await deleteShopImageIfOwned(
                        existingShop.shopImage,
                        existingShop._id,
                        req.user._id
                  );
            }

            return res.status(200).json({
                  success: true,
                  message: 'Shop details updated successfully',
                  data: updatedShop,
                  shop: updatedShop,
            });
      } catch (error) {
            console.error('Update shop error:', error);

            return res.status(500).json({
                  success: false,
                  message: 'Failed to update shop details',
            });
      }
};

module.exports = {
      registerShop,
      getMyShop,
      updateMyShop,
};
