
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Verify authentication token
const protect = async (req, res, next) => {
      try {
            const authHeader = req.headers.authorization;

            if (!authHeader || !authHeader.startsWith('Bearer ')) {
                  return res.status(401).json({
                        success: false,
                        message: 'Authentication token is required',
                  });
            }

            const token = authHeader.split(' ')[1];

            const decoded = jwt.verify(token, process.env.JWT_SECRET);

            const user = await User.findById(decoded.id);

            if (!user || !user.isActive || user.role !== decoded.role) {
                  return res.status(401).json({
                        success: false,
                        message: 'Invalid or inactive user',
                  });
            }

            req.user = user;

            next();
      } catch (error) {
            return res.status(401).json({
                  success: false,
                  message: 'Invalid or expired token',
            });
      }
};

// Restrict access by role
const authorize = (...roles) => {
      return (req, res, next) => {
            if (!req.user || !roles.includes(req.user.role)) {
                  return res.status(403).json({
                        success: false,
                        message: 'You do not have permission to access this resource',
                  });
            }

            next();
      };
};

module.exports = {
      protect,
      authorize,
};
