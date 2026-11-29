export function submitPaymentForm(payment) {
  if (!payment || typeof payment.action !== 'string' || !payment.fields ||
      typeof payment.fields !== 'object') {
    throw new Error('The payment API returned an invalid checkout form.')
  }

  const form = document.createElement('form')
  form.method = 'POST'
  form.action = payment.action
  form.acceptCharset = 'UTF-8'

  for (const [name, value] of Object.entries(payment.fields)) {
    const input = document.createElement('input')
    input.type = 'hidden'
    input.name = name
    input.value = String(value)
    form.appendChild(input)
  }

  document.body.appendChild(form)
  form.submit()
}
