import { getDashboardAnalytics, getReportsSummary } from '../services/analyticsService.js'
import { PERMISSIONS, assertPermission } from '../services/authorizationService.js'
import { asyncHandler } from '../utils/errors.js'
import { sendSuccess } from '../utils/apiResponse.js'

export const getDashboardAnalyticsHandler = asyncHandler(async (req, res) => {
  assertPermission(req.user, PERMISSIONS.ANALYTICS_DASHBOARD)

  const analytics = await getDashboardAnalytics(req.user, {
    startDate: req.query.startDate,
    endDate: req.query.endDate,
  })

  return sendSuccess(res, { data: analytics })
})

export const getReportsSummaryHandler = asyncHandler(async (req, res) => {
  assertPermission(req.user, PERMISSIONS.ANALYTICS_DASHBOARD)

  const report = await getReportsSummary(req.user, {
    startDate: req.query.startDate,
    endDate: req.query.endDate,
  })

  return sendSuccess(res, { data: report })
})

