# MarketPulse — Project Context

## Purpose and identity

MarketPulse is an educational B2B sales and marketing intelligence platform. It is inspired by Demandbase's public B2B account-based marketing and go-to-market concepts; it is the user's project, not a Demandbase product or a reproduction of Demandbase's commercial or internal systems.

The assessment describes a business that sells ERP software to jewellery businesses. The platform is intended to organize potential customer companies and contacts, manage leads and activities, identify buying interest, support campaigns, and provide sales and marketing insights.

## Requirements status

`PROJECT_DOCUMENTATION.md` is the original assessment and primary source for MarketPulse's confirmed requirements. The requirements below are a concise index; consult the assessment for full behavior, fields, examples, pages, API references, milestones, testing, and deliverables.

### Confirmed requirements

**Eight mandatory modules:**

1. Authentication and user management
2. Company and account management
3. Contact and lead management
4. Website activity and visitor tracking
5. Buying intent scoring engine
6. Marketing campaign management
7. Analytics dashboard
8. Task management and notifications

**Four roles:** Admin, Sales Manager, Sales Representative, and Marketing Manager. The assessment assigns responsibilities to each and requires role-based access restrictions.

**Nine required database collections:** Users, Companies, Contacts, Leads, Activities, Campaigns, CampaignAccounts, Tasks, and Notifications. These collection names do not define a completed schema or ER design.

**Technology:** The application must use MERN: MongoDB, Express.js, React.js, and Node.js. The assessment additionally specifies JavaScript, Mongoose, REST APIs, JWT authentication, bcrypt password hashing, React Router, and Socket.IO real-time notifications. It lists alternatives and conditional options, including Tailwind CSS or Bootstrap; Axios or Fetch; Recharts or Chart.js; MongoDB Atlas or local MongoDB; and Multer where applicable. The primary architecture must remain MERN.

**Important business behavior:** Contacts are associated with companies; leads with companies and contacts; activities with a company or visitor ID; tasks with companies or leads. Activity events feed backend intent scoring, which is normalized to 100, uses the assessment's activity scores and classifications, updates company intent, and prevents duplicate event processing. The assessment permits simulated company identities or a demonstration form for visitor association; commercial-grade anonymous identification and IP-based enrichment are not expected.

### Optional extensions

AI account summaries, an AI sales assistant, natural-language search, advanced intent scoring, and AI campaign generation are optional extensions after core functionality. They are not mandatory initial requirements.

### Proposed and unresolved

Treat detailed schemas, relationship cardinalities, module boundaries, specific library selections, deployment, and implementation details as proposals or unresolved until the assessment specifies them or the project owner explicitly approves a decision. Do not invent business rules or treat a proposal as confirmed because it appears in an earlier summary. `ARCHITECTURE.md` tracks these distinctions.

## Demandbase interview-preparation context

MarketPulse is also a practical learning project alongside preparation for a Data Engineering opportunity at Demandbase. The exact official role title, job description, interview process, and schedule are not established here. Do not claim MarketPulse requirements are Demandbase job requirements or infer internal Demandbase technologies, architecture, or interview questions.

Topics previously identified as a preliminary study map—not a verified job checklist—include Python, SQL, data structures and algorithms, OOP, DBMS, data ingestion and transformation, data quality, data modeling, batch and streaming concepts, deduplication, idempotency, pipeline reliability, warehouses, MongoDB aggregation, and REST APIs. Advanced topics such as Spark, Kafka, orchestration, cloud data services, and distributed systems should be prioritized only when supported by the official job description and available preparation time.

Known background recorded in the prior project context includes B.Tech CSE (AI/ML), third year at Parul University, expected graduation in 2028, and experience or study across Java, Python, C, JavaScript, DSA, OOP, DBMS, React, FastAPI, Flask/Django fundamentals, REST APIs, MySQL, PostgreSQL, MongoDB, ChromaDB, NumPy, Pandas, Scikit-learn, PyTorch, OpenCV, MediaPipe, Git, and GitHub. Proficiency varies and should be checked before relying on it. Confirm personal details such as CGPA before using them in formal applications; user-reported candidate counts are unverified.

Other projects recorded in the prior context are Incident Mind AI — SRE Copilot (FastAPI, React, PostgreSQL, ChromaDB, LLMs, semantic search), ERFlow — Patient Flow Prediction (Python, LSTM, forecasting and preprocessing), Roadside Assistance (full-stack application), and Hand Gesture Car Racing (Python, OpenCV, MediaPipe, Pygame). These summaries are context only; verify repositories and details before making claims about implementation or results.

Learning preferences recorded: start with beginner-friendly explanations and build depth; use small examples, dry runs and intuition for algorithms; prefer minimal, explained debugging changes; use Java for DSA practice where appropriate and Python for Python/data-engineering work; explain why a design is used and encourage independent reasoning.

Preparation should build independent understanding and the ability to explain decisions; it cannot guarantee selection. Use the official job description and reliable, current sources for company- or role-specific claims. Clearly distinguish verified facts, official job requirements, general knowledge, and preparation suggestions.

## Agent workflow and repository status

Use `AGENTS.md` for persistent operating rules, `ARCHITECTURE.md` for technical requirements and decisions, `README.md` for the project overview, and `description.md` for the active task. Inspect repository state before implementation, work only within the assigned scope, verify actual results, report unresolved decisions, and stop for project-owner review before dependent work.

The original context's statement that a database schema/ER proposal was completed is stale and is withdrawn: the assessment requires database design before backend implementation, but this document does not establish that design as completed or approved. Repository implementation status must be determined by inspecting files and behavior, not by relying on an old status snapshot.
