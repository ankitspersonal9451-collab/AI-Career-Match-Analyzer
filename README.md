# AI Career Match Analyzer

An AI-powered resume analysis platform that helps candidates evaluate their resumes against job descriptions, compare candidates, and improve their resumes for Applicant Tracking Systems (ATS).

## Live Demo

- **Frontend:** https://ai-career-match-analyzer-ankit.vercel.app/
- **Backend API:** https://ai-career-backend-p5lj.onrender.com

## Features

### 1. Resume vs Job Description
- Analyze a resume against a job description.
- Identify matching and missing technical skills.
- Evaluate education, projects, and experience.

### 2. Resume vs Candidate
- Compare a candidate's resume with another candidate profile.
- View overall scores and category-wise comparisons.
- Identify areas for improvement.

### 3. Resume A vs Resume B
- Compare two uploaded resumes.
- Evaluate technical skills, education, projects, and experience.

### 4. ATS Resume Optimizer
- Analyze resume structure.
- Identify relevant keywords from job descriptions.
- Highlight missing keywords.
- Provide actionable resume improvement suggestions.

### 5. Resume Bullet Optimizer
- Improve resume bullet points.
- Generate clearer, more professional statements.

### 6. AI Career Assistant
- Get career-related guidance through an AI-powered assistant.

## Tech Stack

**Frontend**
- React.js
- JavaScript
- Vite
- CSS

**Backend**
- Python
- FastAPI
- Pydantic

**AI Integration**
- Groq API

**Other Tools**
- Git and GitHub
- Vercel
- Render
- PDF and DOCX parsing

## How It Works

1. Upload a resume in PDF or DOCX format.
2. Select an analysis mode.
3. Provide a job description or another resume when required.
4. The backend extracts resume content and performs structured analysis.
5. The application displays scores, matched skills, missing evidence, and recommendations.

**Note:** Matching scores are generated using backend-defined evaluation logic. AI is used to generate explanations and recommendations.

## Local Setup

### Prerequisites
- Python
- Node.js and npm
- Groq API key

### 1. Clone the repository

```bash
git clone https://github.com/ankitspersonal9451-collab/AI-Career-Match-Analyzer.git
cd AI-Career-Match-Analyzer
```

### 2. Set up the backend

```bash
cd backend
python -m venv .venv
```

Activate the virtual environment:

**Windows PowerShell**
```powershell
.\.venv\Scripts\Activate.ps1
```

Install backend dependencies:

```bash
pip install -r requirements.txt
```

Create a `.env` file inside the backend folder:

```env
GROQ_API_KEY=your_groq_api_key
```

Start the backend:

```bash
uvicorn main:app --reload --port 8000
```

### 3. Set up the frontend

Open another terminal:

```bash
npm install
```

Create a `.env.local` file in the frontend root:

```env
VITE_API_URL=http://127.0.0.1:8000
```

Start the frontend:

```bash
npm run dev
```

Open the local URL displayed by Vite in your browser.

## Project Structure

```text
AI-Career-Match-Analyzer/
│
├── backend/
│   ├── main.py
│   ├── analyzer.py
│   ├── ai_service.py
│   ├── extractor.py
│   └── profile.py
│
├── src/
│   ├── CareerAnalyzer.jsx
│   └── CareerAnalyzer.css
│
├── package.json
└── README.md
```

## Future Improvements

- Improve resume analysis accuracy.
- Expand skill and project classification.
- Enhance mobile responsiveness.
- Add more career analysis capabilities.

## Author

**Ankit Singh**

B.E. Electrical and Electronics Engineering  
Dayananda Sagar College of Engineering, Bengaluru

- GitHub: https://github.com/ankitspersonal9451-collab
- LinkedIn: https://www.linkedin.com/in/ankit-singh-580a0b333/

---

⭐ If you find this project interesting, consider giving the repository a star!
