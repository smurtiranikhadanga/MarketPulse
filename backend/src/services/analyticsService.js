import { LEAD_STATUSES, ROLES } from '../constants/enums.js'
import { Activity } from '../models/Activity.js'
import { Campaign } from '../models/Campaign.js'
import { Company } from '../models/Company.js'
import { Contact } from '../models/Contact.js'
import { Lead } from '../models/Lead.js'
import { User } from '../models/User.js'
import { getSalesManagerTeamContext } from './authorizationService.js'
import { getCampaignMetrics } from './campaignMetricsService.js'

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

async function buildScopeFilters(user) {
  if (user.role === ROLES.SALES_REPRESENTATIVE) {
    const assignedCompanies = await Company.find({ assignedSalesRepId: user._id }).select('_id').lean()
    const companyIds = assignedCompanies.map((c) => c._id)
    return {
      companyFilter: { assignedSalesRepId: user._id },
      contactFilter: { companyId: { $in: companyIds } },
      leadFilter: { assignedToUserId: user._id },
      activityFilter: { companyId: { $in: companyIds } },
      campaignFilter: { _id: null }, // Sales reps do not manage campaigns
      includePipelineRevenue: true,
    }
  }

  if (user.role === ROLES.SALES_MANAGER) {
    const { teamRepIds, teamCompanyIds } = await getSalesManagerTeamContext(user._id)
    return {
      companyFilter: { assignedSalesRepId: { $in: teamRepIds } },
      contactFilter: { companyId: { $in: teamCompanyIds } },
      leadFilter: { assignedToUserId: { $in: teamRepIds } },
      activityFilter: { companyId: { $in: teamCompanyIds } },
      campaignFilter: { _id: null }, // Sales Managers do not access campaign endpoints
      includePipelineRevenue: true,
    }
  }

  if (user.role === ROLES.MARKETING_MANAGER) {
    return {
      companyFilter: {},
      contactFilter: { _id: null },
      leadFilter: { campaignId: { $ne: null } },
      activityFilter: { campaignId: { $ne: null } },
      campaignFilter: {},
      includePipelineRevenue: false,
    }
  }

  return {
    companyFilter: {},
    contactFilter: {},
    leadFilter: {},
    activityFilter: {},
    campaignFilter: {},
    includePipelineRevenue: true,
  }
}

export async function getDashboardAnalytics(user, { startDate, endDate } = {}) {
  const scope = await buildScopeFilters(user)

  const dateFilter = {}
  if (startDate || endDate) {
    dateFilter.createdAt = {}
    if (startDate) dateFilter.createdAt.$gte = new Date(startDate)
    if (endDate) dateFilter.createdAt.$lte = new Date(endDate)
  }

  const scopedLeadFilter = { ...scope.leadFilter, ...dateFilter }

  const [
    totalCompanies,
    totalContacts,
    totalLeads,
    highIntentAccounts,
    activeCampaigns,
    convertedLeads,
    revenueAgg,
    leadStatusAgg,
    industryAgg,
    monthlyLeadsAgg,
    highIntentCompaniesDocs,
    repPerfAgg,
    recentActivitiesDocs,
    campaignsDocs,
  ] = await Promise.all([
    Company.countDocuments(scope.companyFilter),
    Contact.countDocuments(scope.contactFilter),
    Lead.countDocuments(scopedLeadFilter),
    Company.countDocuments({ ...scope.companyFilter, intentScore: { $gte: 70 } }),
    user.role === ROLES.SALES_REPRESENTATIVE || user.role === ROLES.SALES_MANAGER
      ? Promise.resolve(0)
      : Campaign.countDocuments({ ...scope.campaignFilter, status: 'Active' }),
    Lead.countDocuments({ ...scopedLeadFilter, status: 'Converted' }),
    scope.includePipelineRevenue
      ? Lead.aggregate([
        { $match: { ...scopedLeadFilter, status: { $nin: ['Converted', 'Lost'] }, estimatedValue: { $gt: 0 } } },
        { $group: { _id: null, total: { $sum: '$estimatedValue' } } },
      ])
      : Promise.resolve([{ total: 0 }]),
    Lead.aggregate([
      { $match: scopedLeadFilter },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Company.aggregate([
      { $match: { ...scope.companyFilter, industry: { $exists: true, $nin: [null, ''] } } },
      { $group: { _id: '$industry', count: { $sum: 1 } } },
      { $sort: { count: -1, _id: 1 } },
      { $limit: 5 },
    ]),
    Lead.aggregate([
      { $match: scopedLeadFilter },
      {
        $group: {
          _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
          leads: { $sum: 1 },
          converted: { $sum: { $cond: [{ $eq: ['$status', 'Converted'] }, 1, 0] } },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
      { $limit: 12 },
    ]),
    Company.find({ ...scope.companyFilter, intentScore: { $gte: 70 } })
      .sort({ intentScore: -1, updatedAt: -1 })
      .limit(5)
      .select('_id companyName intentScore')
      .lean(),
    user.role === ROLES.MARKETING_MANAGER
      ? Promise.resolve([])
      : Lead.aggregate([
        { $match: { ...scopedLeadFilter, assignedToUserId: { $ne: null } } },
        {
          $group: {
            _id: '$assignedToUserId',
            assignedLeads: { $sum: 1 },
            convertedLeads: { $sum: { $cond: [{ $eq: ['$status', 'Converted'] }, 1, 0] } },
          },
        },
        { $sort: { convertedLeads: -1, assignedLeads: -1 } },
        { $limit: 5 },
      ]),
    Activity.find({ ...scope.activityFilter, companyId: { $ne: null } })
      .sort({ occurredAt: -1 })
      .limit(5)
      .populate('companyId', 'companyName')
      .lean(),
    user.role === ROLES.SALES_REPRESENTATIVE || user.role === ROLES.SALES_MANAGER
      ? Promise.resolve([])
      : Campaign.find(scope.campaignFilter).sort({ createdAt: -1 }).limit(5).lean(),
  ])

  const conversionRate = totalLeads > 0
    ? Number(((convertedLeads / totalLeads) * 100).toFixed(1))
    : 0
  const revenuePipeline = revenueAgg[0]?.total ?? 0

  const statusCountMap = new Map(leadStatusAgg.map((row) => [row._id, row.count]))
  const leadsByStatus = totalLeads > 0
    ? LEAD_STATUSES.map((status) => ({ status, count: statusCountMap.get(status) ?? 0 }))
    : []

  const companiesByIndustry = industryAgg.map((row) => ({
    industry: row._id,
    count: row.count,
  }))

  const monthlyLeadGeneration = monthlyLeadsAgg.map((row) => ({
    label: `${MONTH_LABELS[(row._id.month - 1) % 12]} ${String(row._id.year).slice(-2)}`,
    leads: row.leads,
    converted: row.converted,
  }))

  const highIntentCompanies = highIntentCompaniesDocs.map((company) => ({
    companyId: String(company._id),
    name: company.companyName,
    intentScore: company.intentScore,
  }))

  const repIds = repPerfAgg.map((r) => r._id)
  const repUsers = repIds.length > 0
    ? await User.find({ _id: { $in: repIds } }).select('_id name').lean()
    : []
  const repNameMap = new Map(repUsers.map((u) => [String(u._id), u.name]))

  const salesRepresentativePerformance = repPerfAgg
    .filter((row) => repNameMap.has(String(row._id)))
    .map((row) => ({
      representativeId: String(row._id),
      name: repNameMap.get(String(row._id)),
      assignedLeads: row.assignedLeads,
      convertedLeads: row.convertedLeads,
    }))

  const campaignPerformance = await Promise.all(
    campaignsDocs.map(async (campaign) => {
      const metrics = await getCampaignMetrics(campaign._id)
      return {
        id: String(campaign._id),
        name: campaign.campaignName,
        status: campaign.status,
        targetedCompanies: metrics.targetedCompanies,
        targetedContacts: metrics.targetedContacts,
        enquiries: metrics.enquiries,
        convertedLeads: metrics.convertedLeads,
        conversionRate: metrics.conversionRate,
      }
    }),
  )

  const recentActivity = recentActivitiesDocs
    .filter((item) => item.companyId?.companyName)
    .map((item) => ({
      id: String(item._id),
      company: item.companyId.companyName,
      eventType: item.eventType,
      page: item.visitedPage,
      timestamp: item.occurredAt ? new Date(item.occurredAt).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }) : undefined,
    }))

  return {
    metrics: {
      totalCompanies: { value: totalCompanies },
      totalContacts: { value: totalContacts },
      totalLeads: { value: totalLeads },
      highIntentAccounts: { value: highIntentAccounts },
      activeCampaigns: { value: activeCampaigns },
      convertedLeads: { value: convertedLeads },
      conversionRate: { value: conversionRate },
      revenuePipeline: { value: revenuePipeline },
    },
    leadsByStatus: { data: leadsByStatus },
    companiesByIndustry: { data: companiesByIndustry },
    monthlyLeadGeneration: { data: monthlyLeadGeneration },
    campaignPerformance: { data: campaignPerformance },
    highIntentCompanies: { data: highIntentCompanies },
    salesRepresentativePerformance: { data: salesRepresentativePerformance },
    recentActivity: { data: recentActivitiesDocs.length > 0 ? recentActivity : [] },
  }
}

