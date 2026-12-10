export const ROLES = Object.freeze({
  ADMIN: 'Admin',
  SALES_MANAGER: 'Sales Manager',
  SALES_REPRESENTATIVE: 'Sales Representative',
  MARKETING_MANAGER: 'Marketing Manager',
})

export const ROLE_VALUES = Object.freeze(Object.values(ROLES))

export const COMPANY_SIZES = Object.freeze(['Small', 'Medium', 'Large'])
export const COMPANY_STATUSES = Object.freeze(['Prospect', 'Customer', 'Inactive'])

export const INTENT_CLASSIFICATIONS = Object.freeze({
  LOW: 'Low Intent',
  MEDIUM: 'Medium Intent',
  HIGH: 'High Intent',
})

export const INTENT_CLASSIFICATION_VALUES = Object.freeze(Object.values(INTENT_CLASSIFICATIONS))

export const LEAD_STATUSES = Object.freeze([
  'New',
  'Contacted',
  'Qualified',
  'Proposal',
  'Negotiation',
  'Converted',
  'Lost',
])

export const ACTIVITY_EVENT_TYPES = Object.freeze({
  HOMEPAGE_VISIT: 'Homepage Visit',
  PRODUCT_PAGE_VISIT: 'Product Page Visit',
  PRICING_PAGE_VISIT: 'Pricing Page Visit',
  BROCHURE_DOWNLOAD: 'Brochure Download',
  CONTACT_FORM_SUBMISSION: 'Contact Form Submission',
  REPEATED_VISIT: 'Repeated Visit',
})

export const ACTIVITY_EVENT_TYPE_VALUES = Object.freeze(Object.values(ACTIVITY_EVENT_TYPES))

export const ACTIVITY_WEIGHTS = Object.freeze({
  [ACTIVITY_EVENT_TYPES.HOMEPAGE_VISIT]: 5,
  [ACTIVITY_EVENT_TYPES.PRODUCT_PAGE_VISIT]: 10,
  [ACTIVITY_EVENT_TYPES.PRICING_PAGE_VISIT]: 20,
  [ACTIVITY_EVENT_TYPES.BROCHURE_DOWNLOAD]: 15,
  [ACTIVITY_EVENT_TYPES.CONTACT_FORM_SUBMISSION]: 30,
  [ACTIVITY_EVENT_TYPES.REPEATED_VISIT]: 10,
})

export const CAMPAIGN_STATUSES = Object.freeze(['Draft', 'Active', 'Completed'])
export const CAMPAIGN_SELECTION_METHODS = Object.freeze(['criteria', 'manual'])
export const CAMPAIGN_TARGET_METRICS = Object.freeze([
  'targetedCompanies',
  'enquiries',
  'convertedLeads',
])

export const TASK_STORED_STATUSES = Object.freeze(['Pending', 'In Progress', 'Completed'])
export const TASK_USER_STATUSES = Object.freeze(['Pending', 'In Progress', 'Completed', 'Overdue'])

export const NOTIFICATION_TYPES = Object.freeze({
  HIGH_INTENT_COMPANY: 'HighIntentCompany',
  LEAD_ASSIGNED: 'LeadAssigned',
  TASK_DUE_SOON: 'TaskDueSoon',
  LEAD_STATUS_CHANGED: 'LeadStatusChanged',
  CAMPAIGN_TARGET_REACHED: 'CampaignTargetReached',
})

export const NOTIFICATION_TYPE_VALUES = Object.freeze(Object.values(NOTIFICATION_TYPES))

