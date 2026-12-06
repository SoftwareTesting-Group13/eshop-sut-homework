const fs = require('fs');
const path = require('path');

const COMMON_PRE_HELPERS = [
  "const baseUrl = pm.environment.get('baseUrl') || pm.collectionVariables.get('baseUrl') || 'http://localhost:3000';",
  "const studentId = pm.environment.get('StudentID') || pm.collectionVariables.get('StudentID') || '23120273';",
  "const runId = pm.collectionVariables.get('run_id') || String(Date.now());",
  "function sendJson(method, urlPath, bodyObj, token, cb) {",
  "  const headers = { 'Content-Type': 'application/json', 'X-Student-Id': studentId };",
  "  if (token) headers['Authorization'] = 'Bearer ' + token;",
  "  const req = { url: baseUrl + urlPath, method: method, header: headers };",
  "  if (bodyObj !== null && bodyObj !== undefined) {",
  "    req.body = { mode: 'raw', raw: JSON.stringify(bodyObj) };",
  "  }",
  "  pm.sendRequest(req, cb);",
  "}",
  "function registerUser(email, password, cb) {",
  "  sendJson('POST', '/api/register', { name: 'Test ' + email.split('@')[0], email: email, password: password }, null, cb);",
  "}",
  "function repeatWrongLogin(email, password, count, done) {",
  "  if (count <= 0) return done();",
  "  sendJson('POST', '/api/login', { email: email, password: password }, null, function () {",
  "    repeatWrongLogin(email, password, count - 1, done);",
  "  });",
  "}"
];

const COMMON_TEST_HELPERS = [
  "function safeJson() {",
  "  try { return pm.response.json(); } catch (e) { return null; }",
  "}",
  "function decodeJwtPart(b64url) {",
  "  let b64 = b64url.replace(/-/g, '+').replace(/_/g, '/');",
  "  while (b64.length % 4 !== 0) b64 += '=';",
  "  if (typeof atob === 'function') return JSON.parse(atob(b64));",
  "  const BufferLib = require('buffer').Buffer;",
  "  return JSON.parse(BufferLib.from(b64, 'base64').toString('utf8'));",
  "}",
  "const jsonData = safeJson();"
];

function parseUrl(rawUrl) {
  // Expected forms: {{baseUrl}}/api/login or {{baseUrl}}/api/login?email=...&password=...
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
  rawUrl = '{{baseUrl}}/api/login',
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
      script: {
        type: 'text/javascript',
        exec: prerequest
      }
    });
  }
  events.push({
    listen: 'test',
    script: {
      type: 'text/javascript',
      exec: [...COMMON_TEST_HELPERS, ...tests]
    }
  });

  const request = {
    method,
    header: headers,
    url: parseUrl(rawUrl),
    description
  };

  if (rawBody !== null && rawBody !== undefined) {
    request.body = {
      mode: 'raw',
      raw: rawBody
    };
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

function assertBadRequestStandard(id) {
  return [
    `pm.test('${id}: Status code is 400 Bad Request', function () {`,
    "  pm.response.to.have.status(400);",
    "});",
    `pm.test('${id}: Error JSON contains non-empty string error and no token', function () {`,
    "  pm.expect(jsonData, 'Response must be valid JSON').to.be.an('object');",
    "  pm.expect(jsonData.error).to.be.a('string').and.not.empty;",
    "  pm.expect(jsonData).to.not.have.property('token');",
    "});"
  ];
}

const items = [
  // ==================== DOMAIN PARTITIONS & BOUNDARY VALUES ====================
  makeItem({
    id: 'FR02-TC01',
    title: 'Valid login with standard user credentials',
    description: 'Source: AI-Generated (VALID) | Category: Domain Partitions & Boundary Values',
    rawBody: JSON.stringify({ email: '{{userEmail}}', password: '{{userPassword}}' }, null, 2),
    tests: [
      "pm.test('FR02-TC01: Status code is 200 OK', function () {",
      "  pm.response.to.have.status(200);",
      "});",
      "pm.test('FR02-TC01: Returns Login successful message, JWT token, and matching user email', function () {",
      "  pm.expect(jsonData).to.be.an('object');",
      "  pm.expect(jsonData.message).to.eql('Login successful');",
      "  pm.expect(jsonData.token).to.be.a('string').and.not.empty;",
      "  pm.expect(jsonData.user).to.be.an('object');",
      "  pm.expect(jsonData.user.email).to.eql(pm.environment.get('userEmail') || 'test@eshop.com');",
      "});"
    ]
  }),

  makeItem({
    id: 'FR02-TC02',
    title: 'Invalid email format (missing @ symbol)',
    description: 'Source: AI-Generated (VALID) | Expected FAIL on current SUT (returns 401 instead of 400)',
    rawBody: JSON.stringify({ email: 'test.eshop.com', password: 'Test1234!' }, null, 2),
    tests: assertBadRequestStandard('FR02-TC02')
  }),

  makeItem({
    id: 'FR02-TC03',
    title: 'Exact case-sensitive email comparison (UPPERCASE email)',
    description: 'Source: AI-Generated (INVALID -> Fixed) | Verifies exact case matching against registered lowercase email',
    prerequest: [
      ...COMMON_PRE_HELPERS,
      "const lowerEmail = 'case_tc03_' + runId + '@eshop.com';",
      "pm.collectionVariables.set('tc03_upper_email', lowerEmail.toUpperCase());",
      "registerUser(lowerEmail, 'Test1234!', function () {});"
    ],
    rawBody: JSON.stringify({ email: '{{tc03_upper_email}}', password: 'Test1234!' }, null, 2),
    tests: [
      "pm.test('FR02-TC03: Status code is 401 Unauthorized for unnormalized uppercase email', function () {",
      "  pm.response.to.have.status(401);",
      "});",
      "pm.test('FR02-TC03: Returns generic error and no token', function () {",
      "  pm.expect(jsonData).to.be.an('object');",
      "  pm.expect(jsonData.error).to.eql('Invalid email or password');",
      "  pm.expect(jsonData).to.not.have.property('token');",
      "});"
    ]
  }),

  makeItem({
    id: 'FR02-TC04',
    title: 'Email with leading and trailing whitespace',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Expected FAIL on current SUT (returns 401 instead of 400)',
    rawBody: JSON.stringify({ email: '  test@eshop.com  ', password: 'Test1234!' }, null, 2),
    tests: assertBadRequestStandard('FR02-TC04')
  }),

  makeItem({
    id: 'FR02-TC05',
    title: 'Boundary value: empty string email (length = 0)',
    description: 'Source: AI-Generated (VALID) | Expected FAIL on current SUT (returns 401 instead of 400)',
    rawBody: JSON.stringify({ email: '', password: 'Test1234!' }, null, 2),
    tests: assertBadRequestStandard('FR02-TC05')
  }),

  makeItem({
    id: 'FR02-TC06',
    title: 'Missing required email property in JSON body',
    description: 'Source: AI-Generated (VALID) | Expected FAIL on current SUT (returns 401 instead of 400)',
    rawBody: JSON.stringify({ password: 'Test1234!' }, null, 2),
    tests: assertBadRequestStandard('FR02-TC06')
  }),

  makeItem({
    id: 'FR02-TC07',
    title: 'Invalid data type for email (number instead of string)',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Expected FAIL on current SUT (returns 401 instead of 400)',
    rawBody: JSON.stringify({ email: 12345, password: 'Test1234!' }, null, 2),
    tests: assertBadRequestStandard('FR02-TC07')
  }),

  makeItem({
    id: 'FR02-TC08',
    title: 'Upper boundary: overly long email exceeding RFC 5321 limit (265 chars > 254)',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Expected FAIL on current SUT (returns 401 instead of 400)',
    prerequest: [
      "pm.collectionVariables.set('tc08_long_email', 'a'.repeat(255) + '@eshop.com');"
    ],
    rawBody: JSON.stringify({ email: '{{tc08_long_email}}', password: 'Test1234!' }, null, 2),
    tests: assertBadRequestStandard('FR02-TC08')
  }),

  makeItem({
    id: 'FR02-TC09',
    title: 'Valid registered email with wrong password (1st failure)',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Isolated test user via POST /api/register',
    prerequest: [
      ...COMMON_PRE_HELPERS,
      "const email = 'user_tc09_' + runId + '@eshop.com';",
      "pm.collectionVariables.set('tc09_email', email);",
      "registerUser(email, 'Test1234!', function () {});"
    ],
    rawBody: JSON.stringify({ email: '{{tc09_email}}', password: 'WrongPassword99!' }, null, 2),
    tests: [
      "pm.test('FR02-TC09: Status code is 401 Unauthorized', function () {",
      "  pm.response.to.have.status(401);",
      "});",
      "pm.test('FR02-TC09: Returns generic error without leaking specific cause and no token', function () {",
      "  pm.expect(jsonData).to.be.an('object');",
      "  pm.expect(jsonData.error).to.eql('Invalid email or password');",
      "  pm.expect(jsonData).to.not.have.property('token');",
      "});"
    ]
  }),

  makeItem({
    id: 'FR02-TC10',
    title: 'Boundary value: empty string password (length = 0)',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Isolated user to avoid locking test@eshop.com | Expected FAIL on SUT',
    prerequest: [
      ...COMMON_PRE_HELPERS,
      "const email = 'empty_pw_tc10_' + runId + '@eshop.com';",
      "pm.collectionVariables.set('tc10_email', email);",
      "registerUser(email, 'Test1234!', function () {});"
    ],
    rawBody: JSON.stringify({ email: '{{tc10_email}}', password: '' }, null, 2),
    tests: assertBadRequestStandard('FR02-TC10')
  }),

  makeItem({
    id: 'FR02-TC11',
    title: 'Missing required password property in JSON body',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Isolated user to avoid locking test@eshop.com | Expected FAIL on SUT',
    prerequest: [
      ...COMMON_PRE_HELPERS,
      "const email = 'missing_pw_tc11_' + runId + '@eshop.com';",
      "pm.collectionVariables.set('tc11_email', email);",
      "registerUser(email, 'Test1234!', function () {});"
    ],
    rawBody: JSON.stringify({ email: '{{tc11_email}}' }, null, 2),
    tests: assertBadRequestStandard('FR02-TC11')
  }),

  makeItem({
    id: 'FR02-TC12',
    title: 'Invalid data type for password (number instead of string)',
    description: 'Source: AI-Generated (INVALID -> Fixed) | Removed bcrypt hallucination, isolated user | Expected FAIL on SUT',
    prerequest: [
      ...COMMON_PRE_HELPERS,
      "const email = 'num_pw_tc12_' + runId + '@eshop.com';",
      "pm.collectionVariables.set('tc12_email', email);",
      "registerUser(email, 'Test1234!', function () {});"
    ],
    rawBody: JSON.stringify({ email: '{{tc12_email}}', password: 12345678 }, null, 2),
    tests: assertBadRequestStandard('FR02-TC12')
  }),

  makeItem({
    id: 'FR02-TC13',
    title: 'Empty JSON object {} in request body',
    description: 'Source: AI-Generated (VALID) | Expected FAIL on current SUT (returns 401 instead of 400)',
    rawBody: '{}',
    tests: assertBadRequestStandard('FR02-TC13')
  }),

  makeItem({
    id: 'FR02-TC14',
    title: 'Malformed JSON syntax in request body (missing closing brace)',
    description: 'Source: AI-Generated (VALID) | Expects 400 Bad Request and no internal server stack trace leak',
    headers: [{ key: 'Content-Type', value: 'application/json' }],
    rawBody: '{"email": "test@eshop.com", "password": "Test1234!"',
    jsonLanguage: false,
    tests: [
      "pm.test('FR02-TC14: Status code is 400 Bad Request on malformed JSON', function () {",
      "  pm.response.to.have.status(400);",
      "});",
      "pm.test('FR02-TC14: Response does not leak internal server file paths or stack trace', function () {",
      "  const bodyText = pm.response.text();",
      "  pm.expect(bodyText).to.not.match(/node_modules|backend[\\\\/]server\\.js|at\\s+parse\\s*\\(/i);",
      "});"
    ]
  }),

  makeItem({
    id: 'FR02-TC15',
    title: 'Request missing Content-Type header',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Expected FAIL on current SUT (Express 5 throws 500 TypeError on undefined req.body)',
    headers: [],
    prerequest: [
      "pm.request.headers.remove('Content-Type');"
    ],
    rawBody: '{"email": "test@eshop.com", "password": "Test1234!"}',
    jsonLanguage: false,
    tests: [
      "pm.test('FR02-TC15: Status code is 400 Bad Request (must not crash with 500)', function () {",
      "  pm.response.to.have.status(400);",
      "});",
      "pm.test('FR02-TC15: Does not leak internal TypeError stack trace', function () {",
      "  const bodyText = pm.response.text();",
      "  pm.expect(bodyText).to.not.match(/TypeError|Cannot destructure property|backend[\\\\/]server\\.js/i);",
      "});"
    ]
  }),

  makeItem({
    id: 'FR02-TC16',
    title: 'Extra unexpected fields in body (role: admin, isLocked, extra_param) ignored safely',
    description: 'Source: AI-Generated (INVALID -> Fixed) | Verifies extra fields do not escalate user role',
    rawBody: JSON.stringify({
      email: '{{userEmail}}',
      password: '{{userPassword}}',
      role: 'admin',
      isLocked: false,
      extra_param: 'abc'
    }, null, 2),
    tests: [
      "pm.test('FR02-TC16: Status code is 200 OK', function () {",
      "  pm.response.to.have.status(200);",
      "});",
      "pm.test('FR02-TC16: Extra role=admin field is ignored; user.role and JWT role remain user', function () {",
      "  pm.expect(jsonData).to.be.an('object');",
      "  pm.expect(jsonData.user.role).to.eql('user');",
      "  const parts = jsonData.token.split('.');",
      "  const payload = decodeJwtPart(parts[1]);",
      "  pm.expect(payload.role).to.eql('user');",
      "});"
    ]
  }),

  // ==================== SCHEMA VALIDATION ====================
  makeItem({
    id: 'FR02-TC17',
    title: 'Schema Validation: 200 OK JWT 3-part format, Content-Type, HS256 header & claims',
    description: 'Source: AI-Generated (VALID) | Category: Schema Validation',
    rawBody: JSON.stringify({ email: '{{userEmail}}', password: '{{userPassword}}' }, null, 2),
    tests: [
      "pm.test('FR02-TC17: Status 200 OK and Content-Type is application/json', function () {",
      "  pm.response.to.have.status(200);",
      "  pm.expect(pm.response.headers.get('Content-Type')).to.include('application/json');",
      "});",
      "pm.test('FR02-TC17: token matches 3-part Base64URL JWT format with alg=HS256 and id/role claims', function () {",
      "  pm.expect(jsonData.token).to.match(/^[A-Za-z0-9-_]+\\.[A-Za-z0-9-_]+\\.[A-Za-z0-9-_]+$/);",
      "  const parts = jsonData.token.split('.');",
      "  const header = decodeJwtPart(parts[0]);",
      "  const payload = decodeJwtPart(parts[1]);",
      "  pm.expect(header.alg).to.eql('HS256');",
      "  pm.expect(payload.id).to.eql(jsonData.user.id);",
      "  pm.expect(payload.role).to.eql('user');",
      "});"
    ]
  }),

  makeItem({
    id: 'FR02-TC18',
    title: 'Schema Validation: 200 OK user object required fields and forbidden sensitive fields (SEC-01)',
    description: 'Source: AI-Generated (VALID) | Expected FAIL on current SUT (SELECT * leaks plaintext password, login_attempts, locked_until, reset_token)',
    rawBody: JSON.stringify({ email: '{{userEmail}}', password: '{{userPassword}}' }, null, 2),
    tests: [
      "pm.test('FR02-TC18: Status 200 OK and user object has required fields with valid types', function () {",
      "  pm.response.to.have.status(200);",
      "  pm.expect(jsonData.user).to.be.an('object');",
      "  pm.expect(jsonData.user.id).to.be.a('number');",
      "  pm.expect(jsonData.user.email).to.eql(pm.environment.get('userEmail') || 'test@eshop.com');",
      "  pm.expect(jsonData.user.name).to.be.a('string').and.not.empty;",
      "  pm.expect(jsonData.user.role).to.eql('user');",
      "});",
      "pm.test('FR02-TC18: [SEC-01] user object must NOT expose password or internal lockout/reset columns', function () {",
      "  pm.expect(jsonData.user).to.not.have.any.keys('password', 'password_hash', 'login_attempts', 'locked_until', 'reset_token');",
      "});"
    ]
  }),

  makeItem({
    id: 'FR02-TC19',
    title: 'Schema Validation: 400 Bad Request JSON error contract',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Expected FAIL on current SUT (returns 401 instead of 400)',
    rawBody: JSON.stringify({ email: '', password: 'Test1234!' }, null, 2),
    tests: [
      "pm.test('FR02-TC19: Status 400 Bad Request and Content-Type application/json', function () {",
      "  pm.response.to.have.status(400);",
      "  pm.expect(pm.response.headers.get('Content-Type')).to.include('application/json');",
      "});",
      "pm.test('FR02-TC19: Error body has string error property, no token/user, and no SQL/stack trace', function () {",
      "  pm.expect(jsonData).to.be.an('object');",
      "  pm.expect(jsonData.error).to.be.a('string').and.not.empty;",
      "  pm.expect(jsonData).to.not.have.any.keys('token', 'user');",
      "  pm.expect(pm.response.text()).to.not.match(/SQLITE|SyntaxError|at\\s+/i);",
      "});"
    ]
  }),

  makeItem({
    id: 'FR02-TC20',
    title: 'Schema Validation: 401 Unauthorized uniform anti-enumeration error contract',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Compares non-existent email vs wrong password response',
    prerequest: [
      ...COMMON_PRE_HELPERS,
      "const realEmail = 'user_tc20_' + runId + '@eshop.com';",
      "const ghostEmail = 'ghost_tc20_' + runId + '@eshop.com';",
      "pm.collectionVariables.set('tc20_real_email', realEmail);",
      "registerUser(realEmail, 'Test1234!', function () {",
      "  sendJson('POST', '/api/login', { email: ghostEmail, password: 'Test1234!' }, null, function (err, res) {",
      "    if (res) {",
      "      pm.collectionVariables.set('tc20_ghost_status', res.code);",
      "      pm.collectionVariables.set('tc20_ghost_error', res.json().error);",
      "    }",
      "  });",
      "});"
    ],
    rawBody: JSON.stringify({ email: '{{tc20_real_email}}', password: 'WrongPass1!' }, null, 2),
    tests: [
      "pm.test('FR02-TC20: Both ghost email and wrong password return 401 with application/json', function () {",
      "  pm.response.to.have.status(401);",
      "  pm.expect(Number(pm.collectionVariables.get('tc20_ghost_status'))).to.eql(401);",
      "  pm.expect(pm.response.headers.get('Content-Type')).to.include('application/json');",
      "});",
      "pm.test('FR02-TC20: Identical error message prevents account enumeration and omits token/user', function () {",
      "  pm.expect(jsonData.error).to.eql('Invalid email or password');",
      "  pm.expect(jsonData.error).to.eql(pm.collectionVariables.get('tc20_ghost_error'));",
      "  pm.expect(jsonData).to.not.have.any.keys('token', 'user');",
      "});"
    ]
  }),

  // ==================== STATE TRANSITIONS (ACCOUNT LOCKOUT) ====================
  makeItem({
    id: 'FR02-TC21',
    title: 'State Transition: ACTIVE (0) -> 1st fail (401) -> 2nd fail (401) below 3-fail lockout threshold',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Category: State Transitions',
    prerequest: [
      ...COMMON_PRE_HELPERS,
      "const email = 'lock_tc21_' + runId + '@eshop.com';",
      "pm.collectionVariables.set('tc21_email', email);",
      "registerUser(email, 'Test1234!', function () {",
      "  sendJson('POST', '/api/login', { email: email, password: 'WrongPass1!' }, null, function (err, res) {",
      "    if (res) pm.collectionVariables.set('tc21_first_status', res.code);",
      "  });",
      "});"
    ],
    rawBody: JSON.stringify({ email: '{{tc21_email}}', password: 'WrongPass1!' }, null, 2),
    tests: [
      "pm.test('FR02-TC21: Both 1st and 2nd failed attempts return 401 Unauthorized', function () {",
      "  pm.expect(Number(pm.collectionVariables.get('tc21_first_status'))).to.eql(401);",
      "  pm.response.to.have.status(401);",
      "  pm.expect(jsonData.error).to.eql('Invalid email or password');",
      "});"
    ]
  }),

  makeItem({
    id: 'FR02-TC22',
    title: 'State Transition: Correct login after 2 failed attempts succeeds (200 OK) and resets counter',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Expected FAIL on current SUT (Bug #137: login_attempts + 2 locks prematurely after 2 fails -> 403)',
    prerequest: [
      ...COMMON_PRE_HELPERS,
      "const email = 'lock_tc22_' + runId + '@eshop.com';",
      "pm.collectionVariables.set('tc22_email', email);",
      "registerUser(email, 'Test1234!', function () {",
      "  repeatWrongLogin(email, 'WrongPass1!', 2, function () {});",
      "});"
    ],
    rawBody: JSON.stringify({ email: '{{tc22_email}}', password: 'Test1234!' }, null, 2),
    tests: [
      "pm.test('FR02-TC22: [SRS FR-02] Login with valid password after only 2 failed attempts returns 200 OK', function () {",
      "  pm.response.to.have.status(200);",
      "  pm.expect(jsonData).to.have.property('token').that.is.a('string').and.not.empty;",
      "});"
    ]
  }),

  makeItem({
    id: 'FR02-TC23',
    title: 'State Transition: 3 consecutive failed attempts transition account to LOCKED (403)',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Category: State Transitions',
    prerequest: [
      ...COMMON_PRE_HELPERS,
      "const email = 'lock_tc23_' + runId + '@eshop.com';",
      "pm.collectionVariables.set('tc23_email', email);",
      "registerUser(email, 'Test1234!', function () {",
      "  repeatWrongLogin(email, 'WrongPass1!', 3, function () {});",
      "});"
    ],
    rawBody: JSON.stringify({ email: '{{tc23_email}}', password: 'WrongPass1!' }, null, 2),
    tests: [
      "pm.test('FR02-TC23: After 3 consecutive failures, account is in LOCKED state returning 403 Forbidden', function () {",
      "  pm.response.to.have.status(403);",
      "  pm.expect(jsonData.error).to.eql('Tài khoản đã bị khóa. Vui lòng thử lại sau.');",
      "  pm.expect(jsonData).to.not.have.property('token');",
      "});"
    ]
  }),

  makeItem({
    id: 'FR02-TC24',
    title: 'State Transition: Attempt login with CORRECT password while account is LOCKED',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Category: State Transitions',
    prerequest: [
      ...COMMON_PRE_HELPERS,
      "const email = 'lock_tc24_' + runId + '@eshop.com';",
      "pm.collectionVariables.set('tc24_email', email);",
      "registerUser(email, 'Test1234!', function () {",
      "  repeatWrongLogin(email, 'WrongPass1!', 3, function () {});",
      "});"
    ],
    rawBody: JSON.stringify({ email: '{{tc24_email}}', password: 'Test1234!' }, null, 2),
    tests: [
      "pm.test('FR02-TC24: Valid password is rejected with 403 Forbidden while account is LOCKED', function () {",
      "  pm.response.to.have.status(403);",
      "  pm.expect(jsonData.error).to.eql('Tài khoản đã bị khóa. Vui lòng thử lại sau.');",
      "  pm.expect(jsonData).to.not.have.property('token');",
      "});"
    ]
  }),

  makeItem({
    id: 'FR02-TC25',
    title: 'State Transition: Attempt login with WRONG password while account is LOCKED',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Category: State Transitions',
    prerequest: [
      ...COMMON_PRE_HELPERS,
      "const email = 'lock_tc25_' + runId + '@eshop.com';",
      "pm.collectionVariables.set('tc25_email', email);",
      "registerUser(email, 'Test1234!', function () {",
      "  repeatWrongLogin(email, 'WrongPass1!', 3, function () {});",
      "});"
    ],
    rawBody: JSON.stringify({ email: '{{tc25_email}}', password: 'StillWrongPass99!' }, null, 2),
    tests: [
      "pm.test('FR02-TC25: Wrong password while LOCKED stays rejected with 403 Forbidden (no 500 error)', function () {",
      "  pm.response.to.have.status(403);",
      "  pm.expect(jsonData.error).to.eql('Tài khoản đã bị khóa. Vui lòng thử lại sau.');",
      "  pm.expect(jsonData).to.not.have.property('token');",
      "});"
    ]
  }),

  makeItem({
    id: 'FR02-TC26',
    title: 'State Transition: Account isolation (Account A LOCKED while Account B logs in normally)',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Category: State Transitions',
    prerequest: [
      ...COMMON_PRE_HELPERS,
      "const emailA = 'user_a_tc26_' + runId + '@eshop.com';",
      "const emailB = 'user_b_tc26_' + runId + '@eshop.com';",
      "pm.collectionVariables.set('tc26_email_b', emailB);",
      "registerUser(emailA, 'Test1234!', function () {",
      "  registerUser(emailB, 'Test1234!', function () {",
      "    repeatWrongLogin(emailA, 'WrongPass1!', 4, function () {});",
      "  });",
      "});"
    ],
    rawBody: JSON.stringify({ email: '{{tc26_email_b}}', password: 'Test1234!' }, null, 2),
    tests: [
      "pm.test('FR02-TC26: Account B logs in with 200 OK while Account A is LOCKED', function () {",
      "  pm.response.to.have.status(200);",
      "  pm.expect(jsonData.token).to.be.a('string').and.not.empty;",
      "  pm.expect(jsonData.user.email).to.eql(pm.collectionVariables.get('tc26_email_b'));",
      "});"
    ]
  }),

  makeItem({
    id: 'FR02-TC27',
    title: 'State Transition: Auto-unlock after 30s SRS lockout duration (waits 31s)',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Expected FAIL on current SUT (locks 180s instead of 30s per SRS FR-02)',
    prerequest: [
      ...COMMON_PRE_HELPERS,
      "const email = 'unlock_tc27_' + runId + '@eshop.com';",
      "pm.collectionVariables.set('tc27_email', email);",
      "registerUser(email, 'Test1234!', function () {",
      "  repeatWrongLogin(email, 'WrongPass1!', 3, function () {",
      "    console.log('[FR02-TC27] Account locked; waiting 31000ms per SRS FR-02 (30s lockout)...');",
      "    setTimeout(function () {}, 31000);",
      "  });",
      "});"
    ],
    rawBody: JSON.stringify({ email: '{{tc27_email}}', password: 'Test1234!' }, null, 2),
    tests: [
      "pm.test('FR02-TC27: [SRS FR-02] Account auto-unlocks after >30s (31s) and returns 200 OK', function () {",
      "  pm.response.to.have.status(200);",
      "  pm.expect(jsonData).to.have.property('token').that.is.a('string').and.not.empty;",
      "});"
    ]
  }),

  makeItem({
    id: 'FR02-TC28',
    title: 'Valid login with Admin account verifies role=admin in user and JWT',
    description: 'Source: AI-Generated (INVALID -> Fixed: Reclassified to Domain Partitions & Schema Validation, verified Admin123!)',
    rawBody: JSON.stringify({ email: '{{adminEmail}}', password: '{{adminPassword}}' }, null, 2),
    tests: [
      "pm.test('FR02-TC28: Admin login returns 200 OK', function () {",
      "  pm.response.to.have.status(200);",
      "});",
      "pm.test('FR02-TC28: user.role and decoded JWT payload.role both equal admin', function () {",
      "  pm.expect(jsonData.user.role).to.eql('admin');",
      "  const payload = decodeJwtPart(jsonData.token.split('.')[1]);",
      "  pm.expect(payload.role).to.eql('admin');",
      "});"
    ]
  }),

  // ==================== SECURITY (SEC-01 .. SEC-07) ====================
  makeItem({
    id: 'FR02-TC29',
    title: '[SEC-05] Classic SQL Injection in email (\' OR \'1\'=\'1\' --)',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Category: Security (SEC-05)',
    rawBody: JSON.stringify({ email: "' OR '1'='1' --", password: 'any_password' }, null, 2),
    tests: [
      "pm.test('FR02-TC29: [SEC-05] SQLi in email is rejected with 401 Unauthorized (no 200 bypass, no 500 SQL error)', function () {",
      "  pm.response.to.have.status(401);",
      "  pm.expect(jsonData.error).to.eql('Invalid email or password');",
      "  pm.expect(jsonData).to.not.have.property('token');",
      "});"
    ]
  }),

  makeItem({
    id: 'FR02-TC30',
    title: '[SEC-05] SQL Injection in password (\' OR 1=1 --) with existing email',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Category: Security (SEC-05)',
    prerequest: [
      ...COMMON_PRE_HELPERS,
      "const email = 'sqli_tc30_' + runId + '@eshop.com';",
      "pm.collectionVariables.set('tc30_email', email);",
      "registerUser(email, 'Test1234!', function () {});"
    ],
    rawBody: JSON.stringify({ email: '{{tc30_email}}', password: "' OR 1=1 --" }, null, 2),
    tests: [
      "pm.test('FR02-TC30: [SEC-05] SQLi in password returns 401 Unauthorized without bypass', function () {",
      "  pm.response.to.have.status(401);",
      "  pm.expect(jsonData.error).to.eql('Invalid email or password');",
      "  pm.expect(jsonData).to.not.have.property('token');",
      "});"
    ]
  }),

  makeItem({
    id: 'FR02-TC31',
    title: '[SEC-05] SQL Injection comment-out targeting Admin (admin@eshop.com\' --)',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Category: Security (SEC-05)',
    rawBody: JSON.stringify({ email: "admin@eshop.com' --", password: 'RandomWrongPass!' }, null, 2),
    tests: [
      "pm.test('FR02-TC31: [SEC-05] Admin comment-out SQLi returns 401 Unauthorized', function () {",
      "  pm.response.to.have.status(401);",
      "  pm.expect(jsonData.error).to.eql('Invalid email or password');",
      "  pm.expect(jsonData).to.not.have.property('token');",
      "});"
    ]
  }),

  makeItem({
    id: 'FR02-TC32',
    title: '[SEC-05] Destructive Stacked Query SQL Injection (test@eshop.com\'; DROP TABLE users; --)',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Verifies rejection and users table integrity afterward',
    rawBody: JSON.stringify({ email: "test@eshop.com'; DROP TABLE users; --", password: 'Test1234!' }, null, 2),
    tests: [
      "pm.test('FR02-TC32: [SEC-05] Stacked DROP TABLE payload returns 401 Unauthorized', function () {",
      "  pm.response.to.have.status(401);",
      "  pm.expect(jsonData.error).to.eql('Invalid email or password');",
      "});",
      "const baseUrl = pm.environment.get('baseUrl') || 'http://localhost:3000';",
      "const studentId = pm.environment.get('StudentID') || '23120273';",
      "pm.sendRequest({",
      "  url: baseUrl + '/api/login',",
      "  method: 'POST',",
      "  header: { 'Content-Type': 'application/json', 'X-Student-Id': studentId },",
      "  body: { mode: 'raw', raw: JSON.stringify({ email: 'test@eshop.com', password: 'Test1234!' }) }",
      "}, function (err, res) {",
      "  pm.test('FR02-TC32: Post-check confirms users table remains intact (200 OK)', function () {",
      "    pm.expect(err).to.be.null;",
      "    pm.expect(res.code).to.eql(200);",
      "  });",
      "});"
    ]
  }),

  makeItem({
    id: 'FR02-TC33',
    title: '[SEC-05] NoSQL / JSON Object Injection ({"$ne": null} in email and password)',
    description: 'Source: AI-Generated (VALID) | Expected FAIL on current SUT (sqlite3 throws 500 error binding JS Object)',
    rawBody: JSON.stringify({ email: { $ne: null }, password: { $ne: null } }, null, 2),
    tests: assertBadRequestStandard('FR02-TC33')
  }),

  makeItem({
    id: 'FR02-TC34',
    title: '[SEC-04] XSS payload <script>alert(1)</script> in email rejected safely as JSON',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Expected FAIL on current SUT (returns 401 instead of 400)',
    rawBody: JSON.stringify({ email: '<script>alert(1)</script>', password: 'Test1234!' }, null, 2),
    tests: [
      "pm.test('FR02-TC34: [SEC-04] Status code is 400 Bad Request for script tag email', function () {",
      "  pm.response.to.have.status(400);",
      "});",
      "pm.test('FR02-TC34: [SEC-04] Response is application/json and does not reflect unescaped <script>', function () {",
      "  pm.expect(pm.response.headers.get('Content-Type')).to.include('application/json');",
      "  pm.expect(pm.response.text()).to.not.include('<script>alert(1)</script>');",
      "});"
    ]
  }),

  makeItem({
    id: 'FR02-TC35',
    title: '[SEC-01, SEC-02] JWT payload must include valid exp claim and omit password',
    description: 'Source: AI-Generated (VALID) | Expected FAIL on current SUT (jwt.sign omits expiresIn -> no exp claim)',
    rawBody: JSON.stringify({ email: '{{userEmail}}', password: '{{userPassword}}' }, null, 2),
    tests: [
      "pm.test('FR02-TC35: Status code is 200 OK', function () {",
      "  pm.response.to.have.status(200);",
      "});",
      "pm.test('FR02-TC35: [SEC-01] Decoded JWT payload does NOT contain password or hash', function () {",
      "  const payload = decodeJwtPart(jsonData.token.split('.')[1]);",
      "  pm.expect(payload).to.not.have.any.keys('password', 'password_hash');",
      "});",
      "pm.test('FR02-TC35: [SEC-02] Decoded JWT payload contains expiration claim exp > iat', function () {",
      "  const payload = decodeJwtPart(jsonData.token.split('.')[1]);",
      "  pm.expect(payload).to.have.property('exp').that.is.a('number');",
      "  pm.expect(payload.exp).to.be.above(payload.iat);",
      "});"
    ]
  }),

  makeItem({
    id: 'FR02-TC36',
    title: '[SEC-02] JWT from /api/login works on GET /api/users/me and rejects tampered signature',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Category: Security (SEC-02)',
    method: 'GET',
    rawUrl: '{{baseUrl}}/api/users/me',
    headers: [{ key: 'Authorization', value: 'Bearer {{tc36_tampered_token}}' }],
    prerequest: [
      ...COMMON_PRE_HELPERS,
      "sendJson('POST', '/api/login', { email: 'test@eshop.com', password: 'Test1234!' }, null, function (err, loginRes) {",
      "  const validToken = loginRes.json().token;",
      "  sendJson('GET', '/api/users/me', null, validToken, function (err2, meRes) {",
      "    pm.collectionVariables.set('tc36_valid_me_status', meRes.code);",
      "    const lastTwo = validToken.slice(-2);",
      "    const flipped = lastTwo === 'ab' ? 'cd' : 'ab';",
      "    pm.collectionVariables.set('tc36_tampered_token', validToken.slice(0, -2) + flipped);",
      "  });",
      "});"
    ],
    tests: [
      "pm.test('FR02-TC36: [SEC-02] Unmodified JWT succeeds on GET /api/users/me (200 OK)', function () {",
      "  pm.expect(Number(pm.collectionVariables.get('tc36_valid_me_status'))).to.eql(200);",
      "});",
      "pm.test('FR02-TC36: [SEC-02] Tampered JWT signature is rejected with 403 Forbidden', function () {",
      "  pm.response.to.have.status(403);",
      "  pm.expect(jsonData.error).to.eql('Forbidden');",
      "});"
    ]
  }),

  makeItem({
    id: 'FR02-TC37',
    title: '[SEC-03] Role-based access control: regular user JWT rejected on GET /api/admin/users',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Expected FAIL on current SUT (Critical Bug SEC-03: /api/admin/users lacks admin role check -> returns 200)',
    method: 'GET',
    rawUrl: '{{baseUrl}}/api/admin/users',
    headers: [{ key: 'Authorization', value: 'Bearer {{tc37_user_token}}' }],
    prerequest: [
      ...COMMON_PRE_HELPERS,
      "sendJson('POST', '/api/login', { email: 'test@eshop.com', password: 'Test1234!' }, null, function (err, res) {",
      "  pm.collectionVariables.set('tc37_user_token', res.json().token);",
      "});"
    ],
    tests: [
      "pm.test('FR02-TC37: [SEC-03] Regular user token must be denied access to GET /api/admin/users with 403 Forbidden', function () {",
      "  pm.response.to.have.status(403);",
      "});"
    ]
  }),

  makeItem({
    id: 'FR02-TC38',
    title: '[SEC-01, FR-02] High-speed brute-force burst (5 wrong attempts) blocks 6th valid password',
    description: 'Source: AI-Generated (INVALID -> Fixed) | Category: Security (SEC-01, FR-02)',
    prerequest: [
      ...COMMON_PRE_HELPERS,
      "const email = 'bruteforce_tc38_' + runId + '@eshop.com';",
      "pm.collectionVariables.set('tc38_email', email);",
      "registerUser(email, 'Test1234!', function () {",
      "  repeatWrongLogin(email, 'BruteWrong01!', 5, function () {});",
      "});"
    ],
    rawBody: JSON.stringify({ email: '{{tc38_email}}', password: 'Test1234!' }, null, 2),
    tests: [
      "pm.test('FR02-TC38: Brute-force burst locks account and rejects subsequent valid password with 403', function () {",
      "  pm.response.to.have.status(403);",
      "  pm.expect(jsonData.error).to.eql('Tài khoản đã bị khóa. Vui lòng thử lại sau.');",
      "  pm.expect(jsonData).to.not.have.property('token');",
      "});"
    ]
  }),

  makeItem({
    id: 'FR02-TC39',
    title: '[SEC-02] HTTP Method Security: GET /api/login is rejected with 404 Not Found',
    description: 'Source: AI-Generated (INCOMPLETE -> Fixed) | Category: Security (SEC-02)',
    method: 'GET',
    rawUrl: '{{baseUrl}}/api/login',
    headers: [],
    tests: [
      "pm.test('FR02-TC39: GET /api/login is rejected with 404 Not Found and issues no token', function () {",
      "  pm.response.to.have.status(404);",
      "  pm.expect(pm.response.text()).to.not.include('\"token\"');",
      "});"
    ]
  }),

  makeItem({
    id: 'FR02-TC40',
    title: '[SEC-01] Credentials passed via URL query string with empty JSON body {} rejected',
    description: 'Source: AI-Generated (VALID) | Expected FAIL on current SUT (returns 401 instead of 400 on empty body)',
    rawUrl: '{{baseUrl}}/api/login?email=test@eshop.com&password=Test1234!',
    rawBody: '{}',
    tests: assertBadRequestStandard('FR02-TC40')
  }),

  // ==================== HUMAN-EXTENDED TEST CASES (TC41 .. TC46) ====================
  makeItem({
    id: 'FR02-TC41',
    title: '[Human-Extended][SEC-02] Forged unsigned JWT with alg:none and role:admin rejected',
    description: 'Source: Human-Extended | Category: Security (SEC-02, SEC-03)',
    method: 'GET',
    rawUrl: '{{baseUrl}}/api/users/me',
    headers: [{ key: 'Authorization', value: 'Bearer {{tc41_forged_none_token}}' }],
    prerequest: [
      "pm.collectionVariables.set('tc41_forged_none_token', 'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJpZCI6MSwicm9sZSI6ImFkbWluIn0.');"
    ],
    tests: [
      "pm.test('FR02-TC41: [SEC-02] Unsigned alg=none JWT is rejected with 403 Forbidden', function () {",
      "  pm.response.to.have.status(403);",
      "  pm.expect(jsonData.error).to.eql('Forbidden');",
      "});"
    ]
  }),

  makeItem({
    id: 'FR02-TC42',
    title: '[Human-Extended][SEC-05] Schema-matched 10-column UNION SELECT SQL Injection in email',
    description: 'Source: Human-Extended | Matches exact 10 columns of users table in database.js:50-61',
    rawBody: JSON.stringify({
      email: "nobody@eshop.com' UNION SELECT 1,'Forged Admin','admin@eshop.com','Test1234!','admin',0,NULL,NULL,NULL,NULL --",
      password: 'Test1234!'
    }, null, 2),
    tests: [
      "pm.test('FR02-TC42: [SEC-05] Exact 10-column UNION SELECT SQLi returns 401 Unauthorized without bypass or 500 error', function () {",
      "  pm.response.to.have.status(401);",
      "  pm.expect(jsonData.error).to.eql('Invalid email or password');",
      "  pm.expect(jsonData).to.not.have.property('token');",
      "});"
    ]
  }),

  makeItem({
    id: 'FR02-TC43',
    title: '[Human-Extended][FR-02 <-> FR-03] Cross-Feature: LOCKED user resets password via OTP then logs in immediately',
    description: 'Source: Human-Extended | Expected FAIL on current SUT (Bug: POST /api/reset-password forgets to clear login_attempts/locked_until -> stays 403)',
    prerequest: [
      ...COMMON_PRE_HELPERS,
      "const email = 'reset_lock_tc43_' + runId + '@eshop.com';",
      "pm.collectionVariables.set('tc43_email', email);",
      "registerUser(email, 'OldPass123!', function () {",
      "  repeatWrongLogin(email, 'WrongOldPass!', 3, function () {",
      "    sendJson('POST', '/api/forgot-password', { email: email }, null, function (err, fpRes) {",
      "      const resetToken = fpRes.json().resetToken;",
      "      sendJson('POST', '/api/reset-password', { email: email, resetToken: resetToken, newPassword: 'NewPass456!' }, null, function (err2, rpRes) {",
      "        pm.collectionVariables.set('tc43_reset_status', rpRes.code);",
      "      });",
      "    });",
      "  });",
      "});"
    ],
    rawBody: JSON.stringify({ email: '{{tc43_email}}', password: 'NewPass456!' }, null, 2),
    tests: [
      "pm.test('FR02-TC43: Password reset step succeeded with 200 OK', function () {",
      "  pm.expect(Number(pm.collectionVariables.get('tc43_reset_status'))).to.eql(200);",
      "});",
      "pm.test('FR02-TC43: [FR-02 <-> FR-03] Login with newly reset password clears lockout and returns 200 OK', function () {",
      "  pm.response.to.have.status(200);",
      "  pm.expect(jsonData).to.have.property('token').that.is.a('string').and.not.empty;",
      "});"
    ]
  }),

  makeItem({
    id: 'FR02-TC44',
    title: '[Human-Extended][Concurrency] TOCTOU Race Condition on 5 concurrent failed login requests',
    description: 'Source: Human-Extended | Expected FAIL on current SUT (Bug #137: non-atomic SELECT -> UPDATE lets >3 parallel requests get 401)',
    prerequest: [
      ...COMMON_PRE_HELPERS,
      "const email = 'race_tc44_' + runId + '@eshop.com';",
      "pm.collectionVariables.set('tc44_email', email);",
      "registerUser(email, 'Test1234!', function () {",
      "  let completed = 0;",
      "  let c401 = 0;",
      "  let c403 = 0;",
      "  const statuses = [];",
      "  for (let i = 0; i < 5; i++) {",
      "    sendJson('POST', '/api/login', { email: email, password: 'WrongConcurrent!' }, null, function (err, res) {",
      "      completed++;",
      "      if (res) {",
      "        statuses.push(res.code);",
      "        if (res.code === 401) c401++;",
      "        if (res.code === 403) c403++;",
      "      }",
      "      if (completed === 5) {",
      "        pm.collectionVariables.set('tc44_count_401', c401);",
      "        pm.collectionVariables.set('tc44_count_403', c403);",
      "        pm.collectionVariables.set('tc44_statuses', JSON.stringify(statuses));",
      "        console.log('[FR02-TC44-Race] Parallel statuses =', JSON.stringify(statuses), 'c401 =', c401, 'c403 =', c403);",
      "      }",
      "    });",
      "  }",
      "});"
    ],
    rawBody: JSON.stringify({ email: '{{tc44_email}}', password: 'Test1234!' }, null, 2),
    tests: [
      "pm.test('FR02-TC44: Post-burst verification confirms account is now LOCKED (403)', function () {",
      "  pm.response.to.have.status(403);",
      "});",
      "pm.test('FR02-TC44: [Atomic Lockout Invariant] At most 3 of 5 parallel wrong attempts return 401 (count_403 >= 2)', function () {",
      "  const c401 = Number(pm.collectionVariables.get('tc44_count_401'));",
      "  const c403 = Number(pm.collectionVariables.get('tc44_count_403'));",
      "  pm.expect(c401, 'Parallel 401 count exceeded 3 due to TOCTOU race: ' + pm.collectionVariables.get('tc44_statuses')).to.be.at.most(3);",
      "  pm.expect(c403, 'Parallel 403 count should be >= 2').to.be.at.least(2);",
      "});"
    ]
  }),

  makeItem({
    id: 'FR02-TC45',
    title: '[Human-Extended][SEC-02] Active JWT revocation check after account transitions to LOCKED',
    description: 'Source: Human-Extended | Expected FAIL on current SUT (Security Gap: stateless authenticateToken ignores locked_until -> returns 200)',
    method: 'GET',
    rawUrl: '{{baseUrl}}/api/users/me',
    headers: [{ key: 'Authorization', value: 'Bearer {{tc45_active_token}}' }],
    prerequest: [
      ...COMMON_PRE_HELPERS,
      "const email = 'revoke_tc45_' + runId + '@eshop.com';",
      "registerUser(email, 'Test1234!', function () {",
      "  sendJson('POST', '/api/login', { email: email, password: 'Test1234!' }, null, function (err, loginRes) {",
      "    pm.collectionVariables.set('tc45_active_token', loginRes.json().token);",
      "    repeatWrongLogin(email, 'WrongAfterToken!', 3, function () {});",
      "  });",
      "});"
    ],
    tests: [
      "pm.test('FR02-TC45: [SEC-02] Previously issued JWT must be rejected (403 Forbidden) while account is LOCKED', function () {",
      "  pm.response.to.have.status(403);",
      "});"
    ]
  }),

  makeItem({
    id: 'FR02-TC46',
    title: '[Human-Extended][Security] Null-byte injection (\\u0000) in email & JSON __proto__ pollution',
    description: 'Source: Human-Extended | Expected FAIL on current SUT (returns 401 instead of 400 on null-byte input)',
    prerequest: [
      ...COMMON_PRE_HELPERS,
      "const checkEmail = 'proto_check_tc46_' + runId + '@eshop.com';",
      "pm.collectionVariables.set('tc46_check_email', checkEmail);",
      "registerUser(checkEmail, 'Test1234!', function () {});"
    ],
    rawBody: '{"__proto__": {"role": "admin"}, "email": "test@eshop.com\\u0000", "password": "Test1234!"}',
    tests: [
      "pm.test('FR02-TC46: Null-byte email payload is rejected with 400 Bad Request', function () {",
      "  pm.response.to.have.status(400);",
      "  pm.expect(jsonData).to.be.an('object');",
      "  pm.expect(jsonData.error).to.be.a('string').and.not.empty;",
      "});",
      "const baseUrl = pm.environment.get('baseUrl') || 'http://localhost:3000';",
      "const studentId = pm.environment.get('StudentID') || '23120273';",
      "const checkEmail = pm.collectionVariables.get('tc46_check_email');",
      "pm.sendRequest({",
      "  url: baseUrl + '/api/login',",
      "  method: 'POST',",
      "  header: { 'Content-Type': 'application/json', 'X-Student-Id': studentId },",
      "  body: { mode: 'raw', raw: JSON.stringify({ email: checkEmail, password: 'Test1234!' }) }",
      "}, function (err, res) {",
      "  pm.test('FR02-TC46: Node.js Object.prototype.role is NOT polluted to admin', function () {",
      "    pm.expect(err).to.be.null;",
      "    pm.expect(res.code).to.eql(200);",
      "    pm.expect(res.json().user.role).to.eql('user');",
      "  });",
      "});"
    ]
  })
];

if (items.length !== 46) {
  throw new Error(`Expected 46 items, got ${items.length}`);
}

const collection = {
  info: {
    _postman_id: '23120273-a9e6-4f06-b001-e50620260001',
    name: 'EShop API Testing Suite — HW06 (23120273)',
    description: 'Complete Postman Collection v2.1 for HW06 API Testing on EShop SUT (Student ID: 23120273). Every request injects X-Student-Id via Collection Pre-request Script.',
    schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json'
  },
  event: [
    {
      listen: 'prerequest',
      script: {
        type: 'text/javascript',
        exec: [
          "const studentId = pm.environment.get('StudentID') || pm.collectionVariables.get('StudentID') || '23120273';",
          "pm.request.headers.upsert({ key: 'X-Student-Id', value: studentId });",
          "if (!pm.collectionVariables.get('run_id')) {",
          "  pm.collectionVariables.set('run_id', String(Date.now()));",
          "}",
          "console.log('[HW06-Student-Header]', pm.info.requestName, '| X-Student-Id =', pm.request.headers.get('X-Student-Id'));"
        ]
      }
    }
  ],
  variable: [
    { key: 'baseUrl', value: 'http://localhost:3000', type: 'string' },
    { key: 'StudentID', value: '23120273', type: 'string' },
    { key: 'userEmail', value: 'test@eshop.com', type: 'string' },
    { key: 'userPassword', value: 'Test1234!', type: 'string' },
    { key: 'adminEmail', value: 'admin@eshop.com', type: 'string' },
    { key: 'adminPassword', value: 'Admin123!', type: 'string' },
    { key: 'run_id', value: '', type: 'string' }
  ],
  item: [
    {
      name: '01 - FR-02 Login (POST /api/login)',
      description: '46 executable API test cases (FR02-TC01 to FR02-TC46): 40 AI-Generated (Audited & Fixed) + 6 Human-Extended.',
      item: items
    }
  ]
};

const outPath = path.resolve(__dirname, 'EShop_HW06_23120273.postman_collection.json');
fs.writeFileSync(outPath, JSON.stringify(collection, null, 2), 'utf8');
console.log(`Generated ${items.length} requests -> ${outPath}`);
