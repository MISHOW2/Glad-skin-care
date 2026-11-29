import nodemailer from 'nodemailer'

const logoUrl = 'https://res.cloudinary.com/dijnv3tln/image/upload/v1795949540/logo.jpg'

function getEmailConfig() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, MAIL_FROM, OWNER_EMAIL } = process.env
  const port = Number(SMTP_PORT)
  if (!SMTP_HOST || !Number.isInteger(port) || port < 1 ||
      !SMTP_USER || !SMTP_PASSWORD || !MAIL_FROM || !OWNER_EMAIL) {
    throw new Error('SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, MAIL_FROM, and OWNER_EMAIL are required.')
  }

  return { host: SMTP_HOST, port, user: SMTP_USER, password: SMTP_PASSWORD, from: MAIL_FROM, owner: OWNER_EMAIL }
}

function createTransporter(config) {
  return nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.port === 465,
    auth: { user: config.user, pass: config.password },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000
  })
}

export async function verifySmtpConnection() {
  const transporter = createTransporter(getEmailConfig())
  try {
    await transporter.verify()
  } finally {
    transporter.close()
  }
}

function formatPrice(cents) {
  return `R${(cents / 100).toFixed(2)}`
}

function formatItems(items) {
  return items.map((item) =>
    `${item.name} x ${item.quantity} — ${formatPrice(item.price * item.quantity)}`
  ).join('\n')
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

function getPublicUrl(path, clientUrl) {
  if (!path) return ''

  const url = new URL(path, clientUrl)
  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error('Email image and tracking URLs must use HTTP or HTTPS.')
  }
  return url.toString()
}

export function buildCustomerEmail(order, clientUrl) {
  const siteUrl = new URL(clientUrl)
  const trackingUrl = getPublicUrl(
    `/order-confirmation/${encodeURIComponent(order.orderReference)}`,
    siteUrl
  )
  const rows = order.items.map((item) => {
    const imageUrl = getPublicUrl(item.image, siteUrl)
    return `
      <tr>
        <td style="padding:11px 0;border-top:1px solid #eadfd4;width:64px;vertical-align:middle;">
          ${imageUrl ? `<img src="${escapeHtml(imageUrl)}" alt="${escapeHtml(item.name)}" width="50" height="50" style="display:block;width:50px;height:50px;object-fit:cover;border-radius:4px;">` : ''}
        </td>
        <td style="padding:11px 8px;border-top:1px solid #eadfd4;vertical-align:middle;color:#302720;font-size:13px;line-height:1.5;">
          <strong>${escapeHtml(item.name)}</strong><br>
          <span style="color:#88796e;">${escapeHtml(item.size)}${item.size ? ' · ' : ''}Qty ${escapeHtml(item.quantity)}</span>
        </td>
        <td align="right" style="padding:11px 0;border-top:1px solid #eadfd4;vertical-align:middle;white-space:nowrap;color:#302720;font-size:13px;">
          ${formatPrice(item.price * item.quantity)}
        </td>
      </tr>`
  }).join('')
  const addressLines = [
    `${order.firstName} ${order.lastName}`,
    order.street,
    order.city,
    [order.province, order.postalCode].filter(Boolean).join(', ')
  ].filter(Boolean)
  const deliveryEstimate = order.deliveryEstimate
    ? `<div style="padding-top:12px;"><div style="font-size:10px;letter-spacing:3px;color:#d58d2a;">ESTIMATED ARRIVAL</div><div style="padding-top:5px;font-size:13px;color:#302720;">${escapeHtml(order.deliveryEstimate)}</div></div>`
    : ''

  const html = `<!doctype html>
<html lang="en">
  <head><meta name="viewport" content="width=device-width, initial-scale=1.0"><meta http-equiv="Content-Type" content="text/html; charset=UTF-8"><title>Order ${escapeHtml(order.orderReference)} confirmed</title></head>
  <body style="margin:0;padding:0;background:#f5ede4;font-family:Arial,Helvetica,sans-serif;color:#302720;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f5ede4;">
      <tr><td align="center" style="padding:28px 12px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;background:#fff;">
          <tr><td align="center" style="padding:22px 20px 18px;">
            <img src="${escapeHtml(logoUrl)}" alt="Glad Skincare" width="110" style="display:block;width:110px;max-width:100%;height:auto;">
          </td></tr>
          <tr><td style="height:4px;background:#d9962e;font-size:0;line-height:0;">&nbsp;</td></tr>
          <tr><td align="center" style="padding:26px 28px 0;">
            <h1 style="margin:0;color:#302720;font-family:Georgia,'Times New Roman',serif;font-size:30px;font-weight:normal;line-height:1.2;">Thank you, ${escapeHtml(order.firstName)}!</h1>
            <p style="margin:12px 0 20px;color:#88796e;font-size:13px;line-height:1.6;">Your order has been received and is being lovingly packed. We’ll let you know as soon as it ships.</p>
            <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="border:1px solid #d9962e;border-radius:5px;">
              <tr><td align="center" style="padding:11px 26px;">
                <div style="font-size:10px;letter-spacing:3px;color:#88796e;">ORDER NUMBER</div>
                <div style="padding-top:4px;color:#b64720;font-family:Georgia,'Times New Roman',serif;font-size:20px;">${escapeHtml(order.orderReference)}</div>
              </td></tr>
            </table>
          </td></tr>
          <tr><td style="padding:28px 28px 0;">
            <div style="padding-bottom:10px;font-size:10px;letter-spacing:3px;color:#302720;">ORDER SLIP</div>
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">${rows}</table>
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-top:1px solid #eadfd4;">
              <tr><td style="padding:10px 0 4px;font-size:12px;color:#554b43;">Subtotal</td><td align="right" style="padding:10px 0 4px;font-size:12px;color:#554b43;">${formatPrice(order.subtotal)}</td></tr>
              <tr><td style="padding:3px 0 8px;font-size:12px;color:#554b43;">Delivery (${escapeHtml(order.deliveryName || 'Standard')})</td><td align="right" style="padding:3px 0 8px;font-size:12px;color:#554b43;">${order.deliveryFee ? formatPrice(order.deliveryFee) : 'Free'}</td></tr>
              <tr><td style="padding:10px 0;border-top:1px solid #eadfd4;font-family:Georgia,'Times New Roman',serif;font-size:21px;">Total paid</td><td align="right" style="padding:10px 0;border-top:1px solid #eadfd4;font-family:Georgia,'Times New Roman',serif;font-size:21px;">${formatPrice(order.total)}</td></tr>
            </table>
          </td></tr>
          <tr><td style="padding:22px 28px;background:#f5ede4;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
              <tr>
                <td width="55%" valign="top" style="padding-right:12px;">
                  <div style="font-size:10px;letter-spacing:3px;color:#d58d2a;">DELIVERING TO</div>
                  <div style="padding-top:7px;font-size:12px;line-height:1.6;color:#302720;">${addressLines.map(escapeHtml).join('<br>')}</div>
                </td>
                <td width="45%" valign="top">
                  <div style="font-size:10px;letter-spacing:3px;color:#d58d2a;">PAYMENT</div>
                  <div style="padding-top:7px;font-size:12px;color:#302720;">PayFast</div>
                  ${deliveryEstimate}
                </td>
              </tr>
            </table>
          </td></tr>
          <tr><td align="center" style="padding:26px 20px 20px;">
            <a href="${escapeHtml(trackingUrl)}" style="display:inline-block;padding:13px 28px;border-radius:24px;background:#b8431e;color:#fff;text-decoration:none;font-size:13px;">Track my order</a>
            <p style="margin:20px 0 0;color:#88796e;font-size:11px;line-height:1.6;">Questions? Reply to this email.</p>
          </td></tr>
        </table>
        <p style="margin:20px 0 5px;color:#302720;font-family:Georgia,'Times New Roman',serif;font-size:16px;font-style:italic;">Healthy Skin. Confident You.</p>
        <p style="margin:0;color:#88796e;font-size:11px;">© ${new Date().getFullYear()} Glad Skincare</p>
      </td></tr>
    </table>
  </body>
</html>`
  const text = [
    `Thank you, ${order.firstName}!`,
    `Your order ${order.orderReference} has been received and is being packed.`,
    '',
    'ORDER SLIP',
    formatItems(order.items),
    '',
    `Subtotal: ${formatPrice(order.subtotal)}`,
    `Delivery (${order.deliveryName || 'Standard'}): ${order.deliveryFee ? formatPrice(order.deliveryFee) : 'Free'}`,
    `Total paid: ${formatPrice(order.total)}`,
    '',
    'DELIVERING TO',
    ...addressLines,
    '',
    `Payment: PayFast${order.deliveryEstimate ? `\nEstimated arrival: ${order.deliveryEstimate}` : ''}`,
    `Track your order: ${trackingUrl}`
  ].join('\n')

  return { html, text }
}

export async function sendOrderPaidEmails(order) {
  const config = getEmailConfig()
  const customerEmail = buildCustomerEmail(order, process.env.CLIENT_URL || 'http://localhost:5173')
  const transporter = createTransporter(config)

  const items = formatItems(order.items)
  const summary = [
    `Order reference: ${order.orderReference}`,
    `Customer: ${order.firstName} ${order.lastName}`,
    `Email: ${order.email}`,
    `Phone: ${order.phone}`,
    `Items:`,
    items,
    `Total paid: ${formatPrice(order.total)}`
  ].join('\n')
  const results = await Promise.allSettled([
    transporter.sendMail({
      from: config.from,
      to: order.email,
      subject: `Payment confirmed — order ${order.orderReference}`,
      ...customerEmail
    }),
    transporter.sendMail({
      from: config.from,
      to: config.owner,
      subject: `Paid order ${order.orderReference}`,
      text: summary
    })
  ])
  const failures = results.filter((result) => result.status === 'rejected')
  if (failures.length > 0) {
    throw new AggregateError(
      failures.map((result) => result.reason),
      `Could not send ${failures.length} order payment email(s).`
    )
  }
}