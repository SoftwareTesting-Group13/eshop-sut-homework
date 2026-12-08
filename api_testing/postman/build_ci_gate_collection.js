const fs = require('fs');
const path = require('path');

const withRegressionFail = process.argv.includes('--with-regression-fail');

const sourcePath = path.resolve(__dirname, 'EShop_HW06_23120273.postman_collection.json');
const outputPath = path.resolve(__dirname, 'EShop_HW06_CI_Gate_23120273.postman_collection.json');

if (!fs.existsSync(sourcePath)) {
  throw new Error(`Source collection not found at ${sourcePath}`);
}

const source = JSON.parse(fs.readFileSync(sourcePath, 'utf8'));

const SELECTED_BY_FOLDER = [
  {
    folderName: '01 - FR-02 Login (POST /api/login)',
    ids: withRegressionFail
      ? ['FR02-TC01', 'FR02-TC03', 'FR02-TC09', 'FR02-TC17', 'FR02-TC28', 'FR02-TC29', 'FR02-TC37']
      : ['FR02-TC01', 'FR02-TC03', 'FR02-TC09', 'FR02-TC17', 'FR02-TC28', 'FR02-TC29']
  },
  {
    folderName: '02 - FR-08 Checkout (POST /api/checkout)',
    ids: ['FR08-TC01', 'FR08-TC12', 'FR08-TC16', 'FR08-TC23', 'FR08-TC24', 'FR08-TC31']
  },
  {
    folderName: '03 - FR-15 Products (POST/PUT/DELETE /api/products)',
    ids: ['FR15-TC01', 'FR15-TC02', 'FR15-TC18', 'FR15-TC24', 'FR15-TC25', 'FR15-TC39']
  }
];

const ciFolders = SELECTED_BY_FOLDER.map(({ folderName, ids }) => {
  const folder = (source.item || []).find((f) => f.name === folderName);
  if (!folder) {
    throw new Error(`Folder "${folderName}" not found in ${sourcePath}`);
  }
  const pickedItems = ids.map((tcId) => {
    const found = (folder.item || []).find((it) => it.name && it.name.startsWith(`${tcId} -`));
    if (!found) {
      throw new Error(`Test case "${tcId}" not found in folder "${folderName}"`);
    }
    return JSON.parse(JSON.stringify(found));
  });
  return {
    name: folder.name,
    description: `${pickedItems.length} CI Regression Gate test cases extracted from ${folder.name}.`,
    item: pickedItems
  };
});

const totalCount = ciFolders.reduce((sum, f) => sum + f.item.length, 0);
const modeLabel = withRegressionFail
  ? 'Sample Commit 2 — Regression Fail Gate (18 Pass + 1 Security Fail: FR02-TC37)'
  : 'Sample Commit 1 — All-Passing Baseline Gate (18/18 Pass)';

const ciCollection = {
  info: {
    name: 'EShop API CI Regression Gate — HW06 (23120273)',
    description: `CI/CD Regression Gate extracted from EShop_HW06_23120273.postman_collection.json. Mode: ${modeLabel}. Preserves Collection-level Pre-request Script injecting X-Student-Id: 23120273.`,
    schema: source.info.schema
  },
  variable: source.variable,
  event: source.event,
  item: ciFolders
};

fs.writeFileSync(outputPath, JSON.stringify(ciCollection, null, 2), 'utf8');
console.log(`Built ${outputPath}`);
console.log(`Mode: ${modeLabel}`);
console.log(`Folders: ${ciFolders.length} | Total requests: ${totalCount} (${ciFolders.map((f) => `${f.name.slice(0, 10)}=${f.item.length}`).join(', ')})`);
