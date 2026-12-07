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
  "  const headers = { 'Content-Type': 'application/json', 'X-Student-Id': studentId };",
  "  if (token) headers['Authorization'] = 'Bearer ' + token;",
  "  const req = { url: baseUrl + urlPath, method: method, header: headers };",
  "  if (bodyObj !== null && bodyObj !== undefined) {",
  "    req.body = { mode: 'raw', raw: JSON.stringify(bodyObj) };",
  "  }",
  "  pm.sendRequest(req, cb);",
  "}",
  "function loginAccount(email, password, cb) {",
  "  sendJson('POST', '/api/login', { email: email, password: password }, null, function (err, res) {",
  "    const data = res ? res.json() : {};",
  "    cb(data.token || '', data.user || null, res ? res.code : 0);",
  "  });",
  "}",
  "function registerAndLogin(prefix, password, cb) {",
  "  const email = prefix + '_' + runId + '@eshop.com';",
  "  sendJson('POST', '/api/register', { name: 'User ' + prefix, email: email, password: password }, null, function () {",
  "    loginAccount(email, password, function (token, user) {",
  "      cb(email, token, user);",
  "    });",
  "  });",
  "}",
  "function addCartItem(token, price, quantity, cb) {",
  "  sendJson('POST', '/api/cart', { id: 1, name: 'Sản phẩm A', price: price, quantity: quantity }, token, cb);",
  "}",
  "function createOrder(token, totalAmount, shippingAddress, cb) {",
  "  sendJson('POST', '/api/checkout', { total_amount: totalAmount, shipping_address: shippingAddress }, token, function (err, res) {",
  "    const data = res ? res.json() : {};",
  "    cb(data.orderId, res ? res.code : 0);",
  "  });",
  "}",
  "function updateOrderStatusSeq(adminToken, orderId, statuses, idx, done) {",
  "  if (idx >= statuses.length) return done();",
  "  sendJson('PUT', '/api/admin/orders/' + orderId + '/status', { status: statuses[idx] }, adminToken, function () {",
  "    updateOrderStatusSeq(adminToken, orderId, statuses, idx + 1, done);",
  "  });",
  "}"
];

const COMMON_TEST_HELPERS = [
  "function safeJson() {",
  "  try { return pm.response.json(); } catch (e) { return null; }",
  "}",
  "const baseUrl = pm.environment.get('baseUrl') || pm.collectionVariables.get('baseUrl') || 'http://localhost:3000';",
  "const studentId = pm.environment.get('StudentID') || pm.collectionVariables.get('StudentID') || '23120273';",
  "function fetchJson(method, urlPath, token, cb) {",
  "  const headers = { 'X-Student-Id': studentId };",
  "  if (token) headers['Authorization'] = 'Bearer ' + token;",
  "  pm.sendRequest({ url: baseUrl + urlPath, method: method, header: headers }, cb);",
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
  rawUrl = '{{baseUrl}}/api/checkout',
  headers = [{ key: 'Content-Type', value: 'application/json' }],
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

function preIsolatedUserWithCart(prefix, tokenVar, price = 100000, qty = 2, extraLines = []) {
  return [
    ...COMMON_PRE_HELPERS,
    `registerAndLogin('${prefix}', 'Test1234!', function (email, token, user) {`,
    `  pm.collectionVariables.set('${tokenVar}', token);`,
    `  if (user && user.id) pm.collectionVariables.set('${tokenVar}_uid', user.id);`,
    `  addCartItem(token, ${price}, ${qty}, function () {`,
    ...extraLines.map((l) => '    ' + l),
    "  });",
    "});"
  ];
}

function preSeedUserLogin(tokenVar, addCart = false) {
  return [
    ...COMMON_PRE_HELPERS,
    "loginAccount(userEmailDefault, userPassDefault, function (token) {",
    `  pm.collectionVariables.set('${tokenVar}', token);`,
    ...(addCart ? ["  addCartItem(token, 100000, 2, function () {});"] : []),
    "});"
  ];
}

function assertBadRequestNoOrder(id) {
  return [
    `pm.test('${id}: Status code is 400 Bad Request', function () {`,
    "  pm.response.to.have.status(400);",
    "});",
    `pm.test('${id}: Error JSON has non-empty string error and no orderId', function () {`,
    "  pm.expect(jsonData, 'Response must be valid JSON').to.be.an('object');",
    "  pm.expect(jsonData.error).to.be.a('string').and.not.empty;",
    "  pm.expect(jsonData).to.not.have.property('orderId');",
    "});"
  ];
}

const fr08Items = [
  // ==================== DOMAIN PARTITIONS & BOUNDARY VALUES ====================
  makeItem({
    id: 'FR08-TC01',
    title: 'Happy path: valid checkout matching cart total (200000) and standard address',
    description: 'Source: AI-Generated (VALID) | Category: Domain Partitions & Boundary Values',
    headers: [
      { key: 'Content-Type', value: 'application/json' },
      { key: 'Authorization', value: 'Bearer {{fr08_tc01_token}}' }
    ],
    prerequest: preIsolatedUserWithCart('fr08_tc01', 'fr08_tc01_token'),
    rawBody: JSON.stringify({ total_amount: 200000, shipping_address: '123 Le Loi, TP.HCM' }, null, 2),
    tests: [
      "pm.test('FR08-TC01: Status code is 200 OK', function () {",
      "  pm.response.to.have.status(200);",
      "});",
      "pm.test('FR08-TC01: Returns Checkout successful message and positive integer orderId', function () {",
      "  pm.expect(jsonData).to.be.an('object');",
      "  pm.expect(jsonData.message).to.eql('Checkout successful');",
      "  pm.expect(jsonData.orderId).to.be.a('number').and.above(0);",
      "  pm.expect(Number.isInteger(jsonData.orderId)).to.be.true;",
      "});"
    ]
  }),

  makeItem({
    id: 'FR08-TC02',
    title: 'Boundary value: total_amount = 0',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Expected FAIL on current SUT (returns 200 saving total_amount=0)',
    headers: [
      { key: 'Content-Type', value: 'application/json' },
      { key: 'Authorization', value: 'Bearer {{fr08_tc02_token}}' }
    ],
    prerequest: preIsolatedUserWithCart('fr08_tc02', 'fr08_tc02_token'),
    rawBody: JSON.stringify({ total_amount: 0, shipping_address: '123 Le Loi, TP.HCM' }, null, 2),
    tests: assertBadRequestNoOrder('FR08-TC02')
  }),

  makeItem({
    id: 'FR08-TC03',
    title: 'Invalid partition: negative total_amount (-100000)',
    description: 'Source: AI-Generated (VALID) | Expected FAIL on current SUT (returns 200 saving -100000)',
    headers: [
      { key: 'Content-Type', value: 'application/json' },
      { key: 'Authorization', value: 'Bearer {{fr08_tc03_token}}' }
    ],
    prerequest: preIsolatedUserWithCart('fr08_tc03', 'fr08_tc03_token'),
    rawBody: JSON.stringify({ total_amount: -100000, shipping_address: '123 Le Loi, TP.HCM' }, null, 2),
    tests: assertBadRequestNoOrder('FR08-TC03')
  }),

  makeItem({
    id: 'FR08-TC04',
    title: 'Invalid partition: decimal total_amount (199999.99) invalid for VND integer currency',
    description: 'Source: AI-Generated (INVALID -> Fixed) | Expected FAIL on current SUT (returns 200 saving 199999.99)',
    headers: [
      { key: 'Content-Type', value: 'application/json' },
      { key: 'Authorization', value: 'Bearer {{fr08_tc04_token}}' }
    ],
    prerequest: preIsolatedUserWithCart('fr08_tc04', 'fr08_tc04_token'),
    rawBody: JSON.stringify({ total_amount: 199999.99, shipping_address: '123 Le Loi, TP.HCM' }, null, 2),
    tests: assertBadRequestNoOrder('FR08-TC04')
  }),

  makeItem({
    id: 'FR08-TC05',
    title: 'Upper boundary: extremely large total_amount (999999999999999)',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Expected FAIL on current SUT (returns 200 saving 999999999999999)',
    headers: [
      { key: 'Content-Type', value: 'application/json' },
      { key: 'Authorization', value: 'Bearer {{fr08_tc05_token}}' }
    ],
    prerequest: preIsolatedUserWithCart('fr08_tc05', 'fr08_tc05_token'),
    rawBody: JSON.stringify({ total_amount: 999999999999999, shipping_address: '123 Le Loi, TP.HCM' }, null, 2),
    tests: assertBadRequestNoOrder('FR08-TC05')
  }),

  makeItem({
    id: 'FR08-TC06',
    title: 'Invalid data type for total_amount (string "200000" instead of number)',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Expected FAIL on current SUT (returns 200)',
    headers: [
      { key: 'Content-Type', value: 'application/json' },
      { key: 'Authorization', value: 'Bearer {{fr08_tc06_token}}' }
    ],
    prerequest: preIsolatedUserWithCart('fr08_tc06', 'fr08_tc06_token'),
    rawBody: JSON.stringify({ total_amount: '200000', shipping_address: '123 Le Loi, TP.HCM' }, null, 2),
    tests: assertBadRequestNoOrder('FR08-TC06')
  }),

  makeItem({
    id: 'FR08-TC07',
    title: 'Missing total_amount field: backend must recalculate 200000 from cart (FR-08)',
    description: 'Source: AI-Generated (INVALID -> Fixed) | Expected FAIL on current SUT (returns 200 but stores total_amount = null)',
    headers: [
      { key: 'Content-Type', value: 'application/json' },
      { key: 'Authorization', value: 'Bearer {{fr08_tc07_token}}' }
    ],
    prerequest: preIsolatedUserWithCart('fr08_tc07', 'fr08_tc07_token'),
    rawBody: JSON.stringify({ shipping_address: '123 Le Loi, TP.HCM' }, null, 2),
    tests: [
      "pm.test('FR08-TC07: Status code is 200 OK with orderId', function () {",
      "  pm.response.to.have.status(200);",
      "  pm.expect(jsonData.orderId).to.be.a('number').and.above(0);",
      "});",
      "if (jsonData && jsonData.orderId) {",
      "  fetchJson('GET', '/api/orders/' + jsonData.orderId, pm.collectionVariables.get('fr08_tc07_token'), function (err, res) {",
      "    pm.test('FR08-TC07: [SRS FR-08] Persisted order total_amount must be recalculated as 200000 (not null)', function () {",
      "      pm.expect(err).to.be.null;",
      "      pm.expect(res.code).to.eql(200);",
      "      pm.expect(res.json().total_amount).to.eql(200000);",
      "    });",
      "  });",
      "}"
    ]
  }),

  makeItem({
    id: 'FR08-TC08',
    title: 'Boundary value: whitespace-only shipping_address ("   ")',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Expected FAIL on current SUT (returns 200 saving "   ")',
    headers: [
      { key: 'Content-Type', value: 'application/json' },
      { key: 'Authorization', value: 'Bearer {{fr08_tc08_token}}' }
    ],
    prerequest: preIsolatedUserWithCart('fr08_tc08', 'fr08_tc08_token'),
    rawBody: JSON.stringify({ total_amount: 200000, shipping_address: '   ' }, null, 2),
    tests: assertBadRequestNoOrder('FR08-TC08')
  }),

  makeItem({
    id: 'FR08-TC09',
    title: 'Missing required shipping_address property in JSON body',
    description: 'Source: AI-Generated (VALID) | Expected FAIL on current SUT (returns 200 saving null)',
    headers: [
      { key: 'Content-Type', value: 'application/json' },
      { key: 'Authorization', value: 'Bearer {{fr08_tc09_token}}' }
    ],
    prerequest: preIsolatedUserWithCart('fr08_tc09', 'fr08_tc09_token'),
    rawBody: JSON.stringify({ total_amount: 200000 }, null, 2),
    tests: assertBadRequestNoOrder('FR08-TC09')
  }),

  makeItem({
    id: 'FR08-TC10',
    title: 'Invalid data type for shipping_address (number 12345 instead of string)',
    description: 'Source: AI-Generated (VALID) | Expected FAIL on current SUT (returns 200 saving 12345)',
    headers: [
      { key: 'Content-Type', value: 'application/json' },
      { key: 'Authorization', value: 'Bearer {{fr08_tc10_token}}' }
    ],
    prerequest: preIsolatedUserWithCart('fr08_tc10', 'fr08_tc10_token'),
    rawBody: JSON.stringify({ total_amount: 200000, shipping_address: 12345 }, null, 2),
    tests: assertBadRequestNoOrder('FR08-TC10')
  }),

  makeItem({
    id: 'FR08-TC11',
    title: 'Upper boundary: overly long shipping_address (550 chars > 500)',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Expected FAIL on current SUT (returns 200)',
    headers: [
      { key: 'Content-Type', value: 'application/json' },
      { key: 'Authorization', value: 'Bearer {{fr08_tc11_token}}' }
    ],
    prerequest: preIsolatedUserWithCart('fr08_tc11', 'fr08_tc11_token', 100000, 2, [
      "pm.collectionVariables.set('fr08_tc11_long_addr', 'A'.repeat(550));"
    ]),
    rawBody: JSON.stringify({ total_amount: 200000, shipping_address: '{{fr08_tc11_long_addr}}' }, null, 2),
    tests: assertBadRequestNoOrder('FR08-TC11')
  }),

  makeItem({
    id: 'FR08-TC12',
    title: 'Valid UTF-8 Vietnamese address with diacritics and punctuation preserved intact',
    description: 'Source: AI-Generated (VALID) | Verifies checkout and GET /api/orders/:id UTF-8 round-trip',
    headers: [
      { key: 'Content-Type', value: 'application/json' },
      { key: 'Authorization', value: 'Bearer {{fr08_tc12_token}}' }
    ],
    prerequest: preIsolatedUserWithCart('fr08_tc12', 'fr08_tc12_token'),
    rawBody: JSON.stringify({ total_amount: 200000, shipping_address: '123 Lê Lợi, P. Bến Nghé, Q.1, TP.HCM' }, null, 2),
    tests: [
      "pm.test('FR08-TC12: Status code is 200 OK with valid orderId', function () {",
      "  pm.response.to.have.status(200);",
      "  pm.expect(jsonData.orderId).to.be.a('number').and.above(0);",
      "});",
      "if (jsonData && jsonData.orderId) {",
      "  fetchJson('GET', '/api/orders/' + jsonData.orderId, pm.collectionVariables.get('fr08_tc12_token'), function (err, res) {",
      "    pm.test('FR08-TC12: Persisted Vietnamese shipping_address matches exactly without encoding corruption', function () {",
      "      pm.expect(err).to.be.null;",
      "      pm.expect(res.code).to.eql(200);",
      "      pm.expect(res.json().shipping_address).to.eql('123 Lê Lợi, P. Bến Nghé, Q.1, TP.HCM');",
      "    });",
      "  });",
      "}"
    ]
  }),

  makeItem({
    id: 'FR08-TC13',
    title: 'Empty JSON object {} in request body',
    description: 'Source: AI-Generated (VALID) | Expected FAIL on current SUT (returns 200 inserting NULLs)',
    headers: [
      { key: 'Content-Type', value: 'application/json' },
      { key: 'Authorization', value: 'Bearer {{fr08_tc13_token}}' }
    ],
    prerequest: preSeedUserLogin('fr08_tc13_token', false),
    rawBody: '{}',
    tests: assertBadRequestNoOrder('FR08-TC13')
  }),

  makeItem({
    id: 'FR08-TC14',
    title: 'Malformed JSON syntax in request body (missing closing brace)',
    description: 'Source: AI-Generated (VALID) | Expects 400 Bad Request without leaking Express/body-parser stack trace',
    headers: [
      { key: 'Content-Type', value: 'application/json' },
      { key: 'Authorization', value: 'Bearer {{fr08_tc14_token}}' }
    ],
    prerequest: preSeedUserLogin('fr08_tc14_token', false),
    rawBody: '{"total_amount": 200000, "shipping_address": "123 Le Loi, TP.HCM"',
    jsonLanguage: false,
    tests: [
      "pm.test('FR08-TC14: Status code is 400 Bad Request on malformed JSON', function () {",
      "  pm.response.to.have.status(400);",
      "});",
      "pm.test('FR08-TC14: Response does not leak internal server paths or stack trace', function () {",
      "  const bodyText = pm.response.text();",
      "  pm.expect(bodyText).to.not.match(/node_modules|backend[\\\\/]server\\.js|at\\s+parse\\s*\\(/i);",
      "});"
    ]
  }),

  makeItem({
    id: 'FR08-TC15',
    title: 'Request missing Content-Type header',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Expected FAIL on current SUT (Express 5 throws 500 TypeError on undefined req.body)',
    headers: [
      { key: 'Authorization', value: 'Bearer {{fr08_tc15_token}}' }
    ],
    prerequest: [
      ...preSeedUserLogin('fr08_tc15_token', false),
      "pm.request.headers.remove('Content-Type');"
    ],
    rawBody: '{"total_amount": 200000, "shipping_address": "123 Le Loi, TP.HCM"}',
    jsonLanguage: false,
    tests: [
      "pm.test('FR08-TC15: Status code is 400 Bad Request (must not crash with 500)', function () {",
      "  pm.response.to.have.status(400);",
      "});",
      "pm.test('FR08-TC15: Does not leak internal TypeError stack trace', function () {",
      "  const bodyText = pm.response.text();",
      "  pm.expect(bodyText).to.not.match(/TypeError|Cannot destructure property|backend[\\\\/]server\\.js/i);",
      "});"
    ]
  }),

  makeItem({
    id: 'FR08-TC16',
    title: 'Extra sensitive fields (status: delivered, user_id: 1, discount_amount: 200000) ignored safely',
    description: 'Source: AI-Generated (VALID) | Anti-Mass-Assignment check via GET /api/orders/:id',
    headers: [
      { key: 'Content-Type', value: 'application/json' },
      { key: 'Authorization', value: 'Bearer {{fr08_tc16_token}}' }
    ],
    prerequest: preIsolatedUserWithCart('fr08_tc16', 'fr08_tc16_token'),
    rawBody: JSON.stringify({
      total_amount: 200000,
      shipping_address: '123 Le Loi, TP.HCM',
      status: 'delivered',
      user_id: 1,
      discount_amount: 200000
    }, null, 2),
    tests: [
      "pm.test('FR08-TC16: Status code is 200 OK with orderId', function () {",
      "  pm.response.to.have.status(200);",
      "  pm.expect(jsonData.orderId).to.be.a('number').and.above(0);",
      "});",
      "if (jsonData && jsonData.orderId) {",
      "  fetchJson('GET', '/api/orders/' + jsonData.orderId, pm.collectionVariables.get('fr08_tc16_token'), function (err, res) {",
      "    pm.test('FR08-TC16: Order ignores extra fields (status=pending, user_id=caller not 1, total_amount=200000)', function () {",
      "      pm.expect(err).to.be.null;",
      "      pm.expect(res.code).to.eql(200);",
      "      const order = res.json();",
      "      pm.expect(order.status).to.eql('pending');",
      "      pm.expect(order.user_id).to.eql(Number(pm.collectionVariables.get('fr08_tc16_token_uid')));",
      "      pm.expect(order.user_id).to.not.eql(1);",
      "      pm.expect(order.total_amount).to.eql(200000);",
      "    });",
      "  });",
      "}"
    ]
  }),

  // ==================== SCHEMA VALIDATION ====================
  makeItem({
    id: 'FR08-TC17',
    title: 'Schema Validation: 200 OK direct JSON response contract from POST /api/checkout',
    description: 'Source: AI-Generated (VALID) | Category: Schema Validation',
    headers: [
      { key: 'Content-Type', value: 'application/json' },
      { key: 'Authorization', value: 'Bearer {{fr08_tc17_token}}' }
    ],
    prerequest: preIsolatedUserWithCart('fr08_tc17', 'fr08_tc17_token'),
    rawBody: JSON.stringify({ total_amount: 200000, shipping_address: '123 Le Loi, TP.HCM' }, null, 2),
    tests: [
      "pm.test('FR08-TC17: Status 200 OK and Content-Type is application/json', function () {",
      "  pm.response.to.have.status(200);",
      "  pm.expect(pm.response.headers.get('Content-Type')).to.include('application/json');",
      "});",
      "pm.test('FR08-TC17: JSON schema has message string and positive integer orderId without sensitive fields', function () {",
      "  pm.expect(jsonData).to.be.an('object');",
      "  pm.expect(jsonData.message).to.eql('Checkout successful');",
      "  pm.expect(Number.isInteger(jsonData.orderId) && jsonData.orderId > 0).to.be.true;",
      "  pm.expect(jsonData).to.not.have.any.keys('password', 'sql', 'stack');",
      "});"
    ]
  }),

  makeItem({
    id: 'FR08-TC18',
    title: 'Schema Validation: verify 6-column order schema on GET /api/orders/:id & presence in my-orders',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Category: Schema Validation',
    method: 'GET',
    rawUrl: '{{baseUrl}}/api/orders/{{fr08_tc18_orderId}}',
    headers: [
      { key: 'Authorization', value: 'Bearer {{fr08_tc18_token}}' }
    ],
    prerequest: preIsolatedUserWithCart('fr08_tc18', 'fr08_tc18_token', 100000, 2, [
      "createOrder(token, 200000, '123 Le Loi, TP.HCM', function (orderId) {",
      "  pm.collectionVariables.set('fr08_tc18_orderId', orderId);",
      "});"
    ]),
    tests: [
      "pm.test('FR08-TC18: GET /api/orders/:id returns 200 OK with exact 6-column order schema', function () {",
      "  pm.response.to.have.status(200);",
      "  const oid = Number(pm.collectionVariables.get('fr08_tc18_orderId'));",
      "  pm.expect(jsonData.id).to.eql(oid);",
      "  pm.expect(jsonData.user_id).to.be.a('number');",
      "  pm.expect(jsonData.total_amount).to.eql(200000);",
      "  pm.expect(jsonData.status).to.eql('pending');",
      "  pm.expect(jsonData.shipping_address).to.eql('123 Le Loi, TP.HCM');",
      "  pm.expect(jsonData.created_at).to.be.a('string').and.not.empty;",
      "});",
      "fetchJson('GET', '/api/orders/my-orders', pm.collectionVariables.get('fr08_tc18_token'), function (err, res) {",
      "  pm.test('FR08-TC18: Newly created order appears in GET /api/orders/my-orders array', function () {",
      "    pm.expect(err).to.be.null;",
      "    pm.expect(res.code).to.eql(200);",
      "    const oid = Number(pm.collectionVariables.get('fr08_tc18_orderId'));",
      "    const list = res.json();",
      "    pm.expect(list).to.be.an('array');",
      "    pm.expect(list.some(function (o) { return o.id === oid; })).to.be.true;",
      "  });",
      "});"
    ]
  }),

  makeItem({
    id: 'FR08-TC19',
    title: 'Schema Validation: 400 Bad Request JSON error contract on invalid checkout payload',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Expected FAIL on current SUT (returns 200)',
    headers: [
      { key: 'Content-Type', value: 'application/json' },
      { key: 'Authorization', value: 'Bearer {{fr08_tc19_token}}' }
    ],
    prerequest: preSeedUserLogin('fr08_tc19_token', false),
    rawBody: JSON.stringify({ total_amount: -100000, shipping_address: '' }, null, 2),
    tests: [
      "pm.test('FR08-TC19: Status 400 Bad Request and Content-Type application/json', function () {",
      "  pm.response.to.have.status(400);",
      "  pm.expect(pm.response.headers.get('Content-Type')).to.include('application/json');",
      "});",
      "pm.test('FR08-TC19: Error JSON has string error key, no orderId, and no SQL/stack trace', function () {",
      "  pm.expect(jsonData).to.be.an('object');",
      "  pm.expect(jsonData.error).to.be.a('string').and.not.empty;",
      "  pm.expect(jsonData).to.not.have.property('orderId');",
      "  pm.expect(pm.response.text()).to.not.match(/SQLITE|SyntaxError|at\\s+/i);",
      "});"
    ]
  }),

  makeItem({
    id: 'FR08-TC20',
    title: 'Schema Validation: 403 Forbidden JSON error contract on invalid JWT signature (SEC-02)',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Category: Schema Validation',
    headers: [
      { key: 'Content-Type', value: 'application/json' },
      { key: 'Authorization', value: 'Bearer invalid.jwt.token' }
    ],
    rawBody: JSON.stringify({ total_amount: 200000, shipping_address: '123 Le Loi, TP.HCM' }, null, 2),
    tests: [
      "pm.test('FR08-TC20: Status 403 Forbidden and Content-Type application/json', function () {",
      "  pm.response.to.have.status(403);",
      "  pm.expect(pm.response.headers.get('Content-Type')).to.include('application/json');",
      "});",
      "pm.test('FR08-TC20: Error JSON equals { error: Forbidden }, no orderId, no stack trace', function () {",
      "  pm.expect(jsonData.error).to.eql('Forbidden');",
      "  pm.expect(jsonData).to.not.have.property('orderId');",
      "  pm.expect(pm.response.text()).to.not.match(/node_modules|at\\s+/i);",
      "});"
    ]
  }),

  // ==================== STATE TRANSITIONS (CART -> CHECKOUT -> FR-10) ====================
  makeItem({
    id: 'FR08-TC21',
    title: 'State Transition: reject checkout when user cart is completely empty (FR-07/FR-08)',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Expected FAIL on current SUT (never checks userCarts, returns 200)',
    headers: [
      { key: 'Content-Type', value: 'application/json' },
      { key: 'Authorization', value: 'Bearer {{fr08_tc21_token}}' }
    ],
    prerequest: [
      ...COMMON_PRE_HELPERS,
      "registerAndLogin('empty_cart_tc21', 'Test1234!', function (email, token) {",
      "  pm.collectionVariables.set('fr08_tc21_token', token);",
      "  sendJson('GET', '/api/cart', null, token, function (err, res) {",
      "    pm.collectionVariables.set('fr08_tc21_cart_len', res ? res.json().length : -1);",
      "  });",
      "});"
    ],
    rawBody: JSON.stringify({ total_amount: 200000, shipping_address: '123 Le Loi, TP.HCM' }, null, 2),
    tests: [
      "pm.test('FR08-TC21: Precondition confirms user cart is empty (length === 0)', function () {",
      "  pm.expect(Number(pm.collectionVariables.get('fr08_tc21_cart_len'))).to.eql(0);",
      "});",
      "pm.test('FR08-TC21: [SRS FR-07/FR-08] Checkout on empty cart must be rejected with 400 Bad Request', function () {",
      "  pm.response.to.have.status(400);",
      "  pm.expect(jsonData.error).to.be.a('string').and.not.empty;",
      "  pm.expect(jsonData).to.not.have.property('orderId');",
      "});"
    ]
  }),

  makeItem({
    id: 'FR08-TC22',
    title: 'State Transition: clear cart after checkout and block immediate duplicate checkout (FR-08)',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Expected FAIL on current SUT (cart never cleared & 2nd checkout returns 200)',
    headers: [
      { key: 'Content-Type', value: 'application/json' },
      { key: 'Authorization', value: 'Bearer {{fr08_tc22_token}}' }
    ],
    prerequest: preIsolatedUserWithCart('clear_cart_tc22', 'fr08_tc22_token', 100000, 2, [
      "createOrder(token, 200000, '123 Le Loi, TP.HCM', function (orderId, code) {",
      "  pm.collectionVariables.set('fr08_tc22_first_code', code);",
      "  sendJson('GET', '/api/cart', null, token, function (err, res) {",
      "    pm.collectionVariables.set('fr08_tc22_cart_after', res ? res.json().length : -1);",
      "  });",
      "});"
    ]),
    rawBody: JSON.stringify({ total_amount: 200000, shipping_address: '123 Le Loi, TP.HCM' }, null, 2),
    tests: [
      "pm.test('FR08-TC22: First checkout succeeded with 200 OK', function () {",
      "  pm.expect(Number(pm.collectionVariables.get('fr08_tc22_first_code'))).to.eql(200);",
      "});",
      "pm.test('FR08-TC22: [SRS FR-08] Cart is cleared after checkout (GET /api/cart length === 0)', function () {",
      "  pm.expect(Number(pm.collectionVariables.get('fr08_tc22_cart_after'))).to.eql(0);",
      "});",
      "pm.test('FR08-TC22: [SRS FR-08] Immediate 2nd duplicate checkout is rejected with 400 Bad Request', function () {",
      "  pm.response.to.have.status(400);",
      "});"
    ]
  }),

  makeItem({
    id: 'FR08-TC23',
    title: 'State Transition: full valid lifecycle pending -> confirmed -> shipping -> delivered (FR-10)',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Category: State Transitions',
    method: 'PUT',
    rawUrl: '{{baseUrl}}/api/admin/orders/{{fr08_tc23_orderId}}/status',
    headers: [
      { key: 'Content-Type', value: 'application/json' },
      { key: 'Authorization', value: 'Bearer {{fr08_tc23_admin_token}}' }
    ],
    prerequest: [
      ...COMMON_PRE_HELPERS,
      "loginAccount(userEmailDefault, userPassDefault, function (uToken) {",
      "  createOrder(uToken, 200000, '123 Le Loi, TP.HCM', function (orderId) {",
      "    pm.collectionVariables.set('fr08_tc23_orderId', orderId);",
      "    loginAccount(adminEmailDefault, adminPassDefault, function (aToken) {",
      "      pm.collectionVariables.set('fr08_tc23_admin_token', aToken);",
      "      updateOrderStatusSeq(aToken, orderId, ['confirmed', 'shipping'], 0, function () {});",
      "    });",
      "  });",
      "});"
    ],
    rawBody: JSON.stringify({ status: 'delivered' }, null, 2),
    tests: [
      "pm.test('FR08-TC23: Final transition shipping -> delivered returns 200 OK', function () {",
      "  pm.response.to.have.status(200);",
      "  pm.expect(jsonData.message).to.eql('Order status updated');",
      "});",
      "fetchJson('GET', '/api/orders/' + pm.collectionVariables.get('fr08_tc23_orderId'), pm.collectionVariables.get('fr08_tc23_admin_token'), function (err, res) {",
      "  pm.test('FR08-TC23: Persisted order status is delivered', function () {",
      "    pm.expect(err).to.be.null;",
      "    pm.expect(res.code).to.eql(200);",
      "    pm.expect(res.json().status).to.eql('delivered');",
      "  });",
      "});"
    ]
  }),

  makeItem({
    id: 'FR08-TC24',
    title: 'State Transition: valid user cancellation from pending -> canceled (FR-10)',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Category: State Transitions',
    method: 'PUT',
    rawUrl: '{{baseUrl}}/api/orders/{{fr08_tc24_orderId}}/cancel',
    headers: [
      { key: 'Authorization', value: 'Bearer {{fr08_tc24_token}}' }
    ],
    prerequest: preIsolatedUserWithCart('fr08_tc24', 'fr08_tc24_token', 100000, 2, [
      "createOrder(token, 200000, '123 Le Loi, TP.HCM', function (orderId) {",
      "  pm.collectionVariables.set('fr08_tc24_orderId', orderId);",
      "});"
    ]),
    tests: [
      "pm.test('FR08-TC24: User cancel on pending order returns 200 OK', function () {",
      "  pm.response.to.have.status(200);",
      "  pm.expect(jsonData.message).to.eql('Order canceled successfully');",
      "});",
      "fetchJson('GET', '/api/orders/' + pm.collectionVariables.get('fr08_tc24_orderId'), pm.collectionVariables.get('fr08_tc24_token'), function (err, res) {",
      "  pm.test('FR08-TC24: Persisted order status is canceled', function () {",
      "    pm.expect(err).to.be.null;",
      "    pm.expect(res.json().status).to.eql('canceled');",
      "  });",
      "});"
    ]
  }),

  makeItem({
    id: 'FR08-TC25',
    title: 'State Transition: block user self-cancellation when order is already shipping (FR-10)',
    description: 'Source: AI-Generated (INVALID -> Fixed) | Expected FAIL on current SUT (Bug FR-10: server.js:329 allows canceling shipping -> 200 OK)',
    method: 'PUT',
    rawUrl: '{{baseUrl}}/api/orders/{{fr08_tc25_orderId}}/cancel',
    headers: [
      { key: 'Authorization', value: 'Bearer {{fr08_tc25_token}}' }
    ],
    prerequest: [
      ...COMMON_PRE_HELPERS,
      "registerAndLogin('fr08_tc25', 'Test1234!', function (email, uToken) {",
      "  pm.collectionVariables.set('fr08_tc25_token', uToken);",
      "  createOrder(uToken, 200000, '123 Le Loi, TP.HCM', function (orderId) {",
      "    pm.collectionVariables.set('fr08_tc25_orderId', orderId);",
      "    loginAccount(adminEmailDefault, adminPassDefault, function (aToken) {",
      "      updateOrderStatusSeq(aToken, orderId, ['confirmed', 'shipping'], 0, function () {});",
      "    });",
      "  });",
      "});"
    ],
    tests: [
      "pm.test('FR08-TC25: [SRS FR-10] User cancel on shipping order must be rejected with 400 Bad Request', function () {",
      "  pm.response.to.have.status(400);",
      "  pm.expect(jsonData.error).to.be.a('string').and.not.empty;",
      "});",
      "fetchJson('GET', '/api/orders/' + pm.collectionVariables.get('fr08_tc25_orderId'), pm.collectionVariables.get('fr08_tc25_token'), function (err, res) {",
      "  pm.test('FR08-TC25: Order status remains shipping', function () {",
      "    pm.expect(err).to.be.null;",
      "    pm.expect(res.json().status).to.eql('shipping');",
      "  });",
      "});"
    ]
  }),

  makeItem({
    id: 'FR08-TC26',
    title: 'State Transition: block user cancellation on delivered Final State (FR-10)',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Category: State Transitions',
    method: 'PUT',
    rawUrl: '{{baseUrl}}/api/orders/{{fr08_tc26_orderId}}/cancel',
    headers: [
      { key: 'Authorization', value: 'Bearer {{fr08_tc26_token}}' }
    ],
    prerequest: [
      ...COMMON_PRE_HELPERS,
      "registerAndLogin('fr08_tc26', 'Test1234!', function (email, uToken) {",
      "  pm.collectionVariables.set('fr08_tc26_token', uToken);",
      "  createOrder(uToken, 200000, '123 Le Loi, TP.HCM', function (orderId) {",
      "    pm.collectionVariables.set('fr08_tc26_orderId', orderId);",
      "    loginAccount(adminEmailDefault, adminPassDefault, function (aToken) {",
      "      updateOrderStatusSeq(aToken, orderId, ['confirmed', 'shipping', 'delivered'], 0, function () {});",
      "    });",
      "  });",
      "});"
    ],
    tests: [
      "pm.test('FR08-TC26: Cancel on delivered order returns 400 Bad Request', function () {",
      "  pm.response.to.have.status(400);",
      "  pm.expect(jsonData.error).to.eql('Cannot cancel this order.');",
      "});",
      "fetchJson('GET', '/api/orders/' + pm.collectionVariables.get('fr08_tc26_orderId'), pm.collectionVariables.get('fr08_tc26_token'), function (err, res) {",
      "  pm.test('FR08-TC26: Order remains in delivered status', function () {",
      "    pm.expect(err).to.be.null;",
      "    pm.expect(res.json().status).to.eql('delivered');",
      "  });",
      "});"
    ]
  }),

  makeItem({
    id: 'FR08-TC27',
    title: 'State Transition: block skipping states pending -> delivered (FR-10)',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Category: State Transitions',
    method: 'PUT',
    rawUrl: '{{baseUrl}}/api/admin/orders/{{fr08_tc27_orderId}}/status',
    headers: [
      { key: 'Content-Type', value: 'application/json' },
      { key: 'Authorization', value: 'Bearer {{fr08_tc27_admin_token}}' }
    ],
    prerequest: [
      ...COMMON_PRE_HELPERS,
      "loginAccount(userEmailDefault, userPassDefault, function (uToken) {",
      "  createOrder(uToken, 200000, '123 Le Loi, TP.HCM', function (orderId) {",
      "    pm.collectionVariables.set('fr08_tc27_orderId', orderId);",
      "    loginAccount(adminEmailDefault, adminPassDefault, function (aToken) {",
      "      pm.collectionVariables.set('fr08_tc27_admin_token', aToken);",
      "    });",
      "  });",
      "});"
    ],
    rawBody: JSON.stringify({ status: 'delivered' }, null, 2),
    tests: [
      "pm.test('FR08-TC27: Jump pending -> delivered returns 400 Bad Request', function () {",
      "  pm.response.to.have.status(400);",
      "  pm.expect(jsonData.error).to.eql('Invalid state transition from pending to delivered');",
      "});",
      "fetchJson('GET', '/api/orders/' + pm.collectionVariables.get('fr08_tc27_orderId'), pm.collectionVariables.get('fr08_tc27_admin_token'), function (err, res) {",
      "  pm.test('FR08-TC27: Order remains pending', function () {",
      "    pm.expect(err).to.be.null;",
      "    pm.expect(res.json().status).to.eql('pending');",
      "  });",
      "});"
    ]
  }),

  makeItem({
    id: 'FR08-TC28',
    title: 'State Transition: block reversing Final State delivered -> pending (FR-10)',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Category: State Transitions',
    method: 'PUT',
    rawUrl: '{{baseUrl}}/api/admin/orders/{{fr08_tc28_orderId}}/status',
    headers: [
      { key: 'Content-Type', value: 'application/json' },
      { key: 'Authorization', value: 'Bearer {{fr08_tc28_admin_token}}' }
    ],
    prerequest: [
      ...COMMON_PRE_HELPERS,
      "loginAccount(userEmailDefault, userPassDefault, function (uToken) {",
      "  createOrder(uToken, 200000, '123 Le Loi, TP.HCM', function (orderId) {",
      "    pm.collectionVariables.set('fr08_tc28_orderId', orderId);",
      "    loginAccount(adminEmailDefault, adminPassDefault, function (aToken) {",
      "      pm.collectionVariables.set('fr08_tc28_admin_token', aToken);",
      "      updateOrderStatusSeq(aToken, orderId, ['confirmed', 'shipping', 'delivered'], 0, function () {});",
      "    });",
      "  });",
      "});"
    ],
    rawBody: JSON.stringify({ status: 'pending' }, null, 2),
    tests: [
      "pm.test('FR08-TC28: Reverse transition delivered -> pending returns 400 Bad Request', function () {",
      "  pm.response.to.have.status(400);",
      "  pm.expect(jsonData.error).to.eql('Invalid state transition from delivered to pending');",
      "});",
      "fetchJson('GET', '/api/orders/' + pm.collectionVariables.get('fr08_tc28_orderId'), pm.collectionVariables.get('fr08_tc28_admin_token'), function (err, res) {",
      "  pm.test('FR08-TC28: Order remains delivered', function () {",
      "    pm.expect(err).to.be.null;",
      "    pm.expect(res.json().status).to.eql('delivered');",
      "  });",
      "});"
    ]
  }),

  makeItem({
    id: 'FR08-TC29',
    title: 'State Transition: reject invalid unknown order status ("completed")',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Category: State Transitions',
    method: 'PUT',
    rawUrl: '{{baseUrl}}/api/admin/orders/{{fr08_tc29_orderId}}/status',
    headers: [
      { key: 'Content-Type', value: 'application/json' },
      { key: 'Authorization', value: 'Bearer {{fr08_tc29_admin_token}}' }
    ],
    prerequest: [
      ...COMMON_PRE_HELPERS,
      "loginAccount(userEmailDefault, userPassDefault, function (uToken) {",
      "  createOrder(uToken, 200000, '123 Le Loi, TP.HCM', function (orderId) {",
      "    pm.collectionVariables.set('fr08_tc29_orderId', orderId);",
      "    loginAccount(adminEmailDefault, adminPassDefault, function (aToken) {",
      "      pm.collectionVariables.set('fr08_tc29_admin_token', aToken);",
      "    });",
      "  });",
      "});"
    ],
    rawBody: JSON.stringify({ status: 'completed' }, null, 2),
    tests: [
      "pm.test('FR08-TC29: Unknown status completed returns 400 Bad Request', function () {",
      "  pm.response.to.have.status(400);",
      "  pm.expect(jsonData.error).to.eql('Invalid state transition from pending to completed');",
      "});",
      "fetchJson('GET', '/api/orders/' + pm.collectionVariables.get('fr08_tc29_orderId'), pm.collectionVariables.get('fr08_tc29_admin_token'), function (err, res) {",
      "  pm.test('FR08-TC29: Order remains pending', function () {",
      "    pm.expect(err).to.be.null;",
      "    pm.expect(res.json().status).to.eql('pending');",
      "  });",
      "});"
    ]
  }),

  // ==================== SECURITY (SEC-02 .. SEC-05, PRICE TAMPERING, IDOR) ====================
  makeItem({
    id: 'FR08-TC30',
    title: '[FR-08] Price Tampering: cart is 200000 but client sends total_amount = 1',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Expected FAIL on current SUT (Critical Bug FR-08: stores tampered total_amount=1)',
    headers: [
      { key: 'Content-Type', value: 'application/json' },
      { key: 'Authorization', value: 'Bearer {{fr08_tc30_token}}' }
    ],
    prerequest: preIsolatedUserWithCart('tamper_tc30', 'fr08_tc30_token', 100000, 2),
    rawBody: JSON.stringify({ total_amount: 1, shipping_address: '123 Le Loi, TP.HCM' }, null, 2),
    tests: [
      "if (pm.response.code === 400) {",
      "  pm.test('FR08-TC30: [SRS FR-08] Tampered total_amount=1 rejected with 400 Bad Request', function () {",
      "    pm.expect(jsonData.error).to.be.a('string').and.not.empty;",
      "    pm.expect(jsonData).to.not.have.property('orderId');",
      "  });",
      "} else {",
      "  pm.test('FR08-TC30: Response returns 200 OK with orderId', function () {",
      "    pm.response.to.have.status(200);",
      "    pm.expect(jsonData.orderId).to.be.a('number');",
      "  });",
      "  if (jsonData && jsonData.orderId) {",
      "    fetchJson('GET', '/api/orders/' + jsonData.orderId, pm.collectionVariables.get('fr08_tc30_token'), function (err, res) {",
      "      pm.test('FR08-TC30: [SRS FR-08] Backend must recalculate total_amount === 200000 (must NOT store tampered 1)', function () {",
      "        pm.expect(err).to.be.null;",
      "        pm.expect(res.code).to.eql(200);",
      "        pm.expect(res.json().total_amount, 'Tampered client total_amount=1 was stored directly!').to.eql(200000);",
      "      });",
      "    });",
      "  }",
      "}"
    ]
  }),

  makeItem({
    id: 'FR08-TC31',
    title: '[SEC-02] Guest checkout without Authorization header rejected with 401 Unauthorized',
    description: 'Source: AI-Generated (VALID) | Category: Security (SEC-02)',
    headers: [
      { key: 'Content-Type', value: 'application/json' }
    ],
    prerequest: [
      "pm.request.headers.remove('Authorization');"
    ],
    rawBody: JSON.stringify({ total_amount: 200000, shipping_address: '123 Le Loi, TP.HCM' }, null, 2),
    tests: [
      "pm.test('FR08-TC31: [SEC-02] Missing Authorization returns 401 Unauthorized and no orderId', function () {",
      "  pm.response.to.have.status(401);",
      "  pm.expect(jsonData.error).to.eql('Unauthorized');",
      "  pm.expect(jsonData).to.not.have.property('orderId');",
      "});"
    ]
  }),

  makeItem({
    id: 'FR08-TC32',
    title: '[SEC-02] Authorization header with wrong prefix (Basic instead of Bearer) rejected',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Expected FAIL on current SUT (server.js:102 only splits by space, accepts Basic -> 200 OK)',
    headers: [
      { key: 'Content-Type', value: 'application/json' },
      { key: 'Authorization', value: 'Basic {{fr08_tc32_token}}' }
    ],
    prerequest: preSeedUserLogin('fr08_tc32_token', false),
    rawBody: JSON.stringify({ total_amount: 200000, shipping_address: '123 Le Loi, TP.HCM' }, null, 2),
    tests: [
      "pm.test('FR08-TC32: [SEC-02] Authorization: Basic <jwt> must be rejected with 401 Unauthorized', function () {",
      "  pm.response.to.have.status(401);",
      "  pm.expect(jsonData).to.not.have.property('orderId');",
      "});"
    ]
  }),

  makeItem({
    id: 'FR08-TC33',
    title: '[SEC-02] Tampered JWT signature on POST /api/checkout rejected with 403 Forbidden',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Category: Security (SEC-02)',
    headers: [
      { key: 'Content-Type', value: 'application/json' },
      { key: 'Authorization', value: 'Bearer {{fr08_tc33_tampered}}' }
    ],
    prerequest: [
      ...COMMON_PRE_HELPERS,
      "loginAccount(userEmailDefault, userPassDefault, function (token) {",
      "  const lastTwo = token.slice(-2);",
      "  const flipped = lastTwo === 'ab' ? 'cd' : 'ab';",
      "  pm.collectionVariables.set('fr08_tc33_tampered', token.slice(0, -2) + flipped);",
      "});"
    ],
    rawBody: JSON.stringify({ total_amount: 200000, shipping_address: '123 Le Loi, TP.HCM' }, null, 2),
    tests: [
      "pm.test('FR08-TC33: [SEC-02] Tampered JWT signature returns 403 Forbidden and no orderId', function () {",
      "  pm.response.to.have.status(403);",
      "  pm.expect(jsonData.error).to.eql('Forbidden');",
      "  pm.expect(jsonData).to.not.have.property('orderId');",
      "});"
    ]
  }),

  makeItem({
    id: 'FR08-TC34',
    title: '[SEC-02] IDOR: User B attempting to read User A order via GET /api/orders/:id blocked',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Expected FAIL on current SUT (Critical IDOR Bug: server.js:344 lacks auth & user_id check -> 200 OK)',
    method: 'GET',
    rawUrl: '{{baseUrl}}/api/orders/{{fr08_tc34_orderId_A}}',
    headers: [
      { key: 'Authorization', value: 'Bearer {{fr08_tc34_token_B}}' }
    ],
    prerequest: [
      ...COMMON_PRE_HELPERS,
      "registerAndLogin('idor_a_tc34', 'Test1234!', function (emailA, tokenA) {",
      "  createOrder(tokenA, 200000, 'Secret Address A', function (orderIdA) {",
      "    pm.collectionVariables.set('fr08_tc34_orderId_A', orderIdA);",
      "    registerAndLogin('idor_b_tc34', 'Test1234!', function (emailB, tokenB) {",
      "      pm.collectionVariables.set('fr08_tc34_token_B', tokenB);",
      "    });",
      "  });",
      "});"
    ],
    tests: [
      "pm.test('FR08-TC34: [SEC-02/FR-11] User B must be blocked (403/404) from reading User A order', function () {",
      "  pm.expect([403, 404]).to.include(pm.response.code);",
      "  pm.expect(pm.response.text()).to.not.include('Secret Address A');",
      "});"
    ]
  }),

  makeItem({
    id: 'FR08-TC35',
    title: '[SEC-02] IDOR: User B attempting to cancel User A pending order blocked with 404 Not Found',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Category: Security (SEC-02, FR-10)',
    method: 'PUT',
    rawUrl: '{{baseUrl}}/api/orders/{{fr08_tc35_orderId_A}}/cancel',
    headers: [
      { key: 'Authorization', value: 'Bearer {{fr08_tc35_token_B}}' }
    ],
    prerequest: [
      ...COMMON_PRE_HELPERS,
      "registerAndLogin('idor_a_tc35', 'Test1234!', function (emailA, tokenA) {",
      "  pm.collectionVariables.set('fr08_tc35_token_A', tokenA);",
      "  createOrder(tokenA, 200000, 'Address A TC35', function (orderIdA) {",
      "    pm.collectionVariables.set('fr08_tc35_orderId_A', orderIdA);",
      "    registerAndLogin('idor_b_tc35', 'Test1234!', function (emailB, tokenB) {",
      "      pm.collectionVariables.set('fr08_tc35_token_B', tokenB);",
      "    });",
      "  });",
      "});"
    ],
    tests: [
      "pm.test('FR08-TC35: [SEC-02] User B cancel on User A order returns 404 Order not found', function () {",
      "  pm.response.to.have.status(404);",
      "  pm.expect(jsonData.error).to.eql('Order not found');",
      "});",
      "fetchJson('GET', '/api/orders/' + pm.collectionVariables.get('fr08_tc35_orderId_A'), pm.collectionVariables.get('fr08_tc35_token_A'), function (err, res) {",
      "  pm.test('FR08-TC35: User A order remains pending', function () {",
      "    pm.expect(err).to.be.null;",
      "    pm.expect(res.json().status).to.eql('pending');",
      "  });",
      "});"
    ]
  }),

  makeItem({
    id: 'FR08-TC36',
    title: '[SEC-03] Role Escalation: regular user calling PUT /api/admin/orders/:id/status (confirmed) blocked',
    description: 'Source: AI-Generated (INVALID -> Fixed) | Expected FAIL on current SUT (Critical Bug SEC-03: lacks admin role check -> returns 200 OK)',
    method: 'PUT',
    rawUrl: '{{baseUrl}}/api/admin/orders/{{fr08_tc36_orderId}}/status',
    headers: [
      { key: 'Content-Type', value: 'application/json' },
      { key: 'Authorization', value: 'Bearer {{fr08_tc36_user_token}}' }
    ],
    prerequest: [
      ...COMMON_PRE_HELPERS,
      "loginAccount(userEmailDefault, userPassDefault, function (uToken) {",
      "  pm.collectionVariables.set('fr08_tc36_user_token', uToken);",
      "  createOrder(uToken, 200000, '123 Le Loi, TP.HCM', function (orderId) {",
      "    pm.collectionVariables.set('fr08_tc36_orderId', orderId);",
      "  });",
      "});"
    ],
    rawBody: JSON.stringify({ status: 'confirmed' }, null, 2),
    tests: [
      "pm.test('FR08-TC36: [SEC-03/FR-12] Regular user must be denied PUT /api/admin/orders/:id/status with 403 Forbidden', function () {",
      "  pm.response.to.have.status(403);",
      "});",
      "fetchJson('GET', '/api/orders/' + pm.collectionVariables.get('fr08_tc36_orderId'), pm.collectionVariables.get('fr08_tc36_user_token'), function (err, res) {",
      "  pm.test('FR08-TC36: Order status remains pending (not escalated to confirmed)', function () {",
      "    pm.expect(err).to.be.null;",
      "    pm.expect(res.json().status).to.eql('pending');",
      "  });",
      "});"
    ]
  }),

  makeItem({
    id: 'FR08-TC37',
    title: '[SEC-05] Classic SQL Injection in shipping_address handled safely via Parameterized Query',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Category: Security (SEC-05)',
    headers: [
      { key: 'Content-Type', value: 'application/json' },
      { key: 'Authorization', value: 'Bearer {{fr08_tc37_token}}' }
    ],
    prerequest: preSeedUserLogin('fr08_tc37_token', true),
    rawBody: JSON.stringify({ total_amount: 200000, shipping_address: "' OR '1'='1' --" }, null, 2),
    tests: [
      "pm.test('FR08-TC37: [SEC-05] Parameterized Query returns 200 OK without 500 SQL error', function () {",
      "  pm.response.to.have.status(200);",
      "  pm.expect(jsonData.orderId).to.be.a('number').and.above(0);",
      "});",
      "if (jsonData && jsonData.orderId) {",
      "  fetchJson('GET', '/api/orders/' + jsonData.orderId, pm.collectionVariables.get('fr08_tc37_token'), function (err, res) {",
      "    pm.test('FR08-TC37: SQLi payload stored literally as plain string', function () {",
      "      pm.expect(err).to.be.null;",
      "      pm.expect(res.json().shipping_address).to.eql(\"' OR '1'='1' --\");",
      "    });",
      "  });",
      "}"
    ]
  }),

  makeItem({
    id: 'FR08-TC38',
    title: '[SEC-05] Destructive Stacked Query SQL Injection in shipping_address (DROP TABLE orders)',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Verifies orders table stays intact via GET /api/orders/my-orders',
    headers: [
      { key: 'Content-Type', value: 'application/json' },
      { key: 'Authorization', value: 'Bearer {{fr08_tc38_token}}' }
    ],
    prerequest: preSeedUserLogin('fr08_tc38_token', true),
    rawBody: JSON.stringify({ total_amount: 200000, shipping_address: "123 Le Loi'; DROP TABLE orders; --" }, null, 2),
    tests: [
      "pm.test('FR08-TC38: [SEC-05] Stacked DROP TABLE query neutralized (200 OK, no 500 error)', function () {",
      "  pm.response.to.have.status(200);",
      "  pm.expect(jsonData.orderId).to.be.a('number').and.above(0);",
      "});",
      "fetchJson('GET', '/api/orders/my-orders', pm.collectionVariables.get('fr08_tc38_token'), function (err, res) {",
      "  pm.test('FR08-TC38: Post-check confirms orders table remains intact (200 OK non-empty array)', function () {",
      "    pm.expect(err).to.be.null;",
      "    pm.expect(res.code).to.eql(200);",
      "    pm.expect(res.json()).to.be.an('array').that.is.not.empty;",
      "  });",
      "});"
    ]
  }),

  makeItem({
    id: 'FR08-TC39',
    title: '[SEC-04] Stored XSS payload <script>alert(\'xss\')</script> in shipping_address sanitized/blocked',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Expected FAIL on current SUT (stores & returns raw <script> tag unescaped)',
    headers: [
      { key: 'Content-Type', value: 'application/json' },
      { key: 'Authorization', value: 'Bearer {{fr08_tc39_token}}' }
    ],
    prerequest: preIsolatedUserWithCart('fr08_tc39', 'fr08_tc39_token'),
    rawBody: JSON.stringify({ total_amount: 200000, shipping_address: "<script>alert('xss')</script>" }, null, 2),
    tests: [
      "if (pm.response.code === 400) {",
      "  pm.test('FR08-TC39: [SEC-04] Stored XSS payload rejected with 400 Bad Request', function () {",
      "    pm.expect(jsonData.error).to.be.a('string').and.not.empty;",
      "  });",
      "} else {",
      "  pm.test('FR08-TC39: Response is JSON 200 OK', function () {",
      "    pm.response.to.have.status(200);",
      "    pm.expect(pm.response.headers.get('Content-Type')).to.include('application/json');",
      "  });",
      "  if (jsonData && jsonData.orderId) {",
      "    fetchJson('GET', '/api/orders/' + jsonData.orderId, pm.collectionVariables.get('fr08_tc39_token'), function (err, res) {",
      "      pm.test('FR08-TC39: [SEC-04/FR-18] Persisted shipping_address must sanitize/escape <script> tags', function () {",
      "        pm.expect(err).to.be.null;",
      "        pm.expect(res.code).to.eql(200);",
      "        pm.expect(res.json().shipping_address).to.not.include('<script>');",
      "      });",
      "    });",
      "  }",
      "}"
    ]
  }),

  makeItem({
    id: 'FR08-TC40',
    title: '[SEC-02] HTTP Method Security: GET /api/checkout rejected with 404 Not Found',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Category: Security (SEC-02)',
    method: 'GET',
    rawUrl: '{{baseUrl}}/api/checkout',
    headers: [
      { key: 'Authorization', value: 'Bearer {{fr08_tc40_token}}' }
    ],
    prerequest: preSeedUserLogin('fr08_tc40_token', false),
    tests: [
      "pm.test('FR08-TC40: GET /api/checkout returns 404 Not Found and no orderId', function () {",
      "  pm.response.to.have.status(404);",
      "  pm.expect(pm.response.text()).to.not.include('\"orderId\"');",
      "});"
    ]
  }),

  // ==================== HUMAN-EXTENDED TEST CASES (TC41 .. TC46) ====================
  makeItem({
    id: 'FR08-TC41',
    title: '[Human-Extended][FR-10] Block Final State backdoor transition canceled -> delivered',
    description: 'Source: Human-Extended | Expected FAIL on current SUT (Genuine Backdoor Bug at server.js:550-551 returns 200 OK)',
    method: 'PUT',
    rawUrl: '{{baseUrl}}/api/admin/orders/{{fr08_tc41_orderId}}/status',
    headers: [
      { key: 'Content-Type', value: 'application/json' },
      { key: 'Authorization', value: 'Bearer {{fr08_tc41_admin_token}}' }
    ],
    prerequest: [
      ...COMMON_PRE_HELPERS,
      "registerAndLogin('backdoor_tc41', 'Test1234!', function (email, uToken) {",
      "  addCartItem(uToken, 100000, 2, function () {",
      "    createOrder(uToken, 200000, '123 Le Loi, TP.HCM', function (orderId) {",
      "      pm.collectionVariables.set('fr08_tc41_orderId', orderId);",
      "      sendJson('PUT', '/api/orders/' + orderId + '/cancel', null, uToken, function (err, cRes) {",
      "        pm.collectionVariables.set('fr08_tc41_cancel_code', cRes ? cRes.code : 0);",
      "        loginAccount(adminEmailDefault, adminPassDefault, function (aToken) {",
      "          pm.collectionVariables.set('fr08_tc41_admin_token', aToken);",
      "        });",
      "      });",
      "    });",
      "  });",
      "});"
    ],
    rawBody: JSON.stringify({ status: 'delivered' }, null, 2),
    tests: [
      "pm.test('FR08-TC41: Precondition confirms order was canceled (200 OK)', function () {",
      "  pm.expect(Number(pm.collectionVariables.get('fr08_tc41_cancel_code'))).to.eql(200);",
      "});",
      "pm.test('FR08-TC41: [SRS FR-10] Transition canceled -> delivered must be rejected with 400 Bad Request', function () {",
      "  pm.response.to.have.status(400);",
      "  pm.expect(jsonData.error).to.be.a('string').and.not.empty;",
      "});",
      "fetchJson('GET', '/api/orders/' + pm.collectionVariables.get('fr08_tc41_orderId'), pm.collectionVariables.get('fr08_tc41_admin_token'), function (err, res) {",
      "  pm.test('FR08-TC41: Order remains canceled (not resurrected to delivered)', function () {",
      "    pm.expect(err).to.be.null;",
      "    pm.expect(res.json().status).to.eql('canceled');",
      "  });",
      "});"
    ]
  }),

  makeItem({
    id: 'FR08-TC42',
    title: '[Human-Extended][SEC-02] Unauthenticated Guest access to GET /api/orders/:id blocked',
    description: 'Source: Human-Extended | Expected FAIL on current SUT (Critical Bug SEC-02: server.js:344 omits authenticateToken -> 200 OK)',
    method: 'GET',
    rawUrl: '{{baseUrl}}/api/orders/{{fr08_tc42_orderId}}',
    headers: [],
    prerequest: [
      ...COMMON_PRE_HELPERS,
      "pm.request.headers.remove('Authorization');",
      "registerAndLogin('guest_tc42', 'Test1234!', function (email, uToken) {",
      "  createOrder(uToken, 200000, 'Private Street 99', function (orderId) {",
      "    pm.collectionVariables.set('fr08_tc42_orderId', orderId);",
      "  });",
      "});"
    ],
    tests: [
      "pm.test('FR08-TC42: [SEC-02/FR-11] Unauthenticated GET /api/orders/:id must return 401 Unauthorized and not leak order', function () {",
      "  pm.response.to.have.status(401);",
      "  pm.expect(pm.response.text()).to.not.include('Private Street 99');",
      "});"
    ]
  }),

  makeItem({
    id: 'FR08-TC43',
    title: '[Human-Extended][SEC-03] Role Escalation: regular user calling GET /api/admin/orders blocked',
    description: 'Source: Human-Extended | Expected FAIL on current SUT (Critical Bug SEC-03: server.js:510 lacks admin role check -> 200 OK)',
    method: 'GET',
    rawUrl: '{{baseUrl}}/api/admin/orders',
    headers: [
      { key: 'Authorization', value: 'Bearer {{fr08_tc43_user_token}}' }
    ],
    prerequest: preSeedUserLogin('fr08_tc43_user_token', false),
    tests: [
      "pm.test('FR08-TC43: [SEC-03/FR-12] Regular user must be denied GET /api/admin/orders with 403 Forbidden', function () {",
      "  pm.response.to.have.status(403);",
      "});"
    ]
  }),

  makeItem({
    id: 'FR08-TC44',
    title: '[Human-Extended][FR-10] Valid cancel on confirmed (200) & block repeated cancel canceled -> canceled (400)',
    description: 'Source: Human-Extended | Uses isolated tc44_token consistently across Pre-request and Main Request',
    method: 'PUT',
    rawUrl: '{{baseUrl}}/api/orders/{{fr08_tc44_orderId}}/cancel',
    headers: [
      { key: 'Authorization', value: 'Bearer {{fr08_tc44_token}}' }
    ],
    prerequest: [
      ...COMMON_PRE_HELPERS,
      "registerAndLogin('fr08_tc44', 'Test1234!', function (email, uToken) {",
      "  pm.collectionVariables.set('fr08_tc44_token', uToken);",
      "  createOrder(uToken, 200000, '123 Le Loi, TP.HCM', function (orderId) {",
      "    pm.collectionVariables.set('fr08_tc44_orderId', orderId);",
      "    loginAccount(adminEmailDefault, adminPassDefault, function (aToken) {",
      "      updateOrderStatusSeq(aToken, orderId, ['confirmed'], 0, function () {",
      "        sendJson('PUT', '/api/orders/' + orderId + '/cancel', null, uToken, function (err, cRes) {",
      "          pm.collectionVariables.set('fr08_tc44_first_cancel', cRes ? cRes.code : 0);",
      "        });",
      "      });",
      "    });",
      "  });",
      "});"
    ],
    tests: [
      "pm.test('FR08-TC44: First cancel on confirmed order succeeded with 200 OK', function () {",
      "  pm.expect(Number(pm.collectionVariables.get('fr08_tc44_first_cancel'))).to.eql(200);",
      "});",
      "pm.test('FR08-TC44: Repeated cancel on canceled order returns 400 Bad Request', function () {",
      "  pm.response.to.have.status(400);",
      "  pm.expect(jsonData.error).to.eql('Cannot cancel this order.');",
      "});",
      "fetchJson('GET', '/api/orders/' + pm.collectionVariables.get('fr08_tc44_orderId'), pm.collectionVariables.get('fr08_tc44_token'), function (err, res) {",
      "  pm.test('FR08-TC44: Order remains in canceled status', function () {",
      "    pm.expect(err).to.be.null;",
      "    pm.expect(res.json().status).to.eql('canceled');",
      "  });",
      "});"
    ]
  }),

  makeItem({
    id: 'FR08-TC45',
    title: '[Human-Extended][Concurrency] Duplicate Checkout Race Condition on 2 parallel requests',
    description: 'Source: Human-Extended | Expected FAIL on current SUT (both parallel requests return 200 creating 2 duplicate orders)',
    method: 'GET',
    rawUrl: '{{baseUrl}}/api/orders/my-orders',
    headers: [
      { key: 'Authorization', value: 'Bearer {{fr08_tc45_token}}' }
    ],
    prerequest: [
      ...COMMON_PRE_HELPERS,
      "registerAndLogin('race_tc45', 'Test1234!', function (email, uToken) {",
      "  pm.collectionVariables.set('fr08_tc45_token', uToken);",
      "  addCartItem(uToken, 100000, 1, function () {",
      "    let doneCount = 0;",
      "    let c200 = 0;",
      "    let c400 = 0;",
      "    const statuses = [];",
      "    for (let i = 0; i < 2; i++) {",
      "      sendJson('POST', '/api/checkout', { total_amount: 100000, shipping_address: 'Race Addr' }, uToken, function (err, res) {",
      "        doneCount++;",
      "        if (res) {",
      "          statuses.push(res.code);",
      "          if (res.code === 200) c200++;",
      "          if (res.code === 400) c400++;",
      "        }",
      "        if (doneCount === 2) {",
      "          pm.collectionVariables.set('fr08_tc45_count_200', c200);",
      "          pm.collectionVariables.set('fr08_tc45_count_400', c400);",
      "          pm.collectionVariables.set('fr08_tc45_statuses', JSON.stringify(statuses));",
      "          console.log('[FR08-TC45-Race] Parallel checkout statuses =', JSON.stringify(statuses), 'c200 =', c200, 'c400 =', c400);",
      "        }",
      "      });",
      "    }",
      "  });",
      "});"
    ],
    tests: [
      "pm.test('FR08-TC45: GET /api/orders/my-orders returns 200 OK', function () {",
      "  pm.response.to.have.status(200);",
      "});",
      "pm.test('FR08-TC45: [Atomic Checkout Invariant] Exactly 1 of 2 parallel checkouts succeeds (c200=1, c400=1, orders.length=1)', function () {",
      "  const c200 = Number(pm.collectionVariables.get('fr08_tc45_count_200'));",
      "  const c400 = Number(pm.collectionVariables.get('fr08_tc45_count_400'));",
      "  const statuses = pm.collectionVariables.get('fr08_tc45_statuses');",
      "  pm.expect(c200, 'Duplicate checkout race: statuses=' + statuses).to.eql(1);",
      "  pm.expect(c400, 'Expected 1 rejected duplicate request: statuses=' + statuses).to.eql(1);",
      "  pm.expect(jsonData).to.be.an('array').with.lengthOf(1);",
      "});"
    ]
  }),

  makeItem({
    id: 'FR08-TC46',
    title: '[Human-Extended][SEC-05] JSON Object & Array Injection in POST /api/checkout',
    description: 'Source: Human-Extended | Expected FAIL on current SUT (lacks type validation on total_amount/shipping_address)',
    headers: [
      { key: 'Content-Type', value: 'application/json' },
      { key: 'Authorization', value: 'Bearer {{fr08_tc46_token}}' }
    ],
    prerequest: preIsolatedUserWithCart('inject_tc46', 'fr08_tc46_token'),
    rawBody: JSON.stringify({ total_amount: { $gt: 0 }, shipping_address: ['123 Le Loi', 'TP.HCM'] }, null, 2),
    tests: assertBadRequestNoOrder('FR08-TC46')
  })
];

if (fr08Items.length !== 46) {
  throw new Error(`Expected 46 FR-08 items, got ${fr08Items.length}`);
}

const collectionPath = path.resolve(__dirname, 'EShop_HW06_23120273.postman_collection.json');
if (!fs.existsSync(collectionPath)) {
  throw new Error(`Existing collection not found at ${collectionPath}. Run build_fr02_collection.js first.`);
}

const collection = JSON.parse(fs.readFileSync(collectionPath, 'utf8'));
const folderName = '02 - FR-08 Checkout (POST /api/checkout)';
const fr08Folder = {
  name: folderName,
  description: '46 executable API test cases (FR08-TC01 to FR08-TC46): 40 AI-Generated (Audited & Fixed) + 6 Human-Extended.',
  item: fr08Items
};

const existingIdx = collection.item.findIndex((f) => f.name === folderName);
if (existingIdx >= 0) {
  collection.item[existingIdx] = fr08Folder;
} else {
  collection.item.push(fr08Folder);
}

fs.writeFileSync(collectionPath, JSON.stringify(collection, null, 2), 'utf8');
const totalReqs = collection.item.reduce((sum, f) => sum + (f.item ? f.item.length : 0), 0);
console.log(`Updated ${collectionPath}: ${collection.item.length} folders, ${totalReqs} total requests (${fr08Items.length} in ${folderName}).`);
