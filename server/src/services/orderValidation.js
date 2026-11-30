const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_PATTERN = /^\+?[0-9 ()-]{7,20}$/
const POSTAL_CODE_PATTERN = /^\d{4}$/
const PROVINCES = new Set([
  'Gauteng', 'Eastern Cape', 'Free State', 'KwaZulu-Natal', 'Limpopo',
  'Mpumalanga', 'North West', 'Northern Cape', 'Western Cape'
])
const CONTROL_CHARACTERS = /[\u0000-\u001f\u007f]/

const MAX_ITEMS = 50
const MAX_ITEM_ID_LENGTH = 100

function cleanText(value, maxLength) {
  if (typeof value !== 'string') return null
  const text = value.trim()
  if (!text || text.length > maxLength || CONTROL_CHARACTERS.test(text)) return null
  return text
}

export function validateOrderInput(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Missing required fields' }
  }
  const { items, deliveryId, contact, address } = body

  if (!Array.isArray(items) || items.length === 0 || items.length > MAX_ITEMS ||
      !contact || typeof contact !== 'object' || Array.isArray(contact) ||
      !address || typeof address !== 'object' || Array.isArray(address)) {
    return { error: 'Missing required fields' }
  }

  const cleanDeliveryId = cleanText(deliveryId, 80)
  if (!cleanDeliveryId) return { error: 'Missing required fields' }

  const email = cleanText(contact.email, 254)
  const phone = cleanText(contact.phone, 20)
  if (!email || !phone) return { error: 'Incomplete contact details' }
  if (!EMAIL_PATTERN.test(email)) return { error: 'Enter a valid email address' }
  if (!PHONE_PATTERN.test(phone)) return { error: 'Enter a valid phone number' }

  const cleanAddress = {
    firstName: cleanText(address.firstName, 80),
    lastName: cleanText(address.lastName, 80),
    street: cleanText(address.street, 200),
    suburb: cleanText(address.suburb, 100),
    city: cleanText(address.city, 100),
    postalCode: cleanText(address.postalCode, 10),
    province: cleanText(address.province, 60)
  }
  if (Object.values(cleanAddress).some((value) => value === null)) {
    return { error: 'Incomplete address' }
  }
  if (!POSTAL_CODE_PATTERN.test(cleanAddress.postalCode)) {
    return { error: 'Enter a valid 4-digit postal code' }
  }
  if (!PROVINCES.has(cleanAddress.province)) {
    return { error: 'Select a valid province' }
  }

  let storeLocation = ''
  if (address.storeLocation !== undefined && address.storeLocation !== null && address.storeLocation !== '') {
    storeLocation = cleanText(address.storeLocation, 200)
    if (storeLocation === null) return { error: 'Invalid collection store' }
  }

  const cleanItems = []
  for (const item of items) {
    if (!item || typeof item !== 'object' || typeof item.id !== 'string' ||
        !item.id || item.id.length > MAX_ITEM_ID_LENGTH) {
      return { error: 'Invalid order item' }
    }
    if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 20) {
      return { error: `Invalid quantity for ${item.id.slice(0, 40)}` }
    }
    cleanItems.push({ id: item.id, quantity: item.quantity })
  }

  return {
    value: {
      items: cleanItems,
      deliveryId: cleanDeliveryId,
      contact: { email, phone },
      address: { ...cleanAddress, storeLocation }
    }
  }
}
