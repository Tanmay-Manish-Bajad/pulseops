import { Router } from 'express';
import {
  listIncidents,
  createIncident,
  updateIncident,
  addIncidentNote,
  deleteIncident,
} from '../controllers/incidentController.js';
import { validateObjectId } from '../middleware/validate.js';

const router = Router();

router.route('/').get(listIncidents).post(createIncident);
router
  .route('/:id')
  .all(validateObjectId('id'))
  .patch(updateIncident)
  .delete(deleteIncident);
router.post('/:id/notes', validateObjectId('id'), addIncidentNote);

export default router;
