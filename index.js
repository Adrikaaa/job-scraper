const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

// Config
const CONFIG = {
  keywords: ['AI', 'Fullstack', 'Backend', 'Frontend', 'Machine Learning'],
  locations: ['Bangalore', 'Remote', 'India'],
  minStipend: 5000, // INR per month
  jobsFile: 'jobs_found.csv',
  screenshotsDir: 'screenshots'
};

// Ensure screenshots directory exists
if (!fs.existsSync(CONFIG.screenshotsDir)) {
  fs.mkdirSync(CONFIG.screenshotsDir);
}

// Helper: Check if job matches criteria
function matchesFilters(jobTitle, jobDesc, company) {
  const text = `${jobTitle} ${jobDesc} ${company}`.toLowerCase();
  const hasKeyword = CONFIG.keywords.some(kw => text.includes(kw.toLowerCase()));
  return hasKeyword;
}

// Helper: Save to CSV
function saveToCSV(jobs) {
  if (jobs.length === 0) return;

  const headers = ['Title', 'Company', 'Location', 'Stipend', 'URL', 'Posted'];
  const rows = jobs.map(job => [
    job.title,
    job.company,
    job.location,
    job.stipend || 'N/A',
    job.url,
    new Date().toISOString()
  ]);

  // Check if file exists to avoid duplicate headers
  const fileExists = fs.existsSync(CONFIG.jobsFile);
  const csv = [
    !fileExists ? headers.join(',') : '',
    ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
  ].filter(Boolean).join('\n');

  fs.appendFileSync(CONFIG.jobsFile, csv + '\n');
  console.log(`✅ Saved ${jobs.length} jobs to ${CONFIG.jobsFile}`);
}

// Scraper for Workable.com
async function scrapeWorkable(browser) {
  console.log('\n🔍 Scraping Workable...');
  const jobs = [];

  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(15000);

    // Search for internships on Workable
    const searchUrl = 'https://www.workable.com/j/?query=internship&l=India';
    console.log(`📍 Visiting: ${searchUrl}`);
    
    await page.goto(searchUrl, { waitUntil: 'networkidle2' });
    await page.screenshot({ path: `${CONFIG.screenshotsDir}/workable_1.png` });

    // Wait for job listings to load
    await page.waitForSelector('[data-testid="job-item"], .job-listing-item', { timeout: 5000 }).catch(() => null);

    // Extract job listings
    const jobElements = await page.$$('[data-testid="job-item"], .job-listing-item, a[href*="/jobs/"]');
    console.log(`Found ${jobElements.length} job elements on page`);

    for (let i = 0; i < Math.min(jobElements.length, 20); i++) {
      try {
        const jobLink = await jobElements[i].evaluate(el => {
          return el.href || el.querySelector('a')?.href;
        });

        if (!jobLink || !jobLink.includes('workable')) continue;

        const page2 = await browser.newPage();
        page2.setDefaultTimeout(10000);

        try {
          await page2.goto(jobLink, { waitUntil: 'networkidle2' });
          
          // Extract job details
          const jobData = await page2.evaluate(() => {
            const title = document.querySelector('h1, .job-title')?.textContent?.trim() || '';
            const company = document.querySelector('[data-testid="job-company"], .company-name')?.textContent?.trim() || '';
            const description = document.body.innerText;
            const location = document.querySelector('[data-testid="job-location"], .location')?.textContent?.trim() || '';
            
            // Crude stipend extraction (look for numbers followed by "INR" or "₹")
            const stipendMatch = description.match(/₹?\s*(\d+,?\d*)\s*(?:INR|per month|month)/i);
            const stipend = stipendMatch ? parseInt(stipendMatch[1].replace(/,/g, '')) : null;

            return { title, company, description, location, stipend };
          });

          if (matchesFilters(jobData.title, jobData.description, jobData.company)) {
            jobs.push({
              title: jobData.title,
              company: jobData.company,
              location: jobData.location || 'Not specified',
              stipend: jobData.stipend,
              url: jobLink,
              source: 'Workable'
            });
            console.log(`✓ Found: ${jobData.title} @ ${jobData.company}`);
          }
        } finally {
          await page2.close();
        }
      } catch (err) {
        console.log(`⚠️ Error processing job ${i}: ${err.message}`);
      }
    }

    await page.close();
  } catch (err) {
    console.error(`❌ Workable scrape failed: ${err.message}`);
  }

  return jobs;
}

// Scraper for AngelList (if accessible)
async function scrapeAngelList(browser) {
  console.log('\n🔍 Scraping AngelList...');
  const jobs = [];

  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(15000);

    const searchUrl = 'https://angel.co/jobs?keywords=internship&locations=Bangalore,India';
    console.log(`📍 Visiting: ${searchUrl}`);
    
    await page.goto(searchUrl, { waitUntil: 'networkidle2' });
    await page.screenshot({ path: `${CONFIG.screenshotsDir}/angellist_1.png` });

    // AngelList job links
    const jobLinks = await page.$$eval('a[href*="/jobs/"]', links => 
      links.slice(0, 15).map(link => link.href)
    ).catch(() => []);

    console.log(`Found ${jobLinks.length} potential job links`);

    for (const jobLink of jobLinks) {
      try {
        const page2 = await browser.newPage();
        page2.setDefaultTimeout(10000);

        try {
          await page2.goto(jobLink, { waitUntil: 'networkidle2' });
          
          const jobData = await page2.evaluate(() => {
            const title = document.querySelector('h1')?.textContent?.trim() || '';
            const company = document.querySelector('[data-testid="company-name"], .company')?.textContent?.trim() || '';
            const description = document.body.innerText;
            const location = document.querySelector('.location')?.textContent?.trim() || '';

            return { title, company, description, location };
          });

          if (matchesFilters(jobData.title, jobData.description, jobData.company)) {
            jobs.push({
              title: jobData.title,
              company: jobData.company,
              location: jobData.location || 'Remote',
              stipend: null,
              url: jobLink,
              source: 'AngelList'
            });
            console.log(`✓ Found: ${jobData.title} @ ${jobData.company}`);
          }
        } finally {
          await page2.close();
        }
      } catch (err) {
        console.log(`⚠️ Error processing AngelList job: ${err.message}`);
      }
    }

    await page.close();
  } catch (err) {
    console.error(`❌ AngelList scrape failed: ${err.message}`);
  }

  return jobs;
}

// Main runner
async function main() {
  console.log('🚀 Job Scraper Started');
  console.log(`Keywords: ${CONFIG.keywords.join(', ')}`);
  console.log(`Min Stipend: ₹${CONFIG.minStipend}/month\n`);

  let browser;
  try {
    browser = await puppeteer.launch({
      headless: 'new',
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    const allJobs = [];

    // Run both scrapers
    const workableJobs = await scrapeWorkable(browser);
    allJobs.push(...workableJobs);

    const angelListJobs = await scrapeAngelList(browser);
    allJobs.push(...angelListJobs);

    // Filter by stipend
    const filteredJobs = allJobs.filter(job => !job.stipend || job.stipend >= CONFIG.minStipend);

    console.log(`\n📊 Summary:`);
    console.log(`Total jobs found: ${allJobs.length}`);
    console.log(`Matching criteria: ${filteredJobs.length}`);

    if (filteredJobs.length > 0) {
      saveToCSV(filteredJobs);
      console.log(`\n✨ Top matches:`);
      filteredJobs.slice(0, 5).forEach(job => {
        console.log(`  • ${job.title} @ ${job.company} (${job.location})`);
      });
    }

  } catch (err) {
    console.error('❌ Scraper error:', err);
  } finally {
    if (browser) await browser.close();
  }
}

main();
