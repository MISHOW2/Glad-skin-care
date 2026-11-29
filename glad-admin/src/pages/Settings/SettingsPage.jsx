import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Field from '../../components/ui/Field.jsx';
import Button from '../../components/ui/Button.jsx';
import Skeleton from '../../components/ui/Skeleton.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import {
  changeAdminPassword,
  getAdminSettings,
  saveOrderNotificationEmail,
} from '../../api/settings.js';

const EMPTY_PASSWORD_FORM = {
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
};

export default function SettingsPage() {
  const { data, loading, error, reload } = useAsync(getAdminSettings, []);
  const { logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [passwordForm, setPasswordForm] = useState(EMPTY_PASSWORD_FORM);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [savingEmail, setSavingEmail] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  useEffect(() => {
    if (data) setEmail(data.orderNotificationEmail || '');
  }, [data]);

  if (error) return <p className="page-error">Couldn’t load settings: {error.message}</p>;

  if (loading && !data) {
    return (
      <>
        <PageHeader title="Settings" />
        <div className="stack">
          <Skeleton height={250} radius={16} />
          <Skeleton height={180} radius={16} />
        </div>
      </>
    );
  }

  const saveEmail = async (event) => {
    event.preventDefault();
    const trimmedEmail = email.trim();
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setEmailError('Enter a valid email address, or leave this blank to use the server fallback.');
      return;
    }

    setEmailError('');
    setSavingEmail(true);
    try {
      await saveOrderNotificationEmail(trimmedEmail);
      await reload();
      toast('Order notification email saved');
    } catch (saveError) {
      toast(saveError.message, 'error');
    } finally {
      setSavingEmail(false);
    }
  };

  const updatePasswordField = (field) => (event) => {
    setPasswordForm((form) => ({ ...form, [field]: event.target.value }));
    setPasswordError('');
  };

  const submitPassword = async (event) => {
    event.preventDefault();
    if (!passwordForm.currentPassword || !passwordForm.newPassword) {
      setPasswordError('Enter your current password and a new password.');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError('The new passwords do not match.');
      return;
    }

    setPasswordError('');
    setChangingPassword(true);
    try {
      await changeAdminPassword(passwordForm.currentPassword, passwordForm.newPassword);
      toast('Password changed. Sign in again with your new password.');
      try {
        await logout();
      } catch (logoutError) {
        toast(`Password changed, but the server session could not be revoked: ${logoutError.message}`, 'error');
      }
      navigate('/login', { replace: true });
    } catch (saveError) {
      setPasswordError(saveError.message);
    } finally {
      setChangingPassword(false);
    }
  };

  return (
    <>
      <PageHeader title="Settings" subtitle="Manage your password and order notifications." />

      <div className="settings-grid">
        <form className="card settings-card" onSubmit={submitPassword} noValidate>
          <div className="card__head">
            <h2>Change password</h2>
          </div>
          <p className="muted">Changing your password will end your other admin sessions.</p>
          <div className="settings-fields">
            <Field
              label="Current password"
              type="password"
              autoComplete="current-password"
              required
              value={passwordForm.currentPassword}
              onChange={updatePasswordField('currentPassword')}
            />
            <Field
              label="New password"
              type="password"
              autoComplete="new-password"
              required
              value={passwordForm.newPassword}
              onChange={updatePasswordField('newPassword')}
            />
            <Field
              label="Confirm new password"
              type="password"
              autoComplete="new-password"
              required
              value={passwordForm.confirmPassword}
              onChange={updatePasswordField('confirmPassword')}
            />
          </div>
          {passwordError && <p className="field__error">{passwordError}</p>}
          <div className="form-actions">
            <Button type="submit" loading={changingPassword}>Change password</Button>
          </div>
        </form>

        <form className="card settings-card" onSubmit={saveEmail} noValidate>
          <div className="card__head">
            <h2>Order notification email</h2>
          </div>
          <p className="muted">
            Order notifications go to this address. Leave blank to use the OWNER_EMAIL configured in server/.env.
          </p>
          <Field
            label="Notification email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setEmailError('');
            }}
            error={emailError}
          />
          <div className="form-actions">
            <Button type="submit" loading={savingEmail}>Save email</Button>
          </div>
        </form>
      </div>
    </>
  );
}
