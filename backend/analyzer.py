
import re

WEIGHTS = {
    "technical_skills": 0.40,
    "education": 0.20,
    "projects": 0.25,
    "experience": 0.15,
}

COMMON_SKILLS = [
    "python",
    "c++",
    "java",
    "javascript",
    "react",
    "fastapi",
    "sql",
    "machine learning",
    "deep learning",
    "html",
    "css",
    "git",
    "github",
    "docker",
    "aws",
    "computer networks",
    "data structures",
    "algorithms",
    "pandas",
    "numpy",
    "pytorch",
]

PROJECT_CATEGORIES = {
    "api": [
        "api",
        "rest api",
        "restful api",
        "api integration",
        "backend api",
        "web api",
    ],
    "database": [
        "database",
        "sql database",
        "mysql",
        "postgresql",
        "mongodb",
        "sqlite",
        "database management",
    ],
    "web_development": [
        "web development",
        "web application",
        "website",
        "frontend",
        "backend development",
        "full stack",
        "react",
        "javascript",
        "html",
        "css",
    ],
    "machine_learning": [
        "machine learning",
        "deep learning",
        "neural network",
        "classification model",
        "prediction model",
    ],
    "automation": [
        "automation",
        "automated system",
        "automated process",
        "workflow automation",
    ],
    "iot": [
        "iot",
        "internet of things",
        "esp32",
        "arduino",
        "sensor monitoring",
        "smart monitoring",
    ],
    "cloud": [
        "cloud",
        "aws",
        "azure",
        "google cloud",
        "cloud deployment",
    ],
}


def normalize_text(text):
    text = str(text or "").lower()

    replacements = {
        "b.tech.": "btech",
        "b.tech": "btech",
        "b.e.": "be",
        "b.e": "be",
        "c++": "cplusplus",
        "c#": "csharp",
    }

    for old, new in replacements.items():
        text = text.replace(old, new)

    text = re.sub(r"[ \t]+", " ", text)
    return text


def contains_phrase(text, phrase):
    text = normalize_text(text)
    phrase = normalize_text(phrase)

    if not phrase:
        return False

    escaped = re.escape(phrase)
    pattern = rf"(?<![a-z0-9]){escaped}(?![a-z0-9])"

    return re.search(pattern, text) is not None



def extract_section(text, section_name):
    text = str(text or "")

    heading_aliases = {
        "projects": [
            "projects",
            "academic projects",
            "personal projects",
            "project experience",
        ],
        "experience": [
            "experience",
            "work experience",
            "professional experience",
            "employment history",
            "internship experience",
            "internships",
        ],
    }

    aliases = heading_aliases.get(
        section_name,
        [section_name]
    )

    all_headings = [
        "education",
        "technical skills",
        "skills",
        "projects",
        "academic projects",
        "personal projects",
        "project experience",
        "experience",
        "work experience",
        "professional experience",
        "employment history",
        "internship experience",
        "internships",
        "certifications",
        "achievements",
        "publications",
    ]

    def clean_heading(line):
        line = line.strip().lower()
        line = re.sub(r"^#+\s*", "", line)
        line = re.sub(r"^\d+[\.\)]\s*", "", line)
        line = re.sub(r"[:\-]+$", "", line)
        return line.strip()

    lines = text.splitlines()

    start_index = None

    for index, line in enumerate(lines):
        if clean_heading(line) in aliases:
            start_index = index + 1
            break

    if start_index is None:
        return ""

    section_lines = []

    for line in lines[start_index:]:
        if clean_heading(line) in all_headings:
            break

        section_lines.append(line)

    return "\n".join(section_lines).strip()

def classify_skill_evidence(resume_text, skill):
    """
    Classifies skill evidence into:
    demonstrated, listed, basic, learning, or not_mentioned.
    """

    normalized_resume = normalize_text(resume_text)
    normalized_skill = normalize_text(skill)

    if not contains_phrase(normalized_resume, normalized_skill):
        return "not_mentioned"

    practical_phrases = [
        "developed",
        "built",
        "implemented",
        "created",
        "designed",
        "programmed",
        "integrated",
        "deployed",
        "used",
        "worked with",
    ]

    learning_phrases = [
        "currently learning",
        "learning",
        "beginner",
        "currently studying",
        "exploring",
    ]

    basic_phrases = [
        "basic",
        "fundamental",
        "beginner level",
        "basic knowledge",
    ]

    negative_phrases = [
        "no experience",
        "not familiar",
        "unfamiliar with",
        "no knowledge",
        "never used",
    ]

    evidence_levels = []

    for line in normalized_resume.splitlines():

        if not contains_phrase(line, normalized_skill):
            continue

        entries = re.split(r"[,;|]", line)

        for entry in entries:

            entry = entry.strip()

            if not contains_phrase(entry, normalized_skill):
                continue

            if any(term in entry for term in negative_phrases):
                evidence_levels.append("not_mentioned")

            elif any(term in entry for term in learning_phrases):
                evidence_levels.append("learning")

            elif any(term in entry for term in basic_phrases):
                evidence_levels.append("basic")

            elif any(term in entry for term in practical_phrases):
                evidence_levels.append("demonstrated")

            else:
                evidence_levels.append("listed")

    if not evidence_levels:
        return "listed"

    priority = {
        "not_mentioned": 0,
        "learning": 1,
        "basic": 2,
        "listed": 3,
        "demonstrated": 4,
    }

    return max(
        evidence_levels,
        key=lambda item: priority[item]
    )


def analyze_technical_skills(resume_text, job_text):
    job_normalized = normalize_text(job_text)

    required_skills = [
        skill for skill in COMMON_SKILLS
        if contains_phrase(job_normalized, skill)
    ]

    if not required_skills:
        return {
            "score": 100.0,
            "matched_skills": [],
            "missing_skills": [],
            "skill_evidence": {},
        }

    evidence_weights = {
        "demonstrated": 1.0,
        "listed": 0.65,
        "basic": 0.40,
        "learning": 0.25,
        "not_mentioned": 0.0,
    }

    evidence = {}
    matched = []
    missing = []

    for skill in required_skills:
        level = classify_skill_evidence(resume_text, skill)
        evidence[skill] = level

        if level == "not_mentioned":
            missing.append(skill)
        else:
            matched.append(skill)

    score = (
        sum(evidence_weights[level] for level in evidence.values())
        / len(required_skills)
    ) * 100

    return {
        "score": round(score, 2),
        "matched_skills": matched,
        "missing_skills": missing,
        "skill_evidence": evidence,
    }


def analyze_education(resume_text, job_text):
    resume = normalize_text(resume_text)
    job = normalize_text(job_text)

    degree_terms = [
        "bachelor",
        "bachelors",
        "undergraduate degree",
        "engineering degree",
        "be",
        "btech",
        "bachelor of engineering",
        "bachelor of technology",
    ]

    degree_required = any(
        contains_phrase(job, term) for term in degree_terms
    )

    if not degree_required:
        return 100.0

    engineering_degrees = [
        "bachelor of engineering",
        "bachelor of technology",
        "engineering degree",
        "be",
        "btech",
    ]

    has_engineering_degree = any(
        contains_phrase(resume, term)
        for term in engineering_degrees
    )

    has_bachelors = (
        contains_phrase(resume, "bachelor")
        or has_engineering_degree
    )

    if not has_bachelors:
        return 0.0

    # An engineering degree is accepted when the JD explicitly
    # lists Computer Science OR Engineering as alternatives.
    engineering_alternative_patterns = [
        r"computer science\s+or\s+engineering",
        r"computer science\s+or\s+any engineering",
        r"computer science\s+or\s+related engineering",
        r"computer science\s+or\s+an engineering",
        r"computer science\s+or\s+other engineering",
        r"cs\s+or\s+engineering",
    ]

    engineering_is_alternative = any(
        re.search(pattern, job)
        for pattern in engineering_alternative_patterns
    )

    if engineering_is_alternative and has_engineering_degree:
        return 100.0

    # A general engineering degree is sufficient when the JD
    # accepts any engineering discipline.
    general_engineering_patterns = [
        r"bachelor.*engineering",
        r"degree.*engineering",
        r"engineering.*degree",
        r"any branch of engineering",
        r"any engineering discipline",
        r"related engineering degree",
    ]

    if (
        has_engineering_degree
        and any(re.search(pattern, job) for pattern in general_engineering_patterns)
    ):
        return 100.0

    # Specific branch requirements.
    branch_terms = {
        "computer science": [
            "computer science",
            "computer science engineering",
            "computer engineering",
        ],
        "electrical": [
            "electrical engineering",
            "electrical and electronics",
            "electrical electronics",
            "eee",
        ],
        "electronics": [
            "electronics engineering",
            "electronics and communication",
            "electronics and electrical",
            "ece",
        ],
        "mechanical": [
            "mechanical engineering",
            "mechanical",
        ],
        "information technology": [
            "information technology",
            "information science",
        ],
    }

    required_branches = []

    for branch, terms in branch_terms.items():
        if any(contains_phrase(job, term) for term in terms):
            required_branches.append(branch)

    candidate_branch = None

    if (
        contains_phrase(resume, "electrical and electronics")
        or contains_phrase(resume, "electrical electronics")
        or contains_phrase(resume, "eee")
    ):
        candidate_branch = "electrical"
    elif (
        contains_phrase(resume, "electronics and communication")
        or contains_phrase(resume, "ece")
    ):
        candidate_branch = "electronics"
    elif contains_phrase(resume, "computer science"):
        candidate_branch = "computer science"
    elif contains_phrase(resume, "mechanical engineering"):
        candidate_branch = "mechanical"
    elif (
        contains_phrase(resume, "information technology")
        or contains_phrase(resume, "information science")
    ):
        candidate_branch = "information technology"

    if not required_branches:
        return 100.0

    if candidate_branch in required_branches:
        return 100.0

    # If the JD names a specific branch and the candidate has
    # a different engineering branch, award partial alignment.
    if has_engineering_degree:
        return 50.0

    return 25.0


def get_required_project_categories(job_text):
    job = normalize_text(job_text)

    return [
        category
        for category, terms in PROJECT_CATEGORIES.items()
        if any(contains_phrase(job, term) for term in terms)
    ]



def analyze_projects(resume_text, job_text):
    project_text = extract_section(
        resume_text,
        "projects"
    )

    required_categories = get_required_project_categories(
        job_text
    )

    if not required_categories:
        return {
            "score": 100.0,
            "matched_project_categories": [],
            "missing_project_categories": [],
            "project_evidence": {},
        }

    evidence = {}
    matched = []
    missing = []

    normalized_projects = normalize_text(project_text)

    for category in required_categories:
        terms = PROJECT_CATEGORIES[category]

        found = any(
            contains_phrase(normalized_projects, term)
            for term in terms
        )

        # Additional API evidence phrases.
        if category == "api":
            api_phrases = [
                "groq api",
                "api integration",
                "tool calling",
                "api based",
                "api-driven",
                "rest api",
            ]

            if any(
                contains_phrase(normalized_projects, phrase)
                for phrase in api_phrases
            ):
                found = True

        if found:
            evidence[category] = "matched"
            matched.append(category)
        else:
            evidence[category] = "not_mentioned"
            missing.append(category)

    score = (
        len(matched) / len(required_categories)
    ) * 100

    return {
        "score": round(score, 2),
        "matched_project_categories": matched,
        "missing_project_categories": missing,
        "project_evidence": evidence,
    }

def job_requires_experience(job_text):
    job = normalize_text(job_text)

    # These indicate that prior work experience is not mandatory.
    no_experience_required_phrases = [
        "no experience required",
        "freshers can apply",
        "freshers welcome",
        "entry level",
        "entry-level",
        "recent graduates",
        "new graduates",
        "0 years of experience",
        "zero years of experience",
    ]

    if any(
        contains_phrase(job, phrase)
        for phrase in no_experience_required_phrases
    ):
        return False

    experience_patterns = [
        r"\d+\+?\s+years? of experience",
        r"minimum\s+\d+\s+years?",
        r"at least\s+\d+\s+years?",
        r"prior work experience",
        r"professional experience required",
        r"industry experience required",
        r"work experience required",
    ]

    return any(
        re.search(pattern, job)
        for pattern in experience_patterns
    )


def analyze_experience(resume_text, job_text):
    """
    Projects, coursework, and personal learning are not employment.
    Only the Experience section is considered.
    """

    if not job_requires_experience(job_text):
        return 100.0

    experience_text = extract_section(resume_text, "experience")
    normalized_experience = normalize_text(experience_text)

    if not normalized_experience:
        return 0.0

    empty_indicators = [
        "none",
        "no experience",
        "no work experience",
        "not applicable",
        "n/a",
    ]

    if any(
        contains_phrase(normalized_experience, term)
        for term in empty_indicators
    ):
        return 0.0

    employment_indicators = [
        "intern",
        "internship",
        "software engineer",
        "developer",
        "engineer",
        "employee",
        "worked at",
        "work experience",
        "professional experience",
        "company",
        "organization",
        "employment",
    ]

    has_employment_evidence = any(
        contains_phrase(normalized_experience, term)
        for term in employment_indicators
    )

    if not has_employment_evidence:
        return 0.0

    action_words = [
        "developed",
        "built",
        "implemented",
        "managed",
        "designed",
        "created",
        "maintained",
        "tested",
        "deployed",
        "analyzed",
        "improved",
        "led",
        "worked",
    ]

    has_action_evidence = any(
        contains_phrase(normalized_experience, term)
        for term in action_words
    )

    return 100.0 if has_action_evidence else 50.0


def analyze_resume(resume_text, job_text):
    technical = analyze_technical_skills(resume_text, job_text)
    education_score = analyze_education(resume_text, job_text)
    projects = analyze_projects(resume_text, job_text)
    experience_score = analyze_experience(resume_text, job_text)

    category_scores = {
        "technical_skills": technical["score"],
        "education": education_score,
        "projects": projects["score"],
        "experience": experience_score,
    }

    overall_score = sum(
        category_scores[category] * WEIGHTS[category]
        for category in WEIGHTS
    )

    return {
        "overall_score": round(overall_score, 2),
        "category_scores": category_scores,
        "matched_skills": technical["matched_skills"],
        "missing_skills": technical["missing_skills"],
        "skill_evidence": technical["skill_evidence"],
        "matched_project_categories": projects["matched_project_categories"],
        "missing_project_categories": projects["missing_project_categories"],
        "project_evidence": projects["project_evidence"],
        "education_score": education_score,
        "experience_score": experience_score,
    }


def compare_candidates(visitor_resume, ankit_resume, job_description):
    visitor_results = analyze_resume(
        visitor_resume,
        job_description
    )

    ankit_results = analyze_resume(
        ankit_resume,
        job_description
    )

    difference = round(
        visitor_results["overall_score"] - ankit_results["overall_score"],
        2
    )

    if difference > 0:
        higher_match = "Visitor"
    elif difference < 0:
        higher_match = "Ankit"
    else:
        higher_match = "Tie"

    return {
        "visitor": visitor_results,
        "ankit": ankit_results,
        "comparison": {
            "score_difference": abs(difference),
            "higher_match": higher_match,
        },
    }


# --------------------------------------------------
# RESUME VS RESUME - PROFILE COMPARISON
# --------------------------------------------------

PROFILE_WEIGHTS = {
    "technical_skills": 0.40,
    "education": 0.20,
    "projects": 0.25,
    "experience": 0.15,
}


def analyze_resume_profile(resume_text):
    """
    Evaluates resume profile completeness and evidence
    without requiring a job description.

    This is NOT a job-match score.
    """

    normalized_resume = normalize_text(resume_text)

    # TECHNICAL SKILLS
    evidence_weights = {
        "demonstrated": 1.0,
        "listed": 0.65,
        "basic": 0.40,
        "learning": 0.25,
        "not_mentioned": 0.0,
    }

    skill_evidence = {}
    matched_skills = []

    for skill in COMMON_SKILLS:
        level = classify_skill_evidence(resume_text, skill)

        if level != "not_mentioned":
            skill_evidence[skill] = level
            matched_skills.append(skill)

    # Fixed reference scale: 10 recognized skills.
    # This measures documented skill breadth, not proficiency.
    skill_score = min(
        (
            sum(evidence_weights[level] for level in skill_evidence.values())
            / 10
        ) * 100,
        100
    )

    # EDUCATION
    education_text = extract_section(
        resume_text,
        "education"
    )

    education_indicators = [
        "bachelor",
        "b.e",
        "btech",
        "bachelor of engineering",
        "bachelor of technology",
        "diploma",
        "university",
        "college",
        "degree",
    ]

    has_education = bool(
        education_text.strip()
        or any(
            contains_phrase(normalized_resume, term)
            for term in education_indicators
        )
    )

    education_score = 100.0 if has_education else 0.0

    # PROJECTS
    project_text = extract_section(
        resume_text,
        "projects"
    )

    project_score = (
        100.0 if len(project_text.strip()) >= 30 else
        50.0 if project_text.strip() else
        0.0
    )

    # EXPERIENCE
    experience_text = extract_section(
        resume_text,
        "experience"
    )

    normalized_experience = normalize_text(experience_text)

    empty_indicators = [
        "none",
        "no experience",
        "no work experience",
        "not applicable",
        "n/a",
    ]

    has_empty_experience = any(
        contains_phrase(normalized_experience, term)
        for term in empty_indicators
    )

    experience_score = (
        100.0
        if experience_text.strip() and not has_empty_experience
        else 0.0
    )

    category_scores = {
        "technical_skills": round(skill_score, 2),
        "education": education_score,
        "projects": project_score,
        "experience": experience_score,
    }

    overall_score = sum(
        category_scores[category] * PROFILE_WEIGHTS[category]
        for category in PROFILE_WEIGHTS
    )

    return {
        "overall_score": round(overall_score, 2),
        "category_scores": category_scores,
        "matched_skills": matched_skills,
        "skill_evidence": skill_evidence,
        "education_evidence": bool(has_education),
        "project_evidence": bool(project_text.strip()),
        "experience_evidence": bool(
            experience_text.strip() and not has_empty_experience
        ),
    }


def compare_resumes(resume_a, resume_b):

    candidate_a = analyze_resume_profile(resume_a)
    candidate_b = analyze_resume_profile(resume_b)

    difference = round(
        candidate_a["overall_score"] -
        candidate_b["overall_score"],
        2
    )

    if difference > 0:
        stronger_profile = "Candidate A"
    elif difference < 0:
        stronger_profile = "Candidate B"
    else:
        stronger_profile = "Tie"

    return {
        "candidate_a": candidate_a,
        "candidate_b": candidate_b,
        "comparison": {
            "score_difference": abs(difference),
            "stronger_profile": stronger_profile,
        },
        "score_type": "Resume Profile Strength Index",
        "disclaimer": (
            "This score measures documented profile completeness "
            "and evidence. It is not a job-match score or hiring probability."
        ),
    }
