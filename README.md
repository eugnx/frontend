# To-Do List API

Monorepo for a Spring Boot backend and Next.js frontend for a personal task management app.

## Tech Stack

- Backend: Spring Boot, Spring Web, Spring Data JPA, MySQL
- Frontend: Next.js, React, TypeScript
- Auth planned for MVP: Spring Security with JWT

## Project Structure

- `backend` contains the Spring Boot API
- `frontend` contains the Next.js application
- `docker-compose.yml` starts the local MySQL database
- `.env.example` shows the environment variables used across the stack

## Database Design

- Use the DataGrip project `ToDoList` as the reference point for schema design and updates.
- Keep Spring Boot entities, relationships, and any future SQL or migration files aligned with that DataGrip model.

## Phase 1 Status

- Spring Boot backend scaffolded with Maven wrapper
- Next.js frontend scaffolded with TypeScript
- MySQL configured through environment variables
- Local Docker Compose database added

## Local Setup

1. Copy `.env.example` to `.env` and update secrets as needed.
2. Start MySQL with `docker compose up -d`.
3. Run the backend with `backend\mvnw.cmd spring-boot:run`.
4. Run the frontend with `npm run dev` from `frontend`.

## Next Phases

- Phase 2: User authentication and JWT
- Phase 3: Task management APIs
- Phase 4+: Frontend auth and task workflows

## Authentication Endpoints

- `POST /api/auth/register` creates a user and returns a JWT.
- `POST /api/auth/login` authenticates a user and returns a JWT.
- `GET /api/auth/me` returns the authenticated user profile.

## Task Endpoints

- `GET /api/tasks` returns the authenticated user's tasks.
- `GET /api/tasks/{id}` returns a single owned task.
- `POST /api/tasks` creates a task for the authenticated user.
- `PUT /api/tasks/{id}` updates an owned task, including completion status.
- `DELETE /api/tasks/{id}` deletes an owned task.
