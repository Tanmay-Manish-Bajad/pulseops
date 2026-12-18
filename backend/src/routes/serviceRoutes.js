import { Router } from 'express';
import {
  listServices,
  createService,
  updateService,
  deleteService,
} from '../controllers/serviceController.js';
import { validateObjectId } from '../middleware/validate.js';

const router = Router();

router.route('/').get(listServices).post(createService);
router
  .route('/:id')
  .all(validateObjectId('id'))
  .patch(updateService)
  .delete(deleteService);

export default router;
