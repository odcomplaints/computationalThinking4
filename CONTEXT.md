# Context

## Project

A collaborative idea pool for design teams, built on a whiteboard (similar to Miro). Members collect ideas as sticky notes, vote on them with stickers, a lead turns the best ones into tickets, and anyone can pick a ticket and work on it, all in real time.

The software is built up step by step. Each step introduces a clearly named architectural pattern, so the structure of the code stays easy to follow.

## Technical Setup

- **Monorepo** based on **npm workspaces**
- **Nuxt** as the framework for the web application (`frontend/`)
- **Tailwind CSS** with **shadcn-vue** for styling and UI components
- **Hono** on Node.js as the backend API (`backend/`)
- **WebSockets** (`@hono/node-ws`) for live changes and cursors on a board
- **Supabase** (PostgreSQL) as the database; only the backend talks to it, via the Data API
- **Bruno** for testing the API, usable directly in VS Code (`bruno/`)
