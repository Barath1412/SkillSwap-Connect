const Message = require('../models/Message');
const Conversation = require('../models/Conversation');
const User = require('../models/User');
const Deal = require('../models/Deal');

// Create or get conversation
const getOrCreateConversation = async (req, res) => {
  try {
    const { recipientId, dealId } = req.body;
    const userId = req.user.id;

    // Check if conversation already exists
    let conversation = await Conversation.findOne({
      participants: { $all: [userId, recipientId] },
      type: dealId ? 'deal' : 'direct'
    }).populate('participants', 'name email avatar');

    if (!conversation) {
      // Create new conversation
      conversation = new Conversation({
        participants: [userId, recipientId],
        type: dealId ? 'deal' : 'direct',
        deal: dealId || null,
        unreadCounts: [
          { user: userId, count: 0 },
          { user: recipientId, count: 0 }
        ]
      });

      if (dealId) {
        const deal = await Deal.findById(dealId).populate('listing');
        conversation.title = `Project: ${deal.listing.title}`;
        conversation.listing = deal.listing._id;
      }

      await conversation.save();
    }

    res.json({ conversation });
  } catch (error) {
    console.error('Error getting conversation:', error);
    res.status(500).json({ message: 'Failed to get conversation', error: error.message });
  }
};

// Get user's conversations
const getConversations = async (req, res) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 20 } = req.query;

    const conversations = await Conversation.find({
      participants: userId,
      status: 'active'
    })
    .populate('participants', 'name email avatar')
    .populate('lastMessage')
    .populate('lastMessageBy', 'name')
    .populate('deal')
    .populate('listing', 'title')
    .sort({ lastMessageAt: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);

    const total = await Conversation.countDocuments({
      participants: userId,
      status: 'active'
    });

    res.json({
      conversations,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    console.error('Error fetching conversations:', error);
    res.status(500).json({ message: 'Failed to fetch conversations', error: error.message });
  }
};

// Get messages in a conversation
const getMessages = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user.id;
    const { page = 1, limit = 50 } = req.query;

    // Check if user is part of the conversation
    const conversation = await Conversation.findById(conversationId);
    if (!conversation || !conversation.participants.includes(userId)) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    const messages = await Message.find({ conversation: conversationId })
      .populate('sender', 'name email avatar')
      .populate('replyTo')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    // Mark messages as read
    await Message.updateMany(
      { 
        conversation: conversationId, 
        recipient: userId,
        readAt: { $exists: false }
      },
      { 
        $set: { 
          readAt: new Date(),
          status: 'read'
        },
        $addToSet: { readBy: userId }
      }
    );

    // Update unread count
    await Conversation.findByIdAndUpdate(conversationId, {
      $set: { 'unreadCounts.$[elem].count': 0 } },
      { arrayFilters: [{ 'elem.user': userId }] }
    );

    const total = await Message.countDocuments({ conversation: conversationId });

    res.json({
      messages: messages.reverse(),
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({ message: 'Failed to fetch messages', error: error.message });
  }
};

// Send a message
const sendMessage = async (req, res) => {
  try {
    const { conversationId, content, messageType = 'text', replyTo, attachments = [] } = req.body;
    const userId = req.user.id;

    // Check if user is part of the conversation
    const conversation = await Conversation.findById(conversationId);
    if (!conversation || !conversation.participants.includes(userId)) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    // Get recipient (the other participant)
    const recipient = conversation.participants.find(p => p.toString() !== userId);

    // Create message
    const message = new Message({
      conversation: conversationId,
      sender: userId,
      recipient: recipient,
      content,
      messageType,
      attachments,
      replyTo: replyTo || null
    });

    await message.save();

    // Update conversation
    conversation.lastMessage = message._id;
    conversation.lastMessageAt = message.createdAt;
    conversation.lastMessageBy = userId;

    // Update unread count for recipient
    const recipientUnreadIndex = conversation.unreadCounts.findIndex(
      uc => uc.user.toString() === recipient.toString()
    );
    if (recipientUnreadIndex !== -1) {
      conversation.unreadCounts[recipientUnreadIndex].count += 1;
    }

    await conversation.save();

    // Populate message for response
    await message.populate('sender', 'name email avatar');
    await message.populate('replyTo');

    res.json({ message });
  } catch (error) {
    console.error('Error sending message:', error);
    res.status(500).json({ message: 'Failed to send message', error: error.message });
  }
};

// Mark messages as read
const markAsRead = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user.id;

    // Check if user is part of the conversation
    const conversation = await Conversation.findById(conversationId);
    if (!conversation || !conversation.participants.includes(userId)) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    // Mark messages as read
    await Message.updateMany(
      { 
        conversation: conversationId, 
        recipient: userId,
        readAt: { $exists: false }
      },
      { 
        $set: { 
          readAt: new Date(),
          status: 'read'
        },
        $addToSet: { readBy: userId }
      }
    );

    // Update unread count
    await Conversation.findByIdAndUpdate(conversationId, {
      $set: { 'unreadCounts.$[elem].count': 0 } },
      { arrayFilters: [{ 'elem.user': userId }] }
    );

    res.json({ message: 'Messages marked as read' });
  } catch (error) {
    console.error('Error marking messages as read:', error);
    res.status(500).json({ message: 'Failed to mark messages as read', error: error.message });
  }
};

// Get unread message count
const getUnreadCount = async (req, res) => {
  try {
    const userId = req.user.id;

    const conversations = await Conversation.find({
      participants: userId,
      status: 'active'
    });

    let totalUnread = 0;
    conversations.forEach(conv => {
      const userUnread = conv.unreadCounts.find(uc => uc.user.toString() === userId);
      if (userUnread) {
        totalUnread += userUnread.count;
      }
    });

    res.json({ unreadCount: totalUnread });
  } catch (error) {
    console.error('Error getting unread count:', error);
    res.status(500).json({ message: 'Failed to get unread count', error: error.message });
  }
};

// Archive conversation
const archiveConversation = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user.id;

    // Check if user is part of the conversation
    const conversation = await Conversation.findById(conversationId);
    if (!conversation || !conversation.participants.includes(userId)) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    conversation.status = 'archived';
    await conversation.save();

    res.json({ message: 'Conversation archived' });
  } catch (error) {
    console.error('Error archiving conversation:', error);
    res.status(500).json({ message: 'Failed to archive conversation', error: error.message });
  }
};

// Delete message
const deleteMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const userId = req.user.id;

    const message = await Message.findById(messageId);
    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }

    // Only sender can delete their message
    if (message.sender.toString() !== userId) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    await Message.findByIdAndDelete(messageId);

    res.json({ message: 'Message deleted' });
  } catch (error) {
    console.error('Error deleting message:', error);
    res.status(500).json({ message: 'Failed to delete message', error: error.message });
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