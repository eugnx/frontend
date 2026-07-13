export default function Home() {
  return (
    <main className="hero-shell">
      <section className="hero-panel">
        <p className="eyebrow">Phase 1 foundation</p>
        <h1>TaskFlow is ready for backend auth and task features.</h1>
        <p className="lede">
          Spring Boot powers the API, Next.js handles the client, and MySQL is
          configured for local development through environment variables.
        </p>

        <div className="status-grid">
          <article className="status-card">
            <span>Backend</span>
            <strong>Spring Boot + MySQL</strong>
            <p>Portable Maven wrapper, API health endpoint, and CORS setup.</p>
          </article>
          <article className="status-card">
            <span>Frontend</span>
            <strong>Next.js + TypeScript</strong>
            <p>App Router scaffold with a clean landing page and API URL env.</p>
          </article>
          <article className="status-card">
            <span>Next up</span>
            <strong>Authentication</strong>
            <p>Users, password hashing, JWT login, and protected routes.</p>
          </article>
        </div>

        <div className="command-list">
          <div>
            <p className="command-label">Start the database</p>
            <code>docker compose up -d</code>
          </div>
          <div>
            <p className="command-label">Run the backend</p>
            <code>backend\mvnw.cmd spring-boot:run</code>
          </div>
          <div>
            <p className="command-label">Run the frontend</p>
            <code>npm run dev</code>
          </div>
        </div>
      </section>
    </main>
  );
}
