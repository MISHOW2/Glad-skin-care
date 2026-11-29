import { pool } from '../db.js'
import nodemailer from 'nodemailer'

const logoUrl = 'https://res.cloudinary.com/dijnv3tln/image/upload/v1795949540/logo.jpg'

function getEmailConfig() {
  const { MAIL_FROM, EMAIL_REPLY_TO } = process.env
  if (!MAIL_FROM) {
    throw new Error('MAIL_FROM is required in server/.env.')
  }
  return {
    from: MAIL_FROM,
    replyTo: EMAIL_REPLY_TO || MAIL_FROM
  }
}

async function getOwnerRecipient() {
  const { rows } = await pool.query(
    'SELECT notification_email FROM settings WHERE id = 1'
  )
  const recipient = rows[0]?.notification_email?.trim() || process.env.OWNER_EMAIL?.trim()
  if (!recipient) throw new Error('Set the order notification email in admin settings or OWNER_EMAIL in server/.env.')
  return recipient
}

function formatPrice(cents) {
  if (!Number.isSafeInteger(cents)) throw new Error('Email amount must be integer cents.')
  return `R${(cents / 100).toFixed(2)}`
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character])
}

function httpsUrl(value) {
  if (!value) return ''
  try {
    const url = new URL(value)
    return url.protocol === 'https:' ? url.toString() : ''
  } catch {
    return ''
  }
}

function getAddressLines(order) {
  if (order.deliveryName?.trim().toLowerCase() === 'pep' && order.storeLocation) {
    return [`PEP collection point: ${order.storeLocation}`]
  }
  return [
    `${order.firstName} ${order.lastName}`,
    order.street,
    order.suburb,
    order.city,
    [order.province, order.postalCode].filter(Boolean).join(', ')
  ].filter(Boolean)
}

function buildItemsHtml(items = []) {
  return items.map((item) => {
    const image = httpsUrl(item.image)
    const imageCell = image
      ? `<img src="${escapeHtml(image)}" alt="${escapeHtml(item.name)}" width="56" height="56" style="display:block;width:56px;height:56px;object-fit:cover;border-radius:4px;">`
      : ''
    return `<tr>
      <td style="padding:12px 8px 12px 0;border-top:1px solid #eadfd4;width:64px;vertical-align:middle;">${imageCell}</td>
      <td style="padding:12px 8px;border-top:1px solid #eadfd4;vertical-align:middle;color:#302720;font-size:14px;line-height:1.5;">
        <strong>${escapeHtml(item.name)}</strong><br>
        <span style="color:#76695f;">${escapeHtml(item.size || '')}${item.size ? ' · ' : ''}Qty ${escapeHtml(item.quantity)}</span>
      </td>
      <td align="right" style="padding:12px 0;border-top:1px solid #eadfd4;vertical-align:middle;white-space:nowrap;color:#302720;font-size:14px;">
        ${formatPrice(item.price * item.quantity)}
      </td>
    </tr>`
  }).join('')
}

function buildItemsText(items = []) {
  return items.map((item) =>
    `${item.name}${item.size ? ` (${item.size})` : ''} x ${item.quantity} — ${formatPrice(item.price * item.quantity)}`
  ).join('\n')
}

function buildEmail(order, {
  subject,
  heading,
  message,
  buttonLabel,
  buttonUrl,
  detailHeading,
  details = [],
  includeContact = false
}) {
  const baseUrl = process.env.CLIENT_URL || 'http://localhost:5173'
  const buttonTarget = buttonUrl ? new URL(buttonUrl, baseUrl) : null
  if (buttonTarget && !['http:', 'https:'].includes(buttonTarget.protocol)) {
    throw new Error('Email action links must use HTTP or HTTPS.')
  }
  const safeButtonUrl = buttonTarget?.toString() || ''
  const addressLines = getAddressLines(order)
  const itemRows = buildItemsHtml(order.items)
  const addressTitle = order.deliveryName?.trim().toLowerCase() === 'pep'
    ? 'COLLECTION POINT'
    : 'DELIVERING TO'
  const detailsHtml = details.length
    ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-top:16px;border:1px solid #eadfd4;border-radius:6px;">
        <tr><td style="padding:14px 16px 5px;color:#8a7767;font-size:10px;letter-spacing:2px;">${escapeHtml(detailHeading)}</td></tr>
        ${details.map(({ label, value, url }) => `<tr>
          <td style="padding:5px 16px 12px;color:#302720;font-size:14px;line-height:1.5;">
            <strong>${escapeHtml(label)}</strong><br>
            ${url
              ? `<a href="${escapeHtml(httpsUrl(url))}" style="color:#b8431e;">${escapeHtml(value)}</a>`
              : escapeHtml(value)}
          </td>
        </tr>`).join('')}
      </table>`
    : ''
  const buttonHtml = safeButtonUrl && buttonLabel
    ? `<tr><td align="center" style="padding:24px 20px 8px;">
        <a href="${escapeHtml(safeButtonUrl)}" style="display:inline-block;padding:14px 32px;border-radius:5px;background:#b8431e;color:#fff;text-decoration:none;font-size:15px;font-weight:bold;">${escapeHtml(buttonLabel)}</a>
      </td></tr>`
    : ''
  const contactHtml = includeContact
    ? `<tr><td style="padding:18px 24px;color:#76695f;font-size:13px;line-height:1.6;border-top:1px solid #eadfd4;">Customer: ${escapeHtml(order.firstName)} ${escapeHtml(order.lastName)}<br>Email: ${escapeHtml(order.email)}<br>Phone: ${escapeHtml(order.phone)}</td></tr>`
    : ''

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
    <title>${escapeHtml(subject)}</title>
  </head>
  <body style="margin:0;padding:0;background:#f7f2ec;font-family:Arial,Helvetica,sans-serif;color:#302720;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f7f2ec;">
      <tr><td align="center" style="padding:24px 12px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:680px;background:#fff;">
          <tr><td align="center" style="padding:24px 20px 18px;">
            <img src="${logoUrl}" alt="Glad Skincare" width="150" style="display:block;width:150px;max-width:100%;height:auto;">
          </td></tr>
          <tr><td style="height:3px;background:#d9962e;font-size:0;line-height:0;">&nbsp;</td></tr>
          <tr><td style="padding:26px 28px 8px;">
            <p style="margin:0 0 8px;color:#76695f;font-size:14px;">Order number ${escapeHtml(order.orderNumber)}</p>
            <h1 style="margin:0 0 14px;color:#302720;font-family:Georgia,'Times New Roman',serif;font-size:30px;font-weight:normal;line-height:1.2;">${escapeHtml(heading)}</h1>
            <p style="margin:0;color:#302720;font-size:15px;line-height:1.65;">${escapeHtml(message)}</p>
          </td></tr>
          ${detailsHtml ? `<tr><td style="padding:0 28px;">${detailsHtml}</td></tr>` : ''}
          ${buttonHtml}
          <tr><td style="padding:22px 28px 0;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
              <tr><td colspan="3" style="padding:0 0 10px;color:#8a7767;font-size:10px;letter-spacing:2px;">ORDER ITEMS</td></tr>
              ${itemRows}
            </table>
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-top:8px;border-top:1px solid #eadfd4;">
              <tr><td style="padding:10px 0 4px;color:#554b43;font-size:14px;">Subtotal</td><td align="right" style="padding:10px 0 4px;color:#554b43;font-size:14px;">${formatPrice(order.subtotal)}</td></tr>
              <tr><td style="padding:4px 0 10px;color:#554b43;font-size:14px;">Delivery (${escapeHtml(order.deliveryName || 'Standard')})</td><td align="right" style="padding:4px 0 10px;color:#554b43;font-size:14px;">${order.deliveryFee ? formatPrice(order.deliveryFee) : 'Free'}</td></tr>
              <tr><td style="padding:12px 0;border-top:1px solid #eadfd4;font-family:Georgia,'Times New Roman',serif;font-size:20px;">Total</td><td align="right" style="padding:12px 0;border-top:1px solid #eadfd4;font-family:Georgia,'Times New Roman',serif;font-size:20px;">${formatPrice(order.total)}</td></tr>
            </table>
          </td></tr>
          <tr><td style="padding:20px 28px;background:#fbf8f4;">
            <p style="margin:0 0 8px;color:#8a7767;font-size:10px;letter-spacing:2px;">${addressTitle}</p>
            <p style="margin:0;color:#302720;font-size:14px;line-height:1.7;">${addressLines.map(escapeHtml).join('<br>')}</p>
          </td></tr>
          ${contactHtml}
          <tr><td style="padding:20px 28px;border-top:1px solid #eadfd4;color:#76695f;font-size:12px;line-height:1.6;">
            Questions? Reply to this email and we’ll be happy to help.
          </td></tr>
        </table>
        <p style="margin:18px 0 4px;color:#302720;font-family:Georgia,'Times New Roman',serif;font-size:16px;font-style:italic;">Healthy Skin. Confident You.</p>
        <p style="margin:0;color:#76695f;font-size:11px;">© ${new Date().getFullYear()} Glad Skincare</p>
      </td></tr>
    </table>
  </body>
</html>`

  const textDetails = details.map(({ label, value, url }) =>
    `${label}: ${value}${url ? ` (${httpsUrl(url)})` : ''}`
  )
  const textContact = includeContact
    ? [
      '',
      'CUSTOMER',
      `${order.firstName} ${order.lastName}`,
      `Email: ${order.email}`,
      `Phone: ${order.phone}`
    ]
    : []
  const text = [
    `Order number ${order.orderNumber}`,
    '',
    heading,
    message,
    ...(textDetails.length ? ['', ...textDetails] : []),
    '',
    'ORDER ITEMS',
    buildItemsText(order.items),
    '',
    `Subtotal: ${formatPrice(order.subtotal)}`,
    `Delivery (${order.deliveryName || 'Standard'}): ${order.deliveryFee ? formatPrice(order.deliveryFee) : 'Free'}`,
    `Total: ${formatPrice(order.total)}`,
    '',
    addressTitle,
    ...addressLines,
    ...(safeButtonUrl ? ['', `${buttonLabel}: ${safeButtonUrl}`] : []),
    ...textContact,
    '',
    'Questions? Reply to this email and we’ll be happy to help.'
  ].join('\n')

  return { subject, html, text }
}

export function buildPaymentConfirmationEmail(order) {
  return buildEmail(order, {
    subject: `Thanks for your order — ${order.orderNumber}`,
    heading: `Thanks for your order, ${order.firstName}`,
    message: `Your payment is confirmed. We’ll email you again when order ${order.orderNumber} ships.`
  })
}

export function buildPaymentFailedEmail(order, retryUrl) {
  return buildEmail(order, {
    subject: `Your payment didn't go through — ${order.orderNumber}`,
    heading: 'We could not complete your payment',
    message: `PayFast reported that the payment for order ${order.orderNumber} did not go through. You can try again using the secure link below.`,
    buttonLabel: 'Try payment again',
    buttonUrl: retryUrl,
    detailHeading: 'PAYMENT ATTEMPT',
    details: [{ label: 'Payment provider', value: 'PayFast sandbox' }]
  })
}

export function buildOwnerPaidEmail(order) {
  return buildEmail(order, {
    subject: `New paid order ${order.orderNumber}`,
    heading: 'A new order has been paid',
    message: `Order ${order.orderNumber} is paid and ready to be prepared.`,
    includeContact: true
  })
}

export function buildDuplicatePaymentOwnerEmail(order, payment) {
  return buildEmail(order, {
    subject: `Manual refund review — ${order.orderNumber}`,
    heading: 'Additional successful payment',
    message: `A second successful payment was received for order ${order.orderNumber}. Please review this transaction for a manual refund.`,
    detailHeading: 'PAYMENT TO REVIEW',
    details: [
      { label: 'PayFast reference', value: payment.reference },
      { label: 'Payment amount', value: formatPrice(payment.amount) }
    ],
    includeContact: true
  })
}

export function buildShippedEmail(order) {
  const trackingUrl = httpsUrl(order.trackingUrl)
  const details = [
    ...(order.courier ? [{ label: 'Courier', value: order.courier }] : []),
    ...(order.trackingNumber ? [{ label: 'Tracking number', value: order.trackingNumber }] : [])
  ]
  if (trackingUrl) details.push({ label: 'Track your parcel', value: trackingUrl, url: trackingUrl })
  return buildEmail(order, {
    subject: `Your order is on its way — ${order.orderNumber}`,
    heading: 'Your order is on its way',
    message: `The courier has your order ${order.orderNumber}.`,
    buttonLabel: trackingUrl ? 'Track your parcel' : undefined,
    buttonUrl: trackingUrl,
    detailHeading: 'DELIVERY DETAILS',
    details
  })
}

export function buildDeliveredEmail(order) {
  return buildEmail(order, {
    subject: `Your order has been delivered — ${order.orderNumber}`,
    heading: 'Your order has been delivered',
    message: 'We hope your Glad Skincare products serve you well.'
  })
}

export async function sendEmail(message) {
  const provider = process.env.EMAIL_PROVIDER || 'smtp'
  if (provider === 'disabled') {
    throw new Error('Email delivery is disabled. Set EMAIL_PROVIDER=smtp to enable SMTP delivery.')
  }
  if (provider !== 'smtp') {
    throw new Error(`Unsupported EMAIL_PROVIDER "${provider}". Set EMAIL_PROVIDER=smtp.`)
  }

  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD } = process.env
  const missing = [
    ['SMTP_HOST', SMTP_HOST],
    ['SMTP_PORT', SMTP_PORT],
    ['SMTP_USER', SMTP_USER],
    ['SMTP_PASSWORD', SMTP_PASSWORD]
  ].filter(([, value]) => !value?.trim()).map(([key]) => key)
  if (missing.length) {
    throw new Error(`SMTP email delivery is not configured. Set ${missing.join(', ')} in server/.env.`)
  }

  const port = Number(SMTP_PORT)
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('SMTP_PORT must be a valid port number.')
  }

  const transport = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    requireTLS: port === 587,
    auth: { user: SMTP_USER, pass: SMTP_PASSWORD }
  })
  try {
    const result = await transport.sendMail(message)
    if (!result.accepted?.length) {
      throw new Error('SMTP server did not accept the email recipient.')
    }
  } finally {
    transport.close()
  }
}

async function deliverOnce({ order, paymentId = null, type, recipient, message }) {
  const client = await pool.connect()
  let notificationId
  try {
    const inserted = await client.query(`
      INSERT INTO email_notifications (order_id, payment_id, email_type, recipient)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT DO NOTHING
      RETURNING id
    `, [order.orderId, paymentId, type, recipient])
    notificationId = inserted.rows[0]?.id

    if (!notificationId) {
      const { rows } = await client.query(`
        SELECT id, status
        FROM email_notifications
        WHERE order_id = $1
          AND email_type = $2
          AND recipient = $3
          AND COALESCE(payment_id, 0) = COALESCE($4, 0)
      `, [order.orderId, type, recipient, paymentId])
      if (rows[0]?.status === 'sent' || rows[0]?.status === 'sending') return
      notificationId = rows[0]?.id
    }

    if (!notificationId) throw new Error('Could not record email notification.')
    const claimed = await client.query(`
      UPDATE email_notifications
      SET status = 'sending', attempts = attempts + 1, updated_at = now(), last_error = NULL
      WHERE id = $1 AND status IN ('pending', 'failed')
      RETURNING id
    `, [notificationId])
    if (claimed.rowCount !== 1) return
  } finally {
    client.release()
  }

  try {
    const config = getEmailConfig()
    await sendEmail({
      ...message,
      from: config.from,
      replyTo: config.replyTo,
      to: recipient
    })
    await pool.query(`
      UPDATE email_notifications
      SET status = 'sent', sent_at = now(), updated_at = now()
      WHERE id = $1 AND status = 'sending'
    `, [notificationId])
  } catch (error) {
    await pool.query(`
      UPDATE email_notifications
      SET status = 'failed', last_error = $2, updated_at = now()
      WHERE id = $1 AND status = 'sending'
    `, [notificationId, String(error?.message || error).slice(0, 1000)])
    console.error(`Email ${type} for order ${order.orderNumber} failed:`, error)
  }
}

export async function sendOrderPaidEmails(order, paymentId) {
  const customerNotification = deliverOnce({
    order,
    paymentId,
    type: 'payment_confirmation',
    recipient: order.email,
    message: buildPaymentConfirmationEmail(order)
  })
  const ownerNotification = getOwnerRecipient()
    .then((recipient) => deliverOnce({
      order,
      paymentId,
      type: 'owner_new_order',
      recipient,
      message: buildOwnerPaidEmail(order)
    }))
    .catch((error) => console.error(`Owner order notification failed for ${order.orderNumber}:`, error))
  await Promise.all([customerNotification, ownerNotification])
}

export async function sendPaymentFailedEmail(order, paymentId, retryToken) {
  const retryUrl = new URL(
    `/retry-payment/${encodeURIComponent(retryToken)}`,
    process.env.CLIENT_URL || 'http://localhost:5173'
  ).toString()
  await deliverOnce({
    order,
    paymentId,
    type: 'payment_failed',
    recipient: order.email,
    message: buildPaymentFailedEmail(order, retryUrl)
  })
}

export async function sendDuplicatePaymentOwnerEmail(order, paymentId) {
  const recipient = await getOwnerRecipient()
  const paymentResult = await pool.query(
    'SELECT reference, amount FROM payments WHERE id = $1',
    [paymentId]
  )
  const payment = paymentResult.rows[0]
  if (!payment) throw new Error('Cannot notify owner about a missing payment record.')
  await deliverOnce({
    order,
    paymentId,
    type: 'owner_duplicate_payment',
    recipient,
    message: buildDuplicatePaymentOwnerEmail(order, payment)
  })
}

export async function sendShippedEmail(order) {
  await deliverOnce({
    order,
    type: 'shipped',
    recipient: order.email,
    message: buildShippedEmail(order)
  })
}

export async function sendDeliveredEmail(order) {
  await deliverOnce({
    order,
    type: 'delivered',
    recipient: order.email,
    message: buildDeliveredEmail(order)
  })
}
