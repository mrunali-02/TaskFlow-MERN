import { Router } from 'express'
import { list, loadTask, save, remove } from '../controllers/tasks.js'

const router = Router()
router.route('/').get(list).post(save)
router.route('/:id').all(loadTask)
  .get((req, res) => res.json(req.task))
  .patch(save)
  .delete(remove)

export default router
