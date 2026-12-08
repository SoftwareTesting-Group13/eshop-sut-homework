const fs = require('fs');
const path = require('path');

const COMMON_PRE_HELPERS = [
  "const baseUrl = pm.environment.get('baseUrl') || pm.collectionVariables.get('baseUrl') || 'http://localhost:3000';",
  "const studentId = pm.environment.get('StudentID') || pm.collectionVariables.get('StudentID') || '23120273';",
  "const runId = pm.collectionVariables.get('run_id') || String(Date.now());",
  "const userEmailDefault = pm.environment.get('userEmail') || 'test@eshop.com';",
  "const userPassDefault = pm.environment.get('userPassword') || 'Test1234!';",
  "const adminEmailDefault = pm.environment.get('adminEmail') || 'admin@eshop.com';",
  "const adminPassDefault = pm.environment.get('adminPassword') || 'Admin123!';",
  "function sendJson(method, urlPath, bodyObj, token, cb) {",
  "  const headers = { 'X-Student-Id': studentId };",
  "  if (bodyObj !== null && bodyObj !== undefined) headers['Content-Type'] = 'application/json';",
  "  if (token) headers['Authorization'] = 'Bearer ' + token;",
  "  const req = { url: baseUrl + urlPath, method: method, header: headers };",
  "  if (bodyObj !== null && bodyObj !== undefined) {",
  "    req.body = { mode: 'raw', raw: JSON.stringify(bodyObj) };",
  "  }",
  "  pm.sendRequest(req, cb);",
  "}",
  "function loginAccount(email, password, cb) {",
  "  sendJson('POST', '/api/login', { email: email, password: password }, null, function (err, res) {",
  "    let data = {};",
  "    try { data = res ? res.json() : {}; } catch (e) { data = {}; }",
  "    cb(data.token || '', data.user || null, res ? res.code : 0);",
  "  });",
  "}",
  "function ensureAdminToken(cb) {",
  "  const cached = pm.collectionVariables.get('fr15_admin_token');",
  "  if (cached) return cb(cached);",
  "  loginAccount(adminEmailDefault, adminPassDefault, function (token) {",
  "    pm.collectionVariables.set('fr15_admin_token', token);",
  "    cb(token);",
  "  });",
  "}",
  "function ensureUserToken(cb) {",
  "  const cached = pm.collectionVariables.get('fr15_user_token');",
  "  if (cached) return cb(cached);",
  "  loginAccount(userEmailDefault, userPassDefault, function (token) {",
  "    pm.collectionVariables.set('fr15_user_token', token);",
  "    cb(token);",
  "  });",
  "}",
  "function createTempProduct(adminToken, payload, cb) {",
  "  sendJson('POST', '/api/products', payload, adminToken, function (err, res) {",
  "    let data = {};",
  "    try { data = res ? res.json() : {}; } catch (e) { data = {}; }",
  "    cb(data.id, res ? res.code : 0, data);",
  "  });",
  "}"
];

const COMMON_TEST_HELPERS = [
  "function safeJson() {",
  "  try { return pm.response.json(); } catch (e) { return null; }",
  "}",
  "const baseUrl = pm.environment.get('baseUrl') || pm.collectionVariables.get('baseUrl') || 'http://localhost:3000';",
  "const studentId = pm.environment.get('StudentID') || pm.collectionVariables.get('StudentID') || '23120273';",
  "const adminToken = pm.collectionVariables.get('fr15_admin_token') || '';",
  "function fetchJson(method, urlPath, token, cb) {",
  "  const headers = { 'X-Student-Id': studentId };",
  "  if (token) headers['Authorization'] = 'Bearer ' + token;",
  "  pm.sendRequest({ url: baseUrl + urlPath, method: method, header: headers }, cb);",
  "}",
  "function cleanupProduct(id, cb) {",
  "  const numId = Number(id);",
  "  if (!Number.isInteger(numId) || numId <= 5) {",
  "    if (cb) cb();",
  "    return;",
  "  }",
  "  fetchJson('DELETE', '/api/products/' + numId, adminToken, function () {",
  "    if (cb) cb();",
  "  });",
  "}",
  "function cleanupProductList(ids, idx, cb) {",
  "  if (!Array.isArray(ids) || idx >= ids.length) {",
  "    if (cb) cb();",
  "    return;",
  "  }",
  "  cleanupProduct(ids[idx], function () {",
  "    cleanupProductList(ids, idx + 1, cb);",
  "  });",
  "}",
  "const jsonData = safeJson();"
];

function parseUrl(rawUrl) {
  const withoutBase = rawUrl.replace('{{baseUrl}}', '');
  const [pathPart, queryPart] = withoutBase.split('?');
  const segments = pathPart.split('/').filter(Boolean);
  const urlObj = {
    raw: rawUrl,
    host: ['{{baseUrl}}'],
    path: segments
  };
  if (queryPart) {
    urlObj.query = queryPart.split('&').map((pair) => {
      const idx = pair.indexOf('=');
      return idx === -1
        ? { key: pair, value: '' }
        : { key: pair.slice(0, idx), value: pair.slice(idx + 1) };
    });
  }
  return urlObj;
}

function makeItem({
  id,
  title,
  description,
  method = 'POST',
  rawUrl = '{{baseUrl}}/api/products',
  headers = [
    { key: 'Content-Type', value: 'application/json' },
    { key: 'Authorization', value: 'Bearer {{fr15_admin_token}}' }
  ],
  rawBody = null,
  jsonLanguage = true,
  prerequest = [],
  tests = []
}) {
  const events = [];
  if (prerequest && prerequest.length > 0) {
    events.push({
      listen: 'prerequest',
      script: { type: 'text/javascript', exec: prerequest }
    });
  }
  events.push({
    listen: 'test',
    script: { type: 'text/javascript', exec: [...COMMON_TEST_HELPERS, ...tests] }
  });

  const request = {
    method,
    header: headers,
    url: parseUrl(rawUrl),
    description
  };

  if (rawBody !== null && rawBody !== undefined) {
    request.body = { mode: 'raw', raw: rawBody };
    if (jsonLanguage) {
      request.body.options = { raw: { language: 'json' } };
    }
  }

  return {
    name: `${id} - ${title}`,
    event: events,
    request,
    response: []
  };
}

function preEnsureAdmin(extraLines = []) {
  return [
    ...COMMON_PRE_HELPERS,
    'ensureAdminToken(function (adminToken) {',
    ...extraLines.map((l) => '  ' + l),
    '});'
  ];
}

function preAdminTempProduct(varName, payloadExpr, extraLines = []) {
  return [
    ...COMMON_PRE_HELPERS,
    'ensureAdminToken(function (adminToken) {',
    `  createTempProduct(adminToken, ${payloadExpr}, function (id) {`,
    `    pm.collectionVariables.set('${varName}', id);`,
    ...extraLines.map((l) => '    ' + l),
    '  });',
    '});'
  ];
}

function assertRejectedNoCreate(id, expectedCode, labelText) {
  return [
    `pm.test('${id}: Status code is ${expectedCode} ${labelText}', function () {`,
    `  pm.response.to.have.status(${expectedCode});`,
    '});',
    `pm.test('${id}: Error JSON has non-empty string error and no created product id', function () {`,
    "  pm.expect(jsonData, 'Response must be valid JSON').to.be.an('object');",
    "  pm.expect(jsonData.error).to.be.a('string').and.not.empty;",
    "  pm.expect(jsonData).to.not.have.property('id');",
    '});',
    'if (jsonData && jsonData.id) { cleanupProduct(jsonData.id); }'
  ];
}

const fr15Items = [
  // ==================== 1. DOMAIN PARTITIONS & BOUNDARY VALUES (TC01 - TC16) ====================
  makeItem({
    id: 'FR15-TC01',
    title: 'Happy path POST /api/products: Admin creates valid UTF-8 product',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Category: Domain Partitions & Boundary Values',
    prerequest: preEnsureAdmin(),
    rawBody: JSON.stringify(
      {
        name: 'Điện thoại iPhone 16 Pro — Chính hãng VN/A',
        price: 25000000,
        description: 'Màn hình OLED 120Hz, dung lượng 256GB',
        imageUrl: 'https://placehold.co/300x300/png?text=iPhone16',
        category_id: 1
      },
      null,
      2
    ),
    tests: [
      "pm.test('FR15-TC01: Status code is 200 OK', function () {",
      '  pm.response.to.have.status(200);',
      '});',
      "pm.test('FR15-TC01: Returns Product created message and positive integer id', function () {",
      "  pm.expect(jsonData).to.be.an('object');",
      "  pm.expect(jsonData.message).to.eql('Product created');",
      "  pm.expect(jsonData.id).to.be.a('number').and.above(0);",
      '  pm.expect(Number.isInteger(jsonData.id)).to.be.true;',
      '});',
      'if (jsonData && jsonData.id) {',
      '  const createdId = jsonData.id;',
      "  fetchJson('GET', '/api/products/' + createdId, adminToken, function (err, res) {",
      "    pm.test('FR15-TC01: GET /api/products/:id confirms UTF-8 name, price=25000000, category_id=1', function () {",
      '      pm.expect(err).to.be.null;',
      '      pm.expect(res.code).to.eql(200);',
      '      const p = res.json();',
      "      pm.expect(p.name).to.eql('Điện thoại iPhone 16 Pro — Chính hãng VN/A');",
      '      pm.expect(Number(p.price)).to.eql(25000000);',
      '      pm.expect(p.category_id).to.eql(1);',
      '    });',
      '    cleanupProduct(createdId);',
      '  });',
      '}'
    ]
  }),

  makeItem({
    id: 'FR15-TC02',
    title: 'Happy path PUT /api/products/:id: Admin updates temp product fields',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Category: Domain Partitions & Boundary Values',
    method: 'PUT',
    rawUrl: '{{baseUrl}}/api/products/{{fr15_tc02_id}}',
    prerequest: preAdminTempProduct(
      'fr15_tc02_id',
      "{ name: 'Temp TC02_' + runId, price: 25000000, description: 'Initial', imageUrl: 'https://placehold.co/300x300', category_id: 1 }"
    ),
    rawBody: JSON.stringify(
      {
        name: 'iPhone 16 Pro (Bản cập nhật)',
        price: 24500000,
        description: 'Đã giảm giá tháng 12',
        imageUrl: 'https://placehold.co/300x300/png?text=iPhone16v2',
        category_id: 1
      },
      null,
      2
    ),
    tests: [
      "pm.test('FR15-TC02: Status code is 200 OK with Product updated message', function () {",
      '  pm.response.to.have.status(200);',
      "  pm.expect(jsonData.message).to.eql('Product updated');",
      '});',
      "const targetId = pm.collectionVariables.get('fr15_tc02_id');",
      "fetchJson('GET', '/api/products/' + targetId, adminToken, function (err, res) {",
      "  pm.test('FR15-TC02: GET confirms updated name, price=24500000, description', function () {",
      '    pm.expect(err).to.be.null;',
      '    pm.expect(res.code).to.eql(200);',
      '    const p = res.json();',
      "    pm.expect(p.name).to.eql('iPhone 16 Pro (Bản cập nhật)');",
      '    pm.expect(Number(p.price)).to.eql(24500000);',
      "    pm.expect(p.description).to.eql('Đã giảm giá tháng 12');",
      '  });',
      '  cleanupProduct(targetId);',
      '});'
    ]
  }),

  makeItem({
    id: 'FR15-TC03',
    title: 'Happy path DELETE /api/products/:id: Admin deletes temp product & verifies 404',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Expected FAIL at post-check (server.js:161 returns 200 {} instead of 404)',
    method: 'DELETE',
    rawUrl: '{{baseUrl}}/api/products/{{fr15_tc03_id}}',
    headers: [{ key: 'Authorization', value: 'Bearer {{fr15_admin_token}}' }],
    prerequest: preAdminTempProduct(
      'fr15_tc03_id',
      "{ name: 'Temp TC03_' + runId, price: 120000, description: 'To delete', imageUrl: '', category_id: 1 }"
    ),
    tests: [
      "pm.test('FR15-TC03: DELETE returns 200 OK with Product deleted message', function () {",
      '  pm.response.to.have.status(200);',
      "  pm.expect(jsonData.message).to.eql('Product deleted');",
      '});',
      "const targetId = pm.collectionVariables.get('fr15_tc03_id');",
      "fetchJson('GET', '/api/products/' + targetId, adminToken, function (err, res) {",
      "  pm.test('FR15-TC03: Post-check GET deleted product must return 404 Not Found', function () {",
      '    pm.expect(err).to.be.null;',
      '    pm.expect(res.code).to.eql(404);',
      '  });',
      '});'
    ]
  }),

  makeItem({
    id: 'FR15-TC04',
    title: 'Boundary value: whitespace-only name ("   ") on POST /api/products',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Expected FAIL on current SUT (returns 200)',
    prerequest: preEnsureAdmin(),
    rawBody: JSON.stringify(
      { name: '   ', price: 100000, description: 'Mô tả', imageUrl: 'https://placehold.co/300x300', category_id: 1 },
      null,
      2
    ),
    tests: assertRejectedNoCreate('FR15-TC04', 400, 'Bad Request')
  }),

  makeItem({
    id: 'FR15-TC05',
    title: 'Missing required name field in POST /api/products',
    description: 'Source: AI-Generated (VALID) | Expected FAIL on current SUT (returns 200 saving name=null)',
    prerequest: preEnsureAdmin(),
    rawBody: JSON.stringify(
      { price: 100000, description: 'Thiếu tên SP', imageUrl: 'https://placehold.co/300x300', category_id: 1 },
      null,
      2
    ),
    tests: assertRejectedNoCreate('FR15-TC05', 400, 'Bad Request')
  }),

  makeItem({
    id: 'FR15-TC06',
    title: 'Upper boundary: name exceeds 255 chars (260 chars) per FR-15',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Expected FAIL on current SUT (returns 200)',
    prerequest: preEnsureAdmin(["pm.collectionVariables.set('fr15_tc06_long_name', 'P'.repeat(260));"]),
    rawBody: JSON.stringify(
      {
        name: '{{fr15_tc06_long_name}}',
        price: 100000,
        description: 'Kiểm tra biên 255',
        imageUrl: 'https://placehold.co/300x300',
        category_id: 1
      },
      null,
      2
    ),
    tests: assertRejectedNoCreate('FR15-TC06', 400, 'Bad Request')
  }),

  makeItem({
    id: 'FR15-TC07',
    title: 'Invalid boundary: negative price (-50000) violates price > 0 (FR-15)',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Expected FAIL on current SUT (returns 200)',
    prerequest: preEnsureAdmin(),
    rawBody: JSON.stringify(
      { name: 'SP giá âm', price: -50000, description: 'Test', imageUrl: 'https://placehold.co/300x300', category_id: 1 },
      null,
      2
    ),
    tests: assertRejectedNoCreate('FR15-TC07', 400, 'Bad Request')
  }),

  makeItem({
    id: 'FR15-TC08',
    title: 'Invalid type: price sent as string ("100000") instead of number',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Expected FAIL on current SUT (returns 200)',
    prerequest: preEnsureAdmin(),
    rawBody: JSON.stringify(
      { name: 'SP giá chuỗi', price: '100000', description: 'Test', imageUrl: 'https://placehold.co/300x300', category_id: 1 },
      null,
      2
    ),
    tests: assertRejectedNoCreate('FR15-TC08', 400, 'Bad Request')
  }),

  makeItem({
    id: 'FR15-TC09',
    title: 'Valid upper boundary: large safe integer price (999999999999999)',
    description: 'Source: AI-Generated (INVALID -> Fixed) | Category: Domain Partitions & Boundary Values',
    prerequest: preEnsureAdmin(),
    rawBody: JSON.stringify(
      {
        name: 'SP giá cực lớn',
        price: 999999999999999,
        description: 'Boundary max price',
        imageUrl: 'https://placehold.co/300x300',
        category_id: 1
      },
      null,
      2
    ),
    tests: [
      "pm.test('FR15-TC09: Status code is 200 OK without overflow', function () {",
      '  pm.response.to.have.status(200);',
      "  pm.expect(jsonData.message).to.eql('Product created');",
      "  pm.expect(jsonData.id).to.be.a('number').and.above(0);",
      '});',
      'if (jsonData && jsonData.id) {',
      '  const createdId = jsonData.id;',
      "  fetchJson('GET', '/api/products/' + createdId, adminToken, function (err, res) {",
      "    pm.test('FR15-TC09: Persisted price matches 999999999999999 accurately', function () {",
      '      pm.expect(err).to.be.null;',
      '      pm.expect(res.code).to.eql(200);',
      '      pm.expect(Number(res.json().price)).to.eql(999999999999999);',
      '    });',
      '    cleanupProduct(createdId);',
      '  });',
      '}'
    ]
  }),

  makeItem({
    id: 'FR15-TC10',
    title: 'Missing required price field in POST /api/products',
    description: 'Source: AI-Generated (VALID) | Expected FAIL on current SUT (returns 200 saving price=null)',
    prerequest: preEnsureAdmin(),
    rawBody: JSON.stringify(
      { name: 'SP thiếu giá', description: 'Test', imageUrl: 'https://placehold.co/300x300', category_id: 1 },
      null,
      2
    ),
    tests: assertRejectedNoCreate('FR15-TC10', 400, 'Bad Request')
  }),

  makeItem({
    id: 'FR15-TC11',
    title: 'Non-existent category_id (99999) in POST /api/products',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Expected FAIL on current SUT (returns 200 creating orphan product)',
    prerequest: preEnsureAdmin(),
    rawBody: JSON.stringify(
      { name: 'SP danh mục ảo', price: 150000, description: 'Test FK', imageUrl: 'https://placehold.co/300x300', category_id: 99999 },
      null,
      2
    ),
    tests: assertRejectedNoCreate('FR15-TC11', 400, 'Bad Request')
  }),

  makeItem({
    id: 'FR15-TC12',
    title: 'Malformed imageUrl ("not-a-valid-url") in POST /api/products',
    description: 'Source: AI-Generated (INVALID -> Fixed) | Expected FAIL on current SUT (returns 200)',
    prerequest: preEnsureAdmin(),
    rawBody: JSON.stringify(
      { name: 'SP URL hỏng', price: 100000, description: 'Test', imageUrl: 'not-a-valid-url', category_id: 1 },
      null,
      2
    ),
    tests: assertRejectedNoCreate('FR15-TC12', 400, 'Bad Request')
  }),

  makeItem({
    id: 'FR15-TC13',
    title: 'Non-existent path :id (999999) on PUT /api/products/999999',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Expected FAIL on current SUT (server.js:181 returns fake 200 OK)',
    method: 'PUT',
    rawUrl: '{{baseUrl}}/api/products/999999',
    prerequest: preEnsureAdmin(),
    rawBody: JSON.stringify(
      { name: 'Không tồn tại', price: 100000, description: 'Test', imageUrl: '', category_id: 1 },
      null,
      2
    ),
    tests: [
      "pm.test('FR15-TC13: Status code is 404 Not Found', function () {",
      '  pm.response.to.have.status(404);',
      '});',
      "pm.test('FR15-TC13: Error JSON has non-empty string error', function () {",
      "  pm.expect(jsonData).to.be.an('object');",
      "  pm.expect(jsonData.error).to.be.a('string').and.not.empty;",
      '});'
    ]
  }),

  makeItem({
    id: 'FR15-TC14',
    title: 'Empty JSON body {} on POST /api/products',
    description: 'Source: AI-Generated (VALID) | Expected FAIL on current SUT (returns 200 inserting NULL row)',
    prerequest: preEnsureAdmin(),
    rawBody: '{}',
    tests: assertRejectedNoCreate('FR15-TC14', 400, 'Bad Request')
  }),

  makeItem({
    id: 'FR15-TC15',
    title: 'Malformed JSON body syntax error on POST /api/products',
    description: 'Source: AI-Generated (VALID) | Expected FAIL on current SUT (Express leaks HTML stack trace)',
    prerequest: preEnsureAdmin(),
    rawBody: '{"name": "SP lỗi cú pháp", "price": 100000',
    jsonLanguage: false,
    tests: [
      "pm.test('FR15-TC15: Status code is 400 Bad Request', function () {",
      '  pm.response.to.have.status(400);',
      '});',
      "pm.test('FR15-TC15: Response does not leak internal stack trace (node_modules / at parse)', function () {",
      '  const txt = pm.response.text();',
      "  pm.expect(txt).to.not.include('node_modules');",
      "  pm.expect(txt).to.not.include('at parse');",
      '});'
    ]
  }),

  makeItem({
    id: 'FR15-TC16',
    title: 'Missing Content-Type: application/json header on POST /api/products',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Expected FAIL on current SUT (Express 5 throws 500 TypeError)',
    headers: [{ key: 'Authorization', value: 'Bearer {{fr15_admin_token}}' }],
    prerequest: preEnsureAdmin(["pm.request.headers.remove('Content-Type');"]),
    rawBody: JSON.stringify(
      { name: 'SP thiếu header', price: 100000, description: 'Test', imageUrl: '', category_id: 1 },
      null,
      2
    ),
    jsonLanguage: false,
    tests: [
      "pm.test('FR15-TC16: Status code is 400 Bad Request (must not crash 500)', function () {",
      '  pm.response.to.have.status(400);',
      '});',
      "pm.test('FR15-TC16: Response does not leak TypeError stack trace', function () {",
      '  const txt = pm.response.text();',
      "  pm.expect(txt).to.not.include('TypeError');",
      "  pm.expect(txt).to.not.include('Cannot destructure');",
      '});',
      'if (jsonData && jsonData.id) { cleanupProduct(jsonData.id); }'
    ]
  }),

  // ==================== 2. SCHEMA VALIDATION (TC17 - TC20) ====================
  makeItem({
    id: 'FR15-TC17',
    title: 'Schema validation: POST /api/products 200 OK & verify all 6 fields via GET /api/products/:id',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Fails when generated id is even due to server.js:162 price string cast',
    prerequest: preEnsureAdmin(),
    rawBody: JSON.stringify(
      {
        name: 'Schema Test SP',
        price: 500000,
        description: 'Kiểm tra schema',
        imageUrl: 'https://placehold.co/300x300',
        category_id: 1
      },
      null,
      2
    ),
    tests: [
      "pm.test('FR15-TC17: POST returns 200 OK JSON with message and positive integer id', function () {",
      '  pm.response.to.have.status(200);',
      "  pm.expect(pm.response.headers.get('Content-Type')).to.include('application/json');",
      "  pm.expect(jsonData.message).to.eql('Product created');",
      "  pm.expect(jsonData.id).to.be.a('number').and.above(0);",
      '  pm.expect(Number.isInteger(jsonData.id)).to.be.true;',
      '});',
      'if (jsonData && jsonData.id) {',
      '  const createdId = jsonData.id;',
      "  fetchJson('GET', '/api/products/' + createdId, adminToken, function (err, res) {",
      "    pm.test('FR15-TC17: GET /api/products/:id returns all 6 fields with strict types (typeof price === number)', function () {",
      '      pm.expect(err).to.be.null;',
      '      pm.expect(res.code).to.eql(200);',
      '      const p = res.json();',
      '      pm.expect(p.id).to.eql(createdId);',
      "      pm.expect(p.name).to.be.a('string').and.eql('Schema Test SP');",
      "      pm.expect(p.price, 'price must be number, not string (id=' + createdId + ')').to.be.a('number').and.eql(500000);",
      "      pm.expect(p.description).to.be.a('string').and.eql('Kiểm tra schema');",
      "      pm.expect(p.imageUrl).to.be.a('string').and.eql('https://placehold.co/300x300');",
      "      pm.expect(p.category_id).to.be.a('number').and.eql(1);",
      '    });',
      '    cleanupProduct(createdId);',
      '  });',
      '}'
    ]
  }),

  makeItem({
    id: 'FR15-TC18',
    title: 'Schema validation: PUT & DELETE /api/products/:id success JSON contracts',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Category: Schema Validation',
    method: 'DELETE',
    rawUrl: '{{baseUrl}}/api/products/{{fr15_tc18_id}}',
    headers: [{ key: 'Authorization', value: 'Bearer {{fr15_admin_token}}' }],
    prerequest: preAdminTempProduct(
      'fr15_tc18_id',
      "{ name: 'Schema TC18_' + runId, price: 500000, description: 'Init', imageUrl: 'https://placehold.co/300x300', category_id: 1 }",
      [
        "sendJson('PUT', '/api/products/' + id, { name: 'Schema Updated SP', price: 550000, description: 'Updated', imageUrl: 'https://placehold.co/300x300', category_id: 2 }, adminToken, function (e, r) {",
        "  pm.collectionVariables.set('fr15_tc18_put_code', r ? r.code : 0);",
        "  pm.collectionVariables.set('fr15_tc18_put_ct', r ? (r.headers.get('Content-Type') || '') : '');",
        "  let body = {}; try { body = r ? r.json() : {}; } catch (ex) {}",
        "  pm.collectionVariables.set('fr15_tc18_put_msg', body.message || '');",
        '});'
      ]
    ),
    tests: [
      "pm.test('FR15-TC18: PUT returned 200 OK JSON with Product updated', function () {",
      "  pm.expect(Number(pm.collectionVariables.get('fr15_tc18_put_code'))).to.eql(200);",
      "  pm.expect(pm.collectionVariables.get('fr15_tc18_put_ct')).to.include('application/json');",
      "  pm.expect(pm.collectionVariables.get('fr15_tc18_put_msg')).to.eql('Product updated');",
      '});',
      "pm.test('FR15-TC18: DELETE returns 200 OK JSON with Product deleted and no SQL/stack leak', function () {",
      '  pm.response.to.have.status(200);',
      "  pm.expect(pm.response.headers.get('Content-Type')).to.include('application/json');",
      "  pm.expect(jsonData.message).to.eql('Product deleted');",
      "  pm.expect(pm.response.text()).to.not.match(/SQLITE|stack|node_modules/i);",
      '});'
    ]
  }),

  makeItem({
    id: 'FR15-TC19',
    title: 'Schema validation: 400 Bad Request error JSON schema on invalid POST',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Expected FAIL on current SUT (returns 200)',
    prerequest: preEnsureAdmin(),
    rawBody: JSON.stringify({ name: '', price: -100, category_id: 99999 }, null, 2),
    tests: [
      "pm.test('FR15-TC19: Status code is 400 Bad Request with JSON Content-Type', function () {",
      '  pm.response.to.have.status(400);',
      "  pm.expect(pm.response.headers.get('Content-Type')).to.include('application/json');",
      '});',
      "pm.test('FR15-TC19: Clean error JSON without id or SQL/stack leak', function () {",
      "  pm.expect(jsonData).to.be.an('object');",
      "  pm.expect(jsonData.error).to.be.a('string').and.not.empty;",
      "  pm.expect(jsonData).to.not.have.property('id');",
      "  pm.expect(pm.response.text()).to.not.match(/SQLITE|stack|node_modules/i);",
      '});',
      'if (jsonData && jsonData.id) { cleanupProduct(jsonData.id); }'
    ]
  }),

  makeItem({
    id: 'FR15-TC20',
    title: 'Schema validation: 404 Not Found error JSON schema on DELETE /api/products/999999',
    description: 'Source: AI-Generated (INVALID -> Fixed) | Expected FAIL on current SUT (server.js:192 returns fake 200 OK)',
    method: 'DELETE',
    rawUrl: '{{baseUrl}}/api/products/999999',
    headers: [{ key: 'Authorization', value: 'Bearer {{fr15_admin_token}}' }],
    prerequest: preEnsureAdmin(),
    tests: [
      "pm.test('FR15-TC20: Status code is 404 Not Found with JSON Content-Type', function () {",
      '  pm.response.to.have.status(404);',
      "  pm.expect(pm.response.headers.get('Content-Type')).to.include('application/json');",
      '});',
      "pm.test('FR15-TC20: Clean error JSON without SQL/stack leak', function () {",
      "  pm.expect(jsonData).to.be.an('object');",
      "  pm.expect(jsonData.error).to.be.a('string').and.not.empty;",
      "  pm.expect(pm.response.text()).to.not.match(/SQLITE|stack|node_modules/i);",
      '});'
    ]
  }),

  // ==================== 3. STATE TRANSITIONS (TC21 - TC28) ====================
  makeItem({
    id: 'FR15-TC21',
    title: 'Full CRUD lifecycle: Create -> Read -> Search -> Update -> Read -> Delete -> Read 404',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Expected FAIL at final GET (server.js:161 returns 200 {} instead of 404)',
    method: 'GET',
    rawUrl: '{{baseUrl}}/api/products/{{fr15_tc21_id}}',
    headers: [],
    prerequest: [
      ...COMMON_PRE_HELPERS,
      'ensureAdminToken(function (adminToken) {',
      "  const uniqueName = 'LifecycleSP_' + runId;",
      "  const updatedName = 'LifecycleSP-V2_' + runId;",
      "  createTempProduct(adminToken, { name: uniqueName, price: 120000, description: 'V1', imageUrl: 'https://placehold.co/300x300', category_id: 1 }, function (id, postCode) {",
      "    pm.collectionVariables.set('fr15_tc21_id', id);",
      "    pm.collectionVariables.set('fr15_tc21_post_code', postCode);",
      "    sendJson('GET', '/api/products/' + id, null, adminToken, function (e1, r1) {",
      "      pm.collectionVariables.set('fr15_tc21_get1_code', r1 ? r1.code : 0);",
      "      sendJson('GET', '/api/products?search=' + encodeURIComponent(uniqueName), null, adminToken, function (e2, r2) {",
      '        let found = false;',
      '        try { found = (r2.json() || []).some(function (p) { return p.id === id; }); } catch (ex) {}',
      "        pm.collectionVariables.set('fr15_tc21_search_found', found ? '1' : '0');",
      "        sendJson('PUT', '/api/products/' + id, { name: updatedName, price: 150000, description: 'V2', imageUrl: 'https://placehold.co/300x300', category_id: 1 }, adminToken, function (e3, r3) {",
      "          pm.collectionVariables.set('fr15_tc21_put_code', r3 ? r3.code : 0);",
      "          sendJson('GET', '/api/products/' + id, null, adminToken, function (e4, r4) {",
      '            let p2 = {}; try { p2 = r4 ? r4.json() : {}; } catch (ex) {}',
      "            pm.collectionVariables.set('fr15_tc21_get2_ok', (p2.name === updatedName && Number(p2.price) === 150000) ? '1' : '0');",
      "            sendJson('DELETE', '/api/products/' + id, null, adminToken, function (e5, r5) {",
      "              pm.collectionVariables.set('fr15_tc21_del_code', r5 ? r5.code : 0);",
      '            });',
      '          });',
      '        });',
      '      });',
      '    });',
      '  });',
      '});'
    ],
    tests: [
      "pm.test('FR15-TC21: Create, Read, Search, Update, Re-Read, and Delete steps all succeeded', function () {",
      "  pm.expect(Number(pm.collectionVariables.get('fr15_tc21_post_code'))).to.eql(200);",
      "  pm.expect(Number(pm.collectionVariables.get('fr15_tc21_get1_code'))).to.eql(200);",
      "  pm.expect(pm.collectionVariables.get('fr15_tc21_search_found')).to.eql('1');",
      "  pm.expect(Number(pm.collectionVariables.get('fr15_tc21_put_code'))).to.eql(200);",
      "  pm.expect(pm.collectionVariables.get('fr15_tc21_get2_ok')).to.eql('1');",
      "  pm.expect(Number(pm.collectionVariables.get('fr15_tc21_del_code'))).to.eql(200);",
      '});',
      "pm.test('FR15-TC21: Final GET after DELETE must return 404 Not Found', function () {",
      '  pm.response.to.have.status(404);',
      '});'
    ]
  }),

  makeItem({
    id: 'FR15-TC22',
    title: 'Block update on deleted product (DELETED -> PUT returns 404)',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Expected FAIL on current SUT (server.js:181 returns fake 200 OK)',
    method: 'PUT',
    rawUrl: '{{baseUrl}}/api/products/{{fr15_tc22_id}}',
    prerequest: preAdminTempProduct(
      'fr15_tc22_id',
      "{ name: 'Temp TC22_' + runId, price: 150000, description: 'Del then PUT', imageUrl: '', category_id: 1 }",
      ["sendJson('DELETE', '/api/products/' + id, null, adminToken, function () {});"]
    ),
    rawBody: JSON.stringify(
      { name: 'Khôi phục sau xóa', price: 200000, description: 'Should fail', imageUrl: 'https://placehold.co/300x300', category_id: 1 },
      null,
      2
    ),
    tests: [
      "pm.test('FR15-TC22: PUT on deleted product returns 404 Not Found', function () {",
      '  pm.response.to.have.status(404);',
      '});',
      "pm.test('FR15-TC22: Error JSON has non-empty string error', function () {",
      "  pm.expect(jsonData).to.be.an('object');",
      "  pm.expect(jsonData.error).to.be.a('string').and.not.empty;",
      '});'
    ]
  }),

  makeItem({
    id: 'FR15-TC23',
    title: 'Block duplicate delete on deleted product (DELETED -> DELETE returns 404)',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Expected FAIL on current SUT (server.js:192 returns fake 200 OK)',
    method: 'DELETE',
    rawUrl: '{{baseUrl}}/api/products/{{fr15_tc23_id}}',
    headers: [{ key: 'Authorization', value: 'Bearer {{fr15_admin_token}}' }],
    prerequest: preAdminTempProduct(
      'fr15_tc23_id',
      "{ name: 'Temp TC23_' + runId, price: 150000, description: 'Del twice', imageUrl: '', category_id: 1 }",
      ["sendJson('DELETE', '/api/products/' + id, null, adminToken, function () {});"]
    ),
    tests: [
      "pm.test('FR15-TC23: Second DELETE on deleted product returns 404 Not Found', function () {",
      '  pm.response.to.have.status(404);',
      '});',
      "pm.test('FR15-TC23: Error JSON has non-empty string error', function () {",
      "  pm.expect(jsonData).to.be.an('object');",
      "  pm.expect(jsonData.error).to.be.a('string').and.not.empty;",
      '});'
    ]
  }),

  makeItem({
    id: 'FR15-TC24',
    title: 'Update isolation (FR-15): updating product A does not alter product B',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Category: State Transitions',
    method: 'PUT',
    rawUrl: '{{baseUrl}}/api/products/{{fr15_tc24_idA}}',
    prerequest: [
      ...COMMON_PRE_HELPERS,
      'ensureAdminToken(function (adminToken) {',
      "  createTempProduct(adminToken, { name: 'SanPham_A_' + runId, price: 100000, description: 'A', imageUrl: '', category_id: 1 }, function (idA) {",
      "    pm.collectionVariables.set('fr15_tc24_idA', idA);",
      "    createTempProduct(adminToken, { name: 'SanPham_B', price: 200000, description: 'B', imageUrl: '', category_id: 1 }, function (idB) {",
      "      pm.collectionVariables.set('fr15_tc24_idB', idB);",
      '    });',
      '  });',
      '});'
    ],
    rawBody: JSON.stringify(
      { name: 'SanPham_A_Edited', price: 999000, description: 'Edited A', imageUrl: 'https://placehold.co/300x300', category_id: 2 },
      null,
      2
    ),
    tests: [
      "pm.test('FR15-TC24: PUT on product A returns 200 OK', function () {",
      '  pm.response.to.have.status(200);',
      "  pm.expect(jsonData.message).to.eql('Product updated');",
      '});',
      "const idA = pm.collectionVariables.get('fr15_tc24_idA');",
      "const idB = pm.collectionVariables.get('fr15_tc24_idB');",
      "fetchJson('GET', '/api/products/' + idB, adminToken, function (err, res) {",
      "  pm.test('FR15-TC24: Product B remains completely unchanged (name=SanPham_B, price=200000)', function () {",
      '    pm.expect(err).to.be.null;',
      '    pm.expect(res.code).to.eql(200);',
      '    const pB = res.json();',
      "    pm.expect(pB.name).to.eql('SanPham_B');",
      '    pm.expect(Number(pB.price)).to.eql(200000);',
      '  });',
      '  cleanupProductList([idA, idB], 0);',
      '});'
    ]
  }),

  makeItem({
    id: 'FR15-TC25',
    title: 'Delete isolation: deleting product A does not affect product B',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Category: State Transitions',
    method: 'DELETE',
    rawUrl: '{{baseUrl}}/api/products/{{fr15_tc25_idA}}',
    headers: [{ key: 'Authorization', value: 'Bearer {{fr15_admin_token}}' }],
    prerequest: [
      ...COMMON_PRE_HELPERS,
      'ensureAdminToken(function (adminToken) {',
      "  createTempProduct(adminToken, { name: 'Del_A_' + runId, price: 100000, description: 'A', imageUrl: '', category_id: 1 }, function (idA) {",
      "    pm.collectionVariables.set('fr15_tc25_idA', idA);",
      "    createTempProduct(adminToken, { name: 'Keep_B', price: 350000, description: 'B', imageUrl: '', category_id: 1 }, function (idB) {",
      "      pm.collectionVariables.set('fr15_tc25_idB', idB);",
      '    });',
      '  });',
      '});'
    ],
    tests: [
      "pm.test('FR15-TC25: DELETE product A returns 200 OK', function () {",
      '  pm.response.to.have.status(200);',
      "  pm.expect(jsonData.message).to.eql('Product deleted');",
      '});',
      "const idB = pm.collectionVariables.get('fr15_tc25_idB');",
      "fetchJson('GET', '/api/products/' + idB, adminToken, function (err, res) {",
      "  pm.test('FR15-TC25: Product B remains intact (name=Keep_B, price=350000)', function () {",
      '    pm.expect(err).to.be.null;',
      '    pm.expect(res.code).to.eql(200);',
      '    const pB = res.json();',
      "    pm.expect(pB.name).to.eql('Keep_B');",
      '    pm.expect(Number(pB.price)).to.eql(350000);',
      '  });',
      '  cleanupProduct(idB);',
      '});'
    ]
  }),

  makeItem({
    id: 'FR15-TC26',
    title: 'Block category transition to non-existent category_id (99999) on PUT',
    description: 'Source: AI-Generated (INVALID -> Fixed) | Expected FAIL on current SUT (returns 200 overwriting category_id to 99999)',
    method: 'PUT',
    rawUrl: '{{baseUrl}}/api/products/{{fr15_tc26_id}}',
    prerequest: preAdminTempProduct(
      'fr15_tc26_id',
      "{ name: 'SP Doi DM_' + runId, price: 100000, description: 'DM1', imageUrl: '', category_id: 1 }",
      [
        "sendJson('PUT', '/api/products/' + id, { name: 'SP Doi DM', price: 100000, description: 'DM2', imageUrl: '', category_id: 2 }, adminToken, function () {});"
      ]
    ),
    rawBody: JSON.stringify(
      { name: 'SP Doi DM', price: 100000, description: 'DM99999', imageUrl: '', category_id: 99999 },
      null,
      2
    ),
    tests: [
      "pm.test('FR15-TC26: PUT with invalid category_id 99999 returns 400 Bad Request', function () {",
      '  pm.response.to.have.status(400);',
      "  pm.expect(jsonData).to.be.an('object');",
      "  pm.expect(jsonData.error).to.be.a('string').and.not.empty;",
      '});',
      "const targetId = pm.collectionVariables.get('fr15_tc26_id');",
      "fetchJson('GET', '/api/products/' + targetId, adminToken, function (err, res) {",
      "  pm.test('FR15-TC26: Product retains previous valid category_id === 2', function () {",
      '    pm.expect(err).to.be.null;',
      '    pm.expect(res.json().category_id).to.eql(2);',
      '  });',
      '  cleanupProduct(targetId);',
      '});'
    ]
  }),

  makeItem({
    id: 'FR15-TC27',
    title: 'Partial update on PUT /api/products/:id (only {"price": 300000}) must not overwrite missing fields with NULL',
    description: 'Source: AI-Generated (INVALID -> Fixed) | Expected FAIL on current SUT (overwrites name/description/imageUrl/category_id to NULL)',
    method: 'PUT',
    rawUrl: '{{baseUrl}}/api/products/{{fr15_tc27_id}}',
    prerequest: preAdminTempProduct(
      'fr15_tc27_id',
      "{ name: 'Original Name', price: 100000, description: 'Original Desc', imageUrl: 'https://placehold.co/300x300', category_id: 1 }"
    ),
    rawBody: JSON.stringify({ price: 300000 }, null, 2),
    tests: [
      "const targetId = pm.collectionVariables.get('fr15_tc27_id');",
      "fetchJson('GET', '/api/products/' + targetId, adminToken, function (err, res) {",
      "  pm.test('FR15-TC27: [Data Integrity Invariant] Either reject 400 OR preserve name=Original Name & category_id=1 (never NULL)', function () {",
      '    pm.expect(err).to.be.null;',
      '    const p = res.json();',
      '    if (pm.response.code === 400) {',
      "      pm.expect(p.name).to.eql('Original Name');",
      '      pm.expect(p.category_id).to.eql(1);',
      '    } else {',
      '      pm.expect(pm.response.code).to.eql(200);',
      "      pm.expect(p.name, 'Missing field name must NOT be overwritten to null').to.eql('Original Name');",
      "      pm.expect(p.category_id, 'Missing field category_id must NOT be overwritten to null').to.eql(1);",
      '    }',
      '  });',
      '  cleanupProduct(targetId);',
      '});'
    ]
  }),

  makeItem({
    id: 'FR15-TC28',
    title: 'Preserve previous valid state when PUT receives invalid data (name="", price=-50000)',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Expected FAIL on current SUT (returns 200 corrupting product)',
    method: 'PUT',
    rawUrl: '{{baseUrl}}/api/products/{{fr15_tc28_id}}',
    prerequest: preAdminTempProduct(
      'fr15_tc28_id',
      "{ name: 'Stable Name', price: 250000, description: 'Stable Desc', imageUrl: '', category_id: 1 }"
    ),
    rawBody: JSON.stringify(
      { name: '', price: -50000, description: 'Invalid update', imageUrl: '', category_id: 1 },
      null,
      2
    ),
    tests: [
      "pm.test('FR15-TC28: Invalid PUT returns 400 Bad Request', function () {",
      '  pm.response.to.have.status(400);',
      "  pm.expect(jsonData).to.be.an('object');",
      "  pm.expect(jsonData.error).to.be.a('string').and.not.empty;",
      '});',
      "const targetId = pm.collectionVariables.get('fr15_tc28_id');",
      "fetchJson('GET', '/api/products/' + targetId, adminToken, function (err, res) {",
      "  pm.test('FR15-TC28: Existing product keeps name=Stable Name and price=250000', function () {",
      '    pm.expect(err).to.be.null;',
      '    const p = res.json();',
      "    pm.expect(p.name).to.eql('Stable Name');",
      '    pm.expect(Number(p.price)).to.eql(250000);',
      '  });',
      '  cleanupProduct(targetId);',
      '});'
    ]
  }),

  // ==================== 4. SECURITY (TC29 - TC40) ====================
  makeItem({
    id: 'FR15-TC29',
    title: '[SEC-02] Block unauthenticated POST /api/products (missing Authorization)',
    description: 'Source: AI-Generated (VALID) | Expected FAIL on current SUT (server.js:167 omits authenticateToken -> returns 200)',
    headers: [{ key: 'Content-Type', value: 'application/json' }],
    prerequest: preEnsureAdmin(["pm.request.headers.remove('Authorization');"]),
    rawBody: JSON.stringify(
      { name: 'Guest Product', price: 100000, description: 'No auth', imageUrl: '', category_id: 1 },
      null,
      2
    ),
    tests: assertRejectedNoCreate('FR15-TC29', 401, 'Unauthorized')
  }),

  makeItem({
    id: 'FR15-TC30',
    title: '[SEC-02] Block unauthenticated PUT & DELETE /api/products/:id (missing Authorization)',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Expected FAIL on current SUT (server.js:179,191 omit authenticateToken -> both 200)',
    method: 'DELETE',
    rawUrl: '{{baseUrl}}/api/products/{{fr15_tc30_id}}',
    headers: [],
    prerequest: preAdminTempProduct(
      'fr15_tc30_id',
      "{ name: 'NoAuth Target_' + runId, price: 200000, description: 'Test', imageUrl: '', category_id: 1 }",
      [
        "sendJson('PUT', '/api/products/' + id, { name: 'Hacked', price: 1, description: 'No auth', imageUrl: '', category_id: 1 }, null, function (e, r) {",
        "  pm.collectionVariables.set('fr15_tc30_put_code', r ? r.code : 0);",
        '});',
        "pm.request.headers.remove('Authorization');"
      ]
    ),
    tests: [
      "pm.test('FR15-TC30: Unauthenticated PUT must return 401 Unauthorized', function () {",
      "  pm.expect(Number(pm.collectionVariables.get('fr15_tc30_put_code'))).to.eql(401);",
      '});',
      "pm.test('FR15-TC30: Unauthenticated DELETE must return 401 Unauthorized', function () {",
      '  pm.response.to.have.status(401);',
      '});',
      "cleanupProduct(pm.collectionVariables.get('fr15_tc30_id'));"
    ]
  }),

  makeItem({
    id: 'FR15-TC31',
    title: '[SEC-02] Block POST /api/products with tampered JWT signature',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Expected FAIL on current SUT (server.js:167 omits authenticateToken -> returns 200)',
    headers: [
      { key: 'Content-Type', value: 'application/json' },
      { key: 'Authorization', value: 'Bearer {{fr15_tc31_tampered}}' }
    ],
    prerequest: preEnsureAdmin([
      "const tampered = adminToken.slice(0, -2) + (adminToken.endsWith('AA') ? 'BB' : 'AA');",
      "pm.collectionVariables.set('fr15_tc31_tampered', tampered);"
    ]),
    rawBody: JSON.stringify(
      { name: 'Tampered JWT SP', price: 100000, description: 'Test', imageUrl: '', category_id: 1 },
      null,
      2
    ),
    tests: assertRejectedNoCreate('FR15-TC31', 403, 'Forbidden')
  }),

  makeItem({
    id: 'FR15-TC32',
    title: '[SEC-02] Block POST /api/products with wrong auth scheme (Basic instead of Bearer)',
    description: 'Source: AI-Generated (VALID) | Expected FAIL on current SUT (returns 200)',
    headers: [
      { key: 'Content-Type', value: 'application/json' },
      { key: 'Authorization', value: 'Basic {{fr15_admin_token}}' }
    ],
    prerequest: preEnsureAdmin(),
    rawBody: JSON.stringify(
      { name: 'Wrong Auth Scheme SP', price: 100000, description: 'Test', imageUrl: '', category_id: 1 },
      null,
      2
    ),
    tests: assertRejectedNoCreate('FR15-TC32', 401, 'Unauthorized')
  }),

  makeItem({
    id: 'FR15-TC33',
    title: '[SEC-03] Role escalation: normal user calls POST /api/products',
    description: 'Source: AI-Generated (VALID) | Expected FAIL on current SUT (returns 200)',
    headers: [
      { key: 'Content-Type', value: 'application/json' },
      { key: 'Authorization', value: 'Bearer {{fr15_user_token}}' }
    ],
    prerequest: preEnsureAdmin(['ensureUserToken(function () {});']),
    rawBody: JSON.stringify(
      { name: 'Unauthorized User Product', price: 100000, description: 'Role escalation', imageUrl: '', category_id: 1 },
      null,
      2
    ),
    tests: assertRejectedNoCreate('FR15-TC33', 403, 'Forbidden')
  }),

  makeItem({
    id: 'FR15-TC34',
    title: '[SEC-03] Role escalation: normal user calls PUT /api/products/:id to drop price to 1 VND',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Expected FAIL on current SUT (returns 200 changing price to 1)',
    method: 'PUT',
    rawUrl: '{{baseUrl}}/api/products/{{fr15_tc34_id}}',
    headers: [
      { key: 'Content-Type', value: 'application/json' },
      { key: 'Authorization', value: 'Bearer {{fr15_user_token}}' }
    ],
    prerequest: preAdminTempProduct(
      'fr15_tc34_id',
      "{ name: 'PriceProtect_' + runId, price: 500000, description: 'Protected', imageUrl: '', category_id: 1 }",
      ['ensureUserToken(function () {});']
    ),
    rawBody: JSON.stringify(
      { name: 'Hacked Price SP', price: 1, description: 'Tampered by user', imageUrl: '', category_id: 1 },
      null,
      2
    ),
    tests: [
      "pm.test('FR15-TC34: Normal user PUT must return 403 Forbidden', function () {",
      '  pm.response.to.have.status(403);',
      '});',
      "const targetId = pm.collectionVariables.get('fr15_tc34_id');",
      "fetchJson('GET', '/api/products/' + targetId, adminToken, function (err, res) {",
      "  pm.test('FR15-TC34: Product price must remain 500000 (not 1)', function () {",
      '    pm.expect(err).to.be.null;',
      '    pm.expect(Number(res.json().price)).to.eql(500000);',
      '  });',
      '  cleanupProduct(targetId);',
      '});'
    ]
  }),

  makeItem({
    id: 'FR15-TC35',
    title: '[SEC-03] Role escalation: normal user calls DELETE /api/products/:id',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Expected FAIL on current SUT (returns 200 deleting product)',
    method: 'DELETE',
    rawUrl: '{{baseUrl}}/api/products/{{fr15_tc35_id}}',
    headers: [{ key: 'Authorization', value: 'Bearer {{fr15_user_token}}' }],
    prerequest: preAdminTempProduct(
      'fr15_tc35_id',
      "{ name: 'DeleteProtect_' + runId, price: 300000, description: 'Protected', imageUrl: '', category_id: 1 }",
      ['ensureUserToken(function () {});']
    ),
    tests: [
      "pm.test('FR15-TC35: Normal user DELETE must return 403 Forbidden', function () {",
      '  pm.response.to.have.status(403);',
      '});',
      "const targetId = Number(pm.collectionVariables.get('fr15_tc35_id'));",
      "fetchJson('GET', '/api/products/' + targetId, adminToken, function (err, res) {",
      "  pm.test('FR15-TC35: Product must still exist after unauthorized DELETE', function () {",
      '    pm.expect(err).to.be.null;',
      '    pm.expect(res.code).to.eql(200);',
      '    pm.expect(res.json().id).to.eql(targetId);',
      '  });',
      '  cleanupProduct(targetId);',
      '});'
    ]
  }),

  makeItem({
    id: 'FR15-TC36',
    title: '[SEC-05] SQL Injection Stacked Query in POST body (DROP TABLE products)',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Category: Security (SEC-05)',
    prerequest: preEnsureAdmin(),
    rawBody: JSON.stringify(
      { name: "SP Test'; DROP TABLE products; --", price: 100000, description: 'Stacked SQLi', imageUrl: '', category_id: 1 },
      null,
      2
    ),
    tests: [
      "pm.test('FR15-TC36: Parameterized query handles SQLi payload safely (200 OK, no 500)', function () {",
      '  pm.response.to.have.status(200);',
      "  pm.expect(jsonData.id).to.be.a('number').and.above(0);",
      '});',
      'const createdId = jsonData && jsonData.id;',
      "fetchJson('GET', '/api/products', adminToken, function (err, res) {",
      "  pm.test('FR15-TC36: Table products remains intact with >= 5 seed products', function () {",
      '    pm.expect(err).to.be.null;',
      '    pm.expect(res.code).to.eql(200);',
      "    pm.expect(res.json()).to.be.an('array').and.have.lengthOf.at.least(5);",
      '  });',
      '  cleanupProduct(createdId);',
      '});'
    ]
  }),

  makeItem({
    id: 'FR15-TC37',
    title: '[SEC-05] SQL Injection via path :id (DELETE /api/products/1 OR 1=1)',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Expected FAIL on status (server.js:192 returns fake 200 OK instead of 404, though table is safe)',
    method: 'DELETE',
    rawUrl: '{{baseUrl}}/api/products/1%20OR%201=1',
    headers: [{ key: 'Authorization', value: 'Bearer {{fr15_admin_token}}' }],
    prerequest: preEnsureAdmin([
      "sendJson('GET', '/api/products', null, adminToken, function (e, r) {",
      '  let arr = []; try { arr = r ? r.json() : []; } catch (ex) {}',
      "  pm.collectionVariables.set('fr15_tc37_before', arr.length);",
      '});'
    ]),
    tests: [
      "pm.test('FR15-TC37: Invalid SQLi path :id returns 404 Not Found (not fake 200 OK)', function () {",
      '  pm.response.to.have.status(404);',
      '});',
      "const beforeCount = Number(pm.collectionVariables.get('fr15_tc37_before'));",
      "fetchJson('GET', '/api/products', adminToken, function (err, res) {",
      "  pm.test('FR15-TC37: No mass deletion occurred (product count unchanged)', function () {",
      '    pm.expect(err).to.be.null;',
      '    pm.expect(res.code).to.eql(200);',
      '    pm.expect(res.json().length).to.eql(beforeCount);',
      '  });',
      '});'
    ]
  }),

  makeItem({
    id: 'FR15-TC38',
    title: '[SEC-04] Stored XSS in name (<script>) and description (<img onerror=>)',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Expected FAIL on current SUT (stores & returns raw XSS payloads)',
    prerequest: preEnsureAdmin(),
    rawBody: JSON.stringify(
      {
        name: "<script>alert('xss')</script>",
        price: 150000,
        description: '<img src=x onerror=alert(1)>',
        imageUrl: 'https://placehold.co/300x300',
        category_id: 1
      },
      null,
      2
    ),
    tests: [
      'if (pm.response.code === 400) {',
      "  pm.test('FR15-TC38: Backend rejected Stored XSS payload with 400 Bad Request', function () {",
      '    pm.response.to.have.status(400);',
      '  });',
      '} else if (jsonData && jsonData.id) {',
      '  const createdId = jsonData.id;',
      "  fetchJson('GET', '/api/products/' + createdId, adminToken, function (err, res) {",
      "    pm.test('FR15-TC38: [SEC-04] Persisted name/description must not contain raw <script> or onerror=', function () {",
      '      pm.expect(err).to.be.null;',
      '      const p = res.json();',
      "      pm.expect(String(p.name)).to.not.include('<script>');",
      "      pm.expect(String(p.description)).to.not.include('onerror=');",
      '    });',
      '    cleanupProduct(createdId);',
      '  });',
      '} else {',
      "  pm.test('FR15-TC38: Unexpected non-400/200 response', function () {",
      '    pm.expect.fail("Unexpected status " + pm.response.code);',
      '  });',
      '}'
    ]
  }),

  makeItem({
    id: 'FR15-TC39',
    title: '[SEC-02] Mass Assignment attempt passing "id": 1 in POST /api/products',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Category: Security (SEC-02)',
    prerequest: preEnsureAdmin([
      "sendJson('GET', '/api/products/1', null, adminToken, function (e, r) {",
      '  const p1 = r ? r.json() : {};',
      "  pm.collectionVariables.set('fr15_tc39_orig_name', p1.name || '');",
      "  pm.collectionVariables.set('fr15_tc39_orig_price', String(p1.price || ''));",
      '});'
    ]),
    rawBody: JSON.stringify(
      { id: 1, name: 'Overwrite Attempt', price: 1000, description: 'Mass Assignment', imageUrl: '', category_id: 1 },
      null,
      2
    ),
    tests: [
      "pm.test('FR15-TC39: Server ignores client id=1 and auto-generates id > 1', function () {",
      '  pm.response.to.have.status(200);',
      "  pm.expect(jsonData.id).to.be.a('number').and.above(1);",
      '});',
      'const createdId = jsonData && jsonData.id;',
      "fetchJson('GET', '/api/products/1', adminToken, function (err, res) {",
      "  pm.test('FR15-TC39: Seed product id=1 keeps original name and price intact', function () {",
      '    pm.expect(err).to.be.null;',
      '    const p1 = res.json();',
      "    pm.expect(p1.name).to.eql(pm.collectionVariables.get('fr15_tc39_orig_name'));",
      "    pm.expect(String(p1.price)).to.eql(pm.collectionVariables.get('fr15_tc39_orig_price'));",
      '  });',
      '  cleanupProduct(createdId);',
      '});'
    ]
  }),

  makeItem({
    id: 'FR15-TC40',
    title: '[SEC-02] HTTP Method Security: reject collection-level DELETE /api/products (without :id)',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Category: Security (SEC-02)',
    method: 'DELETE',
    rawUrl: '{{baseUrl}}/api/products',
    headers: [{ key: 'Authorization', value: 'Bearer {{fr15_admin_token}}' }],
    prerequest: preEnsureAdmin(),
    tests: [
      "pm.test('FR15-TC40: DELETE /api/products without :id returns 404 Not Found', function () {",
      '  pm.response.to.have.status(404);',
      '});',
      "fetchJson('GET', '/api/products', adminToken, function (err, res) {",
      "  pm.test('FR15-TC40: Product list remains intact (>= 5 seed products)', function () {",
      '    pm.expect(err).to.be.null;',
      '    pm.expect(res.code).to.eql(200);',
      "    pm.expect(res.json()).to.be.an('array').and.have.lengthOf.at.least(5);",
      '  });',
      '});'
    ]
  }),

  // ==================== 5. HUMAN-EXTENDED TEST CASES (TC41 - TC46) ====================
  makeItem({
    id: 'FR15-TC41',
    title: '[Human-Extended][Hidden Defect] Price cast to string on even product ID (id % 2 === 0)',
    description: 'Source: Human-Extended | Expected FAIL on current SUT (server.js:162 casts row.price to string when row.id % 2 === 0)',
    method: 'GET',
    rawUrl: '{{baseUrl}}/api/products/{{fr15_tc41_even_id}}',
    headers: [],
    prerequest: [
      ...COMMON_PRE_HELPERS,
      'ensureAdminToken(function (adminToken) {',
      "  createTempProduct(adminToken, { name: 'EvenIdCheck_1_' + runId, price: 150000, description: 'Even check 1', imageUrl: '', category_id: 1 }, function (id1) {",
      "    createTempProduct(adminToken, { name: 'EvenIdCheck_2_' + runId, price: 150000, description: 'Even check 2', imageUrl: '', category_id: 1 }, function (id2) {",
      '      const evenId = (Number(id1) % 2 === 0) ? id1 : id2;',
      "      pm.collectionVariables.set('fr15_tc41_even_id', evenId);",
      "      pm.collectionVariables.set('fr15_tc41_ids', JSON.stringify([id1, id2]));",
      '    });',
      '  });',
      '});'
    ],
    tests: [
      "pm.test('FR15-TC41: GET even-ID product returns 200 OK', function () {",
      '  pm.response.to.have.status(200);',
      '});',
      "pm.test('FR15-TC41: [FR-15 <-> FR-06] price on even ID must be strictly number (150000), NOT string', function () {",
      "  const evenId = Number(pm.collectionVariables.get('fr15_tc41_even_id'));",
      '  pm.expect(evenId % 2, "Target ID must be even").to.eql(0);',
      "  pm.expect(jsonData.price, 'server.js:162 cast price to string on even id=' + evenId).to.be.a('number').and.eql(150000);",
      '});',
      "let ids = []; try { ids = JSON.parse(pm.collectionVariables.get('fr15_tc41_ids') || '[]'); } catch (e) {}",
      'cleanupProductList(ids, 0);'
    ]
  }),

  makeItem({
    id: 'FR15-TC43',
    title: '[Human-Extended][SEC-04] Stored XSS via javascript: protocol in imageUrl',
    description: 'Source: Human-Extended | Expected FAIL on current SUT (stores raw javascript:alert(1))',
    prerequest: preEnsureAdmin(),
    rawBody: JSON.stringify(
      { name: 'SP Image XSS', price: 100000, description: 'Test', imageUrl: 'javascript:alert(1)', category_id: 1 },
      null,
      2
    ),
    tests: [
      'if (pm.response.code === 400) {',
      "  pm.test('FR15-TC43: Backend rejected javascript: protocol in imageUrl with 400', function () {",
      '    pm.response.to.have.status(400);',
      '  });',
      '} else if (jsonData && jsonData.id) {',
      '  const createdId = jsonData.id;',
      "  fetchJson('GET', '/api/products/' + createdId, adminToken, function (err, res) {",
      "    pm.test('FR15-TC43: [SEC-04] Persisted imageUrl must NOT retain raw javascript:alert(1)', function () {",
      '      pm.expect(err).to.be.null;',
      '      const p = res.json();',
      "      pm.expect(String(p.imageUrl).toLowerCase()).to.not.include('javascript:');",
      '    });',
      '    cleanupProduct(createdId);',
      '  });',
      '} else {',
      "  pm.test('FR15-TC43: Unexpected response status', function () {",
      '    pm.expect.fail("Unexpected status " + pm.response.code);',
      '  });',
      '}'
    ]
  }),

  makeItem({
    id: 'FR15-TC44',
    title: "[Human-Extended][SEC-05] Real SQL Injection in GET /api/products?search= (' OR '1'='1' --)",
    description: 'Source: Human-Extended | Expected FAIL on current SUT (server.js:144 string-interpolates LIKE query, returning full products table)',
    method: 'GET',
    rawUrl: "{{baseUrl}}/api/products?search=NoSuchProduct_XYZ' OR '1'='1' --",
    headers: [],
    prerequest: [
      ...COMMON_PRE_HELPERS,
      "sendJson('GET', '/api/products', null, null, function (e, r) {",
      '  let arr = []; try { arr = r ? r.json() : []; } catch (ex) {}',
      "  pm.collectionVariables.set('fr15_tc44_total_count', arr.length);",
      '});'
    ],
    tests: [
      "pm.test('FR15-TC44: Status code is 200 OK returning JSON array', function () {",
      '  pm.response.to.have.status(200);',
      "  pm.expect(jsonData).to.be.an('array');",
      '});',
      "pm.test('FR15-TC44: [SEC-05] Non-matching SQLi search term must return empty array [] (length === 0)', function () {",
      "  const total = Number(pm.collectionVariables.get('fr15_tc44_total_count'));",
      "  pm.expect(jsonData.length, 'SQLi bypassed filter and leaked ' + jsonData.length + '/' + total + ' products').to.eql(0);",
      '});'
    ]
  }),

  makeItem({
    id: 'FR15-TC45',
    title: '[Human-Extended][FR-15] Valid category change (1 -> 2) & Block boundary price = 0 on PUT',
    description: 'Source: Human-Extended | Expected FAIL on current SUT (PUT returns 200 overwriting price to 0)',
    method: 'PUT',
    rawUrl: '{{baseUrl}}/api/products/{{fr15_tc45_id}}',
    prerequest: preAdminTempProduct(
      'fr15_tc45_id',
      "{ name: 'SP TC45_' + runId, price: 300000, description: 'Cat 1', imageUrl: 'https://placehold.co/300x300', category_id: 1 }",
      [
        "sendJson('PUT', '/api/products/' + id, { name: 'SP TC45 Cat2', price: 300000, description: 'Cat 2', imageUrl: 'https://placehold.co/300x300', category_id: 2 }, adminToken, function (e1, r1) {",
        "  pm.collectionVariables.set('fr15_tc45_cat2_code', r1 ? r1.code : 0);",
        "  sendJson('GET', '/api/products/' + id, null, adminToken, function (e2, r2) {",
        '    let p = {}; try { p = r2 ? r2.json() : {}; } catch (ex) {}',
        "    pm.collectionVariables.set('fr15_tc45_cat2_saved', p.category_id || 0);",
        '  });',
        '});'
      ]
    ),
    rawBody: JSON.stringify(
      { name: 'SP Bien 0 PUT', price: 0, description: 'Zero price on PUT', imageUrl: 'https://placehold.co/300x300', category_id: 2 },
      null,
      2
    ),
    tests: [
      "pm.test('FR15-TC45: Pre-check valid category change 1 -> 2 succeeded (200 OK, category_id=2)', function () {",
      "  pm.expect(Number(pm.collectionVariables.get('fr15_tc45_cat2_code'))).to.eql(200);",
      "  pm.expect(Number(pm.collectionVariables.get('fr15_tc45_cat2_saved'))).to.eql(2);",
      '});',
      "pm.test('FR15-TC45: PUT with boundary price = 0 must return 400 Bad Request', function () {",
      '  pm.response.to.have.status(400);',
      "  pm.expect(jsonData).to.be.an('object');",
      "  pm.expect(jsonData.error).to.be.a('string').and.not.empty;",
      '});',
      "const targetId = pm.collectionVariables.get('fr15_tc45_id');",
      "fetchJson('GET', '/api/products/' + targetId, adminToken, function (err, res) {",
      "  pm.test('FR15-TC45: Existing product preserves price === 300000', function () {",
      '    pm.expect(err).to.be.null;',
      '    pm.expect(Number(res.json().price)).to.eql(300000);',
      '  });',
      '  cleanupProduct(targetId);',
      '});'
    ]
  }),

  makeItem({
    id: 'FR15-TC46',
    title: '[Human-Extended][SEC-05] JSON Object & Array Injection in POST /api/products',
    description: 'Source: Human-Extended | Expected FAIL on current SUT (lacks type validation on name/price/description)',
    prerequest: preEnsureAdmin(),
    rawBody: JSON.stringify(
      { name: ['Injected SP'], price: { $gt: 0 }, description: { nested: true }, imageUrl: '', category_id: 1 },
      null,
      2
    ),
    tests: assertRejectedNoCreate('FR15-TC46', 400, 'Bad Request')
  }),

  // Executed LAST in folder because server.js:162 throws an uncaught TypeError (null.toString())
  // inside async db.get callback, crashing the entire Node.js backend process (Remote DoS)!
  makeItem({
    id: 'FR15-TC42',
    title: '[Human-Extended][Crash/DoS] Creating product missing price on even ID crashes backend (ECONNRESET / 500 TypeError)',
    description: 'Source: Human-Extended (placed last in folder to avoid cascading ECONNREFUSED onto TC43-TC46) | Expected FAIL on current SUT (server.js:162 uncaught TypeError crashes Node.js process)',
    method: 'GET',
    rawUrl: '{{baseUrl}}/api/products/{{fr15_tc42_even_id}}',
    headers: [],
    prerequest: [
      ...COMMON_PRE_HELPERS,
      'ensureAdminToken(function (adminToken) {',
      '  const createdIds = [];',
      "  const payload = { name: 'NullPriceCrash_' + runId, description: 'Crash test', imageUrl: '', category_id: 1 };",
      '  function tryCreate(attempt) {',
      '    createTempProduct(adminToken, payload, function (id, code) {',
      '      if (code === 200 && id) {',
      '        createdIds.push(id);',
      '        if (Number(id) % 2 === 0 || attempt >= 3) {',
      "          pm.collectionVariables.set('fr15_tc42_even_id', id);",
      "          pm.collectionVariables.set('fr15_tc42_ids', JSON.stringify(createdIds));",
      '        } else {',
      '          tryCreate(attempt + 1);',
      '        }',
      '      } else {',
      "        pm.collectionVariables.set('fr15_tc42_even_id', '999999');",
      "        pm.collectionVariables.set('fr15_tc42_ids', JSON.stringify(createdIds));",
      '      }',
      '    });',
      '  }',
      '  tryCreate(1);',
      '});'
    ],
    tests: [
      "pm.test('FR15-TC42: [Crash/DoS Prevention] GET even-ID product with null price must respond cleanly (no ECONNRESET crash or HTTP 500)', function () {",
      "  pm.expect(pm.response.code, 'Backend crashed with uncaught TypeError (ECONNRESET) or HTTP 500 on null.toString()').to.be.oneOf([200, 400, 404]);",
      '});',
      "pm.test('FR15-TC42: Response must NOT leak TypeError stack trace or backend/server.js path', function () {",
      "  pm.expect(pm.response.code, 'No HTTP response received (Node.js server process terminated by uncaught TypeError)').to.be.a('number');",
      "  const txt = pm.response.text() || '';",
      "  pm.expect(txt).to.not.include('TypeError');",
      "  pm.expect(txt).to.not.include('server.js');",
      '});',
      'if (pm.response.code) {',
      "  let ids = []; try { ids = JSON.parse(pm.collectionVariables.get('fr15_tc42_ids') || '[]'); } catch (e) {}",
      '  cleanupProductList(ids, 0);',
      '}'
    ]
  })
];

if (fr15Items.length !== 46) {
  throw new Error(`Expected 46 FR-15 items, got ${fr15Items.length}`);
}

const collectionPath = path.resolve(__dirname, 'EShop_HW06_23120273.postman_collection.json');
if (!fs.existsSync(collectionPath)) {
  throw new Error(`Existing collection not found at ${collectionPath}.`);
}

const collection = JSON.parse(fs.readFileSync(collectionPath, 'utf8'));
const folderName = '03 - FR-15 Products (POST/PUT/DELETE /api/products)';
const fr15Folder = {
  name: folderName,
  description: '46 executable API test cases (FR15-TC01 to FR15-TC46): 40 AI-Generated (Audited & Fixed) + 6 Human-Extended.',
  item: fr15Items
};

const existingIdx = collection.item.findIndex((f) => f.name === folderName);
if (existingIdx >= 0) {
  collection.item[existingIdx] = fr15Folder;
} else {
  collection.item.push(fr15Folder);
}

fs.writeFileSync(collectionPath, JSON.stringify(collection, null, 2), 'utf8');
const totalReqs = collection.item.reduce((sum, f) => sum + (f.item ? f.item.length : 0), 0);
console.log(`Updated ${collectionPath}: ${collection.item.length} folders, ${totalReqs} total requests (${fr15Items.length} in ${folderName}).`);
