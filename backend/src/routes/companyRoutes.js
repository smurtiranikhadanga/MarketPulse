import { Router } from 'express'
import { ROLES } from '../constants/enums.js'
import {
  createCompany,
  deleteCompany,
  getCompanyDetails,
  listCompanies,
  updateCompany,
} from '../controllers/companyController.js'
import { authenticate } from '../middleware/auth.js'
import { authorizeRoles } from '../middleware/authorizeRoles.js'

const router = Router()

router.use(authenticate)

router.get(
  '/',
  authorizeRoles(ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_REPRESENTATIVE, ROLES.MARKETING_MANAGER),
  listCompanies,
)
router.post('/', authorizeRoles(ROLES.ADMIN, ROLES.SALES_MANAGER), createCompany)
router.get(
  '/:id',
  authorizeRoles(ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_REPRESENTATIVE),
  getCompanyDetails,
)
router.put('/:id', authorizeRoles(ROLES.ADMIN, ROLES.SALES_MANAGER), updateCompany)
router.patch('/:id', authorizeRoles(ROLES.ADMIN, ROLES.SALES_MANAGER), updateCompany)
router.delete('/:id', authorizeRoles(ROLES.ADMIN), deleteCompany)

export { router as companyRouter }
