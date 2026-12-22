import { Router } from 'express';
import {
  getConversations,
  startOrGetConversation,
  getMessages,
  sendMessageREST,
  markConversationRead,
} from '../controllers/chatController.js';
import { protect } from '../middleware/auth.js';

const router = Router();
router.use(protect);

router.get('/conversations', getConversations);
router.post('/conversations', startOrGetConversation);
router.get('/conversations/:id/messages', getMessages);
router.post('/conversations/:id/messages', sendMessageREST);
router.patch('/conversations/:id/read', markConversationRead);

export default router;
