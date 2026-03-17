// src/services/emailService.js
const nodemailer = require('nodemailer');
const logger = require('../config/logger');

const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT) || 587,
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
};

const baseTemplate = (content) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>FinanceAI</title>
  <style>
    body { margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #0f0f1a; }
    .wrapper { max-width: 600px; margin: 0 auto; padding: 40px 20px; }
    .card { background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); border-radius: 16px; padding: 40px; border: 1px solid rgba(99,102,241,0.2); }
    .logo { text-align: center; margin-bottom: 32px; }
    .logo-text { font-size: 28px; font-weight: 800; background: linear-gradient(135deg, #6366f1, #8b5cf6); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
    .logo-sub { color: #94a3b8; font-size: 12px; margin-top: 4px; }
    h1 { color: #f1f5f9; font-size: 24px; margin: 0 0 16px; }
    p { color: #94a3b8; font-size: 15px; line-height: 1.6; margin: 0 0 16px; }
    .highlight { color: #6366f1; font-weight: 600; }
    .btn { display: inline-block; padding: 14px 28px; background: linear-gradient(135deg, #6366f1, #8b5cf6); color: white; text-decoration: none; border-radius: 10px; font-weight: 600; font-size: 15px; margin: 16px 0; }
    .divider { border: none; border-top: 1px solid rgba(255,255,255,0.05); margin: 24px 0; }
    .footer { text-align: center; color: #475569; font-size: 12px; margin-top: 24px; }
    .stat-box { background: rgba(99,102,241,0.1); border: 1px solid rgba(99,102,241,0.2); border-radius: 10px; padding: 16px; margin: 8px 0; }
    .stat-label { color: #94a3b8; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; }
    .stat-value { color: #f1f5f9; font-size: 22px; font-weight: 700; margin-top: 4px; }
    .warning { background: rgba(245,158,11,0.1); border-left: 4px solid #f59e0b; padding: 16px; border-radius: 8px; }
    .danger { background: rgba(239,68,68,0.1); border-left: 4px solid #ef4444; padding: 16px; border-radius: 8px; }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="card">
      <div class="logo">
        <div class="logo-text">⚡ FinanceAI</div>
        <div class="logo-sub">AI-Powered Financial Intelligence</div>
      </div>
      ${content}
      <hr class="divider">
      <div class="footer">
        <p>© ${new Date().getFullYear()} FinanceAI. All rights reserved.</p>
        <p>You're receiving this because you have an account with FinanceAI.</p>
      </div>
    </div>
  </div>
</body>
</html>`;

const sendEmail = async (to, subject, html) => {
  if (!process.env.SMTP_USER || process.env.SMTP_USER === 'your_email@gmail.com') {
    logger.warn('SMTP not configured – skipping email to:', to);
    return;
  }
  try {
    const transporter = createTransporter();
    await transporter.sendMail({
      from: process.env.SMTP_FROM || `FinanceAI <${process.env.SMTP_USER}>`,
      to,
      subject,
      html,
    });
    logger.info(`Email sent to ${to}: ${subject}`);
  } catch (err) {
    logger.error('Email send failed:', err.message);
    throw err;
  }
};

const sendWelcomeEmail = async (email, name) => {
  const content = `
    <h1>Welcome to FinanceAI, ${name}! 🎉</h1>
    <p>You've joined the future of personal finance management. Your AI-powered financial companion is ready to help you achieve your financial goals.</p>
    <p>Here's what you can do with FinanceAI:</p>
    <p>✅ <span class="highlight">Smart Transaction Tracking</span> – AI auto-categorizes your expenses</p>
    <p>✅ <span class="highlight">Voice Entry</span> – Just speak your transactions</p>
    <p>✅ <span class="highlight">Receipt Scanning</span> – Upload receipts for instant parsing</p>
    <p>✅ <span class="highlight">ML Forecasting</span> – Predict next 30 days of spending</p>
    <p>✅ <span class="highlight">Smart Insights</span> – Get personalized financial recommendations</p>
    <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}" class="btn">Go to Dashboard →</a>
    <p style="font-size: 13px; color: #64748b;">Need help? Our AI assistant is available 24/7 inside the platform.</p>`;
  await sendEmail(email, '🎉 Welcome to FinanceAI – Your AI Financial Companion', baseTemplate(content));
};

const sendBudgetAlert = async (email, name, category, spent, budget, pct) => {
  const isOver = pct >= 100;
  const content = `
    <h1>${isOver ? '🚨 Budget Exceeded' : '⚠️ Budget Alert'}</h1>
    <p>Hi ${name},</p>
    <p>Your <span class="highlight">${category}</span> budget ${isOver ? 'has been exceeded' : `has reached ${pct}%`}.</p>
    <div class="${isOver ? 'danger' : 'warning'}">
      <div class="stat-label">CATEGORY</div>
      <div class="stat-value">${category}</div>
    </div>
    <div class="stat-box">
      <div class="stat-label">SPENT</div>
      <div class="stat-value">₹${spent.toLocaleString()}</div>
    </div>
    <div class="stat-box">
      <div class="stat-label">BUDGET LIMIT</div>
      <div class="stat-value">₹${budget.toLocaleString()}</div>
    </div>
    <p>Consider reviewing your spending in this category.</p>
    <a href="${process.env.FRONTEND_URL}/budgets" class="btn">View Budgets →</a>`;
  await sendEmail(email, `${isOver ? '🚨' : '⚠️'} Budget Alert – ${category}`, baseTemplate(content));
};

const sendMonthlySummary = async (email, name, data) => {
  const content = `
    <h1>📊 Your Monthly Financial Summary</h1>
    <p>Hi ${name}, here's how your finances looked last month:</p>
    <div class="stat-box">
      <div class="stat-label">TOTAL INCOME</div>
      <div class="stat-value" style="color:#4ade80">₹${data.income?.toLocaleString() || 0}</div>
    </div>
    <div class="stat-box">
      <div class="stat-label">TOTAL EXPENSES</div>
      <div class="stat-value" style="color:#f87171">₹${data.expense?.toLocaleString() || 0}</div>
    </div>
    <div class="stat-box">
      <div class="stat-label">NET SAVINGS</div>
      <div class="stat-value" style="color:#818cf8">₹${((data.income || 0) - (data.expense || 0)).toLocaleString()}</div>
    </div>
    <p>Top spending category: <span class="highlight">${data.topCategory || 'N/A'}</span></p>
    <a href="${process.env.FRONTEND_URL}/reports" class="btn">View Full Report →</a>`;
  await sendEmail(email, '📊 Your Monthly Financial Summary – FinanceAI', baseTemplate(content));
};

module.exports = { sendWelcomeEmail, sendBudgetAlert, sendMonthlySummary, sendEmail };
