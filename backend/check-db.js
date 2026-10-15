const { pool } = require('./src/config/db');

async function inspectDb() {
  try {
    const tables = await pool.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
      ORDER BY table_name;
    `);
    console.log('--- TABLES ---');
    console.log(tables.rows.map(t => t.table_name));

    for (const row of tables.rows) {
      const cols = await pool.query(`
        SELECT column_name, data_type, is_nullable, column_default
        FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = $1
        ORDER BY ordinal_position;
      `, [row.table_name]);
      console.log(`\nTable: ${row.table_name}`);
      console.table(cols.rows);
    }
  } catch (err) {
    console.error('Error inspecting DB:', err);
  } finally {
    await pool.end();
  }
}

inspectDb();
