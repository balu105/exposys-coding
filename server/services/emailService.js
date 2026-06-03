import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host:   process.env.EMAIL_HOST || 'smtp.gmail.com',
  port:   parseInt(process.env.EMAIL_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

const FROM = process.env.EMAIL_FROM || 'Exposys SecureCode <noreply@exposysdatalabs.com>';

export const sendVerificationEmail = async (to, name, token) => {
  const link = `${process.env.CLIENT_URL}/verify-email?token=${token}`;
  await transporter.sendMail({
    from: FROM, to,
    subject: 'Verify your Exposys SecureCode account',
    html: `
      <div style="font-family:Inter,sans-serif;max-width:520px;margin:auto;background:#F8FAFF;padding:32px;border-radius:16px;border:1px solid #E2E8F0;">
        <h2 style="color:#2563EB;margin-bottom:8px;">Welcome, ${name}!</h2>
        <p style="color:#475569;">Click below to verify your email and activate your account.</p>
        <a href="${link}" style="display:inline-block;margin:24px 0;padding:14px 32px;background:linear-gradient(135deg,#2563EB,#7C3AED);color:#fff;border-radius:12px;font-weight:700;text-decoration:none;">Verify Email</a>
        <p style="color:#94A3B8;font-size:12px;">This link expires in 24 hours. If you didn't register, ignore this email.</p>
        <p style="color:#CBD5E1;font-size:11px;margin-top:24px;">© 2026 Exposys Data Labs</p>
      </div>`,
  });
};

export const sendPasswordResetEmail = async (to, name, token) => {
  const link = `${process.env.CLIENT_URL}/reset-password?token=${token}`;
  await transporter.sendMail({
    from: FROM, to,
    subject: 'Reset your Exposys SecureCode password',
    html: `
      <div style="font-family:Inter,sans-serif;max-width:520px;margin:auto;background:#F8FAFF;padding:32px;border-radius:16px;border:1px solid #E2E8F0;">
        <h2 style="color:#2563EB;">Password Reset</h2>
        <p style="color:#475569;">Hi ${name}, click below to reset your password.</p>
        <a href="${link}" style="display:inline-block;margin:24px 0;padding:14px 32px;background:linear-gradient(135deg,#2563EB,#7C3AED);color:#fff;border-radius:12px;font-weight:700;text-decoration:none;">Reset Password</a>
        <p style="color:#94A3B8;font-size:12px;">This link expires in 1 hour. If you didn't request a reset, ignore this email.</p>
      </div>`,
  });
};

export const sendTestAssignmentEmail = async (to, name, testTitle, startTime) => {
  await transporter.sendMail({
    from: FROM, to,
    subject: `You've been assigned: ${testTitle}`,
    html: `
      <div style="font-family:Inter,sans-serif;max-width:520px;margin:auto;background:#F8FAFF;padding:32px;border-radius:16px;border:1px solid #E2E8F0;">
        <h2 style="color:#2563EB;">Test Assigned 🎯</h2>
        <p style="color:#475569;">Hi ${name}, you have been assigned a new coding assessment:</p>
        <div style="background:#EFF6FF;padding:16px;border-radius:12px;margin:16px 0;border:1px solid #BFDBFE;">
          <p style="font-weight:700;color:#1E40AF;margin:0;">${testTitle}</p>
          ${startTime ? `<p style="color:#3B82F6;margin:4px 0;font-size:14px;">Starts: ${new Date(startTime).toLocaleString()}</p>` : ''}
        </div>
        <a href="${process.env.CLIENT_URL}/dashboard" style="display:inline-block;padding:14px 32px;background:linear-gradient(135deg,#2563EB,#7C3AED);color:#fff;border-radius:12px;font-weight:700;text-decoration:none;">View Dashboard</a>
      </div>`,
  });
};
