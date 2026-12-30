
import { useState } from "react";
import {
  ArrowUpRight,
  Mail,
  MapPin,
  GraduationCap,
  Code2,
  Cpu,
  Menu,
  X,
  Sparkles,
  ExternalLink,
} from "lucide-react";

import { motion } from "framer-motion";

import "./App.css";
import CareerAnalyzer from "./CareerAnalyzer";
import PersonalAssistant from "./PersonalAssistant";

// Reusable scroll reveal animation
function Reveal({
  children,
  direction = "up",
  delay = 0,
  className = "",
}) {
  const directions = {
    up: { x: 0, y: 45 },
    down: { x: 0, y: -45 },
    left: { x: 45, y: 0 },
    right: { x: -45, y: 0 },
  };

  return (
    <motion.div
      className={className}
      initial={{
        opacity: 0,
        ...directions[direction],
      }}
      whileInView={{
        opacity: 1,
        x: 0,
        y: 0,
      }}
      viewport={{
        once: true,
        amount: 0.15,
      }}
      transition={{
        duration: 0.8,
        delay,
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      {children}
    </motion.div>
  );
}

const skills = [
  { name: "C++", level: "Basic knowledge", category: "Programming" },
  { name: "Python", level: "Learning & building", category: "Programming" },
  { name: "JavaScript", level: "Learning", category: "Programming" },
  { name: "DSA Fundamentals", level: "Basic knowledge", category: "Core CS" },
  { name: "Computer Networks", level: "Basic knowledge", category: "Core CS" },
  { name: "SQL", level: "Basic knowledge", category: "Database" },
  { name: "DBMS", level: "Basic knowledge", category: "Database" },
  { name: "HTML & CSS", level: "Learning", category: "Frontend" },
  { name: "React.js", level: "Learning", category: "Frontend" },
  { name: "Groq API", level: "Practiced", category: "AI Development" },
  { name: "Pydantic", level: "Practiced", category: "AI Development" },
  { name: "Git & GitHub", level: "Practiced", category: "Tools" },
  { name: "VS Code", level: "Familiar", category: "Tools" },
];

const projects = [
  {
    number: "01",
    title: "AI Resume Matcher",
    description:
      "An AI-powered application designed to analyze resumes and compare candidate skills with job descriptions.",
    technologies: ["Python", "Groq API", "Pydantic", "PDF Parsing"],
    status: "In Progress",
    icon: Sparkles,
  },
  {
    number: "02",
    title: "AI Tool-Calling Agent",
    description:
      "A learning project exploring how AI models can use external tools to perform tasks and generate useful responses.",
    technologies: ["Python", "Groq API", "Tool Calling"],
    status: "Learning Project",
    icon: Code2,
  },
  {
    number: "03",
    title: "Smart Greenhouse Monitoring",
    description:
      "An IoT-based monitoring system that automatically controls a water pump, exhaust fan and lights based on sensor readings.",
    technologies: ["ESP32", "Arduino", "Sensors", "IoT"],
    status: "Academic Project",
    icon: Cpu,
  },
];

const navLinks = [
  { label: "About", href: "#about" },
  { label: "Skills", href: "#skills" },
  { label: "Projects", href: "#projects" },
  { label: "Career Analyzer", href: "#career-analyzer" },
  { label: "Contact", href: "#contact" },
];

function App() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="portfolio">
      <header className="navbar">
        <a href="#home" className="logo">
          AS<span>.</span>
        </a>

        <nav className={menuOpen ? "nav-links open" : "nav-links"}>
          {navLinks.map((link) => (
            <a
              key={link.label}
              href={link.href}
              onClick={() => setMenuOpen(false)}
            >
              {link.label}
            </a>
          ))}
        </nav>

        <a href="#contact" className="nav-button">
          Let's talk <ArrowUpRight size={16} />
        </a>

        <button
          className="menu-toggle"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation"
        >
          {menuOpen ? <X /> : <Menu />}
        </button>
      </header>

      <main>
        {/* HERO */}
        <section className="hero section" id="home">
          <motion.div
            className="hero-content"
            initial={{ opacity: 0, y: 45 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease: "easeOut" }}
          >
            <div className="availability">
              <span className="status-dot"></span>
              OPEN TO INTERNSHIP OPPORTUNITIES
            </div>

            <p className="eyebrow">HELLO, I'M</p>

            <h1>
              Ankit Singh<span className="blue-dot">.</span>
            </h1>

            <h2>
              Aspiring Software
              <br />
              <span>Engineer.</span>
            </h2>

            <p className="hero-description">
              Engineering student exploring software development and AI.
              I enjoy building practical projects, learning new technologies
              and turning ideas into useful solutions.
            </p>

            <div className="hero-actions">
              <a href="#projects" className="primary-button">
                Explore my work <ArrowUpRight size={18} />
              </a>

              <a href="#contact" className="secondary-button">
                Get in touch
              </a>
            </div>

            <div className="hero-location">
              <MapPin size={15} />
              Bengaluru, India
            </div>
          </motion.div>

          <motion.div
            className="hero-visual"
            initial={{ opacity: 0, x: 65 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 1.1, delay: 0.2, ease: "easeOut" }}
          >
            <div className="visual-card">
              <div className="visual-top">
                <span>PROFILE / 2026</span>
                <span className="visual-indicator">● AVAILABLE</span>
              </div>

              <div className="visual-symbol">
                <span>AS</span>
                <div className="symbol-ring"></div>
              </div>

              <div className="visual-name">
                <h3>Ankit Singh</h3>
                <p>Software Engineering Enthusiast</p>
              </div>

              <div className="visual-divider"></div>

              <div className="visual-details">
                <div>
                  <span>FOCUS</span>
                  <strong>Software & AI</strong>
                </div>
                <div>
                  <span>EDUCATION</span>
                  <strong>EEE Engineering</strong>
                </div>
                <div>
                  <span>LOCATION</span>
                  <strong>Bengaluru, India</strong>
                </div>
              </div>

              <div className="visual-footer">
                <span>BUILDING. LEARNING. GROWING.</span>
                <Sparkles size={17} />
              </div>
            </div>
            <div className="visual-glow"></div>
          </motion.div>
        </section>

        {/* ABOUT */}
        <section className="about section" id="about">
          <Reveal>
            <div className="section-heading">
              <span className="section-label">01 / ABOUT ME</span>
              <h2>
                A little about <span>my journey.</span>
              </h2>
            </div>
          </Reveal>

          <div className="about-grid">
            <Reveal direction="left">
              <div className="about-text">
                <p>
                  I'm an Electrical and Electronics Engineering student at
                  Dayananda Sagar College of Engineering, Bengaluru, with a
                  growing interest in software engineering and artificial
                  intelligence.
                </p>
                <p>
                  I'm currently strengthening my programming fundamentals,
                  exploring modern development tools and building projects
                  that help me learn through practical experience.
                </p>
                <p>
                  My goal is to grow into a software engineer who can solve
                  real-world problems through technology.
                </p>
              </div>
            </Reveal>

            <Reveal direction="right" delay={0.15}>
              <div className="education-card">
                <div className="education-icon">
                  <GraduationCap size={23} />
                </div>
                <span className="card-label">EDUCATION</span>
                <h3>B.E. Electrical & Electronics Engineering</h3>
                <p>Dayananda Sagar College of Engineering</p>
                <div className="education-bottom">
                  <span>Bengaluru, India</span>
                  <span>2024 — Present</span>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* SKILLS */}
        <section className="skills section" id="skills">
          <Reveal>
            <div className="section-heading">
              <span className="section-label">02 / MY TOOLKIT</span>
              <h2>
                Skills I'm <span>developing.</span>
              </h2>
              <p>
                Technologies and concepts I'm learning and practising.
              </p>
            </div>
          </Reveal>

          <div className="skills-grid">
            {skills.map((skill, index) => (
              <motion.div
                className="skill-card"
                key={skill.name}
                initial={{ opacity: 0, y: 35 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{
                  duration: 0.65,
                  delay: (index % 4) * 0.1,
                  ease: "easeOut",
                }}
              >
                <div className="skill-top">
                  <Code2 size={19} />
                  <span>{skill.category}</span>
                </div>
                <h3>{skill.name}</h3>
                <p>{skill.level}</p>
              </motion.div>
            ))}
          </div>
        </section>

        {/* PROJECTS */}
        <section className="projects section" id="projects">
          <Reveal>
            <div className="section-heading">
              <span className="section-label">03 / SELECTED WORK</span>
              <h2>
                Things I've <span>built.</span>
              </h2>
              <p>
                A collection of academic work and personal learning projects.
              </p>
            </div>
          </Reveal>

          <div className="projects-grid">
            {projects.map((project, index) => {
              const ProjectIcon = project.icon;

              return (
                <motion.article
                  className="project-card"
                  key={project.number}
                  initial={{ opacity: 0, y: 55 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{
                    duration: 0.8,
                    delay: index * 0.15,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  <div className="project-top">
                    <span>{project.number} / PROJECT</span>
                    <ProjectIcon size={22} />
                  </div>

                  <h3>{project.title}</h3>
                  <p className="project-description">
                    {project.description}
                  </p>

                  <div className="tech-list">
                    {project.technologies.map((tech) => (
                      <span key={tech}>{tech}</span>
                    ))}
                  </div>

                  <div className="project-bottom">
                    <span className="project-status">
                      <span className="status-dot"></span>
                      {project.status}
                    </span>
                    <ArrowUpRight size={18} />
                  </div>
                </motion.article>
              );
            })}
          </div>
        </section>

        {/* CAREER ANALYZER */}
        <section className="career-analyzer-section section" id="career-analyzer">
          <Reveal>
            <div className="section-heading">
              <span className="section-label">04 / AI POWERED TOOL</span>
              <h2>
                AI Career <span>Match Analyzer.</span>
              </h2>
              <p>
                Explore resume matching and AI-powered candidate insights.
              </p>
            </div>
          </Reveal>

          <Reveal delay={0.15}>
            <CareerAnalyzer />
          </Reveal>
        </section>

        {/* LEARNING */}
        <section className="learning section">
          <Reveal direction="left">
            <div className="learning-content">
              <span className="section-label">05 / CURRENTLY EXPLORING</span>
              <h2>
                Always learning.
                <br />
                <span>Always building.</span>
              </h2>
              <p>
                Currently improving my Python skills, practising DSA,
                understanding core computer science concepts and exploring
                AI-powered applications.
              </p>
            </div>
          </Reveal>

          <Reveal direction="right" delay={0.2}>
            <div className="learning-tags">
              <span>Python</span>
              <span>Data Structures & Algorithms</span>
              <span>React</span>
              <span>AI Development</span>
              <span>Problem Solving</span>
            </div>
          </Reveal>
        </section>

        {/* CONTACT */}
        <section className="contact section" id="contact">
          <Reveal>
            <span className="section-label">06 / GET IN TOUCH</span>
            <h2>
              Have an opportunity?
              <br />
              <span>Let's connect.</span>
            </h2>
            <p>
              I'm interested in internship opportunities, learning
              experiences and connecting with people in technology.
            </p>

            <a
              href="mailto:ankitspersonal9451@gmail.com"
              className="primary-button"
            >
              <Mail size={18} />
              Say hello
              <ArrowUpRight size={18} />
            </a>

            <div className="social-links">
              <a
                href="https://github.com/ankitspersonal9451-collab"
                target="_blank"
                rel="noreferrer"
              >
                <Code2 size={18} /> GitHub <ExternalLink size={14} />
              </a>

              <a
                href="https://www.linkedin.com/in/ankit-singh-580a0b333/"
                target="_blank"
                rel="noreferrer"
              >
                <ExternalLink size={18} /> LinkedIn <ExternalLink size={14} />
              </a>
            </div>
          </Reveal>
        </section>
      </main>

      <footer className="footer">
        <a href="#home" className="logo">
          AS<span>.</span>
        </a>
        <p>Designed & built by Ankit Singh © 2026</p>
        <a href="#home" className="back-top">
          Back to top ↑
        </a>
      </footer>

      <PersonalAssistant />
    </div>
  );
}

export default App;
