# Job Scraper 🚀

Automated scraper for finding AI/Fullstack internships on Internshala and Workable, with title filtering and CSV export.

## Quick Start

### 1. Clone & Install
```bash
cd job-scraper
npm install
```

### 2. Run Once
```bash
npm start
```

This will:
- Read internship listings from Internshala and Workable (India)
- Keep AI, software developer and full stack roles; drop senior and unrelated ones
- Drop unpaid internships and stipends under ₹5,000/month
- Add only new internships to `jobs_found.csv`

### 3. Output
Check `jobs_found.csv` for:
- Job title
- Company
- Location
- Stipend
- Application link
- Scrape date

## Customization

Edit `CONFIG` (sites, searches, minimum stipend), `ROLES` and `EXCLUDED` at the top of `index.js`.
Run `npm test` to check the filters.

## Automation (GitHub Actions)

### Option 1: Run daily on GitHub
1. Create `.github/workflows/scrape.yml`:

```yaml
name: Daily Job Scrape
on:
  schedule:
    - cron: '0 9 * * *'  # 9 AM daily

jobs:
  scrape:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm install
      - run: npm start
      - uses: actions/upload-artifact@v3
        with:
          name: job-results
          path: jobs_found.csv
```

2. Push to GitHub, jobs run automatically daily

### Option 2: Cron on your machine
```bash
# On Mac/Linux, add to crontab:
0 9 * * * cd /path/to/job-scraper && npm start >> scrape.log 2>&1
```

### Option 3: Send email alerts
Modify `index.js` to add nodemailer:
```bash
npm install nodemailer
```

Then add email sending after `saveToCSV()`.

## Troubleshooting

**"No internships could be read from any site"**
- The sites may be blocking the request or may have changed their pages. The log shows the result for each one
- If Internshala changed its HTML, update the selectors in `parseInternshala`

## What This Is & Isn't

✅ **Learning tool** - See how web automation + data extraction works
✅ **Backend skill** - Practical Node.js + async patterns
✅ **Time saver** - Reduces manual job board clicking

❌ **Not AI engineering** - No ML models, LLMs, or neural nets here
❌ **Not legal everywhere** - Check ToS of job boards before running

---

**Next steps:**
- Add email alerts for new matches
- Integrate with Airtable/Notion to track applications
- Add salary threshold filtering
- Scrape more job boards
