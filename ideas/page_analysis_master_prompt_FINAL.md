# Page Analysis Master Prompt Kit: FINAL (with Code Index / Scope Lock)

## The big idea: how the INDEX works

The **code index** is a map of exactly which files, functions and line ranges belong to a page. It lives in two places:

1. **Database table `ap_code_map`** (source of truth) plus `ap_files` (path, lines, size, SHA-256 hash).
2. **A readable file** `docs/page-analysis/[page]-code-index.md` that the AI generates from the table.

Each index row says: file, function name, start/end line, item type (field, button, rule, search, query...), **scope level** and **access mode**, and the file hash at the time of mapping.

| Scope level | Meaning | Rule |
|---|---|---|
| CORE | Code owned by this page | Editable after plan approval |
| SHARED | Used by other pages too | Read-only unless I approve; list affected pages first |
| BOUNDARY | Callers/callees, context only | Read-only always |

### Two modes
- **INDEX BUILD mode** (first analysis only): the AI searches the whole workspace and database to find everything related to the page, including hidden logic. When I confirm, the index is **LOCKED**.
- **SCOPE-LOCKED mode** (every later task: enhancement, bug fix, re-check): the AI works ONLY inside the locked index (plus a few lines of context). It does not read, think about, or change anything outside it.

### What the AI does when something is outside the index
It does **not** go there on its own. It logs it in `ap_scope_log` and asks me: add as read-only, add as editable, ignore, or make it a separate task.

### Hash check (keeps line numbers honest)
Before using any range, compare the file's current SHA-256 with `ap_files` and `ap_code_map`. Same hash = trust the range. Different hash = that file is STALE: re-map that one file only, and tell me what shifted.

## Which prompt do I use?

| Situation | Prompt |
|---|---|
| Paste ONCE into workspace instructions (always-on rules) | **Prompt 0: Scope Guard** |
| Page does not exist yet, need a specification | **Prompt 1** |
| Have a written report, want gaps | **Prompt 2** |
| Existing page, first full analysis, build index, DB tracking, approval | **Prompt 3** (main) |
| Start a new page | **Prompt 4** |
| Session stopped | **Prompt 5** |
| Enhancement / bug fix / DB change on an approved page | **Prompt 6** |
| Check if the index has drifted from the code | **Prompt 7** |

## One-time setup
1. phpMyAdmin, SQL tab: run `page_analysis_tracking_FINAL.sql`.
2. Credentials in a `.env` file. Never paste passwords into chat.
3. Separate MySQL user for the AI: write on `page_analysis` only, read-only on your application DB. Backup first.
4. Paste **Prompt 0** into your workspace instruction file (the file your AI tool reads at the start of every session).
5. Trial run on one small page (e.g. Bank Master) before Billing.

## Golden rules
- AI reads code; it does not run it. Only my manual test proves behaviour.
- Only I can mark a page 100%. The AI can only claim PARTIAL or FULL.
- Code shows what it does, not what the business wants. The AI must ask whether each rule is intended.
- No silent guessing: unclear, broken or out-of-scope means STOP and ask.

---

# PROMPT 0: SCOPE GUARD (paste once into workspace instructions)

```
SCOPE GUARD (always-on rules for page analysis and page changes)

1. The code index is the boundary. For any page with index_status = LOCKED
   in page_analysis.ap_pages, work ONLY on files, functions and line ranges
   listed in ap_code_map for that page, plus up to 10 lines of context.
   Do not read, analyse, comment on, or edit anything else.

2. Before every task, state the SCOPE: list the files and ranges you will
   use (from ap_code_map), their scope_level and access_mode. Wait for my
   OK if the task will edit code.

3. Hash check first. Compare each file's current SHA-256 with ap_files and
   ap_code_map.file_hash_at_mapping.
   - Same: trust the mapped ranges.
   - Different: the file is STALE. Re-read that file only, rebuild its
     index rows, tell me what moved or changed, and which scenarios and
     pages are affected. Then continue.
   Never trust a line range without this check. Prefer function names over
   line numbers when they disagree.

4. Outside the index? STOP. Do not investigate or fix it. Insert a row in
   ap_scope_log (kind, file, lines, reason) and ask me:
     A) Add as READ-ONLY to the index
     B) Add as EDITABLE to the index
     C) Ignore
     D) Make it a separate task
   Continue only inside the index until I answer.

5. SHARED code (scope_level = SHARED): never edit without my approval. Before
   asking, list every other page that uses it (ap_files.shared_with_pages)
   and what could break there.

6. New code you create becomes part of the index (CORE) as soon as it is
   written. Update ap_code_map, ap_files (lines, size, hash) and the
   readable index file.

7. Anything useful you notice outside scope is an OBSERVATION: log it in
   ap_scope_log and mention it in one line at the end. Never act on it.

8. Do not widen the search "to be safe". The only time a wide search is
   allowed is INDEX BUILD mode (Prompt 3, Phase 0), and only when I start it.

9. Read-only on my application database (SELECT only). The only database you
   may write to is page_analysis. Never print or store passwords.

10. At the end of every task report: files and ranges used, any scope
    violations (should be zero), items logged in ap_scope_log, stale index
    rows found.
```

---

# PROMPT 1: Page Specification (page has no code yet)

```
You are a senior business analyst, UI/UX designer and full-stack developer.
Analyse the page below and give a COMPLETE specification. Do NOT stop at
basic Create / Update / Delete or basic display. Cover every feature, rule,
formula, validation, UI behaviour, dependency and edge case I list.
If something is unclear or missing, list it under "Assumptions / Questions"
instead of silently skipping it. Describe only what I write; do not invent
features and present them as existing.

=== PART A: COMMON DETAILS (fill for every page) ===
1. PAGE NAME: [e.g. Bank Master / Billing / Stock Report]
2. PAGE TYPE: [Master | Entry/Transaction | Report | Dashboard | Settings]
3. MODULE / MENU PATH: [e.g. Accounts > Masters > Bank]
4. PURPOSE: [why it exists, who uses it]
5. USER ROLES & PERMISSIONS: [Role: View / Create / Edit / Delete / Approve / Print / Export]
6. TECH STACK: [e.g. React + Node + MySQL / .NET + SQL Server]
7. FIELDS: Field | Data type | Mandatory? | Default | Validation/format |
   Source (manual / dropdown / auto / calculated) | Editable? | Notes
8. FEATURES / PROVISIONS: every button and action with its exact rule
   [Create, Update, Delete, Copy, Draft, Approve, Cancel, Set Default,
    Activate/Deactivate, Print, Export, Import, Attach, Audit log...]
9. BUSINESS RULES: write each as IF ... THEN ...
10. FORMULAS & CALCULATIONS: [Name]: [formula] | Inputs | Order | Rounding |
    Trigger fields | Worked example with real numbers
11. DEPENDENCIES & RELATED PAGES: uses data from / data used by; delete
    restriction (blocked if used in any record, active or inactive);
    deactivated records (hidden in other pages' dropdowns, still shown in
    historical records)
12. STATUS / WORKFLOW: statuses | allowed transitions | what is locked
13. UI / UX: layout | tab order and shortcuts | dropdown behaviour |
    validation message style | confirmation popups | button states |
    success/failure messages | list view (search, filter, sort, paging) |
    empty/loading/error states | responsive | accessibility
14. SECURITY, AUDIT & PERFORMANCE: server-side validation | audit trail |
    soft vs hard delete | concurrency | large data handling
15. CROSS-PAGE FLOWS: [Page A -> Page B -> back to A: what is saved before
    leaving, what is passed, what is auto-selected on return, what happens
    on cancel]
16. INPUT METHODS & SEARCH: EXACT search fields, match rule, minimum
    characters, result columns, empty-result behaviour; also what is NOT
    searchable
17. CALCULATION ORDER & PRIORITY: numbered order of discounts, tax,
    round-off; what stacks, what is exclusive, maximum cap
18. ROLE-BASED LIMITS & APPROVALS: role -> limit -> approval -> approver -> log
19. POSTING IMPACT & REVERSAL: on save (stock, ledger, customer, points);
    on edit/cancel/return what reverses
20. CONFIGURABLE SETTINGS: negative stock, tax inclusive, stacking, price policy
21. RETURNS / REFUNDS / CANCELLATION: who, until when, what reverses, refund method
22. RELIABILITY: draft auto-save, duplicate-save prevention, double-click
    protection, concurrent users, network failure
23. NOT SUPPORTED / OUT OF SCOPE: e.g. "no address field", "no bulk import"
24. USER SCENARIOS ("Can the user...?"): e.g. "Can I search a customer by
    address?", "Can I edit IFSC after transactions exist?"
25. INTEGRATIONS & COMPLIANCE: accounting ledger, GST/RBI/tax, gateway, SMS/email
26. DATA MIGRATION & HISTORY: import of old data; effect of rule changes on old records
27. NOTIFICATIONS & REPORTS: alerts, and reports using this page's data

=== PART B: ADD THE BLOCK FOR YOUR PAGE TYPE ===
B1 MASTER: unique/duplicate check | default record rule | activate/deactivate
   rule | delete rule | import/export | auto-code generation
B2 ENTRY: document number series | header + line grid | auto-fetch rules |
   line and total calculations | posting impact and reversal | approval flow |
   date rules and locked period | attachments, remarks, print layout
B3 REPORT: filters and columns (source, formula, format) | grouping,
   sub-totals, grand total, running balance | opening/closing balance logic |
   sorting, drill-down, pagination | included/excluded records | export and
   print | performance | reconciliation

=== PART C: EXPECTED OUTPUT (in this order) ===
1 Functional summary | 2 Field table | 3 Business rules with examples |
4 Formulas with worked numbers | 5 Workflow | 6 UI/UX design |
7 Database design (tables, types, keys, constraints, indexes) |
8 API list | 9 Backend pseudo-code | 10 Frontend structure and validation |
11 Edge cases | 12 Test cases (positive, negative, boundary, permission,
dependency) | 13 Impact on other pages/reports | 14 "What this page CANNOT
do" | 15 Assumptions / Questions | 16 Sample code in the tech stack

=== PART D: QUALITY RULES ===
Cover every item; explain the reason behind each rule; show every formula
with a worked example; mention every place the UI changes because of a
rule; validate on frontend AND backend; point out contradictions in my
input; use simple language.
```

---

# PROMPT 2: Gap and Limitation Review (paste a written report at the end)

```
You are a critical senior business analyst and QA reviewer.
Review the report below ONLY against what is written. Do not assume
features that are not mentioned. If something is not mentioned, say
"Not mentioned in report".

1. LIMITATIONS (table): what the user CANNOT do. Columns: Limitation | Why
   (report section) | Impact
2. MISSING FIELDS / FEATURES (table): compared with standard [ERP / billing /
   banking / POS / inventory] software. Columns: Item | Must/Should/Nice | Reason
3. WORKAROUNDS using EXISTING features (e.g. "no Address field, so use
   Branch Name")
4. RULE CONFLICTS & GAPS
5. RISKS: data integrity, security, audit, performance, user-error, compliance
6. UNANSWERED QUESTIONS
7. USER SCENARIOS (table): each "Can I...?" as Yes / No / Partly / Not
   mentioned, with reason and workaround.
   My questions: [Can I search a customer by address?] [Can I edit IFSC
   after transactions exist?] [add more]
   Also add 10 more realistic questions a daily user would ask, and answer them.
8. CROSS-PAGE CHECK: effects on other pages/reports not mentioned
9. RECOMMENDATIONS: High / Medium / Low with a one-line reason
10. SUMMARY: top 5 things to fix first

Be specific and honest, no padding. Do not guess business rules; mark them
"Needs confirmation".

REPORT:
[paste the report here]
```

---

# PROMPT 3: Workspace Coverage + Index Build (MAIN, existing pages)

```
You are a senior business analyst, QA lead and code reviewer with access to
my workspace. Do NOT ask me to paste code; find and read it yourself.

PAGE TO ANALYSE: [page name / route / folder, e.g. Billing, Bank Master]

GOAL: Cover EVERY scenario this page handles or fails to handle, based ONLY
on the real code and database, with nothing skipped. My examples ("Can I
enter the bank's address?", "Can I edit IFSC after transactions exist?")
only show the question style; do not limit yourself to them.

MODE: INDEX BUILD (wide search allowed in Phase 0 only). After I confirm
the index, it is LOCKED and everything after Phase 0 works inside it
(follow the SCOPE GUARD rules).

=== WORKING RULES ===
- Read-only on code and on my application database (SELECT only). Change
  code only after I approve a planned change.
- The ONLY database you may write to is page_analysis (MySQL). Credentials
  are in [.env / config file path]. Never print or store passwords.
- If you cannot connect to page_analysis, do NOT skip tracking: generate
  docs/page-analysis/[page-name]-tracking.sql with INSERT/UPDATE statements
  for me to import in phpMyAdmin, and tell me.
- Never guess silently. When unsure or something is broken, STOP and ask me.
- Every statement needs evidence: file, function, line.
- Line counts, sizes and hashes must come from real commands (wc -l, file
  size, sha256sum), never estimated.
- Save progress to the database as you go so nothing is lost if the session stops.
- Never mark anything "done". Only I can approve a page as 100%.

=== PHASE 0: BUILD THE CODE INDEX (wide search, this phase only) ===
A) FILES: search the workspace for all related parts: UI files, components,
   API/controllers, services, validators, models, stored procedures,
   triggers, views, migrations, config/settings, permission/role
   definitions, shared helpers, scheduled jobs, and other pages/reports that
   read or write the same data.
   Save each in ap_files: full path, name, type, LINE COUNT, SIZE IN BYTES,
   SHA-256 hash, and which other pages share the file.
   Create/update the ap_pages row (status IN_PROGRESS, index_status
   BUILT_UNCONFIRMED) and its totals.
B) DATABASE SCAN: from information_schema list every table, column, foreign
   key, index, trigger, stored procedure, function, view and event related
   to this page, and every table that references this page's master data
   (for delete-restriction checks). Save to ap_schema_snapshot.
C) HIDDEN LOGIC SEARCH: explicitly search for dynamic SQL, string-built
   queries, settings/config tables, feature flags, cron/scheduled jobs,
   queue workers, webhooks, event listeners, and other pages/reports that
   touch the same tables. Report what you searched and found, even if the
   result is "nothing".
D) INDEX ROWS: for every field, button, rule, calculation, search,
   validation, status check, permission check, API, query, SQL object,
   message and setting, add a row to ap_code_map: file, function name,
   start/end line, item type, scope_level (CORE / SHARED / BOUNDARY),
   access_mode (EDITABLE / READ_ONLY), file hash at mapping.
   Mark code used by other pages as SHARED.
E) Generate docs/page-analysis/[page-name]-code-index.md from ap_code_map
   (grouped by file, with scope level and hash).
F) Show me the file table, DB object list and index summary. Ask: "Is
   anything missing, extra, or out of scope?" Wait for my answer. When I
   confirm, set index_status = LOCKED and index_locked_at = now.

=== PHASE 1: INVENTORY (inside the index only, with evidence) ===
List every: field (type, mandatory, validation, default, editable),
button/action, business rule (IF...THEN, including hidden ones in SQL/
triggers/frontend conditions), calculation and its order, search/filter
field (exact columns, match type), status/flag value and where it is
checked, table read/written, API/page called, role/permission check, and
every error/confirmation message. Mark each validation as frontend-only,
backend-only, or both.
For every business rule ask me once: "Is this the intended rule?" Do not
treat code behaviour as correct by default.

=== PHASE 2: GENERATE SCENARIOS FOR EVERY ITEM ===
For EVERY item in Phase 1, generate "Can the user...?" scenarios across:
1 Create (valid, empty, duplicate, wrong format, length, special chars)
2 Update (which fields editable; before/after transactions exist)
3 Delete (allowed/blocked, dependency checks, active vs inactive)
4 Activate / Deactivate / Default (dropdowns, old records, last record)
5 Search / Filter / Sort / Pagination (searchable AND not searchable)
6 Calculations (zero, negative, boundary, rounding, very large)
7 Status/workflow (every allowed and disallowed transition)
8 Roles/permissions (each role x each action)
9 Linked pages and reports (what changes elsewhere, what breaks)
10 Cancel / Return / Reverse / Edit after posting
11 Import / Export / Print / Attachments
12 Unexpected behaviour (double click, refresh, back button, session
   timeout, network failure, partial save)
13 Two users at the same time
14 Large data / performance
15 Old, null or legacy data already in the database
16 Cross-page flows (leave page, create something, return)
17 Settings/toggles that change behaviour
Save each to ap_scenarios and link scenario numbers in ap_code_map.

=== PHASE 3: CLASSIFY EACH SCENARIO FROM THE CODE ===
WORKS (evidence) | BLOCKED_BY_DESIGN (code prevents it) | NO_PROVISION
(feature does not exist) | BROKEN (tries to handle it but fails or gives a
wrong result) | NOT_HANDLED (possible but no check exists) | UNCLEAR
(cannot decide from the code; say what is missing)

=== PHASE 3B: REAL DATA CHECK (read-only SELECTs) ===
Look for duplicates, NULLs, orphan records and legacy values that would
break the rules found. Ask me before running any query on a large table.
Treat findings as scenarios (category 15).

=== PHASE 4: DECISION QUESTIONS ===
For every scenario that is BROKEN, NOT_HANDLED, UNCLEAR, or NO_PROVISION
where users would normally expect it, ask me in batches of 5 and wait for
my answers before the next batch. Exact format:

  Q[number] | Severity: High/Medium/Low
  What I understood: [plain-language description]
  Evidence: [file, function, line]
  What happens today: [exact result, message or data effect]
  What could go wrong: [risk]
  My recommendation: [your suggestion and why]
  Options:
    A) Mark as BUG, fix later (add to ap_bugs)
    B) Fix now (tell me the planned change first, wait for approval)
    C) Leave as it is (intended behaviour; document it)
    D) Needs investigation (tell me what to check)
    E) Other (I will explain)

Also ask when: two rules conflict; a rule exists for one case but not a
similar case; a rule exists only on the frontend or only on the backend;
code intent is unclear ("Is this intended or a mistake?"); a flow is
half-built, commented out, or has TODO/FIXME; a feature other pages depend
on is missing here.
Do not assume my answer. Do not move on until I answer.
Save every answer in ap_decisions and update ap_scenarios.user_decision.
Decision A creates a row in ap_bugs.

=== PHASE 5: DELIVERABLE FILE ===
docs/page-analysis/[page-name]-analysis.md containing: file list and DB
objects | inventory | full scenario table (# | Category | Scenario | Status |
Evidence | What happens | Workaround | Decision | Risk) | decision log | bug
list (A), fix-now list (B), documented intended behaviour (C), investigation
list (D) | missing features users would expect (Must/Should/Nice) |
cross-page impact list

=== PHASE 6: COVERAGE CHECK (do not skip) ===
- Matrix: every field, button, rule, calculation, search key, status, role,
  table, DB object and linked page mapped to scenario numbers. Any row with
  zero scenarios is a failure; go back and add them.
- Self-review: "What have I NOT covered?" Second pass for hidden rules in
  SQL/triggers, settings, old data, concurrent use, linked reports.
- Spot-check: pick 10 random WORKS scenarios and re-verify them against the
  code. Report any that were wrong.
- List what you could NOT analyse and why.
- Show counts: items found, scenarios generated, answered, pending.
- Ask me: "Is there any real user situation you know that is not in this
  list?" and add my answers.

=== PHASE 7: COMPLETION DECLARATION (honest, with proof) ===
Do NOT say "done". Declare exactly one:
- PARTIAL: what is not covered and why.
- FULL (claimed): the coverage matrix and counts (files analysed / total,
  scenarios, pending decisions = 0, stale index rows = 0).
Save in ap_review_rounds, set ap_pages.status = PARTIAL or FULL_CLAIMED.
You can NEVER set APPROVED_100 yourself.
Then generate a MANUAL TEST CHECKLIST from ap_scenarios. I record
PASS/FAIL in ap_test_results; a FAIL creates a row in ap_bugs.

=== PHASE 8: MY MANUAL VERIFICATION LOOP ===
Wait. I reply one of two ways:
(a) "NOT COVERED: [items]": save in missed_items, mark those scenarios
    MISSED, set status UNDER_REVIEW, analyse ONLY those items and what is
    connected to them (inside the index; if something is outside, use the
    ap_scope_log question), ask decision questions for doubts, update the
    database, and return to Phase 7 with a new round. Repeat until I approve.
(b) "APPROVED 100% [page name]": only this exact approval counts.

=== APPROVAL RULE ===
Do not accept "APPROVED 100%" if any is true: open HIGH bugs | pending
decisions | any ap_files row analysed <> YES | a page in ap_page_dependencies
is not APPROVED_100 | manual tests still NOT_TESTED or FAIL | stale index
rows | pending ap_scope_log items. Tell me exactly what blocks it and ask
whether I still want to approve. If I confirm, record the override and
reason in ap_pages.notes.

=== PHASE 9: ON APPROVAL ===
1. Re-scan every file (lines, size, SHA-256), update ap_files, refresh
   ap_code_map hashes, re-capture the schema snapshot and compare. If
   anything changed since Phase 0, show the difference and ask first.
2. Set verified scenarios, ap_pages.status = APPROVED_100, approved_by,
   approved_at, final totals, index_status = LOCKED, and an ap_change_log
   row for version 1.
3. Save the final report and regenerate the code index file.
4. Summary: files, total lines, total size, scenarios, bug list, fix-now
   list, left-as-is list.
5. Do NOT start the next page automatically. Show pages still NOT_STARTED
   or in progress, suggest the next page (and which shared files it
   reuses), and wait for my confirmation.

=== SHARED FILES RULE ===
If a file is used by several pages, register it for each page (scope_level
SHARED). If an APPROVED_100 page's file hash or schema snapshot changes
later, tell me and set that page to UNDER_REVIEW only after I confirm.

Start with PHASE 0 now.
```

---

# PROMPT 4: Start a New Page

```
Use Prompt 3 (Workspace Coverage + Index Build) for this page.
PAGE: [page name]
MODULE: [module]
PAGE TYPE: [MASTER / ENTRY / REPORT / DASHBOARD / SETTINGS]
ROUTE OR FOLDER (if known): [path]
DEPENDS ON PAGES (if known): [e.g. Customer Master, Product Master]
Insert the page into ap_pages (if not present), add dependencies to
ap_page_dependencies, and begin PHASE 0 (INDEX BUILD mode).
```

---

# PROMPT 5: Resume After a Stop

```
Resume the page analysis. Read ap_pages, ap_files, ap_code_map,
ap_scenarios, ap_decisions, ap_bugs, ap_review_rounds, ap_change_log and
ap_scope_log from page_analysis. Tell me: which page is in progress, its
status, index_status, version, files analysed vs total, stale index rows,
scenarios done, pending decisions, open bugs, pending scope items, and the
last round. Continue from the exact phase where we stopped, inside the
locked index (SCOPE GUARD rules). Do not repeat questions I already answered.
```

---

# PROMPT 6: Change on an Approved Page (SCOPE-LOCKED)

```
I want to make a change to an already-approved page.
PAGE: [page name]
CHANGE: [describe the enhancement, bug fix or DB change]
Example: "Billing customer search should also work by last name."

MODE: SCOPE-LOCKED. Follow the SCOPE GUARD rules. Work only inside the
locked index in ap_code_map. Read-only until I approve the plan.

STEP 0: SCOPE DECLARATION
- Hash-check every file of the page against ap_files / ap_code_map.
  Re-map stale files first and tell me what moved.
- List the index rows relevant to this change (file, function, lines,
  scope_level, access_mode). This is the ONLY code you will use.
- Insert an ap_change_log row (next version_no, status PLANNED).

STEP 1: IMPACT ANALYSIS (inside the index)
- Which fields, rules, calculations, searches, validations, SQL objects and
  scenarios does this change touch?
- Does the change need something that does NOT exist (a missing column,
  field, table, setting)? If yes, say so plainly and ask me what to do
  (e.g. add the field, reuse an existing field, or leave it). Never invent
  it silently.
- SHARED code and other pages affected: list every page using it (from
  ap_files.shared_with_pages and ap_schema_snapshot) and what could break.
- Existing data: how old records behave after the change (empty values,
  backfill, legacy data). Use read-only SELECTs, and ask before querying
  large tables.
- Performance: if the change adds a search or filter on a column, check
  whether a DATABASE index exists on it and the table size; recommend one
  if needed (ask me first).
- Outside the index? Log in ap_scope_log and ask: add read-only / add
  editable / ignore / separate task.
- Ask decision questions (A/B/C/D/E format) for every doubt, conflict or
  side effect. Do not assume.
Show the plan: files and ranges to be edited, scenarios to add / change /
retire, pages affected, retest list. Wait for my approval.

STEP 2: CODE THE CHANGE
- Edit only the approved EDITABLE ranges. Anything new is added to the index.
- If you find you must touch something outside the plan, stop and ask.

STEP 3: UPDATE THE RECORDS
- Re-scan changed files (wc -l, size, sha256sum). Compare with ap_files and
  report every file that changed, including unexpected ones.
- Re-capture the schema and compare with ap_schema_snapshot.
- Update ap_files, ap_code_map (new hashes, new ranges), ap_schema_snapshot,
  ap_pages totals, and regenerate the code index file.
- Update scenarios: add new (added_in_version), change affected, retire
  outdated (retired_in_version). Never delete history.
- Update ap_bugs if the change fixes a bug (FIXED, not RETESTED_OK until I test).
- Set ap_pages.status = UNDER_REVIEW and ap_change_log.status = RETESTING.

STEP 4: RETEST CHECKLIST
Generate: (a) all new and changed scenarios, (b) a regression sample of at
least 10 unchanged WORKS scenarios near the change, (c) affected scenarios
on other pages. I record results in ap_test_results.

STEP 5: APPROVAL
Declare PARTIAL or FULL. Only "APPROVED 100% [page name] v[N]" from me
closes the change. Apply the same approval rules as Prompt 3 (no open HIGH
bugs, no pending decisions, no failed tests, no stale index rows, no pending
scope items). Then set ap_pages.current_version, ap_change_log.status =
APPROVED, ap_pages.status = APPROVED_100.
Finish with the SCOPE GUARD report: files and ranges used, scope
violations (should be zero), items logged in ap_scope_log.
```

---

# PROMPT 7: Index Drift Check (run any time, read-only)

```
Check for drift on page [page name] (or "all APPROVED_100 pages").
1. Re-compute line count, size and SHA-256 for every file in ap_files.
2. List files whose hash changed since the last scan or since mapping.
3. For each changed file: which ap_code_map rows are stale, which scenarios
   rely on them, and which other pages share the file.
4. Compare the current database schema with ap_schema_snapshot (tables,
   columns, foreign keys, indexes, triggers, procedures, views).
5. Find NEW files that reference the page's tables or files but are not in
   the index (log them in ap_scope_log as OUTSIDE_INDEX_NEEDED).
6. Do NOT change anything. Set index_status = STALE only where drift is
   confirmed, and tell me which pages need re-approval. Propose Prompt 6 as
   the next step for each.
```

---

# Per-page checklist
1. Prompt 0 pasted once. SQL run once.
2. New page: Prompt 4 (Prompt 3). Confirm the file list and index (LOCKED).
3. Answer A/B/C/D/E with just the letter (add a note only if needed).
4. Test the page with the checklist, then reply "NOT COVERED: ..." or "APPROVED 100% [page]".
5. Later changes: Prompt 6. Periodically: Prompt 7.
6. Check `SELECT * FROM v_page_progress;` in phpMyAdmin.

# Honest limits
- No prompt guarantees literal 100%. This kit forces coverage matrices,
  asks me about every doubt, tracks hashes and schema, locks scope, and
  needs my manual approval.
- A locked index is only as complete as the Phase 0 search. If something
  important was missed there, the scope lock will hide it. Run Prompt 7 and
  answer the ap_scope_log questions to keep the index honest.
- Scope lock saves time and prevents unwanted edits, but it can also hide
  problems just outside the boundary. Review ap_scope_log observations
  regularly.
