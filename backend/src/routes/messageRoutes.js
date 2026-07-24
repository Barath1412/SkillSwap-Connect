const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const {
  getOrCreateConversation,
  getConversations,
  getMessages,
  sendMessage,
  markAsRead,
  getUnreadCount,
  archiveConversation,
  deleteMessage
} = require('../controllers/messageController');

// All routes require authentication
router.use(auth);

// Conversation management
router.post('/conversation', getOrCreateConversation);
router.get('/conversations', getConversations);
router.patch('/conversation/:conversationId/archive', archiveConversation);

// Message management
router.get('/conversation/:conversationId/messages', getMessages);
router.post('/conversation/:conversationId/messages', sendMessage);
router.patch('/conversation/:conversationId/read', markAsRead);

// Message actions
router.delete('/message/:messageId', deleteMessage);

// Unread count
router.get('/unread-count', getUnreadCount);

module.exports = router;