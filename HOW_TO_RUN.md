# How to Run Finance-AI Locally

This guide provides step-by-step instructions to get the complete Finance-AI platform running on your local windows environment.

The system consists of three distinct microservices that must be running concurrently:
1. **Node.js Backend** (Port `5000`)
2. **Python ML Service** (Port `8000`)
3. **React.js Frontend** (Port `5173`)

---

## 🛑 Prerequisites
Before starting, ensure you have the following installed on your machine:
* **Node.js**: (v18.x or higher)
* **Python**: (v3.9 or higher)
* **Git**: To manage the repository if needed.

---

## Step 1: Start the Backend (Node.js API)

The backend handles the core logic, database models (SQLite), and user authentication.

1. Open your terminal or command prompt.
2. Navigate to the `backend` directory:
   ```cmd
   cd path\to\Finance-AI\backend
   ```
3. Install the required Node dependencies:
   ```cmd
   npm install
   ```
4. Start the backend development server:
   ```cmd
   npm run dev
   ```
*(You should see an output in the console like: `Server running on port 5000`)*

---

## Step 2: Start the Machine Learning Service (Python FastAPI)

The ML service handles Natural Language Processing (Speech to text entity extraction), Receipt scanning, and AI-driven predictive insights.

1. Open a **new, separate** terminal or command prompt.
2. Navigate to the `ml_service` directory:
   ```cmd
   cd path\to\Finance-AI\ml_service
   ```
3. Create a Python Virtual Environment:
   ```cmd
   python -m venv venv
   ```
4. Activate the virtual environment:
   ```cmd
   .\venv\Scripts\activate
   ```
5. Install the required Python dependencies:
   ```cmd
   pip install -r requirements.txt
   ```
6. Start the FastAPI server using Uvicorn:
   ```cmd
   uvicorn main:app --reload --port 8000
   ```
*(You should see an output indicating the application startup is complete and Uvicorn running on `http://127.0.0.1:8000`)*

---

## Step 3: Start the Frontend (Vite + React)

The frontend provides the interactive Enterprise User Interface.

1. Open a **third, separate** terminal or command prompt.
2. Navigate to the `frontend` directory:
   ```cmd
   cd path\to\Finance-AI\frontend
   ```
3. Install all the React UI dependencies:
   ```cmd
   npm install
   ```
4. Start the Vite development server:
   ```cmd
   npm run dev
   ```
*(The terminal will provide a local URL, typically: `http://localhost:5173`)*

---

## 🎉 Accessing the Application

With all three terminals running simultaneously:

1. Open your web browser.
2. Navigate to the frontend URL: **http://localhost:5173**
3. Create a new account or log in if you already have one.

### Troubleshooting
* **Database Errors**: 
  The Node.js backend uses a local SQLite database file out-of-the-box (`backend/financeio.db`). Make sure you don't delete this file manually to preserve your data.
* **CORS Errors**: 
  Make sure your frontend is accessing `localhost:5000` for API endpoints. Check `frontend/src/utils/apiClient.ts` to ensure it targets `http://localhost:5000/api`.
* **Missing Tesseract**:
  If the receipt scanner throws an error, make sure you have installed Tesseract OCR binary on your OS and it exists in your PATH, or that the python `pytesseract` library can find its executable path.
