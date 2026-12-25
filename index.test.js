const test = require('node:test');
const assert = require('node:assert');
const { matchesRole, monthlyStipend, parseWorkable, filterJobs } = require('./index');

test('keeps AI, software and full stack roles', () => {
  for (const t of ['Artificial Intelligence (AI)', 'AI/ML', 'Machine Learning', 'Software Developer', 'Python Development',
    '.NET Development', 'Full Stack Development', 'Full-Stack Developer Intern', 'MERN Stack', 'AI Agent Development'])
    assert.ok(matchesRole(t), t);
});

test('drops senior and unrelated roles', () => {
  for (const t of ['Senior Fullstack Engineer', 'Sr. Software Engineer', 'Lead AI Engineer', 'Staff Product Manager, AI', 'HR Internship',
    'AI Stylist', 'AI Video Editor', 'B2B Sales & Business Development (AI)', '3D Animation Internship'])
    assert.ok(!matchesRole(t), t);
});

test('Workable jobs must say intern in the title', () => {
  const job = title => ({ title, url: title });
  const kept = parseWorkable({ jobs: [job('Software Engineer'), job('Internal Tools Software Engineer'), job('AI Intern')] });
  assert.deepStrictEqual(kept.map(j => j.title), ['AI Intern']);
});

test('reads stipends and removes low ones and duplicates', () => {
  assert.strictEqual(monthlyStipend('₹ 8,000 - 10,000 /month'), 10000);
  assert.strictEqual(monthlyStipend('Unpaid'), 0);
  assert.strictEqual(monthlyStipend('₹ 10,000 lump sum'), null);
  const job = (url, stipend) => ({ title: 'AI', url, stipend });
  assert.deepStrictEqual(filterJobs([job('a', '₹ 9,000 /month'), job('a', '₹ 9,000 /month'), job('b', '₹ 2,000 /month'), job('c', '')])
    .map(j => j.url), ['a', 'c']);
});
