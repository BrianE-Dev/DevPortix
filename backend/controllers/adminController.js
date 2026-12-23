const User = require('../modules/userSchema');
const Subscription = require('../modules/subscription');
const { sendEmail } = require('../services/email.service');

const ALLOWED_ROLES = new Set(['student', 'instructor', 'organization', 'professional', 'super_admin']);

const toAdminUserPayload = (userDoc) => ({
  id: String(userDoc._id),
  fullName: userDoc.fullName,
  email: userDoc.email,
  role: userDoc.role,
  subscription: userDoc.subscription,
  githubUsername: userDoc.githubUsername,
  createdAt: userDoc.createdAt,
  updatedAt: userDoc.updatedAt,
});

const listUsers = async (_req, res) => {
  try {
    const users = await User.find({})
      .sort({ createdAt: -1 })
      .select('fullName email role subscription githubUsername createdAt updatedAt');

    return res.status(200).json({
      users: users.map(toAdminUserPayload),
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load users', error: error.message });
  }
};

const updateUserRole = async (req, res) => {
  try {
    const userId = String(req.params.id || '').trim();
    const nextRole = String(req.body?.role || '')
      .trim()
      .toLowerCase();

    if (!ALLOWED_ROLES.has(nextRole)) {
      return res.status(400).json({ message: 'Invalid role value' });
    }

    const targetUser = await User.findById(userId);
    if (!targetUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    targetUser.role = nextRole;
    await targetUser.save();

    await Subscription.findOneAndUpdate(
      { ownerId: targetUser._id },
      { $set: { plan: targetUser.subscription } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    return res.status(200).json({
      message: 'User role updated',
      user: toAdminUserPayload(targetUser),
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to update user role', error: error.message });
  }
};

const sendAdminEmail = async (req, res) => {
  const to = String(req.body?.to || '').trim().toLowerCase();
  const subject = String(req.body?.subject || '').trim();
  const message = String(req.body?.message || '').trim();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
    return res.status(400).json({ message: 'Enter a valid recipient email address.' });
  }
  if (!subject || subject.length > 200) {
    return res.status(400).json({ message: 'Subject is required and must be 200 characters or fewer.' });
  }
  if (!message || message.length > 10000) {
    return res.status(400).json({ message: 'Message is required and must be 10,000 characters or fewer.' });
  }

  try {
    const result = await sendEmail({ to, subject, text: message });
    return res.status(200).json({ message: 'Email sent successfully.', to, messageId: result.messageId });
  } catch (error) {
    console.error('[admin] Failed to send email through Brevo:', error.message);
    return res.status(502).json({ message: 'Brevo could not send the email. Check the email configuration and try again.' });
  }
};

module.exports = {
  listUsers,
  sendAdminEmail,
  updateUserRole,
};
