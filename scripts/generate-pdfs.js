const fs = require('fs');
const path = require('path');
const express = require('express');
const puppeteer = require('puppeteer');

(async () => {
  const projectRoot = path.resolve(__dirname, '..');
  const outDir = path.join(projectRoot, 'static', 'pdfs');
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

  const app = express();
  app.use(express.static(projectRoot));

  const server = app.listen(8000, () => console.log('Static server started at http://localhost:8000'));

  const browser = await puppeteer.launch({ headless: true });
  try {
    const page = await browser.newPage();
    // allow larger viewport for full A4 rendering
    await page.setViewport({ width: 1200, height: 1600 });

    await page.goto('http://localhost:8000/index.html', { waitUntil: 'networkidle2' });

    // wait until app is available
    await page.waitForFunction('window.app && window.app.employees && window.app.employees.length > 0', { timeout: 10000 });

    const employees = await page.evaluate(() => window.app.employees);
    console.log(`Found ${employees.length} employees`);

    for (const emp of employees) {
      console.log(`Generating PDF for ${emp.surname}_${emp.name}`);
      // call exportEmployeeToPDF with returnDataUri option
      const dataUri = await page.evaluate(async (id) => {
        // calls the app's exportEmployeeToPDF with returnDataUri option
        return await window.app.exportEmployeeToPDF(id, { returnDataUri: true });
      }, emp.id);

      if (!dataUri) {
        console.warn(`No dataUri returned for ${emp.surname}_${emp.name}, skipping`);
        continue;
      }

      // dataUri looks like: data:application/pdf;base64,....
      const matches = dataUri.match(/^data:(.+);base64,(.+)$/);
      if (!matches) {
        console.warn('Unexpected data uri format for', emp.surname, emp.name);
        continue;
      }
      const base64 = matches[2];
      const buffer = Buffer.from(base64, 'base64');
      const safeSurname = emp.surname ? emp.surname.replace(/[^a-zA-Z0-9-_\u0400-\u04FF]/g, '_') : 'unknown';
      const safeName = emp.name ? emp.name.replace(/[^a-zA-Z0-9-_\u0400-\u04FF]/g, '_') : 'unknown';
      const fileName = `Личное_дело_${safeSurname}_${safeName}.pdf`;
      const outPath = path.join(outDir, fileName);
      fs.writeFileSync(outPath, buffer);
      console.log('Saved', outPath);
    }

    console.log('All done');
  } catch (err) {
    console.error('Error during generation', err);
  } finally {
    await browser.close();
    server.close();
  }
})();
