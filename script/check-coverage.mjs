import { globSync, readFileSync } from 'node:fs'
import { relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const minimumCoverage = 75
const contractDirectory = fileURLToPath(new URL('../contracts/', import.meta.url))
const sourceDirectory = resolve(contractDirectory, 'src')
const coverage = readFileSync(resolve(contractDirectory, 'lcov.info'), 'utf8')

const missing = new Set(
  globSync('**/*.sol', { cwd: sourceDirectory }).map((file) => resolve(sourceDirectory, file)),
)
let linesFound = 0
let linesHit = 0

for (const record of coverage.split('end_of_record')) {
  const file = record.match(/^SF:(.+)$/m)?.[1]?.trim()
  if (!file) continue

  const path = resolve(contractDirectory, file)
  if (!missing.delete(path)) continue

  const found = Number(record.match(/^LF:(\d+)$/m)?.[1])
  const hit = Number(record.match(/^LH:(\d+)$/m)?.[1])
  if (!Number.isInteger(found) || !Number.isInteger(hit) || hit > found) {
    throw new Error(`Invalid line counts for ${file}`)
  }
  linesFound += found
  linesHit += hit
}

if (missing.size) {
  const files = [...missing].map((path) => relative(contractDirectory, path))
  throw new Error(`Missing coverage for ${files.join(', ')}`)
}

if (linesFound === 0) {
  throw new Error('No contract source lines found in the coverage report')
}

const percentage = (linesHit / linesFound) * 100
console.log(`Contract line coverage: ${percentage.toFixed(2)}% (${linesHit}/${linesFound})`)
if (percentage < minimumCoverage) {
  console.error(`Expected at least ${minimumCoverage}% contract line coverage`)
  process.exitCode = 1
}
