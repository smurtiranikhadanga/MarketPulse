import { Router } from 'express'
import {
  createCompany,
  deleteCompany,
  getCompanyDetails,
  listCompanies,
  updateCompany,
} from '../controllers/companyController.js'
import { authenticate } from '../middleware/auth.js'
import { PERMISSIONS, requirePermission } from '../services/authorizationService.js'

const router = Router()

router.use(authenticate)

router.get('/', requirePermission(PERMISSIONS.COMPANIES_LIST), listCompanies)
router.post('/', requirePermission(PERMISSIONS.COMPANIES_CREATE), createCompany)
router.get('/:id', requirePermission(PERMISSIONS.COMPANIES_READ_DETAILS), getCompanyDetails)
router.put('/:id', requirePermission(PERMISSIONS.COMPANIES_UPDATE), updateCompany)
router.patch('/:id', requirePermission(PERMISSIONS.COMPANIES_UPDATE), updateCompany)
router.delete('/:id', requirePermission(PERMISSIONS.COMPANIES_DELETE), deleteCompany)

export { router as companyRouter }
