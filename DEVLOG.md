# Dev log

The daily log for this project is **[BUILD_LOG.md](BUILD_LOG.md)**, in the exact format the brief asks for (one entry per day, Day 1–6, with hours worked, what shipped, what I learned, where I got stuck and the plan for the next day). This file exists because the submission form lists DEVLOG.md; it doesn't repeat those entries.

Commits per day, from `git log --pretty=format:"%ad" --date=short`. BUILD_LOG entries can be matched against these dates:

| Day | Date | Commits |
|---|---|---|
| 1 | 2026-12-16 | 9 |
| 2 | 2026-12-17 | 11 |
| 3 | 2026-12-18 | 17 |
| 4 | 2026-12-19 | 7 |
| 5 | 2026-12-20 | 4 |
| 6 | 2026-12-21 | see `git log` (final docs, screenshots, demo video link) |

To check the distinct commit days yourself:

```
git log --pretty=format:"%ad" --date=short | sort -u | wc -l
```
