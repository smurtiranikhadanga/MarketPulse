import { ROLES } from '../constants/enums.js'
import { Company } from '../models/Company.js'
import { Contact } from '../models/Contact.js'
import { Lead } from '../models/Lead.js'
import {
  PERMISSIONS,
  assertCompanyAccess,
  assertPermission,
  getSalesManagerTeamContext,
  getSalesRepCompanyContext,
} from '../services/authorizationService.js'
import { AppError, asyncHandler } from '../utils/errors.js'
import { sendSuccess } from '../utils/apiResponse.js'
import {
  assertRequiredString,
  assertValidObjectId,
  escapeRegex,
  parseOptionalString,
  parsePagination,
  validateOptionalEmail,
} from '../validators/common.js'

async function getScopeContextForUser(user) {
  if (user.role === ROLES.SALES_MANAGER) {
    return getSalesManagerTeamContext(user._id)
  }
  if (user.role === ROLES.SALES_REPRESENTATIVE) {
    return getSalesRepCompanyContext(user._id)
  }
  return null
}

async function assertCompanyExistsAndAllowed(companyId, user, scopeContext) {
  assertValidObjectId(companyId, 'companyId')
  const company = await Company.findById(companyId).select('assignedSalesRepId companyName')
  if (!company) {
    throw new AppError('Referenced company not found.', 404)
  }
  assertCompanyAccess(
    company,
    user,
    scopeContext,
    'You do not have access to contacts for this company.',
  )
  return company
}

export const listContacts = asyncHandler(async (req, res) => {
  assertPermission(req.user, PERMISSIONS.CONTACTS_READ)

  const filter = {}
  const scopeContext = await getScopeContextForUser(req.user)

  if (req.user.role === ROLES.SALES_REPRESENTATIVE) {
    filter.companyId = { $in: scopeContext.companyIds }
  } else if (req.user.role === ROLES.SALES_MANAGER) {
    filter.companyId = { $in: scopeContext.teamCompanyIds }
  }

  if (req.query.companyId) {
    assertValidObjectId(req.query.companyId, 'companyId')
    if (req.user.role !== ROLES.ADMIN) {
      await assertCompanyExistsAndAllowed(req.query.companyId, req.user, scopeContext)
    }
    filter.companyId = req.query.companyId
  }

  if (typeof req.query.search === 'string' && req.query.search.trim()) {
    const regex = new RegExp(escapeRegex(req.query.search.trim()), 'i')
    filter.$or = [
      { firstName: regex },
      { lastName: regex },
      { email: regex },
      { phone: regex },
      { designation: regex },
    ]
  }

  const { page, limit, skip } = parsePagination(req.query)

  const [contacts, total] = await Promise.all([
    Contact.find(filter)
      .populate('companyId', 'companyName')
      .sort({ lastName: 1, firstName: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Contact.countDocuments(filter),
  ])

  return sendSuccess(res, {
    data: { contacts },
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
  })
})

export const createContact = asyncHandler(async (req, res) => {
  assertPermission(req.user, PERMISSIONS.CONTACTS_WRITE)

  const scopeContext = await getScopeContextForUser(req.user)
  const firstName = assertRequiredString(req.body.firstName, 'First name')
  const lastName = assertRequiredString(req.body.lastName, 'Last name')
  const company = await assertCompanyExistsAndAllowed(req.body.companyId, req.user, scopeContext)

  const email = validateOptionalEmail(req.body.email, 'Email')
  const phone = parseOptionalString(req.body.phone)
  const designation = parseOptionalString(req.body.designation)

  if (email) {
    const duplicate = await Contact.findOne({ companyId: company._id, email }).select('_id')
    if (duplicate) {
      throw new AppError('A contact with this email already exists for this company.', 409)
    }
  }

  const contact = await Contact.create({
    firstName,
    lastName,
    email,
    phone,
    designation,
    companyId: company._id,
  })

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Contact created successfully.',
    data: { contact: contact.toJSON() },
  })
})

export const getContact = asyncHandler(async (req, res) => {
  assertPermission(req.user, PERMISSIONS.CONTACTS_READ)

  const contactId = assertValidObjectId(req.params.id, 'contact ID')
  const contact = await Contact.findById(contactId).populate('companyId', 'companyName assignedSalesRepId').lean()
  if (!contact) {
    throw new AppError('Contact not found.', 404)
  }

  const scopeContext = await getScopeContextForUser(req.user)
  assertCompanyAccess(
    { assignedSalesRepId: contact.companyId?.assignedSalesRepId },
    req.user,
    scopeContext,
    'You do not have access to this contact.',
  )

  return sendSuccess(res, { data: { contact } })
})

export const updateContact = asyncHandler(async (req, res) => {
  assertPermission(req.user, PERMISSIONS.CONTACTS_WRITE)

  const contactId = assertValidObjectId(req.params.id, 'contact ID')
  const contact = await Contact.findById(contactId)
  if (!contact) {
    throw new AppError('Contact not found.', 404)
  }

  const scopeContext = await getScopeContextForUser(req.user)
  await assertCompanyExistsAndAllowed(contact.companyId, req.user, scopeContext)

  if (req.body.companyId !== undefined && String(req.body.companyId) !== String(contact.companyId)) {
    const newCompany = await assertCompanyExistsAndAllowed(req.body.companyId, req.user, scopeContext)
    contact.companyId = newCompany._id
  }

  if (req.body.firstName !== undefined) contact.firstName = assertRequiredString(req.body.firstName, 'First name')
  if (req.body.lastName !== undefined) contact.lastName = assertRequiredString(req.body.lastName, 'Last name')
  if (req.body.email !== undefined) contact.email = validateOptionalEmail(req.body.email, 'Email')
  if (req.body.phone !== undefined) contact.phone = parseOptionalString(req.body.phone)
  if (req.body.designation !== undefined) contact.designation = parseOptionalString(req.body.designation)

  if (contact.email) {
    const duplicate = await Contact.findOne({
      companyId: contact.companyId,
      email: contact.email,
      _id: { $ne: contact._id },
    }).select('_id')
    if (duplicate) {
      throw new AppError('Another contact with this email already exists for this company.', 409)
    }
  }

  await contact.save()
  return sendSuccess(res, {
    message: 'Contact updated successfully.',
    data: { contact: contact.toJSON() },
  })
})

export const deleteContact = asyncHandler(async (req, res) => {
  assertPermission(req.user, PERMISSIONS.CONTACTS_DELETE)

  const contactId = assertValidObjectId(req.params.id, 'contact ID')
  const contact = await Contact.findById(contactId)
  if (!contact) {
    throw new AppError('Contact not found.', 404)
  }

  const scopeContext = await getScopeContextForUser(req.user)
  await assertCompanyExistsAndAllowed(contact.companyId, req.user, scopeContext)

  const linkedLead = await Lead.exists({ contactId })
  if (linkedLead) {
    throw new AppError('Cannot delete a contact associated with existing leads.', 409)
  }

  await Contact.findByIdAndDelete(contactId)
  return sendSuccess(res, { message: 'Contact deleted successfully.' })
})

