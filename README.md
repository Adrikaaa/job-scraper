# Job Scraper 🚀

Automated scraper for finding AI/Fullstack internships on job boards (Workable, AngelList, etc.) with keyword filtering and CSV export.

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
- Scrape Workable & AngelList for internships
- Filter by keywords: AI, Fullstack, Backend, Frontend, Machine Learning
- Filter by min stipend: ₹5,000/month
- Save results to `jobs_found.csv`

### 3. Output
Check `jobs_found.csv` for:
- Job title
- Company
- Location
- Stipend
- Application link
- Scrape date

## Customization

Edit the `CONFIG` object in `index.js`:

```javascript
const CONFIG = {
  keywords: ['AI', 'Fullstack', 'Backend', 'Frontend'],
  locations: ['Bangalore', 'Remote', 'India'],
  minStipend: 5000,  // Change this
  jobsFile: 'jobs_found.csv'
};
```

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

**"Puppeteer timeout"**
- Websites may be slow. Increase timeout in code: `page.setDefaultTimeout(30000)`

**"No jobs found"**
- Websites may have changed HTML structure. Check `screenshots/` folder to see what loaded
- Update selectors in the code

**"CORS blocked"**
- Some sites don't allow scraping. This is a limitation of browser-based scraping
- Alternative: Use official APIs (AngelList has one)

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
