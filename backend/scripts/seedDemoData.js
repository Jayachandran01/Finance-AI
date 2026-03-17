'use strict';
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

const USER_EMAIL = 'jayachandranvenkatesh01@gmail.com';
const USER_PASSWORD = 'Pass@123';
const USER_NAME = 'Jayachandran Venkatesh';

const log = (msg) => console.log(`[SEED] ${msg}`);

const run = async () => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    log('=== Starting Production Data Seed ===');

    // ── STEP 1: Create/Update User ──
    const hashedPassword = await bcrypt.hash(USER_PASSWORD, 12);
    const userResult = await client.query(`
      INSERT INTO users (name, email, password, role, currency, timezone, email_notifications)
      VALUES ($1, $2, $3, 'user', 'INR', 'Asia/Kolkata', true)
      ON CONFLICT (email) DO UPDATE
        SET name = EXCLUDED.name,
            password = EXCLUDED.password,
            currency = 'INR',
            timezone = 'Asia/Kolkata',
            updated_at = NOW()
      RETURNING id
    `, [USER_NAME, USER_EMAIL, hashedPassword]);
    const userId = userResult.rows[0].id;
    log(`User ready: ${USER_EMAIL} (id: ${userId})`);

    // ── STEP 2: Clear existing user data ──
    await client.query(`DELETE FROM notifications WHERE user_id=$1`, [userId]);
    await client.query(`DELETE FROM budget_history WHERE user_id=$1`, [userId]);
    await client.query(`DELETE FROM budgets WHERE user_id=$1`, [userId]);
    await client.query(`DELETE FROM savings_goals WHERE user_id=$1`, [userId]);
    await client.query(`DELETE FROM transactions WHERE user_id=$1`, [userId]);
    await client.query(`DELETE FROM categories WHERE user_id=$1`, [userId]);
    await client.query(`DELETE FROM financial_profiles WHERE user_id=$1`, [userId]);
    log('Cleared existing data');

    // ── STEP 3: Categories ──
    const categories = [
      { name:'Salary',           type:'income',  color:'#22c55e', icon:'briefcase' },
      { name:'Freelance',        type:'income',  color:'#3b82f6', icon:'code' },
      { name:'Investments',      type:'income',  color:'#14b8a6', icon:'trending-up' },
      { name:'Bonus',            type:'income',  color:'#f59e0b', icon:'gift' },
      { name:'Interest',         type:'income',  color:'#a855f7', icon:'percent' },
      { name:'Dividends',        type:'income',  color:'#ec4899', icon:'bar-chart' },
      { name:'Business',         type:'income',  color:'#6366f1', icon:'building' },
      { name:'Rental Income',    type:'income',  color:'#f97316', icon:'home' },
      { name:'Rent',             type:'expense', color:'#ef4444', icon:'home' },
      { name:'Groceries',        type:'expense', color:'#22c55e', icon:'shopping-cart' },
      { name:'Food',             type:'expense', color:'#f97316', icon:'utensils' },
      { name:'Transportation',   type:'expense', color:'#3b82f6', icon:'car' },
      { name:'Utilities',        type:'expense', color:'#8b5cf6', icon:'zap' },
      { name:'Shopping',         type:'expense', color:'#f43f5e', icon:'shopping-bag' },
      { name:'Health',           type:'expense', color:'#10b981', icon:'heart' },
      { name:'Entertainment',    type:'expense', color:'#ec4899', icon:'film' },
      { name:'Insurance',        type:'expense', color:'#6366f1', icon:'shield' },
      { name:'Travel',           type:'expense', color:'#0ea5e9', icon:'plane' },
      { name:'Subscriptions',    type:'expense', color:'#a855f7', icon:'repeat' },
      { name:'Personal Care',    type:'expense', color:'#e879f9', icon:'user' },
      { name:'Bills',            type:'expense', color:'#94a3b8', icon:'file-text' },
      { name:'Gifts',            type:'expense', color:'#fb7185', icon:'gift' },
      { name:'Education',        type:'expense', color:'#38bdf8', icon:'book' },
      { name:'EMI',              type:'expense', color:'#f59e0b', icon:'credit-card' },
      { name:'SIP',              type:'expense', color:'#14b8a6', icon:'trending-up' },
      { name:'Fuel',             type:'expense', color:'#84cc16', icon:'droplet' },
      { name:'Medical',          type:'expense', color:'#ef4444', icon:'activity' },
      { name:'Electronics',      type:'expense', color:'#60a5fa', icon:'smartphone' },
      { name:'Fitness',          type:'expense', color:'#34d399', icon:'activity' },
      { name:'Home Maintenance', type:'expense', color:'#a78bfa', icon:'tool' },
      { name:'Charity',          type:'expense', color:'#f472b6', icon:'heart' },
      { name:'Dining',           type:'expense', color:'#fb923c', icon:'coffee' },
      { name:'Clothing',         type:'expense', color:'#c084fc', icon:'tag' },
      { name:'Other',            type:'expense', color:'#64748b', icon:'more-horizontal' },
    ];
    for (const c of categories) {
      await client.query(`
        INSERT INTO categories (user_id,name,type,color,icon,is_default)
        VALUES ($1,$2,$3,$4,$5,true)
      `, [userId, c.name, c.type, c.color, c.icon]);
    }
    log(`${categories.length} categories inserted`);

    // ── STEP 4: Financial Profile ──
    await client.query(`
      INSERT INTO financial_profiles (user_id, monthly_income, savings_target_pct, risk_profile, financial_goals)
      VALUES ($1, 90000, 30, 'moderate', $2)
    `, [userId, JSON.stringify([
      'Buy a house in Bangalore by 2029',
      'Build ₹2 Crore corpus by 2035',
      'Early retirement by age 45',
      'Children education fund - ₹50L',
      'Annual international vacation budget'
    ])]);
    log('Financial profile created');

    // ── STEP 5: Transactions ──
    const txns = [
      // APR 2025
      { date:'2025-04-01', type:'income',  amount:75000, desc:'Monthly Salary - Tech Solutions Pvt Ltd',     cat:'Salary',        src:'manual',  conf:0.99, notes:'April salary credited via NEFT',         method:'NetBanking' },
      { date:'2025-04-02', type:'expense', amount:649,   desc:'Netflix Premium Subscription',                cat:'Subscriptions', src:'manual',  conf:0.97, notes:'Monthly OTT plan',                        method:'Card' },
      { date:'2025-04-02', type:'expense', amount:119,   desc:'Spotify Premium Music',                       cat:'Subscriptions', src:'manual',  conf:0.98, notes:'Family plan split',                       method:'Card' },
      { date:'2025-04-05', type:'expense', amount:18000, desc:'Monthly Rent - Koramangala 2BHK',             cat:'Rent',          src:'manual',  conf:0.99, notes:'Paid to Mr. Rajan via UPI',              method:'UPI' },
      { date:'2025-04-05', type:'expense', amount:599,   desc:'Airtel Postpaid Bill',                        cat:'Utilities',     src:'manual',  conf:0.96, notes:'Unlimited data plan',                     method:'UPI' },
      { date:'2025-04-07', type:'expense', amount:10000, desc:'SIP - Axis Bluechip Fund',                    cat:'SIP',           src:'manual',  conf:0.99, notes:'Folio #AX12345, auto-debit',             method:'NetBanking' },
      { date:'2025-04-08', type:'expense', amount:1450,  desc:'BESCOM Electricity Bill',                     cat:'Utilities',     src:'receipt', conf:0.95, notes:'220 units consumed',                      method:'UPI' },
      { date:'2025-04-10', type:'income',  amount:15000, desc:'Freelance - UI/UX Dashboard Project',         cat:'Freelance',     src:'manual',  conf:0.98, notes:'StartupHub client payment',              method:'NetBanking' },
      { date:'2025-04-10', type:'expense', amount:8500,  desc:'HDFC Car Loan EMI',                           cat:'EMI',           src:'manual',  conf:0.99, notes:'Maruti Swift, EMI #18 of 60',            method:'NetBanking' },
      { date:'2025-04-12', type:'expense', amount:3800,  desc:'BigBasket Monthly Groceries',                 cat:'Groceries',     src:'receipt', conf:0.94, notes:'Staples + vegetables + dairy',            method:'UPI' },
      { date:'2025-04-14', type:'expense', amount:850,   desc:'Zomato Weekend Dinner',                       cat:'Food',          src:'manual',  conf:0.93, notes:'BBQ Nation order',                        method:'UPI' },
      { date:'2025-04-15', type:'expense', amount:2500,  desc:'LIC Quarterly Premium',                       cat:'Insurance',     src:'manual',  conf:0.98, notes:'Policy #LIC-7654321',                    method:'NetBanking' },
      { date:'2025-04-18', type:'expense', amount:2200,  desc:'Ola/Uber Office Commute',                     cat:'Transportation',src:'manual',  conf:0.91, notes:'Weekly rides avg',                        method:'UPI' },
      { date:'2025-04-20', type:'expense', amount:650,   desc:'Swiggy Lunch Orders',                         cat:'Food',          src:'manual',  conf:0.92, notes:'Office day orders',                       method:'UPI' },
      { date:'2025-04-22', type:'expense', amount:3200,  desc:'Amazon - Home Accessories',                   cat:'Shopping',      src:'receipt', conf:0.93, notes:'Curtains + kitchen items',                method:'Card' },
      // MAY 2025
      { date:'2025-05-01', type:'income',  amount:75000, desc:'Monthly Salary - Tech Solutions Pvt Ltd',     cat:'Salary',        src:'manual',  conf:0.99, notes:'May salary',                             method:'NetBanking' },
      { date:'2025-05-02', type:'expense', amount:649,   desc:'Netflix Premium',                             cat:'Subscriptions', src:'manual',  conf:0.97, notes:'',                                        method:'Card' },
      { date:'2025-05-05', type:'expense', amount:18000, desc:'Monthly Rent - Koramangala',                  cat:'Rent',          src:'manual',  conf:0.99, notes:'',                                        method:'UPI' },
      { date:'2025-05-07', type:'expense', amount:10000, desc:'SIP - Axis Bluechip Fund',                    cat:'SIP',           src:'manual',  conf:0.99, notes:'Auto-debit',                              method:'NetBanking' },
      { date:'2025-05-08', type:'expense', amount:1680,  desc:'BESCOM Electricity - High AC Usage',          cat:'Utilities',     src:'receipt', conf:0.95, notes:'Summer, 248 units',                       method:'UPI' },
      { date:'2025-05-10', type:'expense', amount:8500,  desc:'HDFC Car Loan EMI',                           cat:'EMI',           src:'manual',  conf:0.99, notes:'#19 of 60',                               method:'NetBanking' },
      { date:'2025-05-10', type:'expense', amount:4200,  desc:'Reliance Smart Grocery',                      cat:'Groceries',     src:'receipt', conf:0.93, notes:'Bulk buy with offer',                     method:'Card' },
      { date:'2025-05-15', type:'income',  amount:12000, desc:'Freelance - Mobile App Testing',              cat:'Freelance',     src:'manual',  conf:0.97, notes:'QA project for fintech',                 method:'NetBanking' },
      { date:'2025-05-17', type:'expense', amount:1200,  desc:'Client Lunch - Taj Vivanta',                  cat:'Food',          src:'manual',  conf:0.91, notes:'Business meeting',                        method:'Card' },
      { date:'2025-05-18', type:'expense', amount:500,   desc:'Salon - Haircut & Grooming',                  cat:'Personal Care', src:'manual',  conf:0.95, notes:'Monthly grooming',                        method:'Cash' },
      { date:'2025-05-20', type:'expense', amount:1800,  desc:'Uber Rides - Office & Weekend',               cat:'Transportation',src:'manual',  conf:0.91, notes:'',                                        method:'UPI' },
      { date:'2025-05-24', type:'expense', amount:2800,  desc:'Barbeque Nation - Weekend Family Brunch',     cat:'Food',          src:'receipt', conf:0.96, notes:'Family outing',                           method:'Card' },
      { date:'2025-05-25', type:'expense', amount:1500,  desc:'Apollo Pharmacy',                             cat:'Health',        src:'receipt', conf:0.97, notes:'Monthly medicines + vitamins',            method:'UPI' },
      // JUN 2025
      { date:'2025-06-01', type:'income',  amount:75000, desc:'Monthly Salary - Tech Solutions Pvt Ltd',     cat:'Salary',        src:'manual',  conf:0.99, notes:'June salary',                            method:'NetBanking' },
      { date:'2025-06-05', type:'expense', amount:18000, desc:'Monthly Rent',                                cat:'Rent',          src:'manual',  conf:0.99, notes:'',                                        method:'UPI' },
      { date:'2025-06-07', type:'expense', amount:10000, desc:'SIP - Axis Bluechip Fund',                    cat:'SIP',           src:'manual',  conf:0.99, notes:'',                                        method:'NetBanking' },
      { date:'2025-06-08', type:'expense', amount:1550,  desc:'Electricity Bill',                            cat:'Utilities',     src:'receipt', conf:0.95, notes:'',                                        method:'UPI' },
      { date:'2025-06-10', type:'expense', amount:8500,  desc:'HDFC Car Loan EMI',                           cat:'EMI',           src:'manual',  conf:0.99, notes:'#20 of 60',                               method:'NetBanking' },
      { date:'2025-06-10', type:'expense', amount:3600,  desc:'Grocery Shopping',                            cat:'Groceries',     src:'receipt', conf:0.93, notes:'',                                        method:'Card' },
      { date:'2025-06-12', type:'income',  amount:20000, desc:'Freelance - E-commerce Website Dev',          cat:'Freelance',     src:'manual',  conf:0.98, notes:'Shopify store',                          method:'NetBanking' },
      { date:'2025-06-19', type:'expense', amount:18000, desc:'Goa Vacation - Flight & Hotel',               cat:'Travel',        src:'receipt', conf:0.97, notes:'IndiGo BLR-GOI RT + OYO 3N',            method:'Card' },
      { date:'2025-06-20', type:'income',  amount:3500,  desc:'HDFC Mutual Fund Dividend Credit',            cat:'Dividends',     src:'manual',  conf:0.99, notes:'Quarterly dividend',                     method:'NetBanking' },
      { date:'2025-06-20', type:'expense', amount:4500,  desc:'Goa - Restaurants & Beach Activities',        cat:'Food',          src:'manual',  conf:0.91, notes:'Beach shacks + nightlife',               method:'Cash' },
      { date:'2025-06-25', type:'expense', amount:2400,  desc:'Transportation - Rides',                      cat:'Transportation',src:'manual',  conf:0.91, notes:'',                                        method:'UPI' },
      // JUL 2025
      { date:'2025-07-01', type:'income',  amount:78000, desc:'Monthly Salary - Increment Applied',          cat:'Salary',        src:'manual',  conf:0.99, notes:'Annual increment 4%',                    method:'NetBanking' },
      { date:'2025-07-05', type:'expense', amount:18000, desc:'Monthly Rent',                                cat:'Rent',          src:'manual',  conf:0.99, notes:'',                                        method:'UPI' },
      { date:'2025-07-07', type:'expense', amount:10000, desc:'SIP - Axis Bluechip Fund',                    cat:'SIP',           src:'manual',  conf:0.99, notes:'',                                        method:'NetBanking' },
      { date:'2025-07-08', type:'expense', amount:1890,  desc:'Electricity Bill - Peak Summer',              cat:'Utilities',     src:'receipt', conf:0.95, notes:'260 units',                               method:'UPI' },
      { date:'2025-07-10', type:'expense', amount:8500,  desc:'HDFC Car Loan EMI',                           cat:'EMI',           src:'manual',  conf:0.99, notes:'#21 of 60',                               method:'NetBanking' },
      { date:'2025-07-12', type:'expense', amount:4800,  desc:'Grocery + Fruits',                            cat:'Groceries',     src:'receipt', conf:0.93, notes:'',                                        method:'Card' },
      { date:'2025-07-13', type:'expense', amount:2100,  desc:'Weekend Restaurant Dining',                   cat:'Food',          src:'manual',  conf:0.91, notes:'',                                        method:'Card' },
      { date:'2025-07-15', type:'expense', amount:4999,  desc:'Udemy Course - Full Stack Dev',               cat:'Education',     src:'receipt', conf:0.98, notes:'React + Node + AWS',                     method:'Card' },
      { date:'2025-07-18', type:'income',  amount:18000, desc:'Freelance - React Analytics Dashboard',       cat:'Freelance',     src:'manual',  conf:0.97, notes:'FinTech client',                         method:'NetBanking' },
      { date:'2025-07-22', type:'expense', amount:2700,  desc:'Transportation - Rides & Fuel',               cat:'Transportation',src:'manual',  conf:0.91, notes:'',                                        method:'UPI' },
      { date:'2025-07-30', type:'expense', amount:6500,  desc:'Amazon - Keyboard & Monitor Stand',           cat:'Electronics',   src:'receipt', conf:0.96, notes:'WFH setup upgrade',                      method:'Card' },
      // AUG 2025 - Medical Spike
      { date:'2025-08-01', type:'income',  amount:78000, desc:'Monthly Salary',                              cat:'Salary',        src:'manual',  conf:0.99, notes:'',                                        method:'NetBanking' },
      { date:'2025-08-05', type:'expense', amount:18000, desc:'Monthly Rent',                                cat:'Rent',          src:'manual',  conf:0.99, notes:'',                                        method:'UPI' },
      { date:'2025-08-07', type:'expense', amount:10000, desc:'SIP - Axis Bluechip Fund',                    cat:'SIP',           src:'manual',  conf:0.99, notes:'',                                        method:'NetBanking' },
      { date:'2025-08-08', type:'expense', amount:1650,  desc:'Electricity Bill',                            cat:'Utilities',     src:'receipt', conf:0.95, notes:'',                                        method:'UPI' },
      { date:'2025-08-10', type:'expense', amount:8500,  desc:'HDFC Car Loan EMI',                           cat:'EMI',           src:'manual',  conf:0.99, notes:'#22 of 60',                               method:'NetBanking' },
      { date:'2025-08-10', type:'expense', amount:5200,  desc:'Grocery Shopping',                            cat:'Groceries',     src:'receipt', conf:0.93, notes:'',                                        method:'Card' },
      { date:'2025-08-15', type:'income',  amount:2800,  desc:'SBI Fixed Deposit Interest',                  cat:'Interest',      src:'manual',  conf:0.99, notes:'FD maturity interest',                   method:'NetBanking' },
      { date:'2025-08-18', type:'expense', amount:18500, desc:'Apollo Hospital - Emergency Surgery',         cat:'Medical',       src:'receipt', conf:0.99, notes:'Appendix surgery, 2d admit',             method:'Card' },
      { date:'2025-08-22', type:'expense', amount:4200,  desc:'Post-Surgery Medicines & Follow-up',          cat:'Health',        src:'receipt', conf:0.98, notes:'15-day course + 2 checkups',             method:'UPI' },
      { date:'2025-08-25', type:'expense', amount:3500,  desc:'Transportation during Recovery',              cat:'Transportation',src:'manual',  conf:0.90, notes:'Cabs to hospital',                        method:'UPI' },
      { date:'2025-08-28', type:'expense', amount:1800,  desc:'Food Delivery - Recovery Period',             cat:'Food',          src:'manual',  conf:0.91, notes:'',                                        method:'UPI' },
      // SEP 2025 - Travel Spike
      { date:'2025-09-01', type:'income',  amount:78000, desc:'Monthly Salary',                              cat:'Salary',        src:'manual',  conf:0.99, notes:'',                                        method:'NetBanking' },
      { date:'2025-09-05', type:'expense', amount:18000, desc:'Monthly Rent',                                cat:'Rent',          src:'manual',  conf:0.99, notes:'',                                        method:'UPI' },
      { date:'2025-09-07', type:'expense', amount:10000, desc:'SIP - Axis Bluechip Fund',                    cat:'SIP',           src:'manual',  conf:0.99, notes:'',                                        method:'NetBanking' },
      { date:'2025-09-08', type:'expense', amount:1200,  desc:'Electricity Bill',                            cat:'Utilities',     src:'receipt', conf:0.95, notes:'',                                        method:'UPI' },
      { date:'2025-09-08', type:'expense', amount:3200,  desc:'Grocery Shopping',                            cat:'Groceries',     src:'receipt', conf:0.93, notes:'',                                        method:'Card' },
      { date:'2025-09-10', type:'expense', amount:8500,  desc:'HDFC Car Loan EMI',                           cat:'EMI',           src:'manual',  conf:0.99, notes:'#23 of 60',                               method:'NetBanking' },
      { date:'2025-09-12', type:'income',  amount:25000, desc:'Freelance - Mobile App Development',          cat:'Freelance',     src:'manual',  conf:0.98, notes:'iOS + Android fintech app',              method:'NetBanking' },
      { date:'2025-09-16', type:'expense', amount:35000, desc:'Bangkok Trip - International Flight RT',      cat:'Travel',        src:'receipt', conf:0.99, notes:'AirAsia BLR-BKK round trip',            method:'Card' },
      { date:'2025-09-17', type:'expense', amount:22000, desc:'Bangkok Hotel - 5 Nights',                   cat:'Travel',        src:'receipt', conf:0.98, notes:'Centara Grand Hotel',                     method:'Card' },
      { date:'2025-09-20', type:'expense', amount:8500,  desc:'Bangkok - Dining & Tours',                   cat:'Food',          src:'manual',  conf:0.92, notes:'Street food + temple tours',             method:'Cash' },
      // OCT 2025
      { date:'2025-10-01', type:'income',  amount:85000, desc:'Monthly Salary - Promoted Senior SE',         cat:'Salary',        src:'manual',  conf:0.99, notes:'Promotion 9% increment',                method:'NetBanking' },
      { date:'2025-10-05', type:'expense', amount:18000, desc:'Monthly Rent',                                cat:'Rent',          src:'manual',  conf:0.99, notes:'',                                        method:'UPI' },
      { date:'2025-10-07', type:'expense', amount:15000, desc:'SIP - Axis + Mirae Bluechip (Increased)',     cat:'SIP',           src:'manual',  conf:0.99, notes:'Increased post promotion',              method:'NetBanking' },
      { date:'2025-10-08', type:'expense', amount:1650,  desc:'Electricity Bill',                            cat:'Utilities',     src:'receipt', conf:0.95, notes:'',                                        method:'UPI' },
      { date:'2025-10-10', type:'expense', amount:8500,  desc:'HDFC Car Loan EMI',                           cat:'EMI',           src:'manual',  conf:0.99, notes:'#24 of 60',                               method:'NetBanking' },
      { date:'2025-10-10', type:'expense', amount:4500,  desc:'Grocery Shopping',                            cat:'Groceries',     src:'receipt', conf:0.93, notes:'',                                        method:'Card' },
      { date:'2025-10-15', type:'expense', amount:2800,  desc:'Weekend Restaurant Dining',                   cat:'Food',          src:'manual',  conf:0.91, notes:'',                                        method:'Card' },
      { date:'2025-10-20', type:'income',  amount:8500,  desc:'Mutual Fund SWP Gain',                        cat:'Investments',   src:'manual',  conf:0.98, notes:'Partial redemption STCG',               method:'NetBanking' },
      { date:'2025-10-22', type:'expense', amount:2200,  desc:'Transportation',                              cat:'Transportation',src:'manual',  conf:0.91, notes:'',                                        method:'UPI' },
      { date:'2025-10-25', type:'expense', amount:5000,  desc:'Car Insurance Renewal - HDFC Ergo',           cat:'Insurance',     src:'receipt', conf:0.98, notes:'Comprehensive cover',                    method:'NetBanking' },
      { date:'2025-10-26', type:'expense', amount:8500,  desc:'Diwali Shopping - Clothes & Gifts',           cat:'Shopping',      src:'receipt', conf:0.95, notes:'Mall shopping',                          method:'Card' },
      // NOV 2025
      { date:'2025-11-01', type:'income',  amount:85000, desc:'Monthly Salary',                              cat:'Salary',        src:'manual',  conf:0.99, notes:'',                                        method:'NetBanking' },
      { date:'2025-11-05', type:'expense', amount:18000, desc:'Monthly Rent',                                cat:'Rent',          src:'manual',  conf:0.99, notes:'',                                        method:'UPI' },
      { date:'2025-11-07', type:'expense', amount:15000, desc:'SIP Investment',                              cat:'SIP',           src:'manual',  conf:0.99, notes:'',                                        method:'NetBanking' },
      { date:'2025-11-08', type:'expense', amount:1450,  desc:'Electricity Bill',                            cat:'Utilities',     src:'receipt', conf:0.95, notes:'',                                        method:'UPI' },
      { date:'2025-11-10', type:'expense', amount:8500,  desc:'HDFC Car Loan EMI',                           cat:'EMI',           src:'manual',  conf:0.99, notes:'#25 of 60',                               method:'NetBanking' },
      { date:'2025-11-10', type:'expense', amount:4200,  desc:'Grocery Shopping',                            cat:'Groceries',     src:'receipt', conf:0.93, notes:'',                                        method:'Card' },
      { date:'2025-11-14', type:'income',  amount:22000, desc:'Freelance - WooCommerce E-store',             cat:'Freelance',     src:'manual',  conf:0.98, notes:'Product + payment integration',         method:'NetBanking' },
      { date:'2025-11-16', type:'expense', amount:3200,  desc:'Weekend Dining - Family',                     cat:'Food',          src:'manual',  conf:0.91, notes:'',                                        method:'Card' },
      { date:'2025-11-20', type:'expense', amount:1900,  desc:'Transportation',                              cat:'Transportation',src:'manual',  conf:0.91, notes:'',                                        method:'UPI' },
      { date:'2025-11-24', type:'expense', amount:12000, desc:'Amazon Black Friday - Gadgets & Books',       cat:'Shopping',      src:'receipt', conf:0.96, notes:'Laptop bag + headphones',                method:'Card' },
      { date:'2025-11-28', type:'expense', amount:3500,  desc:'Festive Gifts for Family',                    cat:'Gifts',         src:'manual',  conf:0.94, notes:'',                                        method:'Cash' },
      // DEC 2025 - Shopping + Bonus Spike
      { date:'2025-12-01', type:'income',  amount:85000, desc:'Monthly Salary',                              cat:'Salary',        src:'manual',  conf:0.99, notes:'',                                        method:'NetBanking' },
      { date:'2025-12-05', type:'expense', amount:18000, desc:'Monthly Rent',                                cat:'Rent',          src:'manual',  conf:0.99, notes:'',                                        method:'UPI' },
      { date:'2025-12-07', type:'expense', amount:15000, desc:'SIP Investment',                              cat:'SIP',           src:'manual',  conf:0.99, notes:'',                                        method:'NetBanking' },
      { date:'2025-12-08', type:'expense', amount:1350,  desc:'Electricity Bill',                            cat:'Utilities',     src:'receipt', conf:0.95, notes:'',                                        method:'UPI' },
      { date:'2025-12-10', type:'income',  amount:50000, desc:'Year-End Performance Bonus',                  cat:'Bonus',         src:'manual',  conf:0.99, notes:'Exceeds Expectations rating',            method:'NetBanking' },
      { date:'2025-12-10', type:'expense', amount:8500,  desc:'HDFC Car Loan EMI',                           cat:'EMI',           src:'manual',  conf:0.99, notes:'#26 of 60',                               method:'NetBanking' },
      { date:'2025-12-10', type:'expense', amount:6500,  desc:'Grocery + Party Supplies',                    cat:'Groceries',     src:'receipt', conf:0.93, notes:'Christmas stocking',                     method:'Card' },
      { date:'2025-12-15', type:'income',  amount:30000, desc:'Freelance - Year-End Sprint Projects',        cat:'Freelance',     src:'manual',  conf:0.98, notes:'3 small MVP builds',                    method:'NetBanking' },
      { date:'2025-12-20', type:'expense', amount:6000,  desc:'Term Life Insurance Annual Premium',          cat:'Insurance',     src:'receipt', conf:0.98, notes:'1 Cr cover - HDFC Click2Protect',        method:'NetBanking' },
      { date:'2025-12-22', type:'expense', amount:25000, desc:'Christmas & New Year Shopping',               cat:'Shopping',      src:'receipt', conf:0.96, notes:'Clothes + gifts + decor',                method:'Card' },
      { date:'2025-12-26', type:'expense', amount:8500,  desc:'Christmas Dinner & Celebrations',             cat:'Food',          src:'manual',  conf:0.92, notes:'3 restaurants',                          method:'Card' },
      { date:'2025-12-28', type:'expense', amount:15000, desc:'Pondicherry New Year Trip',                   cat:'Travel',        src:'receipt', conf:0.97, notes:'Hotel + food + travel 3 nights',         method:'Card' },
      { date:'2025-12-31', type:'expense', amount:12000, desc:'New Year Eve Party & Club',                   cat:'Entertainment', src:'manual',  conf:0.93, notes:'Countdown celebration',                  method:'Card' },
      // JAN 2026
      { date:'2026-01-01', type:'income',  amount:90000, desc:'Monthly Salary - New CTC Package',            cat:'Salary',        src:'manual',  conf:0.99, notes:'New year CTC revision',                 method:'NetBanking' },
      { date:'2026-01-02', type:'expense', amount:2999,  desc:"Gold's Gym Annual Membership",                cat:'Fitness',       src:'receipt', conf:0.97, notes:'New year resolution',                   method:'Card' },
      { date:'2026-01-02', type:'expense', amount:1299,  desc:'OTT Bundle - Netflix + Hotstar',              cat:'Subscriptions', src:'manual',  conf:0.97, notes:'Annual plan',                           method:'Card' },
      { date:'2026-01-05', type:'expense', amount:18000, desc:'Monthly Rent',                                cat:'Rent',          src:'manual',  conf:0.99, notes:'',                                        method:'UPI' },
      { date:'2026-01-05', type:'expense', amount:5500,  desc:'Fitness Equipment',                           cat:'Fitness',       src:'receipt', conf:0.95, notes:'Resistance bands + yoga mat + dumbbells',method:'Card' },
      { date:'2026-01-07', type:'expense', amount:15000, desc:'SIP Investment',                              cat:'SIP',           src:'manual',  conf:0.99, notes:'',                                        method:'NetBanking' },
      { date:'2026-01-08', type:'expense', amount:1800,  desc:'Electricity Bill',                            cat:'Utilities',     src:'receipt', conf:0.95, notes:'',                                        method:'UPI' },
      { date:'2026-01-10', type:'expense', amount:8500,  desc:'HDFC Car Loan EMI',                           cat:'EMI',           src:'manual',  conf:0.99, notes:'#27 of 60',                               method:'NetBanking' },
      { date:'2026-01-10', type:'expense', amount:5000,  desc:'Grocery Shopping',                            cat:'Groceries',     src:'receipt', conf:0.93, notes:'',                                        method:'Card' },
      { date:'2026-01-14', type:'expense', amount:2500,  desc:'Pongal Celebration Meals',                    cat:'Food',          src:'manual',  conf:0.91, notes:'Family gathering',                       method:'Cash' },
      { date:'2026-01-15', type:'income',  amount:18000, desc:'Freelance - SaaS Landing Page',               cat:'Freelance',     src:'manual',  conf:0.97, notes:'',                                        method:'NetBanking' },
      { date:'2026-01-22', type:'expense', amount:2400,  desc:'Transportation',                              cat:'Transportation',src:'manual',  conf:0.91, notes:'',                                        method:'UPI' },
      // FEB 2026
      { date:'2026-02-01', type:'income',  amount:90000, desc:'Monthly Salary',                              cat:'Salary',        src:'manual',  conf:0.99, notes:'',                                        method:'NetBanking' },
      { date:'2026-02-05', type:'expense', amount:18000, desc:'Monthly Rent',                                cat:'Rent',          src:'manual',  conf:0.99, notes:'',                                        method:'UPI' },
      { date:'2026-02-07', type:'expense', amount:15000, desc:'SIP Investment',                              cat:'SIP',           src:'manual',  conf:0.99, notes:'',                                        method:'NetBanking' },
      { date:'2026-02-08', type:'expense', amount:1520,  desc:'Electricity Bill',                            cat:'Utilities',     src:'receipt', conf:0.95, notes:'',                                        method:'UPI' },
      { date:'2026-02-10', type:'expense', amount:8500,  desc:'HDFC Car Loan EMI',                           cat:'EMI',           src:'manual',  conf:0.99, notes:'#28 of 60',                               method:'NetBanking' },
      { date:'2026-02-10', type:'expense', amount:4600,  desc:'Grocery Shopping',                            cat:'Groceries',     src:'receipt', conf:0.93, notes:'',                                        method:'Card' },
      { date:'2026-02-14', type:'expense', amount:3800,  desc:"Valentine's Day Dinner - Taj",                cat:'Food',          src:'receipt', conf:0.96, notes:'Fine dining',                            method:'Card' },
      { date:'2026-02-15', type:'income',  amount:5200,  desc:'SBI Bluechip Quarterly Dividend',             cat:'Dividends',     src:'manual',  conf:0.99, notes:'',                                        method:'NetBanking' },
      { date:'2026-02-18', type:'expense', amount:1800,  desc:'Finance & Investment Books',                  cat:'Education',     src:'receipt', conf:0.97, notes:'The Psychology of Money + Rich Dad',     method:'offline' },
      { date:'2026-02-20', type:'expense', amount:2100,  desc:'Transportation',                              cat:'Transportation',src:'manual',  conf:0.91, notes:'',                                        method:'UPI' },
      { date:'2026-02-25', type:'expense', amount:8500,  desc:'Family Health Insurance Premium',             cat:'Insurance',     src:'receipt', conf:0.98, notes:'Floater 10L cover',                      method:'NetBanking' },
      // MAR 2026 (partial month up to 17th)
      { date:'2026-03-01', type:'income',  amount:90000, desc:'Monthly Salary',                              cat:'Salary',        src:'manual',  conf:0.99, notes:'',                                        method:'NetBanking' },
      { date:'2026-03-05', type:'expense', amount:18000, desc:'Monthly Rent',                                cat:'Rent',          src:'manual',  conf:0.99, notes:'',                                        method:'UPI' },
      { date:'2026-03-07', type:'expense', amount:15000, desc:'SIP Investment',                              cat:'SIP',           src:'manual',  conf:0.99, notes:'',                                        method:'NetBanking' },
      { date:'2026-03-08', type:'expense', amount:1350,  desc:'Electricity Bill',                            cat:'Utilities',     src:'receipt', conf:0.95, notes:'',                                        method:'UPI' },
      { date:'2026-03-10', type:'expense', amount:8500,  desc:'HDFC Car Loan EMI',                           cat:'EMI',           src:'manual',  conf:0.99, notes:'#29 of 60',                               method:'NetBanking' },
      { date:'2026-03-10', type:'expense', amount:4200,  desc:'BigBasket Grocery Order',                     cat:'Groceries',     src:'receipt', conf:0.93, notes:'',                                        method:'UPI' },
      { date:'2026-03-12', type:'expense', amount:1800,  desc:'Zomato + Swiggy Food Delivery',               cat:'Food',          src:'manual',  conf:0.92, notes:'',                                        method:'UPI' },
      { date:'2026-03-15', type:'expense', amount:1200,  desc:'Uber Rides',                                  cat:'Transportation',src:'manual',  conf:0.91, notes:'',                                        method:'UPI' },
      { date:'2026-03-17', type:'expense', amount:2500,  desc:'Weekend Dining Out',                          cat:'Food',          src:'manual',  conf:0.92, notes:'',                                        method:'Card' },
    ];

    for (const t of txns) {
      await client.query(`
        INSERT INTO transactions (user_id, type, amount, description, category, date, source, ml_confidence, notes)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
      `, [userId, t.type, t.amount, t.desc, t.cat, t.date, t.src, t.conf, t.notes]);
    }
    log(`${txns.length} transactions inserted`);

    // ── STEP 6: Budgets (current month active + 11 past months inactive, batched) ──
    const budgetCategories = [
      { cat:'Rent',          amount:18000, threshold:100 },
      { cat:'Groceries',     amount:5000,  threshold:80  },
      { cat:'Food',          amount:5000,  threshold:80  },
      { cat:'Transportation',amount:3000,  threshold:80  },
      { cat:'Utilities',     amount:2500,  threshold:90  },
      { cat:'Entertainment', amount:5000,  threshold:80  },
      { cat:'Shopping',      amount:8000,  threshold:80  },
      { cat:'Health',        amount:3000,  threshold:85  },
      { cat:'Insurance',     amount:3000,  threshold:100 },
      { cat:'Travel',        amount:15000, threshold:80  },
      { cat:'Subscriptions', amount:2000,  threshold:90  },
      { cat:'SIP',           amount:15000, threshold:100 },
      { cat:'EMI',           amount:9000,  threshold:100 },
      { cat:'Education',     amount:5000,  threshold:80  },
      { cat:'Personal Care', amount:1500,  threshold:80  },
      { cat:'Gifts',         amount:3000,  threshold:80  },
      { cat:'Medical',       amount:5000,  threshold:85  },
      { cat:'Fitness',       amount:3000,  threshold:80  },
      { cat:'Electronics',   amount:5000,  threshold:80  },
    ];

    const allBudgetIds = [];
    const now = new Date('2026-03-17');
    // Insert one month at a time in its own mini-transaction to avoid timeout
    for (let mOffset = 0; mOffset < 12; mOffset++) {
      const d = new Date(now.getFullYear(), now.getMonth() - mOffset, 1);
      const startDate = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-01`;
      const endD = new Date(d.getFullYear(), d.getMonth()+1, 0);
      const endDate = `${endD.getFullYear()}-${String(endD.getMonth()+1).padStart(2,'0')}-${String(endD.getDate()).padStart(2,'0')}`;
      const isActive = mOffset === 0;

      // Build a single bulk insert for all categories in one query
      const vals = budgetCategories.map((_, i) => {
        const base = i * 7;
        return `($${base+1},$${base+2},$${base+3},'monthly',$${base+4},$${base+5},$${base+6},$${base+7})`;
      });
      // Each budget row needs 7 params: user_id, cat, amount, startDate, endDate, threshold, is_active
      const params = [];
      for (const b of budgetCategories) {
        params.push(userId, b.cat, b.amount, startDate, endDate, b.threshold, isActive);
      }
      const result = await client.query(
        `INSERT INTO budgets (user_id, category, amount, period, start_date, end_date, alert_threshold, is_active)
         VALUES ${vals.join(',')} RETURNING id, category, amount`,
        params
      );
      result.rows.forEach(r => allBudgetIds.push({ id: r.id, userId, cat: r.category, amount: r.amount, startDate, endDate }));
    }
    log(`${allBudgetIds.length} budgets inserted`);

    // ── STEP 7: Budget History (bulk per month) ──
    const actualSpendPct = {
      'Rent':1.0, 'Groceries':0.85, 'Food':0.82, 'Transportation':0.72, 'Utilities':0.65,
      'Entertainment':0.60, 'Shopping':1.05, 'Health':0.45, 'Insurance':1.0,
      'Travel':0.70, 'Subscriptions':0.65, 'SIP':1.0, 'EMI':0.94,
      'Education':0.55, 'Personal Care':0.52, 'Gifts':0.65, 'Medical':0.58, 'Fitness':0.80, 'Electronics':0.75
    };
    // Bulk insert history in one query
    if (allBudgetIds.length > 0) {
      const hVals = allBudgetIds.map((_, i) => {
        const base = i * 6;
        return `($${base+1},$${base+2},$${base+3},$${base+4},$${base+5},$${base+6})`;
      });
      const hParams = [];
      for (const b of allBudgetIds) {
        const pct = actualSpendPct[b.cat] ?? 0.7;
        const actual = Math.round(parseFloat(b.amount) * pct);
        hParams.push(b.id, b.userId, b.startDate, b.endDate, b.amount, actual);
      }
      // Insert in chunks of 50 to avoid param limit
      const chunkSize = 50;
      for (let i = 0; i < allBudgetIds.length; i += chunkSize) {
        const chunk = allBudgetIds.slice(i, i + chunkSize);
        const chunkVals = chunk.map((_, j) => {
          const base = j * 6;
          return `($${base+1},$${base+2},$${base+3},$${base+4},$${base+5},$${base+6})`;
        });
        const chunkParams = [];
        for (const b of chunk) {
          const pct = actualSpendPct[b.cat] ?? 0.7;
          const actual = Math.round(parseFloat(b.amount) * pct);
          chunkParams.push(b.id, b.userId, b.startDate, b.endDate, b.amount, actual);
        }
        await client.query(
          `INSERT INTO budget_history (budget_id, user_id, period_start, period_end, budgeted_amount, actual_amount)
           VALUES ${chunkVals.join(',')}`,
          chunkParams
        );
      }
    }
    log(`${allBudgetIds.length} budget_history records inserted`);


    // ── STEP 8: Savings Goals ──
    const goals = [
      { name:'Emergency Fund (6 months)',          target:540000,  current:280000, deadline:'2026-12-31', color:'#ef4444', icon:'shield',      completed:false },
      { name:'Europe Trip 2026',                   target:200000,  current:85000,  deadline:'2026-10-15', color:'#0ea5e9', icon:'plane',        completed:false },
      { name:'Car Upgrade - Honda City',           target:800000,  current:320000, deadline:'2027-06-30', color:'#3b82f6', icon:'car',          completed:false },
      { name:'House Down Payment - Bangalore',     target:2500000, current:450000, deadline:'2029-03-31', color:'#f59e0b', icon:'home',         completed:false },
      { name:'Retirement Corpus ₹2 Crore',         target:20000000,current:1200000,deadline:'2045-01-01', color:'#6366f1', icon:'trending-up',  completed:false },
      { name:'New Laptop - MacBook Pro',           target:180000,  current:180000, deadline:'2025-12-31', color:'#22c55e', icon:'laptop',       completed:true  },
      { name:'Wedding Fund',                       target:1500000, current:600000, deadline:'2027-11-30', color:'#ec4899', icon:'heart',        completed:false },
      { name:'Children Education Fund',            target:5000000, current:250000, deadline:'2035-06-01', color:'#14b8a6', icon:'book',         completed:false },
      { name:'SIP Corpus - 5 Year Goal',           target:1000000, current:720000, deadline:'2027-03-31', color:'#a855f7', icon:'bar-chart',    completed:false },
      { name:'Japan Trip 2027',                    target:250000,  current:30000,  deadline:'2027-04-01', color:'#f97316', icon:'map',          completed:false },
      { name:'Home Renovation Fund',               target:300000,  current:95000,  deadline:'2026-06-30', color:'#84cc16', icon:'tool',         completed:false },
      { name:'Startup Seed Fund',                  target:500000,  current:180000, deadline:'2027-01-01', color:'#f43f5e', icon:'zap',          completed:false },
    ];
    for (const g of goals) {
      await client.query(`
        INSERT INTO savings_goals (user_id, name, target_amount, current_amount, deadline, color, icon, is_completed)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
      `, [userId, g.name, g.target, g.current, g.deadline, g.color, g.icon, g.completed]);
    }
    log(`${goals.length} savings goals inserted`);

    // ── STEP 9: Notifications ──
    const notifications = [
      { type:'budget_alert',    title:'Shopping Budget Exceeded',          message:'You have exceeded your Shopping budget of ₹8,000 this month by ₹4,000. Consider reducing discretionary spending.',  severity:'alert',   read:false, meta:{category:'Shopping',overage:4000} },
      { type:'budget_alert',    title:'Travel Budget Warning',             message:'You have used 93% of your Travel budget. Only ₹1,050 remaining for this month.',                                     severity:'warning', read:false, meta:{category:'Travel',used_pct:93} },
      { type:'spending_spike',  title:'Medical Expense Spike Detected',    message:'Your Health spending this month is 620% above the 3-month average. Consider filing an insurance claim.',             severity:'alert',   read:true,  meta:{category:'Medical',spike_pct:620} },
      { type:'savings_goal',    title:'Emergency Fund - 52% Reached!',     message:'Great progress! You have saved ₹2,80,000 of your ₹5,40,000 Emergency Fund goal. Keep it up!',                       severity:'info',    read:false, meta:{goal:'Emergency Fund',progress:52} },
      { type:'income_credit',   title:'Salary Credited ₹90,000',          message:'Your salary of ₹90,000 has been credited for March 2026. Your auto-SIP of ₹15,000 has been invested.',               severity:'success', read:true,  meta:{amount:90000,month:'March 2026'} },
      { type:'sip_success',     title:'SIP Auto-Debit Successful',         message:'Monthly SIP of ₹15,000 to Axis Bluechip Fund processed successfully on 7th March.',                                   severity:'success', read:true,  meta:{amount:15000,fund:'Axis Bluechip'} },
      { type:'budget_alert',    title:'Food Budget at 80%',                message:'You have spent ₹4,100 of your ₹5,000 Food budget. ₹900 remaining for the month.',                                   severity:'warning', read:false, meta:{category:'Food',used_pct:80} },
      { type:'insight',         title:'Savings Rate Improved!',            message:'Your savings rate improved from 28% to 34% this month. You are on track to meet your retirement corpus goal.',        severity:'success', read:false, meta:{prev_rate:28,curr_rate:34} },
      { type:'insight',         title:'AI Financial Health Score: 82/100', message:'Your financial health improved by 4 points this month. Strong savings rate and reduced discretionary spending.',       severity:'success', read:false, meta:{score:82,prev_score:78} },
      { type:'goal_milestone',  title:'Europe Trip - 42% Funded!',         message:'You are making great progress on your Europe Trip goal! ₹85,000 saved out of ₹2,00,000 target.',                    severity:'info',    read:false, meta:{goal:'Europe Trip', progress:42} },
      { type:'budget_reminder', title:'Rent Due in 3 Days',                message:'Your monthly rent of ₹18,000 is due on 5th April. Ensure sufficient balance in your UPI account.',                   severity:'info',    read:false, meta:{category:'Rent',due_date:'2026-04-05'} },
      { type:'spending_spike',  title:'December Spending Analysis',        message:'December 2025 was your highest spending month at ₹1,19,350. Bonus income of ₹50,000 helped maintain positive balance.',severity:'info', read:true,  meta:{month:'December',total_spent:119350} },
    ];
    for (const n of notifications) {
      await client.query(`
        INSERT INTO notifications (user_id, type, title, message, severity, is_read, metadata)
        VALUES ($1,$2,$3,$4,$5,$6,$7)
      `, [userId, n.type, n.title, n.message, n.severity, n.read, JSON.stringify(n.meta)]);
    }
    log(`${notifications.length} notifications inserted`);

    await client.query('COMMIT');
    log('=== SEED COMPLETE ✅ ===');
    log(`User: ${USER_EMAIL} / ${USER_PASSWORD}`);
    log(`Transactions: ${txns.length}`);
    log(`Categories: ${categories.length}`);
    log(`Budgets: ${budgetIds.length}`);
    log(`Savings Goals: ${goals.length}`);
    log(`Notifications: ${notifications.length}`);
  } catch (err) {
    if (client) await client.query('ROLLBACK');
    const fs = require('fs');
    const errorInfo = `[SEED ERROR] ${err.message}\n${err.stack}\n`;
    fs.appendFileSync(require('path').join(__dirname, '../seed_log.txt'), errorInfo);
    console.error('[SEED ERROR]', err.message);
    process.exit(1);
  } finally {
    if (client) client.release();
    await pool.end();
  }
};

run();
