# SCOPE GUARD (always-on rules for page analysis and page changes)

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
