import { Router } from 'express';
import { auth } from '../middlewares/auth.js';
import * as c from '../controllers/conversation.controller.js';

const router = Router();

router.use(auth);
router.get('/', c.listConversations);
router.post('/', c.startConversation);
router.get('/:id', c.getConversation);
router.post('/:id/messages', c.sendMessage);

export default router;
