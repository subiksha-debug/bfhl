# BFHL — SRM Full Stack Engineering Challenge

A full-stack application that processes hierarchical node relationships via a REST API and displays them visually on a frontend.

---

## Project Structure

```
bfhl-project/
├── backend/
│   ├── index.js        # Express API — POST /bfhl
│   └── package.json
├── frontend/
│   └── public/
│       └── index.html  # Single-page frontend
├── .gitignore
└── README.md
```

---

## Setup & Run Locally

### Backend

```bash
cd backend
npm install
npm start          # runs on http://localhost:3001
# or for dev with auto-reload:
npm run dev
```

### Frontend

Open `frontend/public/index.html` directly in a browser, or serve it with any static server:

```bash
npx serve frontend/public
```

Set the **API URL** field in the UI to `http://localhost:3001`.

---

## API Reference

### `POST /bfhl`

**Request**
```json
{
  "data": ["A->B", "A->C", "B->D", "hello", "1->2"]
}
```

**Response**
```json
{
  "user_id": "johndoe_17091999",
  "email_id": "john.doe@srmist.edu.in",
  "college_roll_number": "RA2111003010001",
  "hierarchies": [ ... ],
  "invalid_entries": ["hello", "1->2"],
  "duplicate_edges": [],
  "summary": {
    "total_trees": 1,
    "total_cycles": 0,
    "largest_tree_root": "A"
  }
}
```

---

## Hosting

### Backend — Render (recommended free tier)

1. Push this repo to GitHub.
2. Go to [render.com](https://render.com) → New → Web Service.
3. Connect your repo.
4. Set:
   - **Root directory**: `backend`
   - **Build command**: `npm install`
   - **Start command**: `npm start`
5. Copy the deployed URL (e.g. `https://bfhl-api.onrender.com`).

### Frontend — Netlify

1. Go to [netlify.com](https://netlify.com) → Add new site → Deploy manually.
2. Drag and drop the `frontend/public/` folder.
3. Done — you get a URL instantly.

**Important:** Update the API URL in the frontend's input field to your deployed backend URL.

---

## ⚠️ Before Submitting

Edit `backend/index.js` lines 8–10 with **your actual details**:

```js
const USER_ID             = "yourname_ddmmyyyy";
const EMAIL_ID            = "your@srmist.edu.in";
const COLLEGE_ROLL_NUMBER = "RA21...";
```

---

## Validation Rules

| Input | Status | Reason |
|-------|--------|--------|
| `A->B` | ✅ Valid | Single uppercase letters |
| `hello` | ❌ Invalid | Not a node format |
| `1->2` | ❌ Invalid | Not uppercase letters |
| `AB->C` | ❌ Invalid | Multi-char parent |
| `A->A` | ❌ Invalid | Self-loop |
| `A->` | ❌ Invalid | Missing child |
| ` A->B ` | ✅ Valid (trimmed) | Whitespace stripped |
