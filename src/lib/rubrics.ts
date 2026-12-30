/**
 * Graduate360 artefact-audit rubrics (curated add-on).
 *
 * Gemini's draft shipped one rubric (`backend-development`) plus a generic
 * fallback. Graduate360's skill catalogue uses different ids (`sql`, `python`,
 * `react`, ...), so every real skill silently fell through to the generic rubric.
 *
 * Curation decisions:
 *  - Only skills that can reasonably be evidenced by a code repository have an
 *    artefact rubric. Everything else (soft skills, Excel, SEO, AutoCAD, ...)
 *    must use the third-party endorsement pathway instead of being graded on
 *    irrelevant code-quality criteria.
 *  - Every rubric has exactly FIVE binary criteria so the deterministic score
 *    maps cleanly onto the 0-5 proficiency scale (`verifiedLevel = met`).
 *  - Criteria are written as observable evidence checks, not opinions. The
 *    model only answers true/false per criterion; it never chooses the tier.
 *
 * These are Graduate360 hackathon rubrics informed by SFIA/O*NET-style
 * evidence criteria. They are not official SFIA or O*NET assessments.
 */

export interface RubricCriterion {
  id: string;
  description: string;
}

export interface SkillRubric {
  skillId: string;
  skillName: string;
  /** Short provenance/scope note shown in docs and the audit log. */
  basis: string;
  criteria: RubricCriterion[];
}

const BASIS = "Graduate360 artefact rubric v1 (5 binary evidence criteria; SFIA/O*NET-informed, not an official SFIA/O*NET assessment)";

const RUBRIC_LIST: SkillRubric[] = [
  {
    skillId: "sql",
    skillName: "SQL",
    basis: BASIS,
    criteria: [
      { id: "sql_schema_design", description: "Defines relational tables with primary keys, foreign keys and sensible column types or constraints." },
      { id: "sql_joins_aggregation", description: "Contains queries that combine multiple tables (JOIN) and/or aggregate grouped data (GROUP BY, HAVING)." },
      { id: "sql_parameterised_access", description: "Application queries use parameter placeholders/bindings or a query builder instead of concatenating untrusted input into SQL." },
      { id: "sql_advanced_features", description: "Uses at least one advanced database feature appropriately: transactions, indexes, views, CTEs, window functions or migrations." },
      { id: "sql_verified_queries", description: "Provides repeatable evidence that queries work: seed/migration scripts with tests, assertions, or documented sample queries and results." },
    ],
  },
  {
    skillId: "python",
    skillName: "Python",
    basis: BASIS,
    criteria: [
      { id: "python_structure", description: "Organises code into functions/modules with clear names and no large copy-pasted blocks." },
      { id: "python_idioms", description: "Uses idiomatic Python data structures, comprehensions/iterators where appropriate, and handles expected errors." },
      { id: "python_io_integration", description: "Reads or writes external data (files, APIs, databases) with parsing/validation and failure handling." },
      { id: "python_dependency_hygiene", description: "Declares dependencies (requirements.txt / pyproject.toml) and keeps secrets and generated files out of the repository." },
      { id: "python_tests", description: "Includes automated tests (pytest/unittest) with meaningful assertions, or executable verification scripts." },
    ],
  },
  {
    skillId: "javascript",
    skillName: "JavaScript",
    basis: BASIS,
    criteria: [
      { id: "js_modular_code", description: "Uses modules/functions with clear responsibilities rather than one large unstructured script." },
      { id: "js_async_correctness", description: "Handles asynchronous work (async/await or promises) and errors without unhandled rejections." },
      { id: "js_dom_or_api", description: "Interacts with the DOM, browser APIs, or an HTTP API/data layer meaningfully." },
      { id: "js_input_safety", description: "Validates or sanitises external input and avoids obvious unsafe patterns such as eval or hard-coded secrets." },
      { id: "js_tooling_tests", description: "Includes a package manifest with scripts and at least some automated tests or lint/type checks." },
    ],
  },
  {
    skillId: "react",
    skillName: "React",
    basis: BASIS,
    criteria: [
      { id: "react_component_composition", description: "Breaks the UI into reusable components with props/state flowing in sensible directions." },
      { id: "react_hooks_correctness", description: "Uses hooks (useState, useEffect, custom hooks) according to React rules and avoids obvious derived-state or dependency bugs." },
      { id: "react_async_states", description: "Handles loading, error and empty states when fetching or mutating data." },
      { id: "react_forms_accessibility", description: "Uses labelled form controls, semantic elements or accessible names for interactive UI." },
      { id: "react_structure_tests", description: "Has a coherent project structure (build config, package scripts) and at least one test or documented manual verification path." },
    ],
  },
  {
    skillId: "java",
    skillName: "Java",
    basis: BASIS,
    criteria: [
      { id: "java_oop_design", description: "Defines classes/interfaces in packages with clear responsibilities and encapsulation." },
      { id: "java_collections_generics", description: "Uses collections and generics appropriately for the problem rather than raw types or parallel arrays." },
      { id: "java_error_resources", description: "Handles exceptions meaningfully and manages resources (try-with-resources or equivalent)." },
      { id: "java_frameworks_persistence", description: "Integrates with a framework or persistence layer (Spring, JDBC, JPA, etc.) or a substantial domain implementation." },
      { id: "java_build_tests", description: "Includes a build file (Maven/Gradle) and automated tests (JUnit) that exercise real behaviour." },
    ],
  },
  {
    skillId: "ml",
    skillName: "Machine Learning",
    basis: BASIS,
    criteria: [
      { id: "ml_problem_data", description: "States the prediction/analysis problem and documents the dataset, target and train/test or validation split." },
      { id: "ml_feature_pipeline", description: "Performs preprocessing/feature engineering inside a reproducible pipeline without obvious data leakage." },
      { id: "ml_training_evaluation", description: "Trains at least one model and evaluates it with metrics appropriate to the task (not only accuracy on imbalanced data)." },
      { id: "ml_reproducibility", description: "Documents dependencies, random seeds and how to reproduce training/evaluation from the repository." },
      { id: "ml_inference_or_tests", description: "Provides a way to run inference on new data or automated tests/notebook checks for the pipeline." },
    ],
  },
  {
    skillId: "cloud",
    skillName: "Cloud (AWS)",
    basis: BASIS,
    criteria: [
      { id: "cloud_infrastructure_definition", description: "Defines cloud infrastructure or deployment configuration as code/templates (SAM, CDK, CloudFormation, Terraform, etc.) or concrete deployment scripts." },
      { id: "cloud_iam_least_privilege", description: "Shows deliberate IAM/permission design with scoped roles or policies rather than broad wildcard access." },
      { id: "cloud_service_integration", description: "Integrates at least one real cloud service through an SDK/CLI (storage, database, queue, Lambda, etc.)." },
      { id: "cloud_config_hygiene", description: "Keeps configuration in environment variables/parameter stores and commits no credentials or secrets." },
      { id: "cloud_deploy_docs", description: "Documents deployment steps and includes a CI/deploy script or reproducible setup command." },
    ],
  },
  {
    skillId: "git",
    skillName: "Git",
    basis: BASIS,
    criteria: [
      { id: "git_commit_history", description: "Repository history contains multiple meaningful commits rather than a single dump." },
      { id: "git_ignore_hygiene", description: "A .gitignore excludes dependencies, build output, environment files and other generated artefacts." },
      { id: "git_branch_or_review_evidence", description: "Shows collaborative workflow evidence such as branches merged via pull requests, merge commits, or a documented branching workflow." },
      { id: "git_release_or_automation", description: "Uses tags, releases, changelogs or CI workflows that act on the repository." },
      { id: "git_documentation", description: "README explains setup, project structure and contribution/commit conventions." },
    ],
  },
  {
    skillId: "dataviz",
    skillName: "Data Visualisation",
    basis: BASIS,
    criteria: [
      { id: "dataviz_chart_implementation", description: "Contains chart code (e.g., Recharts, D3, Chart.js, matplotlib, Vega) that renders real data rather than a static mock." },
      { id: "dataviz_clear_encoding", description: "Charts include clear titles, labelled axes/units, sensible scales and a legible colour/encoding choice." },
      { id: "dataviz_data_pipeline", description: "Loads or transforms data from a file, API or dataset with clear preparation before charting." },
      { id: "dataviz_accessibility", description: "Considers accessibility/responsiveness: readable contrast, legends/tooltips, alt text or responsive layout." },
      { id: "dataviz_docs_tests", description: "Documents usage or includes tests/snapshots that verify chart rendering or data transforms." },
    ],
  },
  {
    skillId: "stats",
    skillName: "Statistics",
    basis: BASIS,
    criteria: [
      { id: "stats_problem_data", description: "Defines the statistical question, dataset source and assumptions clearly." },
      { id: "stats_descriptive_exploratory", description: "Computes and explains descriptive statistics or exploratory analysis (distributions, missingness, outliers)." },
      { id: "stats_inference_models", description: "Applies an appropriate statistical test, regression or model with assumptions checked or discussed." },
      { id: "stats_reproducibility", description: "Scripts/notebooks run reproducibly with documented data inputs, dependencies and seeds where relevant." },
      { id: "stats_validation_communication", description: "Validates results (sensitivity checks, tests, cross-validation) and communicates conclusions with appropriate uncertainty." },
    ],
  },
];

export const SKILL_RUBRICS: Record<string, SkillRubric> = Object.fromEntries(
  RUBRIC_LIST.map((rubric) => [rubric.skillId, rubric])
);

export const SUPPORTED_ARTIFACT_SKILLS: string[] = RUBRIC_LIST.map((rubric) => rubric.skillId);

export const RUBRIC_CRITERIA_PER_SKILL = 5;

export function getRubric(skillId: string): SkillRubric | null {
  // Object.hasOwn guards against prototype keys such as "__proto__" or "toString".
  return Object.hasOwn(SKILL_RUBRICS, skillId) ? SKILL_RUBRICS[skillId] : null;
}

export function isSupportedArtifactSkill(skillId: string): boolean {
  return getRubric(skillId) !== null;
}

/** Snapshot stored in audit_runs.rubric_json so old audits remain explainable. */
export function rubricSnapshot(rubric: SkillRubric) {
  return {
    version: "v1",
    skillId: rubric.skillId,
    skillName: rubric.skillName,
    basis: rubric.basis,
    criteria: rubric.criteria.map((criterion) => ({ ...criterion })),
  };
}
