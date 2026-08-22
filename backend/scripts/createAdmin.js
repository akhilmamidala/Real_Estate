import dotenv from 'dotenv';
import { Admin } from '../models/userModel.js';

// Load environment variables
dotenv.config({ path: './.env.local' });
dotenv.config({ path: './.env' });

const createAdminUser = async () => {
  try {
    // Check if admin user already exists
    const existingAdmin = await Admin.findOne({ email: process.env.ADMIN_EMAIL });
    if (existingAdmin) {
      console.log('Admin user already exists');
      return;
    }

    // Validate environment variables
    if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
      throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must be set in environment variables');
    }

    // Create new admin user (password is hashed inside the Admin repo wrapper)
    await Admin.create({
      email: process.env.ADMIN_EMAIL,
      password: process.env.ADMIN_PASSWORD
    });

    console.log('Admin user created successfully');
    console.log('Email:', process.env.ADMIN_EMAIL);
    console.log('Password has been hashed and stored securely');

  } catch (error) {
    console.error('Error creating admin user:', error.message);
  }
};

// Run the migration
createAdminUser();
