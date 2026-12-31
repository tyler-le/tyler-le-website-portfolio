const assert = require('node:assert/strict');
const { chromium, webkit } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const url = process.env.PORTFOLIO_URL || 'http://127.0.0.1:4387/';

async function verify(browser, width, height, mobile, javaScriptEnabled = true) {
  const page = await browser.newPage({
    viewport: { width, height }, isMobile: mobile, hasTouch: mobile,
    javaScriptEnabled, reducedMotion: 'reduce'
  });
  const errors = [];
  page.setDefaultTimeout(6000);
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    if (response.status() >= 400) errors.push(response.url());
  });
  const activate = async selector => {
    const link = page.locator(selector);
    if (mobile) await link.tap();
    else {
      await link.focus();
      await page.keyboard.press('Enter');
    }
  };
  try {
    await page.goto(url);
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    const role = await page.locator('.identity p').boundingBox();
    assert.ok(role.y + role.height < height);
    const arrow = await page.locator('.scroll').boundingBox();
    assert.ok(arrow && arrow.y + arrow.height <= height);
    const social = await page.locator('.social').boundingBox();
    assert.ok(social.x + social.width <= arrow.x);
    assert.ok((await page.locator('#experience').boundingBox()).y <= height + 1);
    assert.equal(await page.locator('.portrait img').count(), 1);
    assert.ok(await page.locator('#sculpture').isVisible());
    assert.ok(await page.locator('#sculpture').evaluate(image => image.decode().then(() => image.naturalWidth > 0)));
    assert.equal(await page.locator('.portraits').count(), 0);
    const pdf = await page.request.get(new URL(await page.locator('.resume').getAttribute('href'), url).href);
    assert.equal((await pdf.body()).subarray(0, 5).toString(), '%PDF-');

    if (javaScriptEnabled) {
      assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
    }

    await activate('header a[href="#experience"]');
    await page.waitForURL('**/#experience');
    for (const id of ['google', 'coursera', 'amazon', 'general-atomics', 'cardea', 'education']) {
      const entry = page.locator('#' + id);
      if (await entry.getAttribute('open') === null) await activate('#' + id + ' summary');
      assert.ok(await entry.locator('p').first().isVisible());
      if (javaScriptEnabled) {
        assert.equal(await page.locator('#experience details[open]').count(), 1);
        assert.equal(await page.locator('#experience details[open]').getAttribute('id'), id);
        await activate('#' + id + ' summary');
        assert.equal(await page.locator('#experience details[open]').count(), 0);
        await activate('#' + id + ' summary');
        assert.equal(await page.locator('#experience details[open]').getAttribute('id'), id);
      }
    }

    await activate('header a[href="#project"]');
    for (const link of await page.locator('.previews a').all()) {
      const path = await link.getAttribute('href');
      if (!javaScriptEnabled) {
        assert.ok((await page.request.get(new URL(path, url).href)).ok());
        continue;
      }
      await link.click();
      const current = await page.locator('.capture').getAttribute('href');
      assert.equal(new URL(current, url).href, new URL(path, url).href);
      await page.locator('.capture img').evaluate(async image => image.decode());
      assert.equal(await link.getAttribute('aria-current'), 'true');
    }

    await activate('header a[href="#contact"]');
    await page.waitForURL('**/#contact');
    assert.equal(await page.locator('footer .text-link').getAttribute('href'), 'mailto:le.tyler.h@gmail.com');
    await activate('.top');
    await page.waitForURL('**/#home');
    if (javaScriptEnabled) {
      await page.goto(url + '#coursera');
      await page.locator('#coursera p').first().waitFor();
    }
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    assert.deepEqual(errors, []);
    console.log(browser.browserType().name(), width, height, javaScriptEnabled ? 'interactive' : 'no JS', 'passed');
  } finally {
    await page.close();
  }
}

(async () => {
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch();
    try {
      await verify(browser, 1440, 900, false);
      await verify(browser, 390, 844, true);
      await verify(browser, 320, 640, true);
      await verify(browser, 320, 640, true, false);
    } finally {
      await browser.close();
    }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
