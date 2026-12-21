
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const User = require('../models/User');

const createAdmin = async () => {
      try {
            await mongoose.connect(process.env.MONGODB_URI);

            const email = process.env.ADMIN_EMAIL;
            const password = process.env.ADMIN_PASSWORD;

            if (!email || !password) {
                  throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD are required');
            }

            const existingAdmin = await User.findOne({ email });

            if (existingAdmin) {
                  console.log('An account with this email already exists.');
                  return;
            }

            const hashedPassword = await bcrypt.hash(password, 12);

            await User.create({
                  name: 'VEGHAM Admin',
                  email,
                  password: hashedPassword,
                  role: 'admin',
                  isActive: true,
            });

            console.log('Admin account created successfully.');
      } catch (error) {
            console.error('Admin creation failed:', error.message);
      } finally {
            await mongoose.disconnect();
      }
};

createAdmin();
