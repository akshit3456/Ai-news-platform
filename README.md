# AI News Platform

Collaborative platform to log **AI news** and **AI security updates**, browse them by calendar, and highlight up to five important items per category.

## Stack

- Frontend: React (Vite)
- Backend: Node.js + Express
- Database: MongoDB

## Features

- Login / signup (open for everyone; first user becomes admin)
- Invite collaborators by email with a platform login/signup link (one email = one user)
- Add news & security updates as individual bullet points
- Full calendar to open any past day’s updates
- Star individual bullet points (max 5 per type); starring a 6th replaces the oldest

## Setup

### 1. Database

Set `MONGODB_URI` in `backend/.env` to your MongoDB Atlas or local MongoDB connection string.

```bash
MONGODB_URI=mongodb+srv://USER:PASS@cluster.mongodb.net/ai_news_platform
```

### 2. Backend

```bash
cd backend
cp .env.example .env   # then set MONGODB_URI
npm install
npm run dev
```

API: http://localhost:5001

Optional SMTP in `.env` for real invite emails. Without SMTP, invite links are printed in the server console and returned in the admin UI.

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

App: https://ai-news-platform-alpha.vercel.app

## Usage

1. Open the app and **Sign up** — the first account is the admin.
2. As admin, go to **Collaborators** and invite emails.
3. Invitees open the link and create their account.
4. Add updates on **Today**, star items, view **Important**, and browse history on **Calendar**.
