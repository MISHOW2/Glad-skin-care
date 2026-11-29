import 'dotenv/config'
import { verifySmtpConnection } from './src/services/emails.js'

try {
  await verifySmtpConnection()
  console.log('SMTP connection and authentication verified. No email was sent.')
} catch (error) {
  console.error('SMTP verification failed:', error.message)
  process.exitCode = 1
}
