/*
|--------------------------------------------------------------------------
| Environment variables service
|--------------------------------------------------------------------------
|
| The `Env.create` method creates an instance of the Env service. The
| service validates the environment variables and also cast values
| to JavaScript data types.
|
*/

import { Env } from '@adonisjs/core/env'

export default await Env.create(new URL('../', import.meta.url), {
  NODE_ENV: Env.schema.enum(['development', 'production', 'test'] as const),
  PORT: Env.schema.number(),
  APP_KEY: Env.schema.string(),
  HOST: Env.schema.string({ format: 'host' }),
  LOG_LEVEL: Env.schema.string(),

  /*
  |----------------------------------------------------------
  | Variables for configuring session package
  |----------------------------------------------------------
  */
  SESSION_DRIVER: Env.schema.enum(['cookie', 'memory'] as const),

  /*
  |----------------------------------------------------------
  | Variables for configuring database connection
  |----------------------------------------------------------
  */
  DB_HOST: Env.schema.string({ format: 'host' }),
  DB_PORT: Env.schema.number(),
  DB_USER: Env.schema.string(),
  DB_PASSWORD: Env.schema.string.optional(),
  DB_DATABASE: Env.schema.string(),
  DB_POOL_MAX: Env.schema.number.optional(),
  DB_STATEMENT_TIMEOUT_MS: Env.schema.number.optional(),
  DB_IDLE_TX_TIMEOUT_MS: Env.schema.number.optional(),
  UPLOAD_PATH: Env.schema.string(),
  INTEGRATION_API_KEY: Env.schema.string(),
  MARKING_CODE_PREFIX: Env.schema.string(),
  EXPIRING_GOODS_WARNING_MONTHS: Env.schema.number(),
  OPENAI_API_KEY: Env.schema.string.optional(),
  OPENAI_BASE_URL: Env.schema.string.optional(),
  OPENAI_MODEL: Env.schema.string.optional(),
  OPENAI_CONCURRENCY: Env.schema.number.optional(),
  OPENAI_WORKER_POLL_MS: Env.schema.number.optional(),
  APP_VERSION: Env.schema.string.optional(),
  APP_BUILD: Env.schema.number.optional(),
  APP_MIN_VERSION: Env.schema.string.optional(),
  APP_APK_URL: Env.schema.string.optional(),
  APP_RELEASE_NOTES: Env.schema.string.optional(),
})
