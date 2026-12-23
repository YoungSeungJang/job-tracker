import { createDataSource } from './data-source.js'

/** `node dist/database/migrate.js run|revert`. DATABASE_URL의 데이터베이스에 마이그레이션을 적용하거나 하나 되돌린다. */
async function main() {
  const command = process.argv[2] ?? 'run'
  const url = process.env.DATABASE_URL
  if (!url) throw new Error('DATABASE_URL이 필요합니다.')
  const dataSource = createDataSource(url)
  await dataSource.initialize()
  try {
    if (command === 'revert') {
      await dataSource.undoLastMigration()
      console.log('마지막 마이그레이션을 되돌렸습니다.')
    } else {
      const applied = await dataSource.runMigrations({ transaction: 'each' })
      console.log(applied.length ? `적용한 마이그레이션: ${applied.map((m) => m.name).join(', ')}` : '적용할 마이그레이션이 없습니다.')
    }
  } finally {
    await dataSource.destroy()
  }
}

main().catch((error: unknown) => {
  console.error(error)
  process.exit(1)
})
