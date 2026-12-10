import { getDashboardAnalytics } from '../services/analyticsService.js'
import { asyncHandler } from '../utils/errors.js'
import { sendSuccess } from '../utils/apiResponse.js'

export const getDashboardAnalyticsHandler = asyncHandler(async (req, res) => {
  const analytics = await getDashboardAnalytics(req.user, {
    startDate: req.query.startDate,
    endDate: req.query.endDate,
  })

  return sendSuccess(res, { data: analytics })
})

