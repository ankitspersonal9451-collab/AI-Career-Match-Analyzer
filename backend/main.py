
from fastapi import FastAPI, UploadFile, File, HTTPException, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from pathlib import Path

import tempfile
import os
import logging
import re

from extractor import extract_text
from analyzer import (
    analyze_resume,
    compare_candidates,
    compare_resumes,
)
from profile import ANKIT_PROFILE
from ai_service import (
    generate_ai_analysis,
    generate_resume_job_analysis,
    generate_resume_comparison_analysis,
    generate_ats_optimization,
    generate_bullet_optimizations,
    stream_personal_assistant,
)


# ============================================================
# APP CONFIGURATION
# ============================================================

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="AI Career Match Analyzer",
    description="AI-powered resume analysis and career optimization",
    version="2.3.0",
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://ai-career-match-analyzer-ankit.vercel.app",
    ],
    allow_origin_regex=r"https?://(localhost|127\.0\.0\.1)(:\d+)?",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

MAX_FILE_SIZE = 5 * 1024 * 1024
ALLOWED_EXTENSIONS = {".pdf", ".docx"}


# ============================================================
# ATS KEYWORD DICTIONARY
# Canonical keyword -> accepted resume/JD variations
# ============================================================

ATS_KEYWORDS = {
    # Programming languages
    "python": {
        "category": "programming_languages",
        "aliases": ["python programming"],
    },
    "c++": {
        "category": "programming_languages",
        "aliases": ["cpp", "c plus plus"],
    },
    "java": {
        "category": "programming_languages",
        "aliases": ["java programming"],
    },
    "javascript": {
        "category": "programming_languages",
        "aliases": ["js", "javascript programming"],
    },
    "typescript": {
        "category": "programming_languages",
        "aliases": ["ts"],
    },

    # CS fundamentals
    "data structures": {
        "category": "cs_fundamentals",
        "aliases": ["data structure", "dsa"],
    },
    "algorithms": {
        "category": "cs_fundamentals",
        "aliases": ["algorithm", "dsa"],
    },
    "object-oriented programming": {
        "category": "cs_fundamentals",
        "aliases": ["oop", "object oriented programming"],
    },
    "operating systems": {
        "category": "cs_fundamentals",
        "aliases": ["operating system", "os"],
    },
    "computer networks": {
        "category": "cs_fundamentals",
        "aliases": ["computer networking", "network fundamentals"],
    },
    "dbms": {
        "category": "cs_fundamentals",
        "aliases": [
            "database management system",
            "database management systems",
        ],
    },
    "system design": {
        "category": "cs_fundamentals",
        "aliases": ["software system design"],
    },

    # Frameworks and technologies
    "react": {
        "category": "frameworks_tools",
        "aliases": ["react.js", "reactjs"],
    },
    "node.js": {
        "category": "frameworks_tools",
        "aliases": ["nodejs", "node"],
    },
    "fastapi": {
        "category": "frameworks_tools",
        "aliases": ["fast api"],
    },
    "html": {
        "category": "frameworks_tools",
        "aliases": ["html5"],
    },
    "css": {
        "category": "frameworks_tools",
        "aliases": ["css3"],
    },
    "tailwind": {
        "category": "frameworks_tools",
        "aliases": ["tailwind css"],
    },
    "docker": {
        "category": "frameworks_tools",
        "aliases": [],
    },
    "kubernetes": {
        "category": "frameworks_tools",
        "aliases": ["k8s"],
    },
    "aws": {
        "category": "frameworks_tools",
        "aliases": ["amazon web services"],
    },
    "azure": {
        "category": "frameworks_tools",
        "aliases": ["microsoft azure"],
    },
    "google cloud": {
        "category": "frameworks_tools",
        "aliases": ["gcp", "google cloud platform"],
    },
    "git": {
        "category": "frameworks_tools",
        "aliases": ["git version control"],
    },
    "github": {
        "category": "frameworks_tools",
        "aliases": ["github repository", "github actions"],
    },
    "linux": {
        "category": "frameworks_tools",
        "aliases": [],
    },

    # Databases and APIs
    "sql": {
        "category": "databases",
        "aliases": ["structured query language"],
    },
    "mysql": {
        "category": "databases",
        "aliases": [],
    },
    "postgresql": {
        "category": "databases",
        "aliases": ["postgres"],
    },
    "mongodb": {
        "category": "databases",
        "aliases": ["mongo db"],
    },
    "redis": {
        "category": "databases",
        "aliases": [],
    },
    "rest api": {
        "category": "databases",
        "aliases": ["rest apis", "restful api", "restful apis"],
    },
    "api development": {
        "category": "databases",
        "aliases": ["api development"],
    },

    # AI and data
    "machine learning": {
        "category": "domain_skills",
        "aliases": ["ml"],
    },
    "deep learning": {
        "category": "domain_skills",
        "aliases": ["dl"],
    },
    "data analysis": {
        "category": "domain_skills",
        "aliases": ["data analytics"],
    },
    "data science": {
        "category": "domain_skills",
        "aliases": [],
    },
    "pandas": {
        "category": "domain_skills",
        "aliases": [],
    },
    "numpy": {
        "category": "domain_skills",
        "aliases": [],
    },
    "pytorch": {
        "category": "domain_skills",
        "aliases": ["py torch"],
    },
    "tensorflow": {
        "category": "domain_skills",
        "aliases": [],
    },
    "scikit-learn": {
        "category": "domain_skills",
        "aliases": ["sklearn", "scikit learn"],
    },

    # Software engineering practices
    "software engineering": {
        "category": "software_practices",
        "aliases": ["software development"],
    },
    "software development": {
        "category": "software_practices",
        "aliases": [],
    },
    "frontend development": {
        "category": "software_practices",
        "aliases": ["front end development"],
    },
    "backend development": {
        "category": "software_practices",
        "aliases": ["back end development"],
    },
    "full stack development": {
        "category": "software_practices",
        "aliases": ["full-stack development", "fullstack development"],
    },
    "debugging": {
        "category": "software_practices",
        "aliases": ["debug", "troubleshooting", "troubleshoot"],
    },
    "testing": {
        "category": "software_practices",
        "aliases": ["software testing"],
    },
    "unit testing": {
        "category": "software_practices",
        "aliases": [],
    },
    "ci/cd": {
        "category": "software_practices",
        "aliases": ["continuous integration", "continuous deployment"],
    },
    "microservices": {
        "category": "software_practices",
        "aliases": ["microservice architecture"],
    },
    "version control": {
        "category": "software_practices",
        "aliases": [],
    },

    # Embedded and IoT
    "embedded systems": {
        "category": "domain_skills",
        "aliases": ["embedded system"],
    },
    "arduino": {
        "category": "domain_skills",
        "aliases": [],
    },
    "esp32": {
        "category": "domain_skills",
        "aliases": [],
    },
    "iot": {
        "category": "domain_skills",
        "aliases": ["internet of things"],
    },

    # General skills
    "problem solving": {
        "category": "soft_skills",
        "aliases": ["problem-solving"],
    },
    "agile": {
        "category": "soft_skills",
        "aliases": ["agile methodology", "agile methodologies"],
    },
}


# ============================================================
# GENERAL HELPERS
# ============================================================

def normalize_text(text: str) -> str:
    return re.sub(r"\s+", " ", text.lower()).strip()


def contains_keyword(text: str, keyword: str) -> bool:
    """
    Match a complete keyword or phrase.
    Prevents accidental matches inside unrelated words.
    """
    pattern = (
        r"(?<![a-z0-9])"
        + re.escape(keyword.lower())
        + r"(?![a-z0-9])"
    )
    return re.search(pattern, text.lower()) is not None


def find_keyword_evidence(text: str, canonical: str, aliases: list):
    """
    Return the exact canonical keyword or alias found in the text.
    """
    candidates = [canonical] + aliases

    for candidate in candidates:
        if contains_keyword(text, candidate):
            return candidate

    return None


async def save_and_extract(upload: UploadFile) -> str:
    extension = Path(upload.filename or "").suffix.lower()

    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Only PDF and DOCX files are supported.",
        )

    content = await upload.read()

    if not content:
        raise HTTPException(
            status_code=400,
            detail="The uploaded file is empty.",
        )

    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=400,
            detail="File size must be 5 MB or less.",
        )

    temp_path = None

    try:
        with tempfile.NamedTemporaryFile(
            delete=False,
            suffix=extension,
        ) as temp_file:
            temp_file.write(content)
            temp_path = temp_file.name

        extracted_text = extract_text(temp_path)

        if not extracted_text or not extracted_text.strip():
            raise HTTPException(
                status_code=400,
                detail="Could not extract readable text from this document.",
            )

        return extracted_text.strip()

    finally:
        if temp_path and os.path.exists(temp_path):
            os.remove(temp_path)


def profile_to_text(profile) -> str:
    if isinstance(profile, str):
        return profile

    if isinstance(profile, dict):
        return "\n".join(
            f"{key}: {value}"
            for key, value in profile.items()
        )

    return str(profile)


# ============================================================
# RESUME STRUCTURE DETECTION
# ============================================================

SECTION_HEADINGS = {
    "Summary": [
        "summary",
        "professional summary",
        "profile summary",
        "career summary",
        "objective",
        "career objective",
        "profile",
    ],
    "Technical Skills": [
        "skills",
        "technical skills",
        "core skills",
        "technical expertise",
        "technologies",
        "technology stack",
        "tools and technologies",
    ],
    "Experience": [
        "experience",
        "work experience",
        "professional experience",
        "internship",
        "internships",
        "employment history",
        "work history",
    ],
    "Projects": [
        "projects",
        "academic projects",
        "personal projects",
        "project experience",
        "key projects",
    ],
    "Education": [
        "education",
        "academic background",
        "educational qualifications",
        "academic qualifications",
    ],
}


def clean_heading(line: str) -> str:
    line = line.strip().lower()

    line = re.sub(r"^[\s•●▪\-*#]+", "", line)
    line = re.sub(r"[:：|]+$", "", line)
    line = re.sub(r"\s+", " ", line)

    return line.strip()


def detect_resume_sections(resume_text: str) -> dict:
    lines = [
        clean_heading(line)
        for line in resume_text.splitlines()
        if line.strip()
    ]

    detected = {}

    for section, possible_headings in SECTION_HEADINGS.items():
        detected[section] = any(
            line in possible_headings
            for line in lines
        )

    email_found = re.search(
        r"\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b",
        resume_text,
        re.IGNORECASE,
    ) is not None

    phone_found = re.search(
        r"(?:\+?\d{1,3}[-.\s]?)?(?:\d[-.\s]?){9,12}",
        resume_text,
    ) is not None

    detected["Contact Information"] = email_found or phone_found

    return detected


# ============================================================
# ATS SCORING ENGINE
# ============================================================

def calculate_ats_results(resume_text: str, job_text: str) -> dict:
    resume_normalized = normalize_text(resume_text)
    job_normalized = normalize_text(job_text)

    job_keywords = []
    matched_keywords = []
    missing_keywords = []
    keyword_evidence = {}

    categories = {
        "programming_languages": {
            "job_keywords": [],
            "matched_keywords": [],
            "missing_keywords": [],
        },
        "cs_fundamentals": {
            "job_keywords": [],
            "matched_keywords": [],
            "missing_keywords": [],
        },
        "frameworks_tools": {
            "job_keywords": [],
            "matched_keywords": [],
            "missing_keywords": [],
        },
        "databases": {
            "job_keywords": [],
            "matched_keywords": [],
            "missing_keywords": [],
        },
        "domain_skills": {
            "job_keywords": [],
            "matched_keywords": [],
            "missing_keywords": [],
        },
        "software_practices": {
            "job_keywords": [],
            "matched_keywords": [],
            "missing_keywords": [],
        },
        "soft_skills": {
            "job_keywords": [],
            "matched_keywords": [],
            "missing_keywords": [],
        },
    }

    # KEYWORD MATCHING

    for canonical, details in ATS_KEYWORDS.items():
        aliases = details["aliases"]
        category = details["category"]

        job_evidence = find_keyword_evidence(
            job_normalized,
            canonical,
            aliases,
        )

        if not job_evidence:
            continue

        job_keywords.append(canonical)
        categories[category]["job_keywords"].append(canonical)

        resume_evidence = find_keyword_evidence(
            resume_normalized,
            canonical,
            aliases,
        )

        if resume_evidence:
            matched_keywords.append(canonical)
            categories[category]["matched_keywords"].append(canonical)

            keyword_evidence[canonical] = {
                "matched": True,
                "resume_evidence": resume_evidence,
            }
        else:
            missing_keywords.append(canonical)
            categories[category]["missing_keywords"].append(canonical)

            keyword_evidence[canonical] = {
                "matched": False,
                "resume_evidence": None,
            }

    total_job_keywords = len(job_keywords)
    matched_count = len(matched_keywords)
    missing_count = len(missing_keywords)

    keyword_percentage = (
        round((matched_count / total_job_keywords) * 100, 2)
        if total_job_keywords
        else None
    )

    # FRESHER-FRIENDLY STRUCTURE SCORING

    resume_sections = detect_resume_sections(resume_text)

    core_sections = [
        "Summary",
        "Technical Skills",
        "Projects",
        "Education",
        "Contact Information",
    ]

    present_core_sections = [
        section
        for section in core_sections
        if resume_sections.get(section, False)
    ]

    present_section_count = len(present_core_sections)
    total_section_count = len(core_sections)

    structure_percentage = round(
        (present_section_count / total_section_count) * 100,
        2,
    )

    optional_sections = {
        "Experience": resume_sections.get("Experience", False),
    }

    # SCORE CALCULATION

    keyword_weight = 80
    structure_weight = 20

    if keyword_percentage is not None:

        keyword_points = round(
            keyword_percentage * keyword_weight / 100,
            2,
        )

        structure_points = round(
            structure_percentage * structure_weight / 100,
            2,
        )

        total_before_rounding = round(
            keyword_points + structure_points,
            2,
        )

        ats_score = round(total_before_rounding)

        score_type = "ATS Alignment Estimate"

        score_breakdown = {
            "keyword_weight": keyword_weight,
            "keyword_percentage": keyword_percentage,
            "keyword_points": keyword_points,
            "structure_weight": structure_weight,
            "structure_percentage": structure_percentage,
            "structure_points": structure_points,
            "total_before_rounding": total_before_rounding,
            "final_score": ats_score,
        }

        score_explanation = (
            f"Keyword alignment: {keyword_points}/{keyword_weight} points. "
            f"Resume structure: {structure_points}/{structure_weight} points. "
            f"Total: {total_before_rounding}/100, "
            f"rounded to {ats_score}/100."
        )

    else:
        ats_score = None
        score_type = "Insufficient Recognized Keywords"

        score_breakdown = {
            "keyword_weight": keyword_weight,
            "keyword_percentage": None,
            "keyword_points": None,
            "structure_weight": structure_weight,
            "structure_percentage": structure_percentage,
            "structure_points": round(
                structure_percentage * structure_weight / 100,
                2,
            ),
            "total_before_rounding": None,
            "final_score": None,
        }

        score_explanation = (
            "No supported keywords from the current keyword dictionary "
            "were identified in the job description. A reliable ATS "
            "alignment score cannot be calculated."
        )

    return {
        "score": ats_score,
        "score_type": score_type,
        "score_explanation": score_explanation,
        "score_breakdown": score_breakdown,

        "keyword_match_percentage": keyword_percentage,
        "structure_percentage": structure_percentage,

        "total_job_keywords": total_job_keywords,
        "matched_keyword_count": matched_count,
        "missing_keyword_count": missing_count,

        "job_keywords": job_keywords,
        "matched_keywords": matched_keywords,
        "missing_keywords": missing_keywords,

        "keyword_evidence": keyword_evidence,
        "keyword_categories": categories,

        "resume_sections": resume_sections,
        "present_core_sections": present_core_sections,
        "present_section_count": present_section_count,
        "total_section_count": total_section_count,

        "optional_sections": optional_sections,

        "score_methodology": (
            "80% recognized keyword alignment and 20% presence "
            "of five core resume sections: Summary, Technical Skills, "
            "Projects, Education, and Contact Information. "
            "Experience is optional and is not penalized for student "
            "or fresher resumes."
        ),

        "disclaimer": (
            "This is a rule-based estimate using a limited keyword "
            "dictionary and section-heading detection. It is not an "
            "actual ATS vendor score, hiring probability, or guarantee "
            "of selection. Missing keywords mean they were not found "
            "in the extracted resume text; they do not prove the "
            "candidate lacks those skills."
        ),
    }


# ============================================================
# CHAT REQUEST MODEL
# ============================================================

class ChatRequest(BaseModel):
    messages: list


# ============================================================
# BASIC ROUTES
# ============================================================

@app.get("/")
async def root():
    return {
        "status": "success",
        "message": "AI Career Match Analyzer API is running.",
        "version": "2.3.0",
    }


@app.get("/health")
async def health():
    return {"status": "healthy"}


# ============================================================
# FEATURE 1: ANKIT PROFILE COMPARISON
# ============================================================

@app.post("/analyze")
async def analyze_with_ankit(
    visitor_resume: UploadFile = File(...),
    job_description: UploadFile = File(...),
):
    visitor_text = await save_and_extract(visitor_resume)
    job_description_text = await save_and_extract(job_description)

    ankit_text = profile_to_text(ANKIT_PROFILE)

    visitor_results = analyze_resume(
        visitor_text,
        job_description_text,
    )

    ankit_results = analyze_resume(
        ankit_text,
        job_description_text,
    )

    results = {
    "visitor": visitor_results,
    "ankit": ankit_results,
    "comparison": {
        "score_difference": round(
            abs(
                visitor_results["overall_score"]
                - ankit_results["overall_score"]
            ),
            2,
        ),
        "higher_match": (
            "Visitor"
            if visitor_results["overall_score"] > ankit_results["overall_score"]
            else "Ankit"
            if ankit_results["overall_score"] > visitor_results["overall_score"]
            else "Tie"
        ),
    },
}

    ai_analysis = generate_ai_analysis(
        visitor_text,
        ankit_text,
        job_description_text,
        results,
    )

    return {
        "status": "success",
        "message": "Resume comparison completed successfully.",
        "results": results,
        "ai_analysis": ai_analysis,
    }


# ============================================================
# FEATURE 2: RESUME VS JOB DESCRIPTION
# ============================================================

@app.post("/analyze/resume-job")
async def analyze_resume_job(
    resume: UploadFile = File(...),
    job_description: UploadFile = File(...),
):
    resume_text = await save_and_extract(resume)
    job_description_text = await save_and_extract(job_description)

    results = analyze_resume(
        resume_text,
        job_description_text,
    )

    ai_analysis = generate_resume_job_analysis(
        resume_text,
        job_description_text,
        results,
    )

    return {
        "status": "success",
        "message": "Resume and job description analysis completed.",
        "results": results,
        "ai_analysis": ai_analysis,
    }


# ============================================================
# FEATURE 3: TWO RESUME COMPARISON
# ============================================================

@app.post("/analyze/resume-comparison")
async def analyze_resume_comparison(
    resume_a: UploadFile = File(...),
    resume_b: UploadFile = File(...),
):
    resume_a_text = await save_and_extract(resume_a)
    resume_b_text = await save_and_extract(resume_b)

    results = compare_resumes(
        resume_a_text,
        resume_b_text,
    )

    ai_analysis = generate_resume_comparison_analysis(
        resume_a_text,
        resume_b_text,
        results,
    )

    return {
        "status": "success",
        "message": "Resume comparison completed successfully.",
        "results": results,
        "ai_analysis": ai_analysis,
    }


# ============================================================
# FEATURE 4: AI ATS RESUME OPTIMIZER
# ============================================================

@app.post("/optimize-resume")
async def optimize_resume(
    resume: UploadFile = File(...),
    job_description: str = Form(...),
):
    job_description = job_description.strip()

    if not job_description:
        raise HTTPException(
            status_code=400,
            detail="Please paste a job description.",
        )

    if len(job_description) > 20000:
        raise HTTPException(
            status_code=400,
            detail="Job description must be 20,000 characters or less.",
        )

    if (
        normalize_text(job_description) in {
            "string",
            "test",
            "job description",
            "enter job description",
        }
        or len(job_description) < 80
    ):
        raise HTTPException(
            status_code=400,
            detail=(
                "Please enter a complete job description "
                "instead of a placeholder or short text."
            ),
        )

    resume_text = await save_and_extract(resume)

    results = calculate_ats_results(
        resume_text,
        job_description,
    )

    ai_analysis = generate_ats_optimization(
        resume_text,
        job_description,
        results,
    )

    return {
        "status": "success",
        "message": "ATS resume optimization completed successfully.",
        "results": results,
        "ai_analysis": ai_analysis,
    }


# ============================================================
# FEATURE 5: RESUME BULLET-POINT OPTIMIZER
# ============================================================

@app.post("/optimize-resume-bullets")
async def optimize_resume_bullets(
    resume: UploadFile = File(...),
    job_description: str = Form(...),
):
    job_description = job_description.strip()

    if not job_description:
        raise HTTPException(
            status_code=400,
            detail="Please provide a job description.",
        )

    if len(job_description) > 20000:
        raise HTTPException(
            status_code=400,
            detail="Job description must be 20,000 characters or less.",
        )

    if (
        normalize_text(job_description) in {
            "string",
            "test",
            "job description",
            "enter job description",
        }
        or len(job_description) < 80
    ):
        raise HTTPException(
            status_code=400,
            detail="Please provide a complete job description.",
        )

    resume_text = await save_and_extract(resume)

    try:
        optimization = generate_bullet_optimizations(
            resume_text,
            job_description,
        )

        return {
            "status": "success",
            "message": "Resume bullet-point optimization completed.",
            "results": optimization,
        }

    except Exception:
        logger.exception("Resume bullet optimization failed")

        raise HTTPException(
            status_code=500,
            detail=(
                "Could not optimize resume bullet points. "
                "Please try again."
            ),
        )


# ============================================================
# FEATURE 6: PERSONAL AI ASSISTANT
# ============================================================

@app.post("/assistant/chat")
async def assistant_chat(request: ChatRequest):
    try:
        ankit_text = profile_to_text(ANKIT_PROFILE)

        response_generator = stream_personal_assistant(
            ankit_text,
            request.messages,
        )

        return StreamingResponse(
            response_generator,
            media_type="text/plain",
        )

    except Exception:
        logger.exception("Personal assistant error")

        raise HTTPException(
            status_code=500,
            detail="The AI assistant could not process your request.",
        )
