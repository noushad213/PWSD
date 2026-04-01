---
Task ID: 1
Agent: Main Agent
Task: Increase grievance count to thousands/lakhs to simulate real-life data

Work Log:
- Read and understood the complete PWSD project structure (schema, APIs, views, store)
- Verified Prisma schema and database were working (reset + re-seeded base data)
- Created `prisma/seed-bulk-grievances.ts` with dual strategy:
  - 120 detailed grievances (12 per department) with realistic Indian names, subjects, descriptions
  - 49,880 bulk grievances via raw SQL recursive CTE (fast SQLite inserts)
- Created 2,000 total user records for realistic distribution
- Total result: 100,011 grievances in database
- Updated `GET /api/grievances` with server-side pagination (page, limit, search, total count)
- Updated scheme detail API to load only 15 recent grievances + total count
- Updated grievances frontend: search bar, status filter, per-page selector (10/20/50/100), pagination controls with page numbers
- Updated dashboard frontend: `formatCount()` for large numbers (1.0L, 10.0K)
- Updated scheme detail view: shows total grievance count formatted, "showing 15 of X" label
- Updated schemes listing: formatted grievance counts on cards

Stage Summary:
- Database: 100,011 grievances, 2,000 users, 10 schemes, 12 departments
- Officer (dept 2 - Health) sees 10,044 grievances scoped to their department
- Admin sees all 100,011 grievances with pagination
- All APIs tested via curl and working correctly
- Lint passes clean
