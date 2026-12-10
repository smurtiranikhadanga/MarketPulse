import cookieParser from 'cookie-parser'
import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { env } from './config/env.js'
import { csrfProtection } from './middleware/csrf.js'
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js'
import { activityRouter } from './routes/activityRoutes.js'
import { analyticsRouter } from './routes/analyticsRoutes.js'
import { authRouter } from './routes/authRoutes.js'
import { campaignRouter } from './routes/campaignRoutes.js'
import { companyRouter } from './routes/companyRoutes.js'
import { contactRouter } from './routes/contactRoutes.js'
import { leadRouter } from './routes/leadRoutes.js'
import { notificationRouter } from './routes/notificationRoutes.js'
import { taskRouter } from './routes/taskRoutes.js'
import { userRouter } from './routes/userRoutes.js'
import { AppError } from './utils/errors.js'

export const app = express()

app.disable('x-powered-by')
app.use(helmet())
app.use(cors({
  origin: env.clientOrigin,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token', 'X-Demo-Tracking-Key'],
}))
app.use((req, _res, next) => {
  const origin = req.get('origin')
  const isUnsafeMethod = !['GET', 'HEAD', 'OPTIONS'].includes(req.method)
  if (origin && isUnsafeMethod && origin !== env.clientOrigin) {
    return next(new AppError('Cross-origin request rejected.', 403))
  }
  return next()
})
app.use(cookieParser())
app.use(express.json({ limit: '64kb' }))
app.use(csrfProtection)

app.get('/api/health', (_req, res) => res.json({ success: true, message: 'MarketPulse API is ready.' }))
app.use('/api/auth', authRouter)
app.use('/api/users', userRouter)
app.use('/api/companies', companyRouter)
app.use('/api/contacts', contactRouter)
app.use('/api/leads', leadRouter)
app.use('/api/activities', activityRouter)
app.use('/api/campaigns', campaignRouter)
app.use('/api/tasks', taskRouter)
app.use('/api/notifications', notificationRouter)
app.use('/api/analytics', analyticsRouter)

app.use(notFoundHandler)
app.use(errorHandler)
