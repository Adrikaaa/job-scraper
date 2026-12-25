const cheerio = require('cheerio');
const fs = require('fs');

// Config: edit this part to change what gets searched
const CONFIG = {
  // Internshala category pages (https://internshala.com/internships/<name>/)
  internshalaPages: [
    'artificial-intelligence-ai-internship',
    'machine-learning-internship',
    'software-development-internship',
    'full-stack-development-internship'
  ],
  // Workable searches
  workableQueries: ['internship', 'ai intern', 'machine learning intern', 'software developer intern', 'full stack intern'],
  workableLocation: 'India',
  minStipend: 5000, // INR per month; jobs with no stated stipend are kept
  jobsFile: 'jobs_found.csv'
};

// The title must match one of these roles...
const ROLES = [
  // AI
  /\b(ai|ml|artificial intelligence|machine learning|deep learning|data scien\w*|computer vision|nlp|llms?|prompt engineer\w*)\b/i,
  // Software developer
  /\b(software|sde|swe|python|java|javascript|node(\.?js)?|react(\.?js)?|angular|app develop\w*|web develop\w*|back[- ]?end|front[- ]?end)\b|\.net\b/i,
  // Full stack
  /\b(full[- ]?stack|mern|mean stack)\b/i
];

// ...and none of these: senior roles, and non-technical jobs that only mention AI
const EXCLUDED = /\b(senior|sr|lead|staff|principal|manager|head|director|sales|business development|marketing|recruit\w*|hr|talent|stylist|video|content|creator|coordinator|course|academic|operations|support|animation)\b/i;

const INTERN = /\b(intern|interns|internship|internships)\b/i;

function matchesRole(title) {
  return ROLES.some(role => role.test(title)) && !EXCLUDED.test(title);
}

function clean(text) {
  return (text || '').replace(/\s+/g, ' ').trim();
}

// "₹ 8,000 - 10,000 /month" -> 10000, "Unpaid" -> 0, anything else -> null (unknown)
function monthlyStipend(text) {
  if (/unpaid/i.test(text)) return 0;
  if (!/₹.*\/\s*month/i.test(text)) return null;
  const amounts = text.split(/\/\s*month/i)[0].match(/\d[\d,]*/g);
  return amounts ? Math.max(...amounts.map(a => Number(a.replace(/,/g, '')))) : null;
}

async function get(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; job-scraper)' },
    signal: AbortSignal.timeout(30000)
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res;
}

// Everything listed on these pages is an internship, so only the role is checked
function parseInternshala(html) {
  const $ = cheerio.load(html);
  return $('.individual_internship[employment_type="internship"]').map((_, el) => {
    const card = $(el);
    const link = card.find('a.job-title-href').first();
    return {
      title: clean(link.text()),
      company: clean(card.find('.company-name').first().text()),
      location: clean(card.find('.locations').first().text()) || 'Not specified',
      stipend: clean(card.find('.stipend').first().text()),
      url: new URL(link.attr('href') || '', 'https://internshala.com').href,
      source: 'Internshala'
    };
  }).get().filter(job => job.title);
}

// Workable search also returns ordinary jobs, so the title must say "intern"
function parseWorkable(data) {
  return data.jobs.filter(job => INTERN.test(job.title)).map(job => ({
    title: clean(job.title),
    company: clean(job.company?.title),
    location: (job.locations || []).join(' / ') || 'Not specified',
    stipend: '',
    url: job.url,
    source: 'Workable'
  }));
}

function filterJobs(jobs) {
  const seen = new Set();
  return jobs.filter(job => {
    const stipend = monthlyStipend(job.stipend);
    if (!matchesRole(job.title) || (stipend !== null && stipend < CONFIG.minStipend)) return false;
    if (seen.has(job.url)) return false;
    seen.add(job.url);
    return true;
  });
}

// Adds only jobs that are not in the file yet; returns the ones added
function saveToCSV(jobs, file = CONFIG.jobsFile) {
  const exists = fs.existsSync(file);
  const saved = exists ? fs.readFileSync(file, 'utf8') : '';
  const newJobs = jobs.filter(job => !saved.includes(`"${job.url}"`));
  if (newJobs.length === 0) return newJobs;

  const now = new Date().toISOString();
  const rows = newJobs.map(job =>
    [job.title, job.company, job.location, job.stipend || 'N/A', job.url, now, job.source]
      .map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','));
  // The BOM makes Excel show the ₹ sign correctly
  if (!exists) rows.unshift('\uFEFFTitle,Company,Location,Stipend,URL,Found On,Source');
  fs.appendFileSync(file, rows.join('\n') + '\n');
  return newJobs;
}

async function main() {
  console.log('🚀 Internship scraper started');

  const sources = [
    ...CONFIG.internshalaPages.map(page => ({
      name: `Internshala: ${page}`,
      run: async () => parseInternshala(await (await get(`https://internshala.com/internships/${page}/`)).text())
    })),
    ...CONFIG.workableQueries.map(query => ({
      name: `Workable: ${query}`,
      run: async () => parseWorkable(await (await get('https://jobs.workable.com/api/v1/jobs?' +
        new URLSearchParams({ query, location: CONFIG.workableLocation }))).json())
    }))
  ];

  const allJobs = [];
  let failed = 0;
  for (const source of sources) {
    try {
      const jobs = await source.run();
      console.log(`🔍 ${source.name}: ${jobs.length} internships`);
      allJobs.push(...jobs);
    } catch (err) {
      failed++;
      console.error(`❌ ${source.name} failed: ${err.message}`);
    }
    await new Promise(resolve => setTimeout(resolve, 1000)); // be gentle with the sites
  }

  const matches = filterJobs(allJobs);
  const added = saveToCSV(matches);
  console.log(`\n📊 ${matches.length} matching internships, ${added.length} new in ${CONFIG.jobsFile}`);
  added.slice(0, 10).forEach(job => console.log(`  • ${job.title} @ ${job.company} (${job.location})`));

  // Turn the GitHub run red instead of quietly saving nothing
  if (failed === sources.length || allJobs.length === 0) {
    console.error('❌ No internships could be read from any site');
    process.exitCode = 1;
  }
}

if (require.main === module) main();

module.exports = { matchesRole, monthlyStipend, parseInternshala, parseWorkable, filterJobs, saveToCSV };
