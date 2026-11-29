import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import Icon from '../../components/ui/Icon.jsx';
import Logo from '../../components/ui/Logo.jsx';
import Button from '../../components/ui/Button.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';

export default function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (isAuthenticated) return <Navigate to="/" replace />;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate(location.state?.from || '/', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login">
      <a className="login__back" href={import.meta.env.VITE_STORE_URL || '/'}>
        Back to store <Icon name="arrow-right" size={18} />
      </a>

      <form className="login__card" onSubmit={handleSubmit} noValidate>
        <Logo size="lg" />
        <p className="login__eyebrow">ADMIN DASHBOARD</p>
        <h1>Welcome back</h1>
        <p className="login__intro">Sign in to manage your Glad Skincare store.</p>

        <label className="field__label" htmlFor="email">Email address</label>
        <div className="input-icon">
          <Icon name="mail" size={18} />
          <input
            id="email"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@gladskincare.co.za"
          />
        </div>

        <div className="login__password-label">
          <label className="field__label" htmlFor="password">Password</label>
          <button type="button" onClick={() => setShowPassword((s) => !s)}>
            {showPassword ? 'Hide' : 'Show'}
          </button>
        </div>
        <div className={`input-icon ${error ? 'input-icon--error' : ''}`}>
          <Icon name="lock" size={18} />
          <input
            id="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        {error && (
          <p className="login__error">
            <Icon name="alert" size={18} /> {error}
          </p>
        )}

        <Button type="submit" block loading={loading} className="login__submit">
          Sign in
        </Button>

        <button
          type="button"
          className="login__forgot"
          onClick={() => toast('Password reset isn’t available yet.', 'error')}
        >
          Forgot your password?
        </button>
      </form>

      <p className="login__tagline">NATURAL CARE FOR A BRIGHTER TOMORROW.</p>
    </div>
  );
}
