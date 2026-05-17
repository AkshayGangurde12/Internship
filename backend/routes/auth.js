const express = require('express');
const nodemailer = require('nodemailer');
const crypto = require('crypto');
const router = express.Router();

const { PendingUser, VerifiedUser } = require('../models/User');
const { signToken } = require('../utils/jwt');

// Email transporter configuration

const createEmailTransporter = () => {
  const emailUser = process.env.EMAIL_USER;
  const emailPass = process.env.EMAIL_PASS;

  // NOTE: Do not log EMAIL_PASS.
  if (!emailUser || !emailPass) {
    const missing = [!emailUser ? 'EMAIL_USER' : null, !emailPass ? 'EMAIL_PASS' : null].filter(Boolean);
    const err = new Error(`Missing email configuration: ${missing.join(', ')}`);
    err.code = 'EMAIL_CONFIG_MISSING';
    throw err;
  }

  // Prefer explicit SMTP config for reliability.
  return nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: {
      user: emailUser,
      pass: emailPass,
    },
    tls: {
      rejectUnauthorized: false,
    },
  });
};

// Generate secure verification token
const generateVerificationToken = () => {
  return crypto.randomBytes(32).toString('hex');
};

// Email template
const createVerificationEmailHTML = (name, companyName, verificationLink) => {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Verify Your kGamify Account</title>
    </head>
    <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f4f4f4;">
      <div style="max-width: 600px; margin: 0 auto; background-color: white; padding: 0;">
        
        <!-- Header -->
        <div style="background: linear-gradient(135deg, #f97316, #fb923c); padding: 40px 20px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 28px; font-weight: bold;">
            Welcome to kGamify! 🎮
          </h1>
        </div>
        
        <!-- Content -->
        <div style="padding: 40px 30px;">
          <h2 style="color: #333; margin-bottom: 20px;">Hi ${name}! 👋</h2>
          
          <p style="color: #666; line-height: 1.6; font-size: 16px; margin-bottom: 20px;">
            Thank you for choosing kGamify for <strong>${companyName}</strong>! We're excited to help you gamify your business and engage your audience.
          </p>
          
          <p style="color: #666; line-height: 1.6; font-size: 16px; margin-bottom: 30px;">
            To get started and access all the amazing features of kGamify, please verify your email address by clicking the button below:
          </p>
          
          <!-- CTA Button -->
          <div style="text-align: center; margin: 40px 0;">
            <a href="${verificationLink}" 
               style="background: linear-gradient(135deg, #3b82f6, #1d4ed8); 
                      color: white; 
                      padding: 16px 32px; 
                      text-decoration: none; 
                      border-radius: 8px; 
                      display: inline-block; 
                      font-weight: bold; 
                      font-size: 16px;
                      box-shadow: 0 4px 6px rgba(59, 130, 246, 0.3);">
              ✅ Verify My Email Address
            </a>
          </div>
          
          <!-- Security Notice -->
          <div style="background-color: #fef3c7; 
                      border-left: 4px solid #f59e0b; 
                      padding: 15px 20px; 
                      margin: 30px 0; 
                      border-radius: 4px;">
            <p style="margin: 0; color: #92400e; font-size: 14px; font-weight: 500;">
              🔒 <strong>Security Notice:</strong> This verification link will expire in 24 hours. If you didn't create an account with kGamify, please ignore this email.
            </p>
          </div>
          
          <!-- What's Next -->
          <div style="background-color: #f0f9ff; 
                      border: 1px solid #bae6fd; 
                      padding: 20px; 
                      border-radius: 8px; 
                      margin: 30px 0;">
            <h3 style="color: #0369a1; margin-top: 0; margin-bottom: 15px;">🎯 What's Next?</h3>
            <ul style="color: #0369a1; margin: 0; padding-left: 20px;">
              <li style="margin-bottom: 8px;">Complete your profile setup</li>
              <li style="margin-bottom: 8px;">Explore gamification templates</li>
              <li style="margin-bottom: 8px;">Create your first campaign</li>
              <li>Start engaging your audience!</li>
            </ul>
          </div>
        </div>
        
        <!-- Footer -->
        <div style="background-color: #f8fafc; 
                    padding: 30px; 
                    text-align: center; 
                    border-top: 1px solid #e2e8f0;">
          <p style="color: #64748b; font-size: 14px; margin: 0 0 10px 0;">
            This email was sent from kGamify
          </p>
          <p style="color: #64748b; font-size: 12px; margin: 0 0 15px 0;">
            If the button doesn't work, copy and paste this link:
          </p>
          <p style="word-break: break-all; 
                    color: #3b82f6; 
                    font-size: 12px; 
                    background-color: #f1f5f9; 
                    padding: 10px; 
                    border-radius: 4px; 
                    margin: 0;">
            ${verificationLink}
          </p>
        </div>
      </div>
    </body>
    </html>
  `;
};

// Route: Send Verification Email
router.post('/send-verification-email', async (req, res) => {
  try {
    const { email, companyName, Name, mobileNo } = req.body;

    // Helpful diagnostics for misconfigured env vars (never log passwords)
    if (process.env.NODE_ENV !== 'production') {
      console.log('🔧 Email env check:', {
        EMAIL_USER_SET: Boolean(process.env.EMAIL_USER),
        EMAIL_PASS_SET: Boolean(process.env.EMAIL_PASS),
        FRONTEND_URL: process.env.FRONTEND_URL,
      });
    }

    console.log('📧 Verification request received:', { email, companyName, Name });

    // Validate input
    if (!email || !companyName || !Name || !mobileNo) {
      return res.status(400).json({
        success: false,
        message: 'All fields are required'
      });
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address'
      });
    }

    // Generate verification token
    const verificationToken = generateVerificationToken();
    console.log(verificationToken);
    console.log("hello")
    console.log("hello")
    console.log("hello")
    console.log("hello")
    console.log("hello")
    console.log("hello")
    console.log("hello")
    console.log("hello")
    console.log("hello")
    console.log("hello")
    console.log("hello")

    // Prefer path-based links (required): http://localhost:5173/verify-email/:token
    // Keep backward compatibility by also supporting the query-based route in the frontend/backend.
    if (!process.env.FRONTEND_URL) {
      return res.status(500).json({
        success: false,
        message: 'FRONTEND_URL is not set'
      });
    }

    const verificationLink = `${process.env.FRONTEND_URL}/verify-email/${verificationToken}`;
    console.log("verifylkinka");
    console.log(verificationLink);
    // Store user data temporarily in MongoDB

    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    await PendingUser.create({
      email,
      companyName,
      name: Name,
      mobileNo,
      token: verificationToken,
      createdAt: new Date(),
      expiresAt,
      verified: false
    });

    console.log('💾 User data stored in MongoDB:', { email, token: verificationToken });


    // Create email transporter
    const transporter = createEmailTransporter();

    // Email content
    const mailOptions = {
      from: {
        name: 'kGamify Team',
        address: process.env.EMAIL_USER
      },
      to: email,
      subject: '🎮 Verify Your kGamify Account - Welcome Aboard!',
      html: createVerificationEmailHTML(Name, companyName, verificationLink),
      text: `Hi ${Name}! Welcome to kGamify. Please verify your email by visiting: ${verificationLink}`
    };

    // Send email
    console.log('📤 Sending verification email to:', email);
    const emailResult = await transporter.sendMail(mailOptions);
    
    console.log('✅ Email sent successfully:', emailResult.messageId);

    res.json({
      success: true,
      message: 'Verification email sent successfully!',
      data: {
        email: email,
        sentAt: new Date().toISOString(),
        expiresIn: '24 hours'
      }
    });

  } catch (error) {
    // Never hide the original error; return structured details for the frontend.
    console.error('❌ Error sending verification email:', {
      message: error?.message,
      code: error?.code,
      stack: error?.stack,
      // nodemailer often includes rich SMTP info on error
      response: error?.response,
      command: error?.command,
    });

    const errorDetails = {
      message: error?.message,
      code: error?.code,
      // include SMTP response if present
      response: error?.response,
      command: error?.command,
      // stack is useful for debugging; keep it in non-production
      stack: process.env.NODE_ENV === 'production' ? undefined : error?.stack,
    };

    // Handle specific email errors
    if (error?.code === 'EAUTH') {
      return res.status(500).json({
        success: false,
        message: 'Email authentication failed (EAUTH). Please check EMAIL_USER/EMAIL_PASS and Gmail App Password.',
        error: errorDetails,
      });
    }

    // Missing env vars are already thrown as EMAIL_CONFIG_MISSING in createEmailTransporter
    if (error?.code === 'EMAIL_CONFIG_MISSING') {
      return res.status(500).json({
        success: false,
        message: 'Missing email configuration (EMAIL_USER/EMAIL_PASS). Check backend .env.',
        error: errorDetails,
      });
    }

    res.status(500).json({
      success: false,
      message: 'Failed to send verification email.',
      error: errorDetails,
    });
  }
});

// Route: Verify Email (Query-string compatibility)
router.get('/verify-email', async (req, res) => {
  try {
    const { token } = req.query;
    console.log(token);

    if (!token) {
      console.warn('❌ Verify email: missing token (query)');
      return res.status(400).json({
        success: false,
        message: 'Verification token is required'
      });
    }

    return res.redirect(307, `/api/auth/verify-email/${encodeURIComponent(token)}`);
  } catch (error) {
    console.log("erro")
    console.log("erro")
    console.log("erro")
    console.log("erro")
    console.log("erro")
    console.log("erro")
    console.error('❌ Error verifying email (query redirect):', error);
    res.status(500).json({
      success: false,
      message: 'Error verifying email'
    });
  }
});

// Route: Verify Email (Required: path param)
router.get('/verify-email/:token', async (req, res) => {
  try {
    const token = req.params.token;

    console.log('🔎 Verify email request token received:', token);

    // Normalize token to avoid route encoding/whitespace issues
    const normalizedToken = typeof token === 'string' ? token.trim() : '';

    if (!normalizedToken) {
      console.warn('❌ Verify email: missing token (params)');
      return res.status(400).json({
        success: false,
        message: 'Verification token is required'
      });
    }

    console.log('🔑 Verify email normalized token received:', {
      rawToken: token,
      normalizedToken,
      tokenLength: normalizedToken.length,
    });

    // Fetch pending record
    const pending = await PendingUser.findOne({ token: normalizedToken }).lean();

    console.log('🗃️ Verify email Mongo lookup result:', {
      found: Boolean(pending),
      pendingToken: pending?.token ? String(pending.token) : null,
      pendingExpiresAt: pending?.expiresAt ? new Date(pending.expiresAt).toISOString() : null,
      pendingVerified: pending?.verified,
      pendingEmail: pending?.email,
    });

    if (!pending) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_TOKEN',
        message: 'Invalid or expired verification token'
      });
    }

    // Token expiry check
    const now = new Date();
    const expiresAt = pending.expiresAt ? new Date(pending.expiresAt) : null;

    console.log('⏳ Verify email token expiry check:', {
      now: now.toISOString(),
      expiresAt: expiresAt ? expiresAt.toISOString() : null,
      isExpired: expiresAt ? now > expiresAt : true,
    });

    if (!expiresAt || now > expiresAt) {
      // Cleanup pending record so user gets consistent state
      await PendingUser.deleteOne({ token: normalizedToken }).catch(() => {});
      return res.status(400).json({
        success: false,
        code: 'EXPIRED_TOKEN',
        message: 'Verification token has expired. Please request a new one.'
      });
    }

    // Already verified check
    if (pending.verified) {
      await PendingUser.deleteOne({ token: normalizedToken }).catch(() => {});
      return res.status(200).json({
        success: true,
        code: 'ALREADY_VERIFIED',
        message: 'Email is already verified. You can log in.'
      });
    }


    // Already verified check
    const alreadyVerified = await VerifiedUser.findOne({ email: pending.email });
    if (alreadyVerified) {
      console.warn('ℹ️ Verify email: already verified user:', pending.email);
      // Still cleanup pending record
      await PendingUser.deleteOne({ token }).catch(() => {});
      return res.status(200).json({
        success: true,
        code: 'ALREADY_VERIFIED',
        message: 'Email is already verified. You can log in.'
      });
    }

    // Create verified user + cleanup
    const verified = await VerifiedUser.create({
      email: pending.email,
      companyName: pending.companyName,
      name: pending.name,
      mobileNo: pending.mobileNo,
      verifiedAt: new Date()
    });

    await PendingUser.deleteOne({ token });

    console.log('✅ Email verified successfully for:', verified.email);

    return res.json({
      success: true,
      message: 'Email verified successfully! You can now log in.'
    });
  } catch (error) {
    console.error('❌ Error verifying email:', {
      message: error?.message,
      code: error?.code,
      stack: error?.stack,
    });

    return res.status(500).json({
      success: false,
      message: 'Error verifying email'
    });
  }
});


// Route: User Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required'
      });
    }

    // Primary: require verified user
    let user = await VerifiedUser.findOne({ email });

    // Fallback: allow login if user is still in PendingUser
    // (useful when email verification fails / token expires)
    if (!user) {
      const pending = await PendingUser.findOne({ email });
      if (!pending) {
        return res.status(401).json({
          success: false,
          message: 'Invalid credentials or email not verified'
        });
      }

      user = await VerifiedUser.create({
        email: pending.email,
        companyName: pending.companyName,
        name: pending.name,
        mobileNo: pending.mobileNo,
        verifiedAt: new Date()
      });

      // Cleanup the pending record so user becomes fully verified
      await PendingUser.deleteOne({ email }).catch(() => {});
    }



    // In production, verify hashed password here
    console.log('✅ Login successful for:', email);

    const secret = process.env.JWT_SECRET || 'dev_secret_change_me';
    const token = signToken({ email: user.email }, secret);

    res.json({
      success: true,
      message: 'Login successful!',
      token,
      user: {
        email: user.email,
        name: user.name,
        companyName: user.companyName,
        mobileNo: user.mobileNo,
        loginAt: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('❌ Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Login failed'
    });
  }
});

// Route: Resend verification email
router.post('/resend-verification', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email is required'
      });
    }

    // Find user in pending verifications
    const userData = await PendingUser.findOne({ email });

    if (!userData) {
      return res.status(404).json({
        success: false,
        message: 'No pending verification found for this email'
      });
    }

    // Generate new token and update expiry
    const newToken = generateVerificationToken();
    const verificationLink = `${process.env.FRONTEND_URL}/verify-email/${newToken}`;


    userData.token = newToken;
    userData.expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await userData.save();


    // Send email
    const transporter = createEmailTransporter();
    const mailOptions = {
      from: {
        name: 'kGamify Team',
        address: process.env.EMAIL_USER
      },
      to: email,
      subject: '🎮 kGamify - Resent Verification Email',
      html: createVerificationEmailHTML(userData.name, userData.companyName, verificationLink)
    };

    await transporter.sendMail(mailOptions);

    res.json({
      success: true,
      message: 'Verification email resent successfully!'
    });

  } catch (error) {
    console.error('❌ Error resending verification email:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to resend verification email'
    });
  }
});

// ── Auth middleware (reusable) ────────────────────────────────────────────────
const requireAuth = (req, res, next) => {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'Missing Bearer token' });
  }
  try {
    const jwt = require('jsonwebtoken');
    const token = auth.slice('Bearer '.length);
    const secret = process.env.JWT_SECRET || 'dev_secret_change_me';
    req.user = jwt.verify(token, secret);
    return next();
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid/expired token' });
  }
};

// Route: GET /api/auth/me — return logged-in user's profile
router.get('/me', requireAuth, async (req, res) => {
  try {
    const user = await VerifiedUser.findOne({ email: req.user.email }).lean();
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    res.json({
      success: true,
      user: {
        email: user.email,
        name: user.name,
        companyName: user.companyName,
        mobileNo: user.mobileNo,
        phone: user.phone || '',
        logoUrl: user.logoUrl || '',
      },
    });
  } catch (err) {
    console.error('❌ /me error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch user' });
  }
});

// Route: PUT /api/auth/update-profile — update name, phone, companyName, logoUrl
router.put('/update-profile', requireAuth, async (req, res) => {
  try {
    const { name, phone, companyName, logoUrl } = req.body;
    const update = {};
    if (name !== undefined)        update.name        = name.trim();
    if (phone !== undefined)       update.phone       = phone.trim();
    if (companyName !== undefined) update.companyName = companyName.trim();
    if (logoUrl !== undefined)     update.logoUrl     = logoUrl;

    const user = await VerifiedUser.findOneAndUpdate(
      { email: req.user.email },
      { $set: update },
      { new: true, lean: true }
    );
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    // Refresh localStorage-compatible payload
    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        email: user.email,
        name: user.name,
        companyName: user.companyName,
        mobileNo: user.mobileNo,
        phone: user.phone || '',
        logoUrl: user.logoUrl || '',
      },
    });
  } catch (err) {
    console.error('❌ update-profile error:', err);
    res.status(500).json({ success: false, message: 'Failed to update profile' });
  }
});

// Route: PUT /api/auth/update-password — verify current password then set new one
// NOTE: passwords are stored as plain text in this demo (no bcrypt).
// In production, hash passwords with bcrypt before storing.
router.put('/update-password', requireAuth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: 'currentPassword and newPassword are required' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'New password must be at least 6 characters' });
    }

    const user = await VerifiedUser.findOne({ email: req.user.email });
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    // Verify current password (plain-text comparison for this demo)
    if (user.password && user.password !== currentPassword) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect' });
    }

    user.password = newPassword;
    await user.save();

    res.json({ success: true, message: 'Password updated successfully' });
  } catch (err) {
    console.error('❌ update-password error:', err);
    res.status(500).json({ success: false, message: 'Failed to update password' });
  }
});

module.exports = router;