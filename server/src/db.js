import 'dotenv/config'
import pg from 'pg'

const connectionString = process.env.DATABASE_URL

if (!connectionString) {
  throw new Error('DATABASE_URL is required. Add it to server/.env.')
}

export const pool = new pg.Pool({ connectionString })
