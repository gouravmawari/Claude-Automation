const { chromium } = require('playwright');

async function main() {
  console.log('Connecting to Claude Desktop via CDP...');

  // Connect to already-running Claude Desktop
  const browser = await chromium.connectOverCDP('http://localhost:9222');
  console.log('Connected!');

  // Get all contexts and pages
  const contexts = browser.contexts();
  console.log(`Found ${contexts.length} context(s)`);

  const allPages = [];
  for (const ctx of contexts) {
    allPages.push(...ctx.pages());
  }

  console.log(`Found ${allPages.length} page(s):`);
  allPages.forEach((p, i) => console.log(`  ${i}: ${p.url()}`));

  // Find the main Claude page (claude.ai/new or claude.ai/chat)
  const page = allPages.find(p => p.url().includes('claude.ai')) || allPages[0];
  console.log(`\nUsing page: ${page.url()}`);

  // Take screenshot before
  await page.screenshot({ path: 'before.png' });
  console.log('Screenshot saved: before.png');

  // Wait for page to be ready
  await page.waitForTimeout(2000);

  // Find the input box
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
      if (input) {
        console.log(`✅ Found input with: ${selector}`);
        break;
      }
    } catch {
      console.log(`❌ Not found: ${selector}`);
    }
  }

  if (!input) {
    console.log('Input not found - check before.png to see what the page looks like');
    await browser.close();
    return;
  }

  // Click to focus
  await input.click();
  await page.waitForTimeout(300);

  // Type the message
  await page.keyboard.type('Hello! This was typed by Playwright via CDP while Claude could be minimized!', { delay: 50 });
  console.log('✅ Typed successfully!');

  // Screenshot after typing
  await page.screenshot({ path: 'typed.png' });
  console.log('Screenshot saved: typed.png');

  console.log('\n✅ Done! The text is typed but NOT sent (Enter is commented out)');
  console.log('Uncomment the Enter line to actually send the message');

  // Uncomment to send:
  // await page.keyboard.press('Enter');

  await page.waitForTimeout(2000);
  await browser.close();
}

main().catch(console.error);