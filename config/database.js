
const { Pool } = require('pg');

const connectionString = process.env.DATABASE_URL || null;

const pool = new Pool({
  connectionString: connectionString,
  user: connectionString ? undefined : (process.env.DB_USER || 'postgres'),
  host: connectionString ? undefined : (process.env.DB_HOST || 'localhost'),
  database: connectionString ? undefined : (process.env.DB_NAME || 'catastro_slv'),
  password: connectionString ? undefined : (process.env.DB_PASSWORD || '12345'),
  port: connectionString ? undefined : (process.env.DB_PORT ? Number(process.env.DB_PORT) : 5432),
  ssl: process.env.NODE_ENV === 'production'
    ? { rejectUnauthorized: false }
    : false,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000
});

module.exports = {
  query: (text, params) => pool.query(text, params),
  pool
};



//const {Pool} = requiere('pg') 
//const pool = new Pool({ 
    //user: process.env.DB_USER || 'postgres', 
   // host: process.env.DB_HOST || 'localhost',
    //database: process.env.DB_NAME || 'catastro_slv', 
    //password: process.env.DB_PASSWORD || '12345' ,
    //port: process.env.DB_PORT || 5432, 
//});

//module.export = {
    //query:(text,params) =>pool.query(text,params), 
//};

