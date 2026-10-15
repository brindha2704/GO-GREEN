
const path = require('path');
const readline = require('readline');
const bcrypt = require('bcryptjs');
const { query, pool } = require('../src/config/db');

require('dotenv').config({
  path: path.resolve(__dirname, '../.env'),
});

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function ask(question) {
  return new Promise((resolve) => rl.question(question, resolve));
}

async function main() {
  try {
    const email = (await ask('Admin email: ')).trim().toLowerCase();
    const password = await ask('New admin password (input visible): ');

    if (password.length < 12) {
      throw new Error('Use a password with at least 12 characters.');
    }

    const hash = await bcrypt.hash(password, 12);

    const result = await query(
      `UPDATE public.users
       SET password_hash = $1, role = 'admin'
       WHERE LOWER(email) = $2
       RETURNING id, name, email, role`,
      [hash, email]
    );

    if (result.rows.length === 0) {
      throw new Error('No account found for that email.');
    }

    console.log('Admin password updated:', result.rows[0]);
  } finally {
    rl.close();
    if (pool && typeof pool.end === 'function') {
      await pool.end();
    }
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});
