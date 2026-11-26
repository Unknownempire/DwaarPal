import { useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { api } from '../../lib/api';
import { Brand, ErrorMessage } from '../../components/ui';
import { useAuth } from './AuthContext';

export function AuthPage({ register = false }: { register?: boolean }) {
  const { session, reason, login } = useAuth();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [registered, setRegistered] = useState(false);
  if (session) return <Navigate to={`/${session.role.toLowerCase()}`} replace />;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    const phone = String(data.get('phone')).trim();
    const password = String(data.get('password'));
    setPending(true);
    setError(null);
    try {
      if (register) {
        await api('/users', {
          method: 'POST',
          body: JSON.stringify({
            name: String(data.get('name')).trim(),
            phone,
            email: String(data.get('email')).trim() || null,
            password,
          }),
        });
        setRegistered(true);
      } else await login(phone, password);
    } catch (failure) {
      setError(failure);
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-story">
        <Brand />
        <div>
          <p className="eyebrow">A little more peace of mind</p>
          <h1>
            Your society.
            <br />
            Securely connected.
          </h1>
          <p>From your parking space to the front gate, keep everyday movement simple.</p>
          <div className="story-chips">
            <span>Residents</span>
            <span>Security teams</span>
            <span>Society admins</span>
          </div>
        </div>
        <p className="story-footer">A warm welcome. A watchful gate.</p>
      </section>
      <section className="auth-form-panel">
        <div className="auth-form">
          <div className="mobile-brand">
            <Brand />
          </div>
          <p className="eyebrow">Welcome to DwaarPal</p>
          <h2>{register ? 'Make yourself at home.' : 'Good to see you again.'}</h2>
          <p className="muted">
            {register
              ? 'Create a resident account, then apply to join your society.'
              : 'Sign in to manage your society’s everyday movement.'}
          </p>
          {registered ? (
            <div className="message success" role="status">
              <h3>Your account is ready.</h3>
              <p>Sign in with your phone and password to apply for membership.</p>
              <Link className="button" to="/login">
                Go to sign in
              </Link>
            </div>
          ) : (
            <form onSubmit={submit}>
              <fieldset disabled={pending}>
                {register && (
                  <label>
                    Full name
                    <input
                      name="name"
                      autoComplete="name"
                      required
                      maxLength={120}
                      pattern=".*\S.*"
                    />
                  </label>
                )}
                <label>
                  Phone number
                  <input
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    required
                    maxLength={30}
                    pattern=".*\S.*"
                    placeholder="Your registered phone number"
                  />
                </label>
                {register && (
                  <label>
                    Email <span className="muted">(optional)</span>
                    <input name="email" type="email" autoComplete="email" maxLength={254} />
                  </label>
                )}
                <label>
                  Password
                  <input
                    name="password"
                    type="password"
                    autoComplete={register ? 'new-password' : 'current-password'}
                    required
                    minLength={register ? 8 : undefined}
                    maxLength={register ? 72 : undefined}
                  />
                </label>
                {!register && reason && (
                  <p className="message" role="status">
                    {reason}
                  </p>
                )}
                <ErrorMessage error={error} />
                <button className="button full" disabled={pending}>
                  {pending ? 'Please wait…' : register ? 'Create resident account' : 'Sign in'}
                </button>
              </fieldset>
            </form>
          )}
          <p className="auth-switch">
            {register ? 'Already have an account?' : 'New to your society?'}{' '}
            <Link to={register ? '/login' : '/register'}>
              {register ? 'Sign in' : 'Create an account'}
            </Link>
          </p>
          <p className="fine-print">
            Your account determines your role. Guards and administrators use accounts provided by
            their society.
          </p>
        </div>
      </section>
    </main>
  );
}
