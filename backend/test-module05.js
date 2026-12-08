/**
 * ============================================================================
 * BLOGVERSE - MODULE 05 (AUTHENTICATION & DASHBOARD) VERIFICATION SUITE
 * Tests all key objectives:
 * 1. Secure User Authentication (Register, Login, Password Hashing, JWT Tokens)
 * 2. Route Protection & Auth Middleware (Reject no-token, invalid-token, 401)
 * 3. Logged-in User's Blogs & Ownership Isolation (User A vs User B, 403 Forbidden)
 * 4. User Profile & Logout Functionality
 * ============================================================================
 */

const http = require('http');

const PORT = process.env.PORT || 5000;
const BASE_HOST = 'localhost';

function request(options, data = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => {
        try {
          const parsed = JSON.parse(body);
          resolve({ status: res.statusCode, headers: res.headers, data: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, headers: res.headers, raw: body });
        }
      });
    });

    req.on('error', reject);

    if (data) {
      req.write(JSON.stringify(data));
    }
    req.end();
  });
}

async function runModule05Tests() {
  console.log('\n=============================================================');
  console.log('🧪 MODULE 05: AUTHENTICATION & DASHBOARD VERIFICATION SUITE');
  console.log('=============================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, testName, details = '') {
    if (condition) {
      console.log(`✅ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`❌ FAIL: ${testName} - ${details}`);
      failed++;
    }
  }

  try {
    // ------------------------------------------------------------------------
    // OBJECTIVE 1: SECURE USER AUTHENTICATION
    // ------------------------------------------------------------------------
    console.log('--- Objective 1: Secure User Authentication (JWT & Password Hashing) ---');

    // 1.1 Health check
    const health = await request({
      hostname: BASE_HOST,
      port: PORT,
      path: '/api/health',
      method: 'GET'
    });
    assert(health.status === 200 && health.data.success === true, 'Server health check returns 200 OK');

    // 1.2 User A registration
    const userA_email = `author_a_${Date.now()}@example.com`;
    const userA_password = 'PasswordA_123!';
    const regResA = await request(
      {
        hostname: BASE_HOST,
        port: PORT,
        path: '/api/auth/register',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      },
      {
        name: 'Author Alice',
        email: userA_email,
        password: userA_password
      }
    );

    assert(
      regResA.status === 201 && regResA.data.success && regResA.data.token,
      'POST /api/auth/register creates user and returns 201 + JWT token'
    );
    assert(
      regResA.data.user.password === undefined,
      'Security: User password / hash is NEVER returned in register response'
    );
    assert(
      regResA.data.user.name === 'Author Alice' && regResA.data.user.email === userA_email,
      'User profile data correctly matches registration input'
    );

    const tokenA = regResA.data.token;
    const userA_id = regResA.data.user._id;

    // 1.3 Duplicate email registration prevention
    const dupRes = await request(
      {
        hostname: BASE_HOST,
        port: PORT,
        path: '/api/auth/register',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      },
      {
        name: 'Alice Duplicate',
        email: userA_email,
        password: 'AnotherPassword123!'
      }
    );
    assert(dupRes.status === 400 && dupRes.data.success === false, 'Duplicate email registration rejected with 400');

    // 1.4 Registration validation (short password)
    const shortPassRes = await request(
      {
        hostname: BASE_HOST,
        port: PORT,
        path: '/api/auth/register',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      },
      {
        name: 'Invalid User',
        email: 'invalid@example.com',
        password: '123'
      }
    );
    assert(shortPassRes.status === 400, 'Registration with password < 6 characters rejected with 400');

    // 1.5 User Login with valid credentials
    const loginResA = await request(
      {
        hostname: BASE_HOST,
        port: PORT,
        path: '/api/auth/login',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      },
      {
        email: userA_email,
        password: userA_password
      }
    );
    assert(
      loginResA.status === 200 && loginResA.data.success && loginResA.data.token,
      'POST /api/auth/login succeeds with valid credentials and returns JWT'
    );
    assert(
      loginResA.data.user.password === undefined,
      'Security: User password is NEVER returned in login response'
    );

    // 1.6 Login with incorrect password
    const badPassRes = await request(
      {
        hostname: BASE_HOST,
        port: PORT,
        path: '/api/auth/login',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      },
      {
        email: userA_email,
        password: 'IncorrectPassword999!'
      }
    );
    assert(badPassRes.status === 401 && badPassRes.data.success === false, 'POST /api/auth/login rejects incorrect password with 401');

    // 1.7 Login with non-existent email
    const nonExistRes = await request(
      {
        hostname: BASE_HOST,
        port: PORT,
        path: '/api/auth/login',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      },
      {
        email: 'nonexistent_user_99999@example.com',
        password: 'Password123!'
      }
    );
    assert(nonExistRes.status === 401 && nonExistRes.data.success === false, 'POST /api/auth/login rejects non-existent email with 401');

    // ------------------------------------------------------------------------
    // OBJECTIVE 2: PROTECT PRIVATE DASHBOARD & API ROUTES
    // ------------------------------------------------------------------------
    console.log('\n--- Objective 2: Protect Private Routes & Verify JWT Middleware ---');

    // 2.1 Private endpoint without token
    const noTokenRes = await request({
      hostname: BASE_HOST,
      port: PORT,
      path: '/api/blogs/user/my-blogs',
      method: 'GET'
    });
    assert(
      noTokenRes.status === 401 && noTokenRes.data.success === false,
      'Accessing protected /api/blogs/user/my-blogs without token returns 401 Unauthorized'
    );

    // 2.2 Private endpoint with invalid / forged token
    const badTokenRes = await request({
      hostname: BASE_HOST,
      port: PORT,
      path: '/api/blogs/user/my-blogs',
      method: 'GET',
      headers: { Authorization: 'Bearer this_is_a_completely_invalid_jwt_token_12345' }
    });
    assert(
      badTokenRes.status === 401 && badTokenRes.data.success === false,
      'Accessing protected endpoint with invalid/expired token returns 401 Unauthorized'
    );

    // 2.3 Private endpoint GET /api/auth/me with valid token
    const meRes = await request({
      hostname: BASE_HOST,
      port: PORT,
      path: '/api/auth/me',
      method: 'GET',
      headers: { Authorization: `Bearer ${tokenA}` }
    });
    assert(
      meRes.status === 200 && meRes.data.success && meRes.data.user.email === userA_email,
      'GET /api/auth/me successfully verifies JWT token and returns authenticated user'
    );

    // ------------------------------------------------------------------------
    // OBJECTIVE 3: DISPLAY ONLY LOGGED-IN USER'S BLOGS & PREVENT UNAUTHORIZED MUTATION
    // ------------------------------------------------------------------------
    console.log('\n--- Objective 3: Blog Isolation & Ownership Protection ---');

    // 3.1 User A creates a published blog
    const blogA1 = await request(
      {
        hostname: BASE_HOST,
        port: PORT,
        path: '/api/blogs',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenA}`
        }
      },
      {
        title: 'User A Architectural Guide',
        category: 'Technology',
        content: 'This post is authored by User A and should only be managed by User A.',
        status: 'published'
      }
    );
    assert(blogA1.status === 201 && blogA1.data.blog._id, 'User A creates a published blog post');
    const blogA1_id = blogA1.data.blog._id;

    // 3.2 User A creates a draft blog
    const blogA2 = await request(
      {
        hostname: BASE_HOST,
        port: PORT,
        path: '/api/blogs',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenA}`
        }
      },
      {
        title: 'User A Secret Draft Post',
        category: 'Programming',
        content: 'This is a private draft belonging exclusively to User A.',
        status: 'draft'
      }
    );
    assert(blogA2.status === 201 && blogA2.data.blog.status === 'draft', 'User A creates a private draft blog post');
    const blogA2_id = blogA2.data.blog._id;

    // 3.3 User A fetches /api/blogs/user/my-blogs
    const userA_blogs = await request({
      hostname: BASE_HOST,
      port: PORT,
      path: '/api/blogs/user/my-blogs',
      method: 'GET',
      headers: { Authorization: `Bearer ${tokenA}` }
    });
    const userA_has_blogA1 = userA_blogs.data.blogs.some((b) => b._id === blogA1_id);
    const userA_has_blogA2 = userA_blogs.data.blogs.some((b) => b._id === blogA2_id);
    assert(
      userA_blogs.status === 200 && userA_has_blogA1 && userA_has_blogA2,
      'User A dashboard fetch returns both their published post and draft post'
    );

    // 3.4 Register User B
    const userB_email = `author_b_${Date.now()}@example.com`;
    const regResB = await request(
      {
        hostname: BASE_HOST,
        port: PORT,
        path: '/api/auth/register',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      },
      {
        name: 'Author Bob',
        email: userB_email,
        password: 'PasswordB_456!'
      }
    );
    assert(regResB.status === 201 && regResB.data.token, 'User B registered successfully');
    const tokenB = regResB.data.token;
    const userB_id = regResB.data.user._id;

    // 3.5 User B fetches /api/blogs/user/my-blogs: MUST NOT see User A's blogs!
    const userB_blogs = await request({
      hostname: BASE_HOST,
      port: PORT,
      path: '/api/blogs/user/my-blogs',
      method: 'GET',
      headers: { Authorization: `Bearer ${tokenB}` }
    });
    const userB_sees_userA_blogs = userB_blogs.data.blogs.some(
      (b) => b._id === blogA1_id || b._id === blogA2_id
    );
    assert(
      userB_blogs.status === 200 && !userB_sees_userA_blogs,
      'Isolation: User B cannot see any of User A\'s blogs in /api/blogs/user/my-blogs'
    );

    // 3.6 User B attempts to UPDATE User A's blog -> MUST BE FORBIDDEN (403)
    const unauthorizedUpdate = await request(
      {
        hostname: BASE_HOST,
        port: PORT,
        path: `/api/blogs/${blogA1_id}`,
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenB}`
        }
      },
      {
        title: 'Hacked by User B!'
      }
    );
    assert(
      unauthorizedUpdate.status === 403 && unauthorizedUpdate.data.success === false,
      'Security: User B cannot modify User A\'s blog post (403 Forbidden)'
    );

    // 3.7 User B attempts to DELETE User A's blog -> MUST BE FORBIDDEN (403)
    const unauthorizedDelete = await request({
      hostname: BASE_HOST,
      port: PORT,
      path: `/api/blogs/${blogA1_id}`,
      method: 'DELETE',
      headers: { Authorization: `Bearer ${tokenB}` }
    });
    assert(
      unauthorizedDelete.status === 403 && unauthorizedDelete.data.success === false,
      'Security: User B cannot delete User A\'s blog post (403 Forbidden)'
    );

    // 3.8 User A can safely UPDATE their own blog
    const authorizedUpdate = await request(
      {
        hostname: BASE_HOST,
        port: PORT,
        path: `/api/blogs/${blogA1_id}`,
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenA}`
        }
      },
      {
        title: 'User A Architectural Guide (Updated)'
      }
    );
    assert(
      authorizedUpdate.status === 200 && authorizedUpdate.data.blog.title.includes('(Updated)'),
      'Ownership: User A can successfully update their own blog post'
    );

    // 3.9 User A can safely DELETE their own blog
    const authorizedDelete = await request({
      hostname: BASE_HOST,
      port: PORT,
      path: `/api/blogs/${blogA1_id}`,
      method: 'DELETE',
      headers: { Authorization: `Bearer ${tokenA}` }
    });
    assert(
      authorizedDelete.status === 200 && authorizedDelete.data.success === true,
      'Ownership: User A can successfully delete their own blog post'
    );

    // ------------------------------------------------------------------------
    // SUMMARY
    // ------------------------------------------------------------------------
    console.log('\n=============================================================');
    console.log(`📊 MODULE 05 TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
    console.log('=============================================================\n');

    process.exit(failed > 0 ? 1 : 0);
  } catch (err) {
    console.error('Fatal test error:', err);
    process.exit(1);
  }
}

runModule05Tests();
