# Industry Insights recovery (7 December 2026)

This branch is for review only. The production refresh job is guarded by the main ref; the fix branch runs read-only tests and collection with --dry-run. No production deployment or news.json update is authorised here.

## Diagnosis

GitHub Actions run 47781678946 stopped at the test step: 11 of 13 passed. Two tests contradicted the current summary requirements, so publisher retrieval and snapshot persistence never ran. The scheduled job still targets 23 minutes past every sixth UTC hour; GitHub may delay or omit scheduled executions.

Run 47833154808 passed all 18 tests and fetched six publishers, with BBPA returning HTTP 403 at both official listing URLs. A public browser check confirmed a BBPA article dated 2 December. The publisher's access policy or firewall configuration is not available to us; do not infer an exact provider or bypass access controls.

## Manual BBPA contingency

data/bbpa-verified.json is a manually verified excerpt, not an automated feed. The article URL and publication date were checked against https://www.beerandpub.com/news-research/news/ and the linked original article on 7 December 2026. Only a verified original publisher excerpt, original publication date and actual date of verification may be added. The verification date has day-level precision. Do not advance it merely because the automated job ran. The record is used only when BBPA fails or yields no publishable articles; it expires after seven days and never changes BBPA's automatic lastSuccessAt. Check source permission for ongoing access; contact press@beerandpub.com to request an authorised feed or automated access. No public RSS/API has been confirmed.

## Verification

Run npm ci --ignore-scripts, node --test tests/news.test.cjs, node --check script.js, node scripts/refresh-news.cjs --dry-run and git diff --exit-code. The test job does not push changes.

After explicit production approval only: review the comparison, merge without overwriting unrelated main changes, verify the production deployment, then check the next refresh and /api/news response. Confirm news.json checkedAt, every source status, counts, article dates and fallback labels. A partial refresh must not be described as seven successful publishers.
