# 💎 FinanceAI: Enterprise-Grade Financial Intelligence

![FinanceAI Banner](https://raw.githubusercontent.com/[USER_NAME]/[REPO_NAME]/main/assets/banner.png)

> **Empowering your financial future with AI-driven insights, automated expense tracking, and intelligent goal planning.**

FinanceAI is a production-ready, full-stack financial ecosystem designed to give you total control over your money. Built with a modern microservices architecture, it combines a high-performance Node.js backend, a responsive React frontend, and a specialized Python Machine Learning service.

---

## ✨ Key Features

- 🧠 **AI Transaction Intel**: Automatic categorization using Google Gemini AI and custom ML models.
- 📊 **Dynamic Analytics**: Premium dashboard with real-time KPIs, financial health scoring, and 6-month trend forecasting.
- 🎯 **Smart Goal Planner**: Interactive planner for life goals (Marriage, Home, Retirement) with feasibility tracking.
- 🧾 **OCR Receipt Scanner**: Upload receipts and let the AI extract amounts, dates, and categories automatically.
- 🤖 **Financial Assistant**: A specialized AI chatbot to answer queries about your spending habits.
- 🔔 **Intelligent Alerts**: Automated notifications for budget overruns, spending spikes, and bill reminders.

---

## 🛠 Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite, TypeScript, Tailwind CSS, TanStack Query, Framer Motion, Lucide Icons |
| **Backend** | Node.js, Express, PostgreSQL (Supabase), JWT Auth, Winston Logger |
| **ML Service** | Python 3.9+, FastAPI, Tesseract OCR, NLP (Entity Extraction) |
| **Integrations** | Google Gemini AI, SMTP (Email Alerts) |

---

## 🚀 Getting Started

### 📋 Prerequisites

Before cloning the repo, ensure you have the following installed:

1. **Node.js** (v18.x or higher)
2. **Python** (v3.9 or higher)
3. **PostgreSQL** (or a [Supabase](https://supabase.com/) account)
4. **Tesseract OCR** (Required for receipt scanning)
   - *Windows*: [Download Installer](https://github.com/UB-Mannheim/tesseract/wiki)
   - *Mac*: `brew install tesseract`
   - *Linux*: `sudo apt install tesseract-ocr`

---

## 💻 Installation & Setup

### 1. Clone the Repository
```bash
git clone https://github.com/your-username/Finance-AI.git
cd Finance-AI
```

### 2. Configure Environment Variables
You need to set up `.env` files for both the Backend and ML services.

**Backend (`/backend/.env`):**
```env
PORT=5000
DATABASE_URL=your_postgresql_url
JWT_SECRET=your_jwt_secret
GEMINI_API_KEY=your_google_gemini_key
ML_SERVICE_URL=http://localhost:8000
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
```

**ML Service (`/ml_service/.env`):**
```env
# Add any ML specific keys if needed
```

---

## ⚡ Running the Application

Since this is a microservices-based app, you need to start three services concurrently.

### 🟢 Service 1: Node.js Backend
```bash
cd backend
npm install
npm run dev
```

### 🟠 Service 2: Python ML Service
```bash
cd ml_service
python -m venv venv
# Windows:
.\venv\Scripts\activate
# Mac/Linux:
source venv/bin/activate

pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### 🔵 Service 3: React Frontend
```bash
cd frontend
npm install
npm run dev
```

---

## 🧪 Seeding Demo Data
To see the dashboard in its full glory with 100+ realistic transactions, budgets, and goals, run our enterprise seeding script:

```bash
cd backend
node scripts/seedDemoData.js
```
*Login with:* `jayachandranvenkatesh01@gmail.com` / `Pass@123`

---

## 🛡 Security & Best Practices
- **JWT Authentication**: Secure stateless sessions.
- **Clean Architecture**: Modular code structure for easy scaling.
- **Rate Limiting**: Protection against brute-force attacks.
- **Secret Management**: No hardcoded keys; all sensitive data in `.env`.

---

## 🤝 Contributing
Contributions are welcome! Please fork the repo and submit a Pull Request.

## 📄 License
This project is licensed under the MIT License.

---
*Created with ❤️ by the FinanceAI Team.*
