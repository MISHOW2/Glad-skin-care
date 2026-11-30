import { createHash, timingSafeEqual } from 'node:crypto'

const SANDBOX_PROCESS_URL = 'https://sandbox.payfast.co.za/eng/process'
const SANDBOX_VALIDATE_URL = 'https://sandbox.payfast.co.za/eng/query/validate'
const LIVE_PROCESS_URL = 'https://www.payfast.co.za/eng/process'
const LIVE_VALIDATE_URL = 'https://www.payfast.co.za/eng/query/validate'
const PAYMENT_FIELD_ORDER = [
  'merchant_id',
  'merchant_key',
  'return_url',
  'cancel_url',
  'notify_url',
  'notify_method',
  'name_first',
  'name_last',
  'email_address',
  'cell_number',
  'm_payment_id',
  'amount',
  'item_name',
  'item_description',
  'custom_int1',
  'custom_int2',
  'custom_int3',
  'custom_int4',
  'custom_int5',
  'custom_str1',
  'custom_str2',
  'custom_str3',
  'custom_str4',
  'custom_str5',
  'email_confirmation',
  'confirmation_address',
  'currency',
  'payment_method'
]

function isLiveMode() {
  const mode = (process.env.PAYFAST_MODE || 'sandbox').trim().toLowerCase()
  if (mode !== 'sandbox' && mode !== 'live') {
    throw new Error('PAYFAST_MODE must be "sandbox" or "live".')
  }
  return mode === 'live'
}

function getConfig() {
  const live = isLiveMode()
  const merchantId = process.env.PAYFAST_MERCHANT_ID
  const merchantKey = process.env.PAYFAST_MERCHANT_KEY
  if (!merchantId || !merchantKey) {
    throw new Error('PAYFAST_MERCHANT_ID and PAYFAST_MERCHANT_KEY are required.')
  }

  const expectedProcessUrl = live ? LIVE_PROCESS_URL : SANDBOX_PROCESS_URL
  const processUrl = process.env.PAYFAST_PROCESS_URL || expectedProcessUrl
  if (processUrl !== expectedProcessUrl) {
    throw new Error(live
      ? 'PAYFAST_PROCESS_URL must be the PayFast live process URL when PAYFAST_MODE=live.'
      : 'Only the PayFast sandbox process URL is enabled for testing.')
  }

  const passphrase = process.env.PAYFAST_PASSPHRASE || ''
  if (live) {
    if (process.env.NODE_ENV !== 'production') {
      throw new Error('PAYFAST_MODE=live requires NODE_ENV=production.')
    }
    if (!passphrase) throw new Error('PAYFAST_PASSPHRASE is required in live mode.')
  }

  return {
    merchantId,
    merchantKey,
    passphrase,
    processUrl: expectedProcessUrl,
    validateUrl: live ? LIVE_VALIDATE_URL : SANDBOX_VALIDATE_URL
  }
}

export function getMissingPayfastConfiguration() {
  const missing = []
  let live = false
  try {
    live = isLiveMode()
  } catch {
    missing.push('PAYFAST_MODE must be sandbox or live')
  }
  if (!process.env.PAYFAST_MERCHANT_ID) missing.push('PAYFAST_MERCHANT_ID')
  if (!process.env.PAYFAST_MERCHANT_KEY) missing.push('PAYFAST_MERCHANT_KEY')
  const expectedProcessUrl = live ? LIVE_PROCESS_URL : SANDBOX_PROCESS_URL
  if ((process.env.PAYFAST_PROCESS_URL || expectedProcessUrl) !== expectedProcessUrl) {
    missing.push(live
      ? 'PAYFAST_PROCESS_URL must be the live URL'
      : 'PAYFAST_PROCESS_URL must be the sandbox URL')
  }
  if (live && !process.env.PAYFAST_PASSPHRASE) missing.push('PAYFAST_PASSPHRASE')
  if (live && process.env.NODE_ENV !== 'production') missing.push('NODE_ENV must be production')
  return missing
}

function formEncode(value) {
  return encodeURIComponent(String(value).trim())
    .replace(/[!'()*]/g, (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`)
    .replace(/~/g, '%7E')
    .replace(/%20/g, '+')
}

function createSignature(fields, passphrase, paymentRequest = false) {
  const entries = paymentRequest
    ? PAYMENT_FIELD_ORDER.filter((key) => Object.hasOwn(fields, key)).map((key) => [key, fields[key]])
    : Object.entries(fields).filter(([key]) => key !== 'signature')
  const parameters = entries
    .filter(([, value]) => !paymentRequest || (value !== '' && value !== undefined && value !== null))
    .map(([key, value]) => `${key}=${formEncode(value)}`)

  if (passphrase) parameters.push(`passphrase=${formEncode(passphrase)}`)
  return createHash('md5').update(parameters.join('&')).digest('hex')
}

function parseFormBody(rawBody) {
  if (!Buffer.isBuffer(rawBody) && typeof rawBody !== 'string') {
    throw new Error('PayFast notification body must be the raw form body.')
  }

  const body = Buffer.isBuffer(rawBody) ? rawBody.toString('utf8') : rawBody
  const params = new URLSearchParams(body)
  const fields = Object.create(null)

  for (const [key, value] of params) {
    if (Object.hasOwn(fields, key)) {
      throw new Error(`PayFast notification contains duplicate field: ${key}`)
    }
    fields[key] = value
  }

  return fields
}

function buildValidationBody(fields) {
  const entries = Object.entries(fields)
  const signatureIndex = entries.findIndex(([key]) => key === 'signature')
  const signedEntries = signatureIndex === -1 ? entries : entries.slice(0, signatureIndex)
  return signedEntries
    .map(([key, value]) => `${key}=${formEncode(value)}`)
    .join('&')
}

function amountToCents(amount) {
  const match = /^(\d+)\.(\d{2})$/.exec(amount)
  if (!match) return null
  const cents = BigInt(match[1]) * 100n + BigInt(match[2])
  return cents <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(cents) : null
}

export function initializeTransaction({
  email,
  amount,
  reference,
  firstName,
  lastName,
  itemName,
  returnUrl,
  cancelUrl,
  notifyUrl
}) {
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new Error('PayFast amount must be a positive integer in cents.')
  }
  if (!email || !reference || !returnUrl || !cancelUrl) {
    throw new Error('PayFast email, reference, return URL, and cancel URL are required.')
  }

  const config = getConfig()
  const fields = {
    merchant_id: config.merchantId,
    merchant_key: config.merchantKey,
    return_url: returnUrl,
    cancel_url: cancelUrl,
    ...(notifyUrl ? { notify_url: notifyUrl } : {}),
    name_first: firstName || '',
    name_last: lastName || '',
    email_address: email,
    m_payment_id: reference,
    amount: (amount / 100).toFixed(2),
    item_name: itemName || `Glad Skincare order ${reference}`,
    currency: 'ZAR'
  }

  return {
    action: config.processUrl,
    fields: {
      ...fields,
      signature: createSignature(fields, config.passphrase, true)
    }
  }
}

export function verifySignature(rawBody) {
  const config = getConfig()
  let fields
  try {
    fields = parseFormBody(rawBody)
  } catch {
    return false
  }

  const signature = fields.signature
  if (typeof signature !== 'string' || !/^[\da-f]{32}$/i.test(signature)) return false

  delete fields.signature
  const expected = Buffer.from(createSignature(fields, config.passphrase), 'hex')
  const received = Buffer.from(signature, 'hex')
  return received.length === expected.length && timingSafeEqual(expected, received)
}

export async function verifyTransaction(rawBody, expectedOrder) {
  const config = getConfig()
  if (!verifySignature(rawBody)) {
    throw new Error('Invalid PayFast notification signature.')
  }

  const fields = parseFormBody(rawBody)
  if (fields.merchant_id !== config.merchantId) {
    throw new Error('PayFast notification merchant ID does not match.')
  }
  if (fields.m_payment_id !== expectedOrder.reference) {
    throw new Error('PayFast notification order reference does not match.')
  }

  const amount = amountToCents(fields.amount_gross || '')
  if (amount === null || amount !== expectedOrder.amount) {
    throw new Error('PayFast notification amount does not match the order.')
  }
  const currency = fields.currency || 'ZAR'
  if (currency !== expectedOrder.currency) {
    throw new Error('PayFast notification currency does not match the order.')
  }

  const response = await fetch(config.validateUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: buildValidationBody(fields),
    signal: AbortSignal.timeout(15000)
  })
  const validation = (await response.text()).trim()
  if (!response.ok || validation !== 'VALID') {
    throw new Error('PayFast could not validate the payment notification.')
  }

  return {
    status: fields.payment_status,
    amount,
    currency,
    reference: fields.m_payment_id
  }
}
