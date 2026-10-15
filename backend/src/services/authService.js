const jwt = require('jsonwebtoken');
const path = require('path');
const { query } = require('../config/db');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const JWT_SECRET = process.env.JWT_SECRET || 'gogreen_super_secret_jwt_key_2026';

/**
 * Generate a demo JWT token for customer or admin
 * @param {'customer' | 'admin'} targetRole
 */
async function generateDemoToken(targetRole = 'customer') {
  const isTargetAdmin = targetRole.toLowerCase() === 'admin';

  let userRes;
  if (isTargetAdmin) {
    userRes = await query(
      "SELECT id, name, email, phone, address, role FROM users WHERE role = 'admin' ORDER BY id ASC LIMIT 1;"
    );
  } else {
    userRes = await query(
      "SELECT id, name, email, phone, address, role FROM users WHERE role = 'customer' OR role IS NULL ORDER BY id ASC LIMIT 1;"
    );
  }

  let user;
  if (userRes.rows.length > 0) {
    user = userRes.rows[0];
  } else {
    user = isTargetAdmin
      ? {
          id: 999,
          name: 'Demo Administrator',
          email: 'admin@gogreen.com',
          phone: '+91 99999 88888',
          address: 'GoGreen HQ, Eco Tower, India',
          role: 'admin',
        }
      : {
          id: 1,
          name: 'Demo Customer',
          email: 'customer@email.com',
          phone: '+91 98765 43210',
          address: '123 Green Way, Eco City, India',
          role: 'customer',
        };
  }

  const token = jwt.sign(
    {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role || (isTargetAdmin ? 'admin' : 'customer'),
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  );

  return { token, user };
}

/**
 * Fetch user profile from database
 */
async function getUserProfile(userId) {
  const userRes = await query(
    'SELECT id, name, email, phone, address, role, created_at FROM users WHERE id = $1;',
    [userId]
  );
  return userRes.rows[0] || null;
}

module.exports = {
  generateDemoToken,
  getUserProfile,
};
