
const User = require('../models/User');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

// Generate JWT
const generateToken = (user) => {
      return jwt.sign(
            {
                  id: user._id,
                  role: user.role,
            },
            process.env.JWT_SECRET,
            {
                  expiresIn: process.env.JWT_EXPIRES_IN || '7d',
            }
      );
};

// Owner registration
const registerOwner = async (req, res) => {
      try {
            const { name, email, password } = req.body;

            if (!name || !email || !password) {
                  return res.status(400).json({
                        success: false,
                        message: 'Name, email and password are required',
                  });
            }

            if (password.length < 6) {
                  return res.status(400).json({
                        success: false,
                        message: 'Password must contain at least 6 characters',
                  });
            }

            const normalizedEmail = email.toLowerCase().trim();

            const existingUser = await User.findOne({
                  email: normalizedEmail,
            });

            if (existingUser) {
                  return res.status(409).json({
                        success: false,
                        message: 'Email is already registered',
                  });
            }

            const hashedPassword = await bcrypt.hash(password, 12);

            const user = await User.create({
                  name,
                  email: normalizedEmail,
                  password: hashedPassword,
                  role: 'owner',
            });

            const token = generateToken(user);

            return res.status(201).json({
                  success: true,
                  message: 'Owner registered successfully',
                  token,
                  user: {
                        id: user._id,
                        name: user.name,
                        email: user.email,
                        role: user.role,
                  },
            });
      } catch (error) {
            console.error('Owner registration error:', error);

            return res.status(500).json({
                  success: false,
                  message: 'Registration failed',
            });
      }
};

// Login for admin and owner
const login = async (req, res) => {
      try {
            const { email, password } = req.body;

            if (!email || !password) {
                  return res.status(400).json({
                        success: false,
                        message: 'Email and password are required',
                  });
            }

            const user = await User.findOne({
                  email: email.toLowerCase().trim(),
            }).select('+password');

            if (!user) {
                  return res.status(401).json({
                        success: false,
                        message: 'Invalid email or password',
                  });
            }

            if (!user.isActive) {
                  return res.status(403).json({
                        success: false,
                        message: 'Your account is inactive',
                  });
            }

            const isPasswordValid = await bcrypt.compare(
                  password,
                  user.password
            );

            if (!isPasswordValid) {
                  return res.status(401).json({
                        success: false,
                        message: 'Invalid email or password',
                  });
            }

            const token = generateToken(user);

            return res.status(200).json({
                  success: true,
                  message: 'Login successful',
                  token,
                  user: {
                        id: user._id,
                        name: user.name,
                        email: user.email,
                        role: user.role,
                  },
            });
      } catch (error) {
            console.error('Login error:', error);

            return res.status(500).json({
                  success: false,
                  message: 'Login failed',
            });
      }
};

module.exports = {
      registerOwner,
      login,
};
