import assert from 'node:assert/strict'
import test from 'node:test'
import { generateOrderReference } from '../src/controllers/createordersController.js'

function createMockClient({ usedByLength = new Map(), collisions = 0 } = {}) {
  const reserved = new Set()
  let candidateChecks = 0

  return {
    async query(sql, values = []) {
      if (sql.includes('pg_advisory_xact_lock')) {
        return { rows: [], rowCount: 1 }
      }

      if (sql.includes('GROUP BY char_length(order_reference) - 3')) {
        const counts = new Map(usedByLength)
        for (const reference of reserved) {
          const digits = reference.length - 3
          counts.set(digits, (counts.get(digits) ?? 0n) + 1n)
        }
        return {
          rows: [...counts].map(([digits, used]) => ({ digits, used: String(used) })),
          rowCount: counts.size
        }
      }

      if (sql.includes('SELECT 1 FROM orders WHERE order_reference = $1')) {
        candidateChecks += 1
        const [reference] = values
        if (candidateChecks <= collisions || reserved.has(reference)) {
          reserved.add(reference)
          return { rows: [{}], rowCount: 1 }
        }
        reserved.add(reference)
        return { rows: [], rowCount: 0 }
      }

      throw new Error(`Unexpected query: ${sql}`)
    }
  }
}

test('creates unique GZA references with seven digits and retries collisions', async () => {
  const client = createMockClient({ collisions: 1 })

  const first = await generateOrderReference(client)
  const second = await generateOrderReference(client)

  assert.match(first, /^GZA\d{7}$/)
  assert.match(second, /^GZA\d{7}$/)
  assert.notEqual(first, second)
})

test('extends the numeric suffix when all seven-digit references are used', async () => {
  const client = createMockClient({ usedByLength: new Map([[7, 10000000n]]) })

  const reference = await generateOrderReference(client)

  assert.match(reference, /^GZA\d{8}$/)
})
