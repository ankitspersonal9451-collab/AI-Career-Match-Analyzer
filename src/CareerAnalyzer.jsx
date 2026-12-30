
import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import ReactMarkdown from "react-markdown";
import html2pdf from "html2pdf.js";

import {
  Sparkles,
  FileText,
  BriefcaseBusiness,
  TrendingUp,
  CheckCircle2,
  AlertCircle,
  Users,
  Trophy,
  RefreshCw,
  Download,
  History,
  Trash2,
  Eye,
  Target,
  ShieldCheck,
  Code,
  Lightbulb,
  ListChecks,
  Search,
  BookOpen,
  Copy,
  Check,
  WandSparkles,
} from "lucide-react";

import "./CareerAnalyzer.css";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";
const HISTORY_KEY = "career_analysis_history";
const MAX_HISTORY = 20;

const reveal = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] },
  },
};

const MODES = [
  {
    id: "ankit",
    number: "01",
    title: "Resume vs Ankit",
    description: "Compare a candidate with Ankit's profile using a job description.",
    icon: Users,
  },
  {
    id: "job",
    number: "02",
    title: "Resume vs Job",
    description: "Analyze one resume against a specific job description.",
    icon: BriefcaseBusiness,
  },
  {
    id: "compare",
    number: "03",
    title: "Resume A vs B",
    description: "Compare two candidates and identify the stronger resume.",
    icon: Trophy,
  },
  {
    id: "ats",
    number: "04",
    title: "ATS Resume Optimizer",
    description: "Check resume keywords, structure, and alignment with a job description.",
    icon: Target,
  },
];

function Reveal({ children, delay = 0, className = "" }) {
  return (
    <motion.div
      className={className}
      variants={reveal}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.12 }}
      transition={{ delay }}
    >
      {children}
    </motion.div>
  );
}

function ScoreRing({ score, label, color = "#238bff" }) {
  const safeScore = Math.min(100, Math.max(0, Number(score) || 0));
  const radius = 49;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="career-score-ring">
      <svg viewBox="0 0 120 120">
        <circle cx="60" cy="60" r={radius} className="career-ring-track" />
        <motion.circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          whileInView={{
            strokeDashoffset: circumference * (1 - safeScore / 100),
          }}
          viewport={{ once: true }}
          transition={{ duration: 1.5, ease: "easeOut" }}
          transform="rotate(-90 60 60)"
        />
      </svg>

      <div className="career-ring-content">
        <strong>{safeScore.toFixed(1)}%</strong>
        <span>{label}</span>
      </div>
    </div>
  );
}

function ScoreCard({ title, score, description, color, label = "SCORE" }) {
  return (
    <div className="career-score-card">
      <span className="career-card-label">{title}</span>
      <ScoreRing score={score} label={label} color={color} />
      <p>{description}</p>
    </div>
  );
}

function SkillTags({ skills, type = "matched" }) {
  if (!skills?.length) {
    return <p className="career-no-skills">No keywords identified.</p>;
  }

  return (
    <div className={`career-skill-list ${type}`}>
      {skills.map((skill, index) => (
        <motion.span
          className="career-skill-tag"
          key={`${skill}-${index}`}
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: index * 0.05 }}
        >
          {type === "matched" ? (
            <CheckCircle2 size={13} />
          ) : (
            <AlertCircle size={13} />
          )}
          {skill}
        </motion.span>
      ))}
    </div>
  );
}

function UploadCard({
  title,
  description,
  icon: Icon,
  file,
  onChange,
  buttonText = "Choose File",
}) {
  return (
    <div className="career-upload-card">
      <div className="career-upload-icon">
        <Icon size={21} />
      </div>

      <h3>{title}</h3>
      <p>{description}</p>

      <label className="career-file-label">
        {buttonText}
        <input
          type="file"
          accept=".pdf,.docx"
          onChange={(event) => onChange(event.target.files?.[0] || null)}
        />
      </label>

      <span className="career-file-name">
        {file ? file.name : "No file selected"}
      </span>
    </div>
  );
}

function formatScore(score) {
  if (score === null || score === undefined) return "N/A";
  return `${Number(score).toFixed(2)}%`;
}

function formatCategory(category) {
  return category
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function getModeTitle(mode) {
  if (mode === "ankit") return "Resume vs Ankit";
  if (mode === "job") return "Resume vs Job";
  if (mode === "compare") return "Resume A vs B";
  if (mode === "ats") return "ATS Resume Optimizer";
  return "Career Analysis";
}

function getEvidenceText(evidence) {
  if (typeof evidence === "string") return evidence;

  if (evidence && typeof evidence === "object") {
    return (
      evidence.resume_evidence ||
      evidence.evidence ||
      evidence.matched_text ||
      evidence.found_text ||
      ""
    );
  }

  return "";
}

function getEvidenceMatched(evidence) {
  if (typeof evidence === "string") return Boolean(evidence);

  if (evidence && typeof evidence === "object") {
    return evidence.matched === true;
  }

  return false;
}

function getKeywordPlacement(category = "") {
  const normalized = category.toLowerCase();

  if (
    normalized.includes("programming") ||
    normalized.includes("language") ||
    normalized.includes("technical") ||
    normalized.includes("framework") ||
    normalized.includes("tool")
  ) {
    return "Technical Skills";
  }

  if (normalized.includes("database") || normalized.includes("data")) {
    return "Technical Skills or relevant project description";
  }

  if (
    normalized.includes("api") ||
    normalized.includes("web") ||
    normalized.includes("software")
  ) {
    return "Projects or Technical Skills";
  }

  if (
    normalized.includes("experience") ||
    normalized.includes("leadership")
  ) {
    return "Experience, internship, or project description";
  }

  return "Relevant project, experience, or Technical Skills section";
}

function buildAtsImprovements(results) {
  if (!results) return [];

  const actions = [];
  const missingSections = Object.entries(results.resume_sections || {})
    .filter(([section, present]) => !present && section !== "Experience")
    .map(([section]) => section);

  const missingKeywords = results.missing_keywords || [];
  const keywordCount = missingKeywords.length;

  if (missingSections.length > 0) {
    actions.push({
      priority: "High",
      title: "Add or clarify missing resume sections",
      description: `The following core sections were not detected: ${missingSections.join(
        ", "
      )}. Add clear headings and relevant content where appropriate.`,
      reason: "Core section presence contributes to the structure component of this estimate.",
      icon: FileText,
    });
  }

  if (keywordCount > 0) {
    actions.push({
      priority: "High",
      title: "Review the missing job-description keywords",
      description: `The analyzer did not find ${keywordCount} job-related keyword${
        keywordCount === 1 ? "" : "s"
      }: ${missingKeywords.slice(0, 8).join(", ")}${
        keywordCount > 8 ? ", and others" : ""
      }. Check whether you genuinely have relevant knowledge or experience with these terms.`,
      reason: "Keyword alignment contributes 80% of this rule-based estimate.",
      icon: Search,
    });
  }

  if (missingKeywords.length > 0) {
    actions.push({
      priority: "Medium",
      title: "Strengthen relevant project descriptions",
      description:
        "Where a missing skill is genuinely demonstrated in a project, describe what you built, which technology you used, and what your contribution was. Avoid adding skills only to match the job description.",
      reason: "Specific project evidence makes your skills easier for recruiters and screening systems to identify.",
      icon: Code,
    });
  }

  const evidenceEntries = Object.entries(results.keyword_evidence || {});
  const matchedWithoutEvidence = evidenceEntries.filter(
    ([, evidence]) =>
      getEvidenceMatched(evidence) && !getEvidenceText(evidence)
  ).length;

  if (matchedWithoutEvidence > 0) {
    actions.push({
      priority: "Medium",
      title: "Make skill evidence more explicit",
      description:
        "Some matched keywords do not have a clear phrase displayed as evidence. Use clear, standard wording in your skills and project descriptions so your experience is easier to understand.",
      reason: "Clear wording improves readability and makes your claims easier to verify.",
      icon: BookOpen,
    });
  }

  const keywordPercentage = Number(results.keyword_match_percentage || 0);
  const structurePercentage = Number(results.structure_percentage || 0);

  if (keywordPercentage >= 90 && structurePercentage >= 100) {
    actions.push({
      priority: "Low",
      title: "Polish rather than add unnecessary content",
      description:
        "Your measured keyword and core-section alignment is already high. Focus on clarity, relevant achievements, consistency, and tailoring the resume to the specific role.",
      reason: "More keywords do not automatically make a resume better.",
      icon: ShieldCheck,
    });
  }

  if (actions.length === 0) {
    actions.push({
      priority: "Low",
      title: "Keep your resume targeted and readable",
      description:
        "Review the resume against the job description and ensure that every listed skill is supported by genuine knowledge, coursework, projects, or experience.",
      reason: "A high alignment estimate is not a guarantee of selection.",
      icon: CheckCircle2,
    });
  }

  return actions;
}

const markdownComponents = {
  h1: ({ children }) => (
    <h2 className="career-ai-main-heading">{children}</h2>
  ),
  h2: ({ children }) => (
    <h3 className="career-ai-section-heading">
      <span className="career-ai-heading-marker"></span>
      {children}
    </h3>
  ),
  h3: ({ children }) => (
    <h4 className="career-ai-subheading">{children}</h4>
  ),
  table: ({ children }) => (
    <div className="career-markdown-table-wrapper">
      <table>{children}</table>
    </div>
  ),
};

/* -------------------------------------------------------
   ATS KEYWORD EVIDENCE
------------------------------------------------------- */

function AtsKeywordEvidence({ results }) {
  const evidence = results?.keyword_evidence || {};

  const matchedEvidence = Object.entries(evidence).filter(
    ([, value]) => getEvidenceMatched(value)
  );

  return (
    <Reveal>
      <section className="career-ats-enhancement-section">
        <div className="career-subheading">
          <span className="career-report-number">EVIDENCE / 06</span>
          <h3>Keyword Evidence</h3>
          <p>
            See which phrases in your extracted resume text were used to
            identify matching job-description keywords.
          </p>
        </div>

        {matchedEvidence.length === 0 ? (
          <div className="career-ats-empty-state">
            <Search size={22} />
            <p>
              No detailed keyword evidence was returned by the backend.
              The matched keyword list above is still available.
            </p>
          </div>
        ) : (
          <div className="career-ats-evidence-list">
            {matchedEvidence.map(([keyword, value]) => {
              const phrase = getEvidenceText(value);

              return (
                <div className="career-ats-evidence-item" key={keyword}>
                  <div className="career-ats-evidence-keyword">
                    <CheckCircle2 size={17} />
                    <strong>{keyword}</strong>
                  </div>

                  <div className="career-ats-evidence-quote">
                    <span>Resume evidence</span>
                    <p>
                      {phrase
                        ? `“${phrase}”`
                        : "Matched by the analyzer; no exact phrase was provided."}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <p className="career-ats-helper-note">
          Evidence is based on extracted resume text. A detected keyword does
          not independently verify your proficiency in that skill.
        </p>
      </section>
    </Reveal>
  );
}

/* -------------------------------------------------------
   MISSING KEYWORD SUGGESTIONS
------------------------------------------------------- */

function AtsMissingKeywordSuggestions({ results }) {
  const missingKeywords = results?.missing_keywords || [];
  const categories = results?.keyword_categories || {};

  const categoryForKeyword = (keyword) => {
    for (const [category, values] of Object.entries(categories)) {
      if (
        (values.missing_keywords || []).some(
          (item) => item.toLowerCase() === keyword.toLowerCase()
        )
      ) {
        return category;
      }
    }

    return "general";
  };

  return (
    <Reveal>
      <section className="career-ats-enhancement-section">
        <div className="career-subheading">
          <span className="career-report-number">OPTIMIZATION / 07</span>
          <h3>Missing Keyword Suggestions</h3>
          <p>
            Review these terms and include them only when they accurately
            describe your knowledge or experience.
          </p>
        </div>

        {missingKeywords.length === 0 ? (
          <div className="career-ats-all-matched">
            <CheckCircle2 size={22} />
            <div>
              <strong>All identified job keywords were found.</strong>
              <p>
                Keep your resume specific, readable, and supported by genuine
                examples.
              </p>
            </div>
          </div>
        ) : (
          <div className="career-ats-suggestion-list">
            {missingKeywords.map((keyword) => {
              const category = categoryForKeyword(keyword);
              const placement = getKeywordPlacement(category);

              return (
                <div className="career-ats-suggestion-card" key={keyword}>
                  <div className="career-ats-suggestion-top">
                    <span className="career-ats-suggestion-keyword">
                      <AlertCircle size={16} />
                      {keyword}
                    </span>
                    <span className="career-ats-suggestion-category">
                      {formatCategory(category)}
                    </span>
                  </div>

                  <div className="career-ats-suggestion-detail">
                    <span>Possible placement</span>
                    <p>{placement}</p>
                  </div>

                  <div className="career-ats-suggestion-tip">
                    <Lightbulb size={16} />
                    <p>
                      If you have genuinely used or studied <strong>{keyword}</strong>,
                      add a concise example showing where and how. Otherwise,
                      consider learning it rather than claiming it.
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </Reveal>
  );
}

/* -------------------------------------------------------
   PERSONALIZED IMPROVEMENT GUIDE
------------------------------------------------------- */

function AtsImprovementGuide({ results }) {
  const actions = buildAtsImprovements(results);

  return (
    <Reveal>
      <section className="career-ats-enhancement-section">
        <div className="career-subheading">
          <span className="career-report-number">ACTION PLAN / 08</span>
          <h3>Your Resume Improvement Guide</h3>
          <p>
            A practical checklist generated from the missing keywords and
            section checks in this analysis.
          </p>
        </div>

        <div className="career-ats-improvement-list">
          {actions.map((action, index) => {
            const Icon = action.icon;

            return (
              <div
                className="career-ats-improvement-card"
                key={`${action.title}-${index}`}
              >
                <div className="career-ats-improvement-number">
                  {String(index + 1).padStart(2, "0")}
                </div>

                <div className="career-ats-improvement-content">
                  <div className="career-ats-improvement-heading">
                    <Icon size={19} />
                    <h4>{action.title}</h4>
                    <span
                      className={`career-ats-priority ${action.priority.toLowerCase()}`}
                    >
                      {action.priority} priority
                    </span>
                  </div>

                  <p>{action.description}</p>
                  <small>{action.reason}</small>
                </div>
              </div>
            );
          })}
        </div>

        <div className="career-ats-improvement-footer">
          <ShieldCheck size={18} />
          <p>
            Do not add a keyword just to increase a score. Every skill,
            achievement, and experience listed on your resume should be truthful
            and something you can explain in an interview.
          </p>
        </div>
      </section>
    </Reveal>
  );
}

/* -------------------------------------------------------
   AI RESUME STATEMENT OPTIMIZER
------------------------------------------------------- */

function ResumeStatementOptimizer({
  optimizations,
  checklist,
  integrityNote,
  loading,
  error,
  copiedIndex,
  onOptimize,
  onCopy,
  canOptimize,
}) {
  return (
    <Reveal>
      <section className="career-bullet-optimization-section">
        <div className="career-bullet-optimization-header">
          <div className="career-bullet-optimization-icon">
            <WandSparkles size={23} />
          </div>

          <div>
            <span className="career-report-number">
              GROQ AI / RESUME ENHANCEMENT
            </span>
            <h3>AI Resume Statement Optimizer</h3>
            <p>
              Improve your existing resume statements with clearer,
              professional wording tailored to the target job description.
            </p>
          </div>
        </div>

        {!optimizations && (
          <div>
            <button
              type="button"
              className="career-analyze-button"
              onClick={onOptimize}
              disabled={loading || !canOptimize}
            >
              {loading ? (
                <>
                  <span className="career-spinner" />
                  Optimizing statements...
                </>
              ) : (
                <>
                  <WandSparkles size={18} />
                  Generate AI Resume Improvements
                </>
              )}
            </button>

            {!canOptimize && (
              <p className="career-bullet-error">
                Upload your resume and provide a job description of at least
                80 characters to use this feature.
              </p>
            )}
          </div>
        )}

        {loading && (
          <div className="career-bullet-loading">
            <span className="career-spinner" />
            <span>Groq AI is reviewing your resume statements...</span>
          </div>
        )}

        {error && (
          <div className="career-bullet-error" role="alert">
            {error}
          </div>
        )}

        {optimizations && (
          <>
            {optimizations.length === 0 ? (
              <p className="career-bullet-error">
                No suitable statements were returned. Try again with a more
                detailed job description.
              </p>
            ) : (
              <div className="career-bullet-optimization-list">
                {optimizations.map((item, index) => {
                  const priority = ["high", "medium", "low"].includes(
                    String(item.priority || "").toLowerCase()
                  )
                    ? String(item.priority).toLowerCase()
                    : "medium";

                  return (
                    <article
                      className="career-bullet-optimization-item"
                      key={`${index}-${item.original}`}
                    >
                      <div className="career-bullet-optimization-top">
                        <h4>
                          Statement {String(index + 1).padStart(2, "0")}
                        </h4>

                        <span className={`career-bullet-priority ${priority}`}>
                          {priority} priority
                        </span>
                      </div>

                      <div className="career-bullet-text-block">
                        <span className="career-bullet-text-label">
                          Original Statement
                        </span>

                        <div className="career-bullet-original">
                          {item.original}
                        </div>
                      </div>

                      <div className="career-bullet-text-block">
                        <span className="career-bullet-text-label">
                          AI Optimized Statement
                        </span>

                        <div className="career-bullet-optimized">
                          {item.optimized}
                        </div>

                        <button
                          type="button"
                          className="career-bullet-copy-button"
                          onClick={() =>
                            onCopy(item.optimized, index)
                          }
                        >
                          {copiedIndex === index ? (
                            <>
                              <Check size={15} />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy size={15} />
                              Copy Optimized Text
                            </>
                          )}
                        </button>
                      </div>

                      {item.explanation && (
                        <div className="career-bullet-explanation">
                          <strong>Why this was improved:</strong>{" "}
                          {item.explanation}
                        </div>
                      )}

                      {item.keywords_used?.length > 0 && (
                        <div className="career-bullet-keywords">
                          {item.keywords_used.map((keyword, keywordIndex) => (
                            <span
                              className="career-bullet-keyword"
                              key={`${keyword}-${keywordIndex}`}
                            >
                              {keyword}
                            </span>
                          ))}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}

            {checklist?.length > 0 && (
              <div className="career-bullet-checklist">
                <h4>
                  <ListChecks size={18} />
                  Additional Resume Recommendations
                </h4>

                <ul>
                  {checklist.map((item, index) => (
                    <li key={index}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

            {integrityNote && (
              <div className="career-bullet-integrity-note">
                <ShieldCheck size={17} />
                {integrityNote}
                <p>
                  Review every rewritten statement before using it. Do not
                  include skills, responsibilities, or achievements that you
                  cannot genuinely substantiate.
                </p>
              </div>
            )}

            <button
              type="button"
              className="career-bullet-copy-button"
              onClick={onOptimize}
              disabled={loading}
            >
              <RefreshCw size={15} />
              Generate Again
            </button>
          </>
        )}
      </section>
    </Reveal>
  );
}

/* -------------------------------------------------------
   MAIN CAREER ANALYZER
------------------------------------------------------- */

function CareerAnalyzer() {
  const [mode, setMode] = useState("ankit");

  const [resume, setResume] = useState(null);
  const [jobDescription, setJobDescription] = useState(null);
  const [atsJobDescription, setAtsJobDescription] = useState("");

  const [resumeA, setResumeA] = useState(null);
  const [resumeB, setResumeB] = useState(null);

  const [loading, setLoading] = useState(false);
  const [downloadingPDF, setDownloadingPDF] = useState(false);

  const [results, setResults] = useState(null);
  const [aiAnalysis, setAiAnalysis] = useState("");
  const [error, setError] = useState("");
  const [showDetailedAnalysis, setShowDetailedAnalysis] = useState(false);
  const [showStatementOptimizer, setShowStatementOptimizer] = useState(false);

  // Resume statement optimizer states
  const [bulletOptimizations, setBulletOptimizations] = useState(null);
  const [bulletLoading, setBulletLoading] = useState(false);
  const [bulletError, setBulletError] = useState("");
  const [copiedBulletIndex, setCopiedBulletIndex] = useState(null);

  const [history, setHistory] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  const reportRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
    } catch (err) {
      console.error("Could not save analysis history:", err);
    }
  }, [history]);

  const clearBulletOptimizer = () => {
    setBulletOptimizations(null);
    setBulletError("");
    setCopiedBulletIndex(null);
  };

  const clearResults = () => {
    setResults(null);
    setAiAnalysis("");
    setShowDetailedAnalysis(false);
    setShowStatementOptimizer(false);
    clearBulletOptimizer();
    setError("");
  };

  const changeMode = (newMode) => {
    setMode(newMode);
    setResume(null);
    setJobDescription(null);
    setAtsJobDescription("");
    setResumeA(null);
    setResumeB(null);
    clearResults();
  };

  const saveToHistory = (analysisMode, analysisResults, analysisText) => {
    const entry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      mode: analysisMode,
      results: analysisResults,
      aiAnalysis: analysisText,
      createdAt: new Date().toISOString(),
    };

    setHistory((previous) => [entry, ...previous].slice(0, MAX_HISTORY));
  };

  const openHistoryReport = (entry) => {
    setMode(entry.mode);
    setResume(null);
    setJobDescription(null);
    setAtsJobDescription("");
    setResumeA(null);
    setResumeB(null);
    setResults(entry.results);
    setAiAnalysis(entry.aiAnalysis || "");
    setShowDetailedAnalysis(false);
    setShowStatementOptimizer(false);
    clearBulletOptimizer();
    setError("");

    window.scrollTo({
      top: document.querySelector(".career-analyzer")?.offsetTop || 0,
      behavior: "smooth",
    });
  };

  const deleteHistoryReport = (id) => {
    setHistory((previous) => previous.filter((item) => item.id !== id));
  };

  const clearAllHistory = () => {
    if (window.confirm("Delete all saved analysis reports?")) {
      setHistory([]);
    }
  };

  /* -------------------------------------------------------
     RESUME STATEMENT OPTIMIZATION API
  ------------------------------------------------------- */

  const handleBulletOptimization = async () => {
    if (!resume) {
      setBulletError("Please upload your resume first.");
      return;
    }

    if (
      !atsJobDescription.trim() ||
      atsJobDescription.trim().length < 80
    ) {
      setBulletError(
        "Please provide a complete job description of at least 80 characters."
      );
      return;
    }

    setBulletLoading(true);
    setBulletError("");
    setBulletOptimizations(null);
    setCopiedBulletIndex(null);

    try {
      const formData = new FormData();

      formData.append("resume", resume);
      formData.append("job_description", atsJobDescription.trim());

      const response = await fetch(
        `${API_URL}/optimize-resume-bullets`,
        {
          method: "POST",
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || data.message || "Resume statement optimization failed."
        );
      }

      if (!Array.isArray(data.results?.optimizations)) {
        throw new Error(
          "The backend returned an unexpected optimization response."
        );
      }

      setBulletOptimizations(data.results);
    } catch (err) {
      setBulletError(
        err.message ||
          "Unable to optimize resume statements. Please try again."
      );
    } finally {
      setBulletLoading(false);
    }
  };

  const handleCopyOptimizedStatement = async (text, index) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedBulletIndex(index);

      window.setTimeout(() => {
        setCopiedBulletIndex((current) =>
          current === index ? null : current
        );
      }, 2000);
    } catch {
      setBulletError(
        "Clipboard access was blocked. Please select and copy the text manually."
      );
    }
  };

  /* -------------------------------------------------------
     PDF DOWNLOAD
  ------------------------------------------------------- */

  const handleDownloadPDF = async () => {
    const report = reportRef.current;

    if (!report || !results) {
      setError("No analysis report is available to download.");
      return;
    }

    setDownloadingPDF(true);
    setError("");

    const modeName = {
      ankit: "Resume_vs_Ankit",
      job: "Resume_vs_Job",
      compare: "Resume_Comparison",
      ats: "ATS_Resume_Optimization",
    };

    const filename = `Career_Analysis_${modeName[mode]}_${new Date()
      .toISOString()
      .slice(0, 10)}.pdf`;

    try {
      if (document.fonts?.ready) await document.fonts.ready;

      const images = Array.from(report.querySelectorAll("img"));

      await Promise.all(
        images.map((img) => {
          if (img.complete) return Promise.resolve();
          return new Promise((resolve) => {
            img.onload = resolve;
            img.onerror = resolve;
          });
        })
      );

      const options = {
        margin: [9, 9, 9, 9],
        filename,
        image: { type: "png" },
        html2canvas: {
          scale: 3,
          useCORS: true,
          allowTaint: false,
          backgroundColor: "#0b0d12",
          logging: false,
          scrollX: 0,
          scrollY: 0,
          windowWidth: report.scrollWidth,
          windowHeight: report.scrollHeight,
          imageTimeout: 15000,
          removeContainer: true,
        },
        jsPDF: {
          unit: "mm",
          format: "a4",
          orientation: "portrait",
          compress: true,
        },
        pagebreak: {
          mode: ["css", "legacy"],
          avoid: [
            ".career-score-card",
            ".career-category",
            ".career-skill-card",
            ".career-evidence-card",
            ".career-winner-card",
            ".career-executive-header",
            ".career-ai-section-heading",
            ".career-ats-breakdown-card",
            ".career-ats-section-card",
            ".career-ats-evidence-item",
            ".career-ats-suggestion-card",
            ".career-ats-improvement-card",
          ],
        },
      };

      await html2pdf()
        .set(options)
        .from(report)
        .toPdf()
        .get("pdf")
        .then((pdf) => {
          const totalPages = pdf.internal.getNumberOfPages();

          for (let page = 1; page <= totalPages; page++) {
            pdf.setPage(page);
            pdf.setFontSize(8);
            pdf.setTextColor(150, 160, 175);
            pdf.text(
              `AI CAREER MATCH ANALYZER  |  Page ${page} of ${totalPages}`,
              pdf.internal.pageSize.getWidth() / 2,
              pdf.internal.pageSize.getHeight() - 5,
              { align: "center" }
            );
          }
        })
        .save();
    } catch (err) {
      console.error("PDF export error:", err);
      setError("Unable to generate PDF. Please try again.");
    } finally {
      setDownloadingPDF(false);
    }
  };

  /* -------------------------------------------------------
     MAIN ANALYSIS API
  ------------------------------------------------------- */

  const handleAnalyze = async () => {
    let endpoint = "";
    const formData = new FormData();

    if (mode === "ankit" || mode === "job") {
      if (!resume || !jobDescription) {
        setError("Please upload your resume and job description.");
        return;
      }

      endpoint = mode === "ankit" ? "/analyze" : "/analyze/resume-job";
      formData.append(mode === "ankit" ? "visitor_resume" : "resume", resume);
      formData.append("job_description", jobDescription);
    }

    if (mode === "compare") {
      if (!resumeA || !resumeB) {
        setError("Please upload both Candidate A and Candidate B resumes.");
        return;
      }

      endpoint = "/analyze/resume-comparison";
      formData.append("resume_a", resumeA);
      formData.append("resume_b", resumeB);
    }

    if (mode === "ats") {
      if (!resume) {
        setError("Please upload your resume.");
        return;
      }

      if (!atsJobDescription.trim()) {
        setError("Please paste the job description.");
        return;
      }

      if (atsJobDescription.trim().length < 80) {
        setError(
          "Please provide a complete job description (at least 80 characters)."
        );
        return;
      }

      endpoint = "/optimize-resume";
      formData.append("resume", resume);
      formData.append("job_description", atsJobDescription.trim());
    }

    setLoading(true);
    clearResults();

    try {
      const response = await fetch(`${API_URL}${endpoint}`, {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Analysis failed.");
      }

      if (!data.results) {
        throw new Error("The backend returned an unexpected response.");
      }

      if (mode === "ankit" && (!data.results.visitor || !data.results.ankit)) {
        throw new Error("Candidate comparison data is incomplete.");
      }

      if (
        mode === "compare" &&
        (!data.results.candidate_a || !data.results.candidate_b)
      ) {
        throw new Error("Resume comparison data is incomplete.");
      }

      if (mode === "ats" && data.results.score === undefined) {
        throw new Error("The ATS optimizer returned an unexpected result.");
      }

      setResults(data.results);
      setAiAnalysis(data.ai_analysis || "");
      saveToHistory(mode, data.results, data.ai_analysis || "");
    } catch (err) {
      setError(
        err.message || "Could not connect to the backend. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  /* -------------------------------------------------------
     CANDIDATE DATA
  ------------------------------------------------------- */

  const getCandidates = () => {
    if (!results) return [];

    if (mode === "ats") {
      return [
        {
          key: "ats_candidate",
          name: "Candidate",
          data: {
            ...results,
            overall_score: results.score,
            matched_skills: results.matched_keywords || [],
            missing_skills: results.missing_keywords || [],
          },
          color: "#238bff",
        },
      ];
    }

    if (mode === "ankit") {
      return [
        {
          key: "visitor",
          name: "Visitor Candidate",
          data: results.visitor,
          color: "#238bff",
        },
        {
          key: "ankit",
          name: "Ankit Singh",
          data: results.ankit,
          color: "#9a82ff",
        },
      ];
    }

    if (mode === "compare") {
      return [
        {
          key: "candidate_a",
          name: "Candidate A",
          data: results.candidate_a,
          color: "#238bff",
        },
        {
          key: "candidate_b",
          name: "Candidate B",
          data: results.candidate_b,
          color: "#9a82ff",
        },
      ];
    }

    return [
      {
        key: "single",
        name: "Candidate",
        data: results,
        color: "#238bff",
      },
    ];
  };

  const candidates = getCandidates();
  const categoryScores = candidates[0]?.data?.category_scores || {};

  const comparisonWinner =
    results?.comparison?.stronger_profile ||
    results?.comparison?.higher_match ||
    "Undetermined";

  const isProfileComparison = mode === "compare";
  const isATS = mode === "ats";

  const winnerName =
    comparisonWinner === "Candidate A"
      ? "Candidate A"
      : comparisonWinner === "Candidate B"
        ? "Candidate B"
        : comparisonWinner === "Tie"
          ? "It's a Tie"
          : comparisonWinner;

  const atsBreakdown = results?.score_breakdown || {};
  const atsSections = results?.resume_sections || {};
  const atsCategories = results?.keyword_categories || {};

  return (
    <div className="career-analyzer">
      <div className="career-container">
        {/* PAGE HEADING */}
        <Reveal>
          <div className="career-heading">
            <span className="career-tag">
              <Sparkles size={13} /> AI POWERED TOOL
            </span>
            <h2>AI Career Match Analyzer</h2>
            <p>
              Analyze resumes, discover skill gaps, optimize ATS compatibility,
              and make data-driven career comparisons.
            </p>
          </div>
        </Reveal>

        {/* ANALYSIS MODES */}
        <Reveal>
          <div className="career-mode-section">
            <div className="career-mode-heading">
              <span className="career-report-number">SELECT ANALYSIS MODE</span>
              <h3>What would you like to analyze?</h3>
            </div>

            <div className="career-mode-grid">
              {MODES.map((item) => {
                const Icon = item.icon;
                const active = mode === item.id;

                return (
                  <button
                    type="button"
                    key={item.id}
                    className={`career-mode-card ${active ? "active" : ""}`}
                    onClick={() => changeMode(item.id)}
                    aria-pressed={active}
                  >
                    <span className="career-mode-number">{item.number}</span>
                    <span className="career-mode-icon">
                      <Icon size={22} />
                    </span>
                    <strong>{item.title}</strong>
                    <span className="career-mode-description">
                      {item.description}
                    </span>
                    <span className="career-mode-indicator">
                      {active ? "Selected" : "Select mode"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </Reveal>

        {/* ANALYSIS HISTORY */}
        <Reveal>
          <div className="career-history-section">
            <div className="career-history-heading">
              <div>
                <span className="career-report-number">YOUR PREVIOUS WORK</span>
                <h3>
                  <History size={22} /> Analysis History
                </h3>
                <p>Revisit your previous resume analyses and comparisons.</p>
              </div>

              {history.length > 0 && (
                <button
                  type="button"
                  className="career-history-clear"
                  onClick={clearAllHistory}
                >
                  <Trash2 size={15} /> Clear All
                </button>
              )}
            </div>

            {history.length === 0 ? (
              <div className="career-history-empty">
                <History size={30} />
                <h4>No analysis history yet</h4>
                <p>Your completed analyses will automatically appear here.</p>
              </div>
            ) : (
              <div className="career-history-list">
                {history.map((entry) => {
                  const score =
                    entry.mode === "ats"
                      ? entry.results?.score
                      : entry.mode === "compare"
                        ? entry.results?.candidate_a?.overall_score
                        : entry.mode === "ankit"
                          ? entry.results?.visitor?.overall_score
                          : entry.results?.overall_score;

                  return (
                    <div className="career-history-card" key={entry.id}>
                      <div className="career-history-card-icon">
                        <FileText size={21} />
                      </div>

                      <div className="career-history-card-info">
                        <h4>{getModeTitle(entry.mode)}</h4>
                        <span>
                          {new Date(entry.createdAt).toLocaleString()}
                        </span>
                        <strong>
                          {score !== undefined && score !== null
                            ? `Score: ${Number(score).toFixed(1)}%`
                            : "Analysis saved"}
                        </strong>
                      </div>

                      <div className="career-history-actions">
                        <button
                          type="button"
                          title="Open report"
                          aria-label="Open report"
                          onClick={() => openHistoryReport(entry)}
                        >
                          <Eye size={17} />
                        </button>
                        <button
                          type="button"
                          title="Delete report"
                          aria-label="Delete report"
                          onClick={() => deleteHistoryReport(entry.id)}
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </Reveal>

        {/* UPLOAD INTRO */}
        <Reveal>
          <div className="career-upload-intro">
            <span className="career-report-number">
              {isATS ? "ATS OPTIMIZATION" : "DOCUMENT UPLOAD"}
            </span>
            <h3>
              {mode === "compare"
                ? "Upload both candidate resumes"
                : isATS
                  ? "Optimize your resume for a job"
                  : mode === "job"
                    ? "Upload resume and job description"
                    : "Compare your resume with Ankit"}
            </h3>
            <p>
              {isATS
                ? "Upload your resume and paste the target job description below."
                : "Supported formats: PDF and DOCX. Maximum 5 MB per file."}
            </p>
          </div>
        </Reveal>

        {/* UPLOAD CARDS */}
        <div className="career-upload-grid">
          {mode === "compare" ? (
            <>
              <Reveal>
                <UploadCard
                  title="Candidate A"
                  description="Upload the first candidate's resume."
                  icon={FileText}
                  file={resumeA}
                  onChange={(file) => {
                    setResumeA(file);
                    clearResults();
                  }}
                  buttonText="Choose Resume A"
                />
              </Reveal>

              <Reveal delay={0.15}>
                <UploadCard
                  title="Candidate B"
                  description="Upload the second candidate's resume."
                  icon={FileText}
                  file={resumeB}
                  onChange={(file) => {
                    setResumeB(file);
                    clearResults();
                  }}
                  buttonText="Choose Resume B"
                />
              </Reveal>
            </>
          ) : (
            <Reveal>
              <UploadCard
                title="Candidate Resume"
                description="Upload a candidate's resume in PDF or DOCX format."
                icon={FileText}
                file={resume}
                onChange={(file) => {
                  setResume(file);
                  clearResults();
                }}
                buttonText="Choose Resume"
              />
            </Reveal>
          )}

          {mode !== "compare" && mode !== "ats" && (
            <Reveal delay={0.15}>
              <UploadCard
                title="Job Description"
                description="Upload the job description in PDF or DOCX format."
                icon={BriefcaseBusiness}
                file={jobDescription}
                onChange={(file) => {
                  setJobDescription(file);
                  clearResults();
                }}
                buttonText="Choose Job Description"
              />
            </Reveal>
          )}
        </div>

        {/* ATS JOB DESCRIPTION TEXT AREA */}
        {isATS && (
          <Reveal>
            <div className="career-ats-jd-card">
              <div className="career-ats-jd-heading">
                <div className="career-upload-icon">
                  <BriefcaseBusiness size={21} />
                </div>
                <div>
                  <h3>Target Job Description</h3>
                  <p>Paste the complete job description you want to target.</p>
                </div>
              </div>

              <textarea
                className="career-ats-jd-input"
                value={atsJobDescription}
                onChange={(event) => {
                  setAtsJobDescription(event.target.value);
                  clearResults();
                }}
                placeholder="Paste the job title, responsibilities, required skills, qualifications and experience here..."
                rows={10}
                maxLength={20000}
              />

              <div className="career-ats-jd-footer">
                <span>Minimum 80 characters · Maximum 20,000 characters</span>
                <strong>
                  {atsJobDescription.length.toLocaleString()} / 20,000
                </strong>
              </div>
            </div>
          </Reveal>
        )}

        {/* ANALYZE BUTTON */}
        <div className="career-action-area">
          <button
            className="career-analyze-button"
            onClick={handleAnalyze}
            disabled={loading}
            type="button"
          >
            {loading ? (
              <>
                <span className="career-spinner"></span>
                Analyzing documents...
              </>
            ) : (
              <>
                {mode === "compare"
                  ? "Compare Candidates"
                  : isATS
                    ? "Optimize My Resume"
                    : mode === "job"
                      ? "Analyze Resume"
                      : "Compare Career Match"}
                <TrendingUp size={17} />
              </>
            )}
          </button>

          <p className="career-upload-note">
            AI-powered analysis · PDF and DOCX supported
          </p>
        </div>

        {/* ERROR MESSAGE */}
        {error && (
          <motion.div
            className="career-error"
            role="alert"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
          >
            {error}
          </motion.div>
        )}

        {/* RESULTS DASHBOARD */}
        {results && (
          <motion.div
            ref={reportRef}
            className="career-results"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
          >
            {/* PDF TOOLBAR */}
            <div className="career-pdf-toolbar" data-html2canvas-ignore="true">
              <button
                type="button"
                className="career-pdf-button"
                onClick={handleDownloadPDF}
                disabled={downloadingPDF}
              >
                {downloadingPDF ? (
                  <>
                    <span className="career-spinner"></span>
                    Generating PDF...
                  </>
                ) : (
                  <>
                    <Download size={17} />
                    Download Full Report (PDF)
                  </>
                )}
              </button>
            </div>

            {/* REPORT HEADING */}
            <Reveal>
              <div className="career-results-heading">
                <span className="career-tag">
                  <Sparkles size={13} /> ANALYSIS COMPLETE
                </span>
                <h2>
                  {isATS
                    ? "ATS Resume Optimization Report"
                    : "Career Analytics Dashboard"}
                </h2>
                <p>
                  {isATS
                    ? "A keyword and structure-based estimate of your resume's alignment with the target job description."
                    : mode === "compare"
                      ? "A side-by-side evaluation of both candidate profiles."
                      : mode === "job"
                        ? "A detailed evaluation of the resume against the job requirements."
                        : "A comparison of the visitor and Ankit's alignment with the job description."}
                </p>
              </div>
            </Reveal>

            {/* ATS SCORE OVERVIEW */}
            {isATS && (
              <Reveal>
                <div className="career-ats-overview">
                  <div className="career-ats-overview-heading">
                    <span className="career-report-number">
                      ATS COMPATIBILITY / 01
                    </span>
                    <h3>Your ATS Alignment Estimate</h3>
                    <p>
                      Based on recognized job-description keywords and the
                      presence of core resume sections.
                    </p>
                  </div>

                  <div className="career-ats-score-layout">
                    <div className="career-ats-score-ring">
                      <ScoreRing
                        score={results.score}
                        label="ATS ESTIMATE"
                        color="#238bff"
                      />
                      <span className="career-ats-score-type">
                        {results.score_type || "ATS Alignment Estimate"}
                      </span>
                    </div>

                    <div className="career-ats-stat-grid">
                      <div className="career-ats-stat">
                        <strong>{results.matched_keyword_count ?? 0}</strong>
                        <span>Matched Keywords</span>
                      </div>
                      <div className="career-ats-stat">
                        <strong>{results.missing_keyword_count ?? 0}</strong>
                        <span>Missing Keywords</span>
                      </div>
                      <div className="career-ats-stat">
                        <strong>{results.keyword_match_percentage ?? 0}%</strong>
                        <span>Keyword Match</span>
                      </div>
                      <div className="career-ats-stat">
                        <strong>{results.structure_percentage ?? 0}%</strong>
                        <span>Resume Structure</span>
                      </div>
                    </div>
                  </div>

                  <p className="career-ats-score-explanation">
                    {results.score_explanation}
                  </p>
                </div>
              </Reveal>
            )}

            {/* ATS SCORE BREAKDOWN */}
            {isATS && (
              <Reveal>
                <div className="career-ats-breakdown-section">
                  <div className="career-subheading">
                    <span className="career-report-number">SCORING / 02</span>
                    <h3>Score Breakdown</h3>
                    <p>How the rule-based ATS estimate was calculated.</p>
                  </div>

                  <div className="career-ats-breakdown-grid">
                    <div className="career-ats-breakdown-card">
                      <span>Keyword Alignment</span>
                      <strong>
                        {atsBreakdown.keyword_points ?? 0} /{" "}
                        {atsBreakdown.keyword_weight ?? 80}
                      </strong>
                      <div className="career-progress-track">
                        <div
                          className="career-progress-fill"
                          style={{
                            width: `${atsBreakdown.keyword_percentage ?? 0}%`,
                            background: "#238bff",
                          }}
                        />
                      </div>
                      <small>
                        {atsBreakdown.keyword_percentage ?? 0}% keyword match ·
                        weighted at {atsBreakdown.keyword_weight ?? 80}%
                      </small>
                    </div>

                    <div className="career-ats-breakdown-card">
                      <span>Resume Structure</span>
                      <strong>
                        {atsBreakdown.structure_points ?? 0} /{" "}
                        {atsBreakdown.structure_weight ?? 20}
                      </strong>
                      <div className="career-progress-track">
                        <div
                          className="career-progress-fill"
                          style={{
                            width: `${atsBreakdown.structure_percentage ?? 0}%`,
                            background: "#9a82ff",
                          }}
                        />
                      </div>
                      <small>
                        {atsBreakdown.structure_percentage ?? 0}% structure ·
                        weighted at {atsBreakdown.structure_weight ?? 20}%
                      </small>
                    </div>
                  </div>
                </div>
              </Reveal>
            )}

            {/* ATS KEYWORD ANALYSIS */}
            {isATS && (
              <Reveal>
                <div className="career-ats-keyword-section">
                  <div className="career-subheading">
                    <span className="career-report-number">
                      KEYWORD INTELLIGENCE / 03
                    </span>
                    <h3>Keyword Analysis</h3>
                    <p>
                      Keywords detected in the extracted resume text compared
                      with the target job description.
                    </p>
                  </div>

                  <div className="career-ats-keyword-grid">
                    <div className="career-skill-card">
                      <h4>
                        <CheckCircle2 size={17} /> Matched Keywords
                      </h4>
                      <SkillTags
                        skills={results.matched_keywords || []}
                        type="matched"
                      />
                    </div>

                    <div className="career-skill-card">
                      <h4 className="career-gap-heading">
                        <AlertCircle size={17} /> Keywords Not Found
                      </h4>
                      <SkillTags
                        skills={results.missing_keywords || []}
                        type="missing"
                      />
                    </div>
                  </div>
                </div>
              </Reveal>
            )}

            {/* ATS CATEGORY BREAKDOWN */}
            {isATS && (
              <Reveal>
                <div className="career-ats-category-section">
                  <div className="career-subheading">
                    <span className="career-report-number">
                      CATEGORY ANALYSIS / 04
                    </span>
                    <h3>Keyword Categories</h3>
                    <p>
                      Explore matched and missing keywords by technical
                      category.
                    </p>
                  </div>

                  <div className="career-ats-category-grid">
                    {Object.entries(atsCategories).map(
                      ([category, values]) => {
                        const jobCount = values.job_keywords?.length || 0;
                        if (!jobCount) return null;

                        const matchedCount =
                          values.matched_keywords?.length || 0;
                        const percentage = (matchedCount / jobCount) * 100;

                        return (
                          <div
                            className="career-ats-category-card"
                            key={category}
                          >
                            <div className="career-ats-category-heading">
                              <h4>{formatCategory(category)}</h4>
                              <strong>
                                {matchedCount}/{jobCount}
                              </strong>
                            </div>

                            <div className="career-progress-track">
                              <div
                                className="career-progress-fill"
                                style={{
                                  width: `${percentage}%`,
                                  background: "#238bff",
                                }}
                              />
                            </div>

                            <div className="career-ats-category-keywords">
                              {values.matched_keywords?.length > 0 && (
                                <div>
                                  <span>Matched</span>
                                  <p>
                                    {values.matched_keywords.join(", ")}
                                  </p>
                                </div>
                              )}
                              {values.missing_keywords?.length > 0 && (
                                <div>
                                  <span>Not found</span>
                                  <p>
                                    {values.missing_keywords.join(", ")}
                                  </p>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      }
                    )}
                  </div>
                </div>
              </Reveal>
            )}

            {/* ATS RESUME STRUCTURE */}
            {isATS && (
              <Reveal>
                <div className="career-ats-structure-section">
                  <div className="career-subheading">
                    <span className="career-report-number">
                      RESUME STRUCTURE / 05
                    </span>
                    <h3>Resume Section Check</h3>
                    <p>
                      Five core sections are evaluated. Experience is optional
                      for students and freshers.
                    </p>
                  </div>

                  <div className="career-ats-section-grid">
                    {Object.entries(atsSections).map(([section, present]) => {
                      const optional = section === "Experience";

                      return (
                        <div
                          className="career-ats-section-card"
                          key={section}
                        >
                          <div className="career-ats-section-icon">
                            {present ? (
                              <CheckCircle2 size={19} />
                            ) : (
                              <AlertCircle size={19} />
                            )}
                          </div>
                          <div>
                            <strong>{section}</strong>
                            <span>
                              {present
                                ? "Detected in resume"
                                : optional
                                  ? "Optional for students/freshers"
                                  : "Not detected"}
                            </span>
                          </div>
                          <span
                            className={`career-ats-section-status ${
                              present
                                ? "present"
                                : optional
                                  ? "optional"
                                  : "missing"
                            }`}
                          >
                            {present
                              ? "Present"
                              : optional
                                ? "Optional"
                                : "Missing"}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <p className="career-ats-core-note">
                    Core sections detected:{" "}
                    {results.present_section_count ?? 0} /{" "}
                    {results.total_section_count ?? 5}
                  </p>
                </div>
              </Reveal>
            )}

            {/* KEYWORD EVIDENCE */}
            {isATS && <AtsKeywordEvidence results={results} />}

            {/* MISSING KEYWORD SUGGESTIONS */}
            {isATS && <AtsMissingKeywordSuggestions results={results} />}

            {/* IMPROVEMENT GUIDE */}
            {isATS && <AtsImprovementGuide results={results} />}

            {/* AI RESUME STATEMENT OPTIMIZER TRIGGER */}
            {isATS && (
              <Reveal>
                <div className="career-detailed-trigger">
                  <div className="career-detailed-trigger-icon">
                    <WandSparkles size={23} />
                  </div>

                  <div className="career-detailed-trigger-info">
                    <span className="career-report-number">
                      GROQ AI / RESUME ENHANCEMENT
                    </span>

                    <h3>AI Resume Statement Optimizer</h3>

                    <p>
                      {resume
                        ? "Improve your resume statements with AI-generated professional wording and personalized recommendations."
                        : "Upload your resume again to generate statement improvements for this saved analysis."}
                    </p>
                  </div>

                  <button
                    type="button"
                    className="career-detailed-open-button"
                    onClick={() => setShowStatementOptimizer(true)}
                  >
                    Open Optimizer <WandSparkles size={16} />
                  </button>
                </div>
              </Reveal>
            )}

            {/* NON-ATS WINNER VERDICT */}
            {isProfileComparison && (
              <Reveal>
                <div className="career-winner-card">
                  <div className="career-winner-icon">
                    <Trophy size={25} />
                  </div>
                  <div>
                    <span className="career-report-number">
                      AUTOMATIC COMPARISON VERDICT
                    </span>
                    <h3>
                      {winnerName === "It's a Tie"
                        ? "Both profiles have equal scores"
                        : `${winnerName} has the stronger resume profile`}
                    </h3>
                    <p>
                      Python scoring engine verdict based on the documented
                      resume profile strength.
                    </p>
                  </div>
                </div>
              </Reveal>
            )}

            {/* NON-ATS SCORE OVERVIEW */}
            {!isATS && (
              <>
                <Reveal>
                  <div className="career-subheading">
                    <span className="career-report-number">OVERVIEW / 01</span>
                    <h3>
                      {mode === "job"
                        ? "Overall Job Match Score"
                        : mode === "compare"
                          ? "Resume Profile Strength"
                          : "Overall Match Performance"}
                    </h3>
                    <p>
                      {mode === "compare"
                        ? "Scores represent documented resume profile strength."
                        : "Scores represent resume-to-job alignment."}
                    </p>
                  </div>
                </Reveal>

                <div className="career-score-grid">
                  {candidates.map((candidate, index) => (
                    <Reveal key={candidate.key} delay={index * 0.12}>
                      <ScoreCard
                        title={candidate.name.toUpperCase()}
                        score={candidate.data.overall_score}
                        description={
                          mode === "compare"
                            ? "Documented profile strength index."
                            : mode === "job"
                              ? "Candidate resume alignment with the job description."
                              : "Candidate profile alignment with the job description."
                        }
                        color={candidate.color}
                        label={mode === "compare" ? "STRENGTH" : "MATCH"}
                      />
                    </Reveal>
                  ))}
                </div>
              </>
            )}

            {/* CATEGORY PERFORMANCE */}
            {!isATS && Object.keys(categoryScores).length > 0 && (
              <Reveal>
                <div className="career-category-section">
                  <div className="career-subheading">
                    <span className="career-report-number">ANALYTICS / 02</span>
                    <h3>Category Performance</h3>
                    <p>Compare the scores across the evaluation categories.</p>
                  </div>

                  <div className="career-category-grid">
                    {Object.entries(categoryScores).map(([key], index) => (
                      <motion.div
                        className="career-category"
                        key={key}
                        initial={{ opacity: 0, y: 25 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: index * 0.08 }}
                      >
                        <h4>{formatCategory(key)}</h4>

                        {candidates.map((candidate) => {
                          const score =
                            candidate.data.category_scores?.[key] ?? 0;
                          const width = Math.min(
                            100,
                            Math.max(0, Number(score) || 0)
                          );

                          return (
                            <div
                              className="career-category-candidate"
                              key={candidate.key}
                            >
                              <div className="career-category-score">
                                <span>{candidate.name}</span>
                                <strong>{formatScore(score)}</strong>
                              </div>
                              <div className="career-progress-track">
                                <motion.div
                                  className="career-progress-fill"
                                  style={{ background: candidate.color }}
                                  initial={{ width: 0 }}
                                  whileInView={{ width: `${width}%` }}
                                  viewport={{ once: true }}
                                  transition={{ duration: 1.1 }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </motion.div>
                    ))}
                  </div>
                </div>
              </Reveal>
            )}

            {/* SKILL ANALYSIS FOR OTHER MODES */}
            {!isATS && (
              <div className="career-skills-section">
                <Reveal>
                  <div className="career-subheading">
                    <span className="career-report-number">
                      SKILL INTELLIGENCE / 03
                    </span>
                    <h3>Skill Analysis</h3>
                    <p>
                      Explore the skills identified in the submitted resumes.
                    </p>
                  </div>
                </Reveal>

                <div className="career-skills-grid">
                  {candidates.map((candidate, index) => (
                    <Reveal key={candidate.key} delay={index * 0.1}>
                      <div className="career-skill-card">
                        <h4>
                          <CheckCircle2 size={17} />
                          {candidate.name} — Identified Skills
                        </h4>
                        <SkillTags
                          skills={candidate.data.matched_skills}
                          type="matched"
                        />

                        {candidate.data.missing_skills && (
                          <>
                            <h4 className="career-gap-heading">
                              <AlertCircle size={17} /> Skills to Improve
                            </h4>
                            <SkillTags
                              skills={candidate.data.missing_skills}
                              type="missing"
                            />
                          </>
                        )}
                      </div>
                    </Reveal>
                  ))}
                </div>
              </div>
            )}

            {/* SKILL EVIDENCE */}
            {isProfileComparison && (
              <Reveal>
                <div className="career-evidence-section">
                  <span className="career-report-number">EVIDENCE / 04</span>
                  <h3>Skill Evidence Breakdown</h3>
                  <p>
                    The scoring engine identifies how skills are documented
                    in each resume.
                  </p>

                  <div className="career-evidence-grid">
                    {candidates.map((candidate) => (
                      <div className="career-evidence-card" key={candidate.key}>
                        <h4>{candidate.name}</h4>
                        {Object.entries(candidate.data.skill_evidence || {})
                          .length === 0 ? (
                          <p>No skill evidence was identified.</p>
                        ) : (
                          Object.entries(
                            candidate.data.skill_evidence || {}
                          ).map(([skill, level]) => (
                            <div className="career-evidence-row" key={skill}>
                              <span>{skill}</span>
                              <strong>
                                {String(level).replaceAll("_", " ")}
                              </strong>
                            </div>
                          ))
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </Reveal>
            )}

            {/* DISCLAIMER */}
            <p className="career-score-note">
              {isATS
                ? results.disclaimer ||
                  "This is a rule-based ATS alignment estimate, not a score from a commercial ATS platform or a prediction of hiring outcomes."
                : "Note: Scores represent documented resume-to-job alignment or profile strength, depending on the selected mode. They do not represent hiring probability."}
            </p>

            {/* AI REPORT TRIGGER */}
            {aiAnalysis && (
              <Reveal>
                <div className="career-detailed-trigger">
                  <div className="career-detailed-trigger-icon">
                    <Sparkles size={23} />
                  </div>
                  <div className="career-detailed-trigger-info">
                    <span className="career-report-number">GROQ AI INSIGHTS</span>
                    <h3>Detailed Analysis</h3>
                    <p>
                      Explore strengths, weaknesses, keyword gaps and
                      recommendations from your AI report.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="career-detailed-open-button"
                    onClick={() => setShowDetailedAnalysis(true)}
                  >
                    View Analysis <Eye size={16} />
                  </button>
                </div>
              </Reveal>
            )}

            {/* RESET */}
            <div className="career-reset-area" data-html2canvas-ignore="true">
              <button
                type="button"
                className="career-reset-button"
                onClick={() => {
                  setResume(null);
                  setJobDescription(null);
                  setAtsJobDescription("");
                  setResumeA(null);
                  setResumeB(null);
                  clearResults();
                }}
              >
                <RefreshCw size={16} /> Start New Analysis
              </button>
            </div>
          </motion.div>
        )}
      </div>

      {/* DETAILED ANALYSIS POPUP */}
      <AnimatePresence>
        {showDetailedAnalysis && aiAnalysis && (
          <motion.div
            className="career-modal-overlay"
            onClick={() => setShowDetailedAnalysis(false)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="career-analysis-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="career-modal-title"
              initial={{ opacity: 0, scale: 0.94, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 20 }}
              transition={{ duration: 0.25 }}
              onClick={(event) => event.stopPropagation()}
            >
              <div className="career-modal-header">
                <div>
                  <span className="career-tag">
                    <Sparkles size={13} /> GROQ AI REPORT
                  </span>
                  <h2 id="career-modal-title">Detailed Analysis</h2>
                  <p>AI-powered evaluation and career recommendations.</p>
                </div>

                <button
                  type="button"
                  className="career-modal-close"
                  onClick={() => setShowDetailedAnalysis(false)}
                  aria-label="Close detailed analysis"
                >
                  ×
                </button>
              </div>

              <div className="career-modal-body">
                <ReactMarkdown components={markdownComponents}>
                  {aiAnalysis}
                </ReactMarkdown>
              </div>

              <div className="career-modal-footer">
                <span>AI CAREER MATCH ANALYZER · POWERED BY GROQ</span>
                <button
                  type="button"
                  onClick={() => setShowDetailedAnalysis(false)}
                >
                  Close Report
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* AI RESUME STATEMENT OPTIMIZER POPUP */}
      <AnimatePresence>
        {showStatementOptimizer && isATS && results && (
          <motion.div
            className="career-modal-overlay"
            onClick={() => setShowStatementOptimizer(false)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="career-analysis-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="career-optimizer-modal-title"
              initial={{ opacity: 0, scale: 0.94, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 20 }}
              transition={{ duration: 0.25 }}
              onClick={(event) => event.stopPropagation()}
            >
              <div className="career-modal-header">
                <div>
                  <span className="career-tag">
                    <WandSparkles size={13} /> GROQ AI / RESUME ENHANCEMENT
                  </span>
                  <h2 id="career-optimizer-modal-title">
                    AI Resume Statement Optimizer
                  </h2>
                  <p>
                    Improve your resume statements while keeping your
                    experience truthful and accurate.
                  </p>
                </div>

                <button
                  type="button"
                  className="career-modal-close"
                  onClick={() => setShowStatementOptimizer(false)}
                  aria-label="Close resume statement optimizer"
                >
                  ×
                </button>
              </div>

              <div className="career-modal-body">
                <ResumeStatementOptimizer
                  optimizations={bulletOptimizations?.optimizations}
                  checklist={bulletOptimizations?.checklist}
                  integrityNote={bulletOptimizations?.integrity_note}
                  loading={bulletLoading}
                  error={bulletError}
                  onOptimize={handleBulletOptimization}
                  onCopy={handleCopyOptimizedStatement}
                  copiedIndex={copiedBulletIndex}
                  canOptimize={Boolean(
                    resume && atsJobDescription.trim().length >= 80
                  )}
                />
              </div>

              <div className="career-modal-footer">
                <span>AI CAREER MATCH ANALYZER · POWERED BY GROQ</span>
                <button
                  type="button"
                  onClick={() => setShowStatementOptimizer(false)}
                >
                  Close Optimizer
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default CareerAnalyzer;
