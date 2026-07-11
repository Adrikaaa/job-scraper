const nodemailer = require('nodemailer');

// Configure with your email (Gmail or other)
// For Gmail: Generate app-specific password in Security settings
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER || 'your-email@gmail.com',
    pass: process.env.EMAIL_PASSWORD || 'your-app-password'
  }
});

// Send email alert with new jobs
async function sendJobAlert(jobs, recipientEmail) {
  if (!jobs || jobs.length === 0) {
    console.log('No new jobs to email');
    return;
  }

  // Format jobs as HTML
  const jobsHTML = jobs.map(job => `
    <tr>
      <td style="padding: 10px; border-bottom: 1px solid #ddd;">
        <strong><a href="${job.url}" style="color: #007bff; text-decoration: none;">${job.title}</a></strong><br/>
        <small>${job.company} • ${job.location}</small>
      </td>
      <td style="padding: 10px; border-bottom: 1px solid #ddd;">
        ${job.stipend ? `₹${job.stipend}/month` : 'Not specified'}
      </td>
    </tr>
  `).join('');

  const htmlContent = `
    <h2>🎯 New Internship Matches Found!</h2>
    <p>Found <strong>${jobs.length}</strong> internship opportunities matching your criteria:</p>
    
    <table style="width: 100%; border-collapse: collapse;">
      <thead>
        <tr style="background-color: #f8f9fa;">
          <th style="padding: 10px; text-align: left;">Position</th>
          <th style="padding: 10px; text-align: left;">Stipend</th>
        </tr>
      </thead>
      <tbody>
        ${jobsHTML}
      </tbody>
    </table>

    <p style="margin-top: 20px; font-size: 12px; color: #666;">
      ⏰ Scrape completed: ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}<br/>
      📊 Full results available in your CSV file
    </p>
  `;

  const mailOptions = {
    from: process.env.EMAIL_USER || 'your-email@gmail.com',
    to: recipientEmail,
    subject: `🚀 ${jobs.length} New Internships Found (${new Date().toLocaleDateString()})`,
    html: htmlContent
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`✉️  Email sent to ${recipientEmail}`);
  } catch (error) {
    console.error('❌ Email failed:', error.message);
  }
}

module.exports = { sendJobAlert };
