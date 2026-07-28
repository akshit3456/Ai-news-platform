const nodemailer = require('nodemailer');

function hasSmtpConfig() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

async function sendInviteEmail({ to, platformUrl, loginUrl, signupUrl, inviterName }) {
  const subject = 'You are invited to AI News Platform';
  const text = `${inviterName} invited you to AI News Platform.

Open the platform: ${platformUrl}
Log in: ${loginUrl}
Sign up: ${signupUrl}

Create an account with this email, or log in if you already have one.`;

  const html = `
    <p><strong>${inviterName}</strong> invited you to <strong>AI News Platform</strong>.</p>
    <p><a href="${platformUrl}">Open the platform</a></p>
    <p>
      <a href="${loginUrl}">Log in</a>
      &nbsp;·&nbsp;
      <a href="${signupUrl}">Sign up</a>
    </p>
    <p style="color:#666">Create an account with this email, or log in if you already have one.</p>
  `;

  if (!hasSmtpConfig()) {
    console.log('\n--- Invite email (SMTP not configured) ---');
    console.log(`To: ${to}`);
    console.log(`Subject: ${subject}`);
    console.log(text);
    console.log('------------------------------------------\n');
    return { delivered: false, logged: true };
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to,
    subject,
    text,
    html,
  });

  return { delivered: true, logged: false };
}

module.exports = { sendInviteEmail };
