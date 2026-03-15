const express = require('express');
const { chromium } = require('playwright');

const app = express();
app.use(express.json());

const PORT = 3000;

async function typeIntoClaude(text, send = false) {
  const browser = await chromium.connectOverCDP('http://localhost:9222');

  try {
    const contexts = browser.contexts();
    const allPages = [];
    for (const ctx of contexts) {
      allPages.push(...ctx.pages());
    }

    // Find the main Claude page
    const page = allPages.find(p => p.url().includes('claude.ai')) || allPages[0];
    if (!page) throw new Error('Claude page not found');

    await page.waitForTimeout(1000);

    // Find input box
    const selectors = [
      'div[contenteditable="true"]',
      '[data-placeholder]',
      'p[data-placeholder]',
      'textarea',
      '[role="textbox"]',
    ];

    let input = null;
    for (const selector of selectors) {
      try {
        input = await page.waitForSelector(selector, { timeout: 3000 });
        if (input) break;
      } catch { }
    }

    if (!input) throw new Error('Input box not found in Claude');

    // Click and type
    await input.click();
    await page.waitForTimeout(300);
    await page.keyboard.type(text, { delay: 30 });

    // Send if requested
    if (send) {
      await page.waitForTimeout(300);
      await page.keyboard.press('Enter');
    }

    return { success: true, typed: text, sent: send };

  } finally {
    await browser.close();
  }
}

// POST /type
// Body: { "text": "your message here", "send": true/false }
app.post('/type', async (req, res) => {
  const { text, send = false } = req.body;

  if (!text) {
    return res.status(400).json({ error: 'text is required in request body' });
  }

  try {
    console.log(`Typing: "${text}" | Send: ${send}`);
    const result = await typeIntoClaude(text, send);
    res.json(result);
  } catch (err) {
    console.error('Error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// GET /health
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Claude Desktop API is running' });
});

app.listen(PORT, () => {
  console.log(`✅ Claude Desktop API running on http://localhost:${PORT}`);
  console.log(`\nUsage:`);
  console.log(`  POST http://localhost:${PORT}/type`);
  console.log(`  Body: { "text": "Hello Claude!", "send": false }`);
  console.log(`\n  Set "send": true to also press Enter and send the message`);
});