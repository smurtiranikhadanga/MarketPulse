import dotenv from 'dotenv'

dotenv.config()

const isNodeTestRunner = process.execArgv.some((arg) => arg.startsWith('--test')) || process.argv.some((arg) => arg.includes('.test.'))
const nodeEnv = process.env.NODE_ENV || (isNodeTestRunner ? 'test' : 'development')

export const env = {
  nodeEnv,
  isProduction: nodeEnv === 'production',
  isTest: nodeEnv === 'test',
  port: Number(process.env.PORT) || 5000,
  mongodbUri: process.env.MONGODB_URI || '',
  jwtSecret: process.env.JWT_SECRET || (nodeEnv === 'test' ? 'marketpulse-test-jwt-secret' : ''),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  demoTrackingKey: process.env.DEMO_TRACKING_KEY || (nodeEnv === 'test' ? 'marketpulse-test-demo-key' : ''),
  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
  googleRedirectUri: process.env.GOOGLE_REDIRECT_URI || 'http://localhost:5000/api/auth/google/callback',
  sessionCookieName: 'mp_session',
  csrfCookieName: 'mp_csrf',
}

export function validateEnv() {
  if (!env.jwtSecret) {
    throw new Error('JWT_SECRET environment variable is required.')
  }
  if (!env.mongodbUri && !env.isTest) {
    throw new Error('MONGODB_URI environment variable is required.')
  }
}
