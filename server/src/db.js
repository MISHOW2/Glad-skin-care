import 'dotenv/config'
import { attachDatabasePool } from '@vercel/functions'
import pg from 'pg'

const connectionString = process.env.DATABASE_URL

if (!connectionString) {
  throw new Error('DATABASE_URL is required. Add it to server/.env.')
}

// Hosted Postgres (Render, Supabase, RDS...) normally requires TLS: set DATABASE_SSL=true.
// Only set DATABASE_SSL_REJECT_UNAUTHORIZED=false if your provider's certificate
// cannot be verified by Node.
const ssl = process.env.DATABASE_SSL === 'true'
  ? { rejectUnauthorized: process.env.DATABASE_SSL_REJECT_UNAUTHORIZED !== 'false' }
  : undefined

export const pool = new pg.Pool({
  connectionString,
  ssl,
  max: Number(process.env.DATABASE_POOL_MAX || 10),
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
  statement_timeout: 15_000
})

attachDatabasePool(pool)

pool.on('error', (error) => {
  console.error('Unexpected idle database client error:', error)
})
