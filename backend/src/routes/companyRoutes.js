import { Router } from 'express'
import { ROLES } from '../constants/enums.js'
import {
  createCompany,
  deleteCompany,
  getCompanyDetails,
  listCompanies,
  updateCompany,
} from '../controllers/companyController.js'
import { authenticate, authorize } from '../middleware/auth.js'

const router = Router()

router.use(authenticate)

router.get(
  '/',
  authorize(ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_REPRESENTATIVE, ROLES.MARKETING_MANAGER),
  listCompanies,
)
router.post('/', authorize(ROLES.ADMIN, ROLES.SALES_MANAGER), createCompany)
router.get(
  '/:id',
  authorize(ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_REPRESENTATIVE, ROLES.MARKETING_MANAGER),
  getCompanyDetails,
)
router.put('/:id', authorize(ROLES.ADMIN, ROLES.SALES_MANAGER), updateCompany)
router.patch('/:id', authorize(ROLES.ADMIN, ROLES.SALES_MANAGER), updateCompany)
router.delete('/:id', authorize(ROLES.ADMIN), deleteCompany)

export { router as companyRouter }
