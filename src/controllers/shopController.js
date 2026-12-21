
const Shop = require('../models/Shop');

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
                  shopName,
                  ownerName,
                  phone,
                  email,
                  category,
                  address,
                  deliveryZone,
                  shopImage,
                  location,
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

module.exports = {
      registerShop,
      getMyShop,
};
