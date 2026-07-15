import Link from "next/link";

export default function Home() {
  return (
    <main className="hero-shell">
      <section className="hero-panel">
        <p className="eyebrow">Phase 4 frontend auth</p>
        <h1>TaskFlow now has sign up, sign in, and a protected dashboard.</h1>
        <p className="lede">
          The Next.js app is connected to your Spring Boot JWT endpoints and
          ready for the task workspace that comes next.
        </p>

        <div className="status-grid">
          <article className="status-card">
            <span>Register</span>
            <strong>Create a new account</strong>
            <p>Send a registration request to the backend and store the JWT.</p>
          </article>
          <article className="status-card">
            <span>Login</span>
            <strong>Resume your session</strong>
            <p>Authenticate against `/api/auth/login` and restore auth state.</p>
          </article>
          <article className="status-card">
            <span>Dashboard</span>
            <strong>Protected by auth</strong>
            <p>Loads your profile from `/api/auth/me` and supports logout.</p>
          </article>
        </div>

        <div className="cta-row">
          <Link className="primary-button" href="/register">
            Create account
          </Link>
          <Link className="secondary-button" href="/login">
            Sign in
          </Link>
          <Link className="ghost-link" href="/dashboard">
            Open dashboard
          </Link>
        </div>

        <div className="command-list">
          <div>
            <p className="command-label">Backend auth routes</p>
            <code>/api/auth/register /api/auth/login /api/auth/me</code>
          </div>
          <div>
            <p className="command-label">Protected task API</p>
            <code>/api/tasks</code>
          </div>
          <div>
            <p className="command-label">Next phase</p>
            <code>Task creation, editing, completion, filters</code>
          </div>
        </div>
      </section>
    </main>
  );
}
