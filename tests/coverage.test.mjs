import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'

test('high coverage for one contract cannot hide a missing contract', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'jastery-coverage-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  mkdirSync(join(root, 'contracts/src'), { recursive: true })
  mkdirSync(join(root, 'script'))
  copyFileSync(
    new URL('../script/check-coverage.mjs', import.meta.url),
    join(root, 'script/check-coverage.mjs'),
  )
  for (const name of ['Collection', 'Auction']) {
    writeFileSync(join(root, 'contracts/src', name + '.sol'), '')
  }
  writeFileSync(
    join(root, 'contracts/lcov.info'),
    'SF:src/Collection.sol\nLF:5\nLH:5\nend_of_record\n',
  )
  const result = spawnSync(process.execPath, ['script/check-coverage.mjs'], {
    cwd: root,
    encoding: 'utf8',
  })
  assert.equal(result.status, 1)
  assert.match(result.stderr, /Missing coverage for .*Auction\.sol/)
})
