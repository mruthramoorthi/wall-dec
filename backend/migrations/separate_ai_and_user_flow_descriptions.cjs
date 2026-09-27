const mysql = require('mysql2/promise');

async function migrateFlowDescriptions() {
  const conn = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'software_ai_brain'
  });

  try {
    console.log('Connected to software_ai_brain');

    // 1. Check if ai_description column exists
    const [cols] = await conn.query("SHOW COLUMNS FROM flows LIKE 'ai_description'");
    if (cols.length === 0) {
      console.log('Adding ai_description column to flows...');
      await conn.query('ALTER TABLE flows ADD COLUMN ai_description TEXT AFTER description');
    }

    // 2. Check if user_description column exists
    const [uCols] = await conn.query("SHOW COLUMNS FROM flows LIKE 'user_description'");
    if (uCols.length === 0) {
      console.log('Adding user_description column to flows...');
      await conn.query('ALTER TABLE flows ADD COLUMN user_description TEXT AFTER ai_description');
    }

    // 3. Copy technical description to ai_description if ai_description is null or empty
    await conn.query(`
      UPDATE flows 
      SET ai_description = description 
      WHERE ai_description IS NULL OR ai_description = ''
    `);

    // 4. Reset user_description to NULL (empty) as requested by user
    await conn.query(`
      UPDATE flows 
      SET user_description = NULL, approval_status = 'PENDING_APPROVAL', approved_by = NULL, approved_at = NULL
    `);

    console.log('Migration completed successfully:');
    const [rows] = await conn.query('SELECT flow_id, flow_name, ai_description, user_description, approval_status FROM flows LIMIT 5');
    console.table(rows);

  } catch (err) {
    console.error('Migration error:', err);
  } finally {
    await conn.end();
  }
}

migrateFlowDescriptions();
