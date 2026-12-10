import { ACTIVITY_EVENT_TYPES, NOTIFICATION_TYPES } from '../constants/enums.js'
import { Activity } from '../models/Activity.js'
import { Campaign } from '../models/Campaign.js'
import { CampaignAccount } from '../models/CampaignAccount.js'
import { Contact } from '../models/Contact.js'
import { Lead } from '../models/Lead.js'
import { Notification } from '../models/Notification.js'
import { createAndEmitNotification } from './notificationService.js'

export async function getCampaignMetrics(campaignId) {
  const memberships = await CampaignAccount.find({ campaignId }).select('companyId').lean()
  const companyIds = memberships.map((item) => item.companyId)

  const targetedCompanies = companyIds.length
  const targetedContacts = companyIds.length > 0
    ? await Contact.countDocuments({ companyId: { $in: companyIds } })
    : 0

  const [enquiries, attributedLeads, convertedLeads, contactedLeads] = await Promise.all([
    Activity.countDocuments({
      campaignId,
      eventType: ACTIVITY_EVENT_TYPES.CONTACT_FORM_SUBMISSION,
    }),
    Lead.countDocuments({ campaignId }),
    Lead.countDocuments({ campaignId, status: 'Converted' }),
    Lead.distinct('contactId', {
      campaignId,
      contactId: { $ne: null },
      status: { $ne: 'New' },
    }),
  ])

  const conversionBase = attributedLeads > 0 ? attributedLeads : enquiries
  const conversionRate = conversionBase > 0
    ? Number(((convertedLeads / conversionBase) * 100).toFixed(1))
    : 0

  return {
    targetedCompanies,
    targetedContacts,
    contactedContacts: contactedLeads.length,
    enquiries,
    attributedLeads,
    convertedLeads,
    conversionRate,
  }
}

export async function checkCampaignTargetReached(campaignId) {
  const campaign = await Campaign.findById(campaignId)
  if (!campaign || !campaign.targetMetric || !campaign.targetValue) {
    return false
  }

  const metrics = await getCampaignMetrics(campaign._id)
  const currentValue = metrics[campaign.targetMetric] ?? 0
  if (currentValue < campaign.targetValue) {
    return false
  }

  const alreadyNotified = await Notification.exists({
    userId: campaign.createdByUserId,
    type: NOTIFICATION_TYPES.CAMPAIGN_TARGET_REACHED,
    campaignId: campaign._id,
  })

  if (alreadyNotified) return false

  await createAndEmitNotification({
    userId: campaign.createdByUserId,
    type: NOTIFICATION_TYPES.CAMPAIGN_TARGET_REACHED,
    message: `Campaign "${campaign.campaignName}" reached its ${campaign.targetMetric} target (${currentValue}/${campaign.targetValue}).`,
    campaignId: campaign._id,
  })

  return true
}

