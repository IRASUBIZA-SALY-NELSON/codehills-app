import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { Button } from '../components/Button';
import { CheckboxField, TextField } from '../components/TextField';

export default function Login() {
  const { login, isAuthenticated, ready } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/';

  const [contact, setContact] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (ready && isAuthenticated) {
      navigate(from, { replace: true });
    }
  }, [ready, isAuthenticated, from, navigate]);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      await login(contact.trim(), password, rememberMe);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign in. Check your email and password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-page">
      <section className="login-art" aria-hidden="true">
        <div className="login-art-pattern" />
        <div className="login-art-text">
          <span className="brand-mark brand-mark--large" />
          <p className="login-art-title">CodeHills</p>
          <p className="login-art-line">Culture, places and makers of Rwanda, managed in one place.</p>
        </div>
      </section>

      <section className="login-panel">
        <form onSubmit={onSubmit} className="login-form" noValidate>
          <h1 className="login-title">Sign in to the admin</h1>
          <p className="login-subtitle">Use the email and password of your administrator account.</p>

          {error ? (
            <p className="alert alert--error" role="alert">
              {error}
            </p>
          ) : null}

          <TextField
            id="login-contact"
            label="Email"
            type="email"
            value={contact}
            onChange={setContact}
            placeholder="you@codehills.rw"
            disabled={submitting}
            autoComplete="username"
          />
          <TextField
            id="login-password"
            label="Password"
            type="password"
            value={password}
            onChange={setPassword}
            disabled={submitting}
            autoComplete="current-password"
          />

          <CheckboxField
            label="Keep me signed in on this computer"
            checked={rememberMe}
            onChange={setRememberMe}
            disabled={submitting}
          />

          <Button type="submit" className="btn--block" disabled={submitting || !contact.trim() || !password}>
            {submitting ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>
      </section>
    </div>
  );
}
