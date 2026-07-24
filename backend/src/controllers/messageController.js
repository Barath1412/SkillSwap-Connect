const Message = require('../models/Message');
const Conversation = require('../models/Conversation');
const User = require('../models/User');
const Deal = require('../models/Deal');

// Create or get conversation
const getOrCreateConversation = async (req, res) => {
  try {
    const { recipientId, dealId, listingId } = req.body;
    const userId = req.user.id;

    if (!recipientId) {
      return res.status(400).json({ message: 'recipientId is required' });
    }

    // Check if conversation already exists
    let conversation = await Conversation.findOne({
      participants: { $all: [userId, recipientId] },
      ...(dealId ? { deal: dealId } : {})
    })
    .populate('participants', 'name email avatar role rating')
    .populate('lastMessage')
    .populate('deal')
    .populate('listing', 'title');

    if (!conversation) {
      // Create new conversation
      conversation = new Conversation({
        participants: [userId, recipientId],
        type: dealId ? 'deal' : 'direct',
        deal: dealId || null,
        listing: listingId || null,
        unreadCounts: [
          { user: userId, count: 0 },
          { user: recipientId, count: 0 }
        ]
      });

      if (dealId) {
        const deal = await Deal.findById(dealId).populate('listing');
        if (deal && deal.listing) {
          conversation.title = `Project: ${deal.listing.title}`;
          conversation.listing = deal.listing._id;
        }
      }

      await conversation.save();
      
      conversation = await Conversation.findById(conversation._id)
        .populate('participants', 'name email avatar role rating')
        .populate('lastMessage')
        .populate('deal')
        .populate('listing', 'title');
    }

    const convObj = conversation.toObject();
    const otherParticipant = convObj.participants.find(p => p._id.toString() !== userId) || convObj.participants[0];

    res.json({
      conversation: {
        ...convObj,
        otherParticipant,
        unreadCount: 0
      }
    });
  } catch (error) {
    console.error('Error getting conversation:', error);
    res.status(500).json({ message: 'Failed to get conversation', error: error.message });
  }
};

// Get user's conversations with formatted lastMessage, otherParticipant, and unreadCount
const getConversations = async (req, res) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 50 } = req.query;

    const conversations = await Conversation.find({
      participants: userId,
      status: 'active'
    })
    .populate('participants', 'name email avatar role rating')
    .populate('lastMessage')
    .populate('lastMessageBy', 'name')
    .populate('deal')
    .populate('listing', 'title')
    .sort({ lastMessageAt: -1, updatedAt: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);

    const total = await Conversation.countDocuments({
      participants: userId,
      status: 'active'
    });

    const formatted = conversations.map(conv => {
      const convObj = conv.toObject();
      
      const otherParticipant = convObj.participants.find(
        p => p && p._id && p._id.toString() !== userId
      ) || convObj.participants[0] || {};

      const unreadEntry = convObj.unreadCounts?.find(
        uc => uc.user && uc.user.toString() === userId
      );
      const unreadCount = unreadEntry ? unreadEntry.count : 0;

      return {
        ...convObj,
        otherParticipant,
        unreadCount
      };
    });

    res.json({
      conversations: formatted,
      items: formatted,
      total,
      totalPages: Math.ceil(total / limit),
      currentPage: Number(page)
    });
  } catch (error) {
    console.error('Error fetching conversations:', error);
    res.status(500).json({ message: 'Failed to fetch conversations', error: error.message });
  }
};

// Get messages in a conversation
const getMessages = async (req, res) => {
  try {
    const conversationId = req.params.conversationId || req.params.id;
    const userId = req.user.id;
    const { page = 1, limit = 100 } = req.query;

    const conversation = await Conversation.findById(conversationId);
    if (!conversation || !conversation.participants.map(p => p.toString()).includes(userId)) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    const messages = await Message.find({ conversation: conversationId })
      .populate('sender', 'name email avatar')
      .populate('replyTo')
      .sort({ createdAt: 1 }) // Chronological order
      .limit(limit * 1);

    // Auto-mark messages as read for receiver
    await Message.updateMany(
      { 
        conversation: conversationId, 
        recipient: userId,
        readAt: { $exists: false }
      },
      { 
        $set: { readAt: new Date(), status: 'read' },
        $addToSet: { readBy: userId }
      }
    );

    // Reset unread count in conversation
    const userUnreadIndex = conversation.unreadCounts.findIndex(
      uc => uc.user && uc.user.toString() === userId
    );
    if (userUnreadIndex !== -1) {
      conversation.unreadCounts[userUnreadIndex].count = 0;
      await conversation.save();
    }

    res.json({
      messages,
      total: messages.length
    });
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({ message: 'Failed to fetch messages', error: error.message });
  }
};

// Send a message
const sendMessage = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { content, messageType = 'text', replyTo, attachments = [] } = req.body;
    const userId = req.user.id;

    if (!conversationId) {
      return res.status(400).json({ message: 'conversationId is required' });
    }
    if (!content || !content.trim()) {
      return res.status(400).json({ message: 'Message content is required' });
    }

    const conversation = await Conversation.findById(conversationId);
    if (!conversation || !conversation.participants.map(p => p.toString()).includes(userId)) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    const recipient = conversation.participants.find(p => p.toString() !== userId);

    const message = new Message({
      conversation: conversationId,
      sender: userId,
      recipient: recipient,
      content: content.trim(),
      messageType,
      attachments,
      replyTo: replyTo || null
    });

    await message.save();

    // Update conversation lastMessage & timestamp
    conversation.lastMessage = message._id;
    conversation.lastMessageAt = message.createdAt;
    conversation.lastMessageBy = userId;

    // Increment unread count for recipient
    const recipientUnreadIndex = conversation.unreadCounts.findIndex(
      uc => uc.user && uc.user.toString() === recipient.toString()
    );
    if (recipientUnreadIndex !== -1) {
      conversation.unreadCounts[recipientUnreadIndex].count += 1;
    } else {
      conversation.unreadCounts.push({ user: recipient, count: 1 });
    }

    await conversation.save();

    const populatedMessage = await Message.findById(message._id)
      .populate('sender', 'name email avatar')
      .populate('replyTo');

    res.status(201).json({ message: populatedMessage });
  } catch (error) {
    console.error('Error sending message:', error);
    res.status(500).json({ message: 'Failed to send message', error: error.message });
  }
};

// Mark conversation messages as read
const markAsRead = async (req, res) => {
  try {
    const conversationId = req.params.conversationId || req.params.id;
    const userId = req.user.id;

    const conversation = await Conversation.findById(conversationId);
    if (!conversation || !conversation.participants.map(p => p.toString()).includes(userId)) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    await Message.updateMany(
      { 
        conversation: conversationId, 
        recipient: userId,
        readAt: { $exists: false }
      },
      { 
        $set: { readAt: new Date(), status: 'read' },
        $addToSet: { readBy: userId }
      }
    );

    const userUnreadIndex = conversation.unreadCounts.findIndex(
      uc => uc.user && uc.user.toString() === userId
    );
    if (userUnreadIndex !== -1) {
      conversation.unreadCounts[userUnreadIndex].count = 0;
      await conversation.save();
    }

    res.json({ message: 'Marked as read', success: true });
  } catch (error) {
    console.error('Error marking as read:', error);
    res.status(500).json({ message: 'Failed to mark as read', error: error.message });
  }
};

// Get total unread count for user across all conversations
const getUnreadCount = async (req, res) => {
  try {
    const userId = req.user.id;
    const conversations = await Conversation.find({
      participants: userId,
      status: 'active'
    });

    let totalUnread = 0;
    conversations.forEach(conv => {
      const uc = conv.unreadCounts?.find(u => u.user && u.user.toString() === userId);
      if (uc) totalUnread += uc.count;
    });

    res.json({ count: totalUnread });
  } catch (error) {
    res.status(500).json({ message: 'Error getting unread count', error: error.message });
  }
};

// Archive conversation
const archiveConversation = async (req, res) => {
  try {
    const conversationId = req.params.conversationId || req.params.id;
    const userId = req.user.id;

    const conversation = await Conversation.findById(conversationId);
    if (!conversation || !conversation.participants.map(p => p.toString()).includes(userId)) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    conversation.status = 'archived';
    await conversation.save();

    res.json({ message: 'Conversation archived' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Delete message
const deleteMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const userId = req.user.id;

    const message = await Message.findById(messageId);
    if (!message) return res.status(404).json({ message: 'Message not found' });
    if (message.sender.toString() !== userId) {
      return res.status(403).json({ message: 'Can only delete your own messages' });
    }

    await Message.findByIdAndDelete(messageId);
    res.json({ message: 'Message deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = {
  getOrCreateConversation,
  getConversations,
  getMessages,
  sendMessage,
  markAsRead,
  getUnreadCount,
  archiveConversation,
  deleteMessage
};