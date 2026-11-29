import 'dotenv/config'
import bcrypt from 'bcryptjs'
import { createInterface } from 'node:readline/promises'
import { stdin, stdout } from 'node:process'
import { pool } from '../src/db.js'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const BCRYPT_ROUNDS = 12

async function promptForIdentity() {
  const prompt = createInterface({ input: stdin, output: stdout })
  try {
    const email = (await prompt.question('Admin email: ')).trim().toLowerCase()
    const name = (await prompt.question('Admin name: ')).trim()
    return { email, name }
  } finally {
    prompt.close()
  }
}

function promptForPassword() {
  if (!stdin.isTTY || typeof stdin.setRawMode !== 'function') {
    throw new Error('Run this script in an interactive terminal to enter the password securely.')
  }

  stdout.write('Password (12-72 bytes, hidden): ')
  stdin.setRawMode(true)
  stdin.resume()

  return new Promise((resolve, reject) => {
    let password = ''
    const cleanup = () => {
      stdin.off('data', onData)
      stdin.setRawMode(false)
      stdin.pause()
      stdout.write('\n')
    }
    const onData = (chunk) => {
      for (const character of chunk.toString()) {
        if (character === '\u0003') {
          cleanup()
          reject(new Error('Admin setup cancelled.'))
          return
        }
        if (character === '\r' || character === '\n') {
          cleanup()
          resolve(password)
          return
        }
        if (character === '\u007f' || character === '\b') {
          password = password.slice(0, -1)
          continue
        }
        password += character
      }
    }
    stdin.on('data', onData)
  })
}

async function main() {
  if (process.argv.length !== 2) {
    throw new Error('This script accepts no command-line arguments. Enter admin details at the prompts.')
  }

  const { email, name } = await promptForIdentity()
  if (!EMAIL_PATTERN.test(email)) throw new Error('Enter a valid admin email address.')
  if (!name || name.length > 120) throw new Error('Admin name must be between 1 and 120 characters.')

  const password = await promptForPassword()
  const passwordBytes = Buffer.byteLength(password, 'utf8')
  if (passwordBytes < 12 || passwordBytes > 72) {
    throw new Error('Password must be between 12 and 72 bytes.')
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS)
  const client = await pool.connect()
  let transactionStarted = false
  try {
    await client.query('BEGIN')
    transactionStarted = true
    const { rows } = await client.query(`
      INSERT INTO admin_users (email, password_hash, name)
      VALUES ($1, $2, $3)
      ON CONFLICT (email) DO UPDATE
      SET password_hash = EXCLUDED.password_hash, name = EXCLUDED.name
      RETURNING id
    `, [email, passwordHash, name])
    await client.query('DELETE FROM admin_sessions WHERE admin_id = $1', [rows[0].id])
    await client.query('COMMIT')
    transactionStarted = false
    stdout.write(`Admin ${email} created or updated; existing sessions were revoked.\n`)
  } catch (error) {
    if (transactionStarted) await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}

main()
  .catch((error) => {
    console.error(error.message)
    process.exitCode = 1
  })
  .finally(() => pool.end())
