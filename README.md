# Blogverse — Full-Stack Blogging Platform

[![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Express.js](https://img.shields.io/badge/Express.js-4.x-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB Atlas](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/atlas)
[![JWT Auth](https://img.shields.io/badge/Auth-JWT%20%2B%20bcryptjs-6366f1)](https://jwt.io/)
[![Deploy to Render](https://img.shields.io/badge/Deploy-Render-46E3B7?logo=render&logoColor=black)](https://render.com/)

## 1. Project Overview

**Blogverse** is a full-stack modern blogging and publishing platform engineered with a **vanilla HTML5, CSS3, and ES6+ JavaScript** frontend paired with a **Node.js, Express.js, and MongoDB Atlas** RESTful backend.

It enables creators and developers to register securely, authenticate using JSON Web Tokens (JWT), publish rich-formatted articles with live preview, manage drafts and published stories from an interactive author dashboard, and explore articles with real-time search, category filters, view tracking, and likes.

---

## 2. Project Features

### Authentication & Security
- **User Registration & Login**: Full client-side and server-side validation, duplicate email protection, and interactive password strength meter.
- **Password Hashing**: Salted `bcryptjs` password hashing (10 salt rounds) prior to MongoDB persistence; password hashes are never returned in API responses.
- **JWT Authorization**: Stateless `Bearer` token authentication verified by Express middleware (`protect`) on all private endpoints.
- **Protected Routes & Ownership Isolation**:
  - Unauthenticated access to `dashboard.html` or `create-blog.html` redirects cleanly to `login.html`.
  - Users can view, edit, toggle status (`published`/`draft`), and delete **only their own** blog posts (`403 Forbidden` enforced server-side on unauthorized mutations).
- **Logout Flow**: Clears authentication tokens and session storage, displays feedback toast, and prevents post-logout access to private pages.

### Blogging & Content Management (Full CRUD)
- **Create & Edit Rich Articles**: Formatting toolbar (`Bold`, `Italic`, `H2`, `H3`, `Blockquote`, `Code Block`, `List`, `Link`), Live HTML Preview tab, and flexible featured image support (Web URL, local image upload via `FileReader`, or one-click presets).
- **Dynamic Home Feed**: Editor's Spotlight featured article, real-time keyword search across title/excerpt/content/author, and category filter pills with dynamic post counts.
- **Dedicated Blog Details Page (`blog-details.html`)**: Full story presentation, automatic view counter increment, interactive Like toggle (`PATCH /api/blogs/:id/like`), clipboard link sharing, author bio card, and contextual owner Edit/Delete controls.
- **Author Dashboard (`dashboard.html`)**: Personalized user profile card (avatar initials, name, email, role badge, JWT session status, logout button), 4 live metric cards (`Total Blogs`, `Published`, `Drafts`, `Total Reads`), status filter tabs, table search, and delete confirmation modal.

### UI & User Experience
- **Dark & Light Themes**: Persistent theme switcher (`localStorage`) respecting system preference.
- **Resilient Loading, Empty & Error States**: Dedicated loading spinners, contextual empty states, and network retry UI across Home, Dashboard, and Blog Details.
- **Responsive Design**: Tested across Desktop (`1280×800`), Tablet (`768×1024`), and Mobile (`375×667`).

---

## 3. Technologies Used

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | HTML5, CSS3 (Custom Properties, Grid, Flexbox), Vanilla JavaScript (ES6+, Fetch API) |
| **Backend** | Node.js (v18+), Express.js, CORS, dotenv |
| **Database** | MongoDB Atlas, Mongoose ODM (`mongodb-memory-server` local dev fallback) |
| **Authentication & Security** | JSON Web Tokens (`jsonwebtoken`), `bcryptjs` |
| **Deployment** | Render (Unified Node.js Web Service + `render.yaml` Blueprint) |

---

## 4. Frontend & Backend Architecture

Blogverse uses a decoupled REST API design served cleanly from a unified production runtime:

```text
┌─────────────────────────────┐         HTTPS / JSON (REST + JWT)        ┌──────────────────────────────┐
│   Frontend (Vanilla SPA-    │ ───────────────────────────────────────► │   Express.js API Server      │
│   style Multi-Page App)     │                                          │   (backend/server.js)        │
│                             │ ◄─────────────────────────────────────── │                              │
│  • index.html / main.js     │      • /api/auth/* (Register/Login/Me)   │  • Auth Middleware (protect) │
│  • login/register / auth.js │      • /api/blogs/* (CRUD + Filtering)   │  • Auth & Blog Controllers   │
│  • dashboard.html           │      • /api/health (Health Check)        │  • Static Asset Serving      │
│  • create-blog / details    │      • Static HTML/CSS/JS Assets         │                              │
└─────────────────────────────┘                                          └──────────────┬───────────────┘
                                                                                        │ Mongoose ODM
                                                                                        ▼
                                                                         ┌──────────────────────────────┐
                                                                         │   MongoDB Atlas Cluster      │
                                                                         │   • users collection         │
                                                                         │   • blogs collection         │
                                                                         └──────────────────────────────┘
```

- **Environment-Aware API Resolution (`js/config.js`)**: Automatically targets `http://localhost:5000/api` during local static development and switches seamlessly to same-origin `/api` (or an explicit `<meta name="api-base-url">` endpoint) in production.

---

## 5. Project Folder Structure

```text
blog-application/
├── assets/
│   └── images/
│       └── logo.svg                 # Brand vector logo
├── css/
│   └── style.css                    # Design tokens, dark/light themes, responsive styles
├── js/
│   ├── config.js                    # Automatic dev/prod API_BASE_URL resolver
│   ├── auth.js                      # Login, registration, JWT session & route guards
│   ├── blog.js                      # Blog CRUD API calls, formatting toolbar & editor
│   ├── blog-details.js              # Full article view, likes, views & ownership actions
│   ├── dashboard.js                 # Profile card, analytics stats, filtering & table CRUD
│   └── main.js                      # Theme switcher, navbar auth sync, search & home grid
├── backend/
│   ├── config/
│   │   ├── db.js                    # MongoDB Atlas connection & dev fallback handler
│   │   └── seed.js                  # Initial demo accounts and sample blog articles
│   ├── controllers/
│   │   ├── authController.js        # User registration, login & profile handlers
│   │   └── blogController.js        # Blog CRUD, ownership checks, search & likes
│   ├── middleware/
│   │   └── authMiddleware.js        # JWT Bearer verification middleware (protect)
│   ├── models/
│   │   ├── User.js                  # Mongoose User schema + bcrypt pre-save hook
│   │   └── Blog.js                  # Mongoose Blog schema + auto-slug & readTime hook
│   ├── routes/
│   │   ├── authRoutes.js            # /api/auth routes
│   │   └── blogRoutes.js            # /api/blogs routes
│   ├── .env.example                 # Environment variable template
│   ├── .gitignore                   # Backend git exclusions
│   ├── package.json                 # Dependencies & start/test scripts
│   ├── server.js                    # Express server, CORS, API routes & static hosting
│   ├── test-backend.js              # MongoDB Atlas & CRUD integration test suite
│   └── test-module05.js             # Auth, JWT, isolation & ownership verification suite
├── index.html                       # Home page
├── login.html                       # Sign in page (includes 1-click demo credentials)
├── register.html                    # Account registration page
├── dashboard.html                   # Protected author dashboard & profile section
├── create-blog.html                 # Protected rich-text blog editor (Create & Edit)
├── blog-details.html                # Individual article reader page
├── render.yaml                      # Render Blueprint deployment configuration
├── .gitignore                       # Root git exclusions (.env, node_modules, etc.)
└── README.md                        # Project documentation
```

---

## 6. Installation Instructions

### Prerequisites
- **Node.js** `v18.0.0` or higher (`npm` included)
- **MongoDB Atlas** account (free M0 cluster) or local MongoDB instance
- **Git**

### Setup Steps
1. **Clone the repository**
   ```bash
   git clone https://github.com/RAVIVARMAN1021/blog-application.git
   cd blog-application
   ```

2. **Install backend dependencies**
   ```bash
   cd backend
   npm install
   ```

---

## 7. Environment Variable Configuration

Create a `.env` file inside `backend/` based on `backend/.env.example`:

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-url>/blogverse?retryWrites=true&w=majority
JWT_SECRET=your_super_secret_64_char_random_hex_string
JWT_EXPIRE=7d
CLIENT_URL=http://localhost:8080
```

| Variable | Description | Required |
| :--- | :--- | :--- |
| `PORT` | Port where Express listens (Render injects `PORT` automatically) | Yes (`5000` locally) |
| `NODE_ENV` | `development` or `production` | Yes |
| `MONGO_URI` | MongoDB Atlas SRV connection string | Yes (required in production) |
| `JWT_SECRET` | Secret key used to sign/verify JWTs | Yes |
| `JWT_EXPIRE` | JWT lifetime (e.g., `7d`) | Optional (`7d` default) |
| `CLIENT_URL` | Comma-separated allowed frontend origin(s) for CORS | Recommended in production |

> **Security Note:** `.env` is listed in `.gitignore` and must never be committed to version control.

---

## 8. How to Run Locally

### Option A — Unified Full-Stack Server (Recommended)
Run the Express server, which serves both the REST API and all frontend pages on a single port:
```bash
cd backend
npm start
```
Open **`http://localhost:5000`** in your browser.

### Option B — Separate Frontend & Backend Servers (Development)
1. Start the backend API server:
   ```bash
   cd backend
   npm run dev
   ```
2. Serve the frontend root folder on port `8080` (e.g., with `npx serve ..` or VS Code Live Server):
   ```bash
   npx serve . -l 8080
   ```
3. Open **`http://localhost:8080`** in your browser.

### Pre-Seeded Demo Credentials
On first startup against an empty database, Blogverse automatically seeds sample articles and a demo account:
- **Email:** `demo@example.com`
- **Password:** `password123`

### Running Automated Verification Tests
With the server running on port `5000`:
```bash
cd backend
npm test
```

---

## 9. API Endpoints

### Health Check
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Returns server status, environment, uptime & DB connection state |

### Authentication (`/api/auth`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Registers a new user, hashes password with `bcryptjs`, returns JWT |
| `POST` | `/api/auth/login` | Public | Validates credentials, returns JWT & sanitized user profile |
| `GET` | `/api/auth/me` | Private | Verifies `Authorization: Bearer <token>` and returns current user |

### Blogs (`/api/blogs`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/blogs` | Public | Fetch all published blogs (supports `?category=...&search=...`) |
| `GET` | `/api/blogs/:id` | Public | Fetch single blog details with author info & increment views |
| `GET` | `/api/blogs/user/my-blogs` | Private | Fetch all blogs (`published` + `draft`) owned by authenticated user |
| `POST` | `/api/blogs` | Private | Create a new blog post attributed to `req.user._id` |
| `PUT` | `/api/blogs/:id` | Private | Update blog post (enforces author ownership; `403` otherwise) |
| `DELETE` | `/api/blogs/:id` | Private | Permanently delete blog post (enforces author ownership; `403` otherwise) |
| `PATCH` | `/api/blogs/:id/like` | Public | Increment or decrement article like count |

---

## 10. Database Configuration (MongoDB Atlas)

1. Sign in to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) and create a free **M0** cluster.
2. Under **Security → Database Access**, create a database user with **Read and write to any database** permissions.
3. Under **Security → Network Access**, add **`0.0.0.0/0`** to allow connections from cloud deployment hosts such as Render (or restrict to your local IP for development).
4. Under **Database → Connect → Drivers**, copy the SRV URI and configure `MONGO_URI` in `backend/.env` or your Render environment variables.

> In `NODE_ENV=production`, the backend fails fast if `MONGO_URI` cannot connect so production deployments never run on ephemeral storage. In `development`, if Atlas is unreachable offline, `mongodb-memory-server` automatically activates as a zero-downtime local fallback.

---

## 11. Screenshots

> _Capture and store application screenshots under `docs/screenshots/` after deployment (Home Feed, Blog Details, Author Dashboard & Profile Card, Rich Editor, Mobile View)._

| View | Description |
| :--- | :--- |
| **Home Feed (Desktop & Mobile)** | Hero search bar, category filter chips, Editor's Spotlight & responsive article cards |
| **Blog Details Reader** | Full formatted story, view & like counters, share button, and author bio |
| **Author Dashboard & Profile** | JWT-protected user profile card, 4 live metric cards, filterable table & delete modal |
| **Rich Article Editor** | Formatting toolbar, Live HTML Preview tab, and Web URL / File upload image controls |

---

## 12. Deployment Instructions (Render)

Blogverse is configured for **Single Unified Web Service Deployment on Render** via [`render.yaml`](./render.yaml). This is the simplest and most reliable production setup because Express serves both the REST API (`/api/*`) and the static frontend from a single HTTPS origin with zero cross-origin latency.

### Option 1: One-Click Render Blueprint (`render.yaml`)
1. Push this repository to GitHub (`https://github.com/RAVIVARMAN1021/blog-application`).
2. Log in to [Render](https://dashboard.render.com/) and click **New + → Blueprint**.
3. Connect the `RAVIVARMAN1021/blog-application` repository. Render will automatically detect `render.yaml`.
4. Set the prompted secret environment variables:
   - `MONGO_URI`: Your MongoDB Atlas SRV connection string.
   - `CLIENT_URL`: Your assigned Render service URL (e.g., `https://blogverse-fullstack.onrender.com`).
   - *(Note: `JWT_SECRET` is auto-generated securely by Render via `generateValue: true`.)*
5. Click **Apply** and wait for the service to pass the `/api/health` check.

### Option 2: Manual Render Web Service Setup
1. In Render Dashboard, click **New + → Web Service** and select `RAVIVARMAN1021/blog-application`.
2. Configure build and start settings:
   - **Runtime**: `Node`
   - **Build Command**: `cd backend && npm install`
   - **Start Command**: `cd backend && npm start`
   - **Health Check Path**: `/api/health`
3. Add Environment Variables:
   - `NODE_ENV=production`
   - `MONGO_URI=<your_mongodb_atlas_uri>`
   - `JWT_SECRET=<your_random_secret>`
   - `JWT_EXPIRE=7d`
   - `CLIENT_URL=https://<your-render-app>.onrender.com`
4. Deploy and verify `https://<your-render-app>.onrender.com/api/health` returns `"status": "ok"`.

---

## 13. Live Application URL

- **Repository**: https://github.com/RAVIVARMAN1021/blog-application
- **Production Deployment URL (Render)**: _Pending live deployment on Render — follow Section 12 using your Render account and update this link once Render assigns your `.onrender.com` URL (e.g., `https://blogverse-fullstack.onrender.com`)._

---

## Author

Developed by **RAVIVARMAN1021**
