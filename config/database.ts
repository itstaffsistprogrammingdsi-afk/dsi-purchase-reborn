import env from '#start/env'
import { defineConfig } from '@adonisjs/lucid'

const dbConfig = defineConfig({
  connection: 'postgres',
  connections: {
    postgres: {
      client: 'pg',
      connection: {
        host: env.get('DB_HOST'),
        port: env.get('DB_PORT'),
        user: env.get('DB_USER'),
        password: env.get('DB_PASSWORD'),
        database: env.get('DB_DATABASE'),
      },
      pool: {
        min: 2,
        max: env.get('DB_POOL_MAX', 20),
        acquireTimeoutMillis: 30000,
        idleTimeoutMillis: 30000,
        reapIntervalMillis: 1000,
        createTimeoutMillis: 30000,
        afterCreate(conn, done) {
          const statementTimeout = env.get('DB_STATEMENT_TIMEOUT_MS', 60000)
          const idleTxTimeout = env.get('DB_IDLE_TX_TIMEOUT_MS', 60000)
          conn.query(
            `SET statement_timeout = ${statementTimeout}; SET idle_in_transaction_session_timeout = ${idleTxTimeout};`,
            (err: unknown) => done(err, conn)
          )
        },
      },
      migrations: {
        naturalSort: true,
        paths: ['database/migrations'],
      },
    },
  },
})

export default dbConfig
