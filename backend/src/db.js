const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const SCHEMA = process.env.DB_SCHEMA || 'round2';
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  options: `-c search_path=${SCHEMA}`,
  ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
});

async function init() {
  for (let i = 0; i < 20; i++) {           // wait for Postgres in Docker
    try { await pool.query('SELECT 1'); break; }
    catch (e) { if (i === 19) throw e; await new Promise((r) => setTimeout(r, 1500)); }
  }
  await pool.query(`CREATE SCHEMA IF NOT EXISTS ${SCHEMA}`);
  await pool.query(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));
  await require('./seed')(pool, bcrypt);
}

module.exports = { pool, init };
