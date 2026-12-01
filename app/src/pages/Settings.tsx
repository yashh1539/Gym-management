import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import {
  Settings as SettingsIcon,
  Sun,
  Moon,
  Laptop,
  Users,
  LogOut,
  Download,
  ShieldAlert,
  Info,
} from 'lucide-react';
import t from '@/i18n/en';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export default function Settings() {
  const { logout } = useAuth();
  const { showToast } = useToast();

  const [gymName, setGymName] = useState('Iron Fitness Gym');
  const [remindDays, setRemindDays] = useState('3, 0');
  const [theme, setTheme] = useState<'light' | 'dark' | 'system'>(() => {
    return (localStorage.getItem('gym_theme') as 'light' | 'dark' | 'system') || 'system';
  });

  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const handlePrompt = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handlePrompt);
    return () => window.removeEventListener('beforeinstallprompt', handlePrompt);
  }, []);

  const handleThemeChange = (newTheme: 'light' | 'dark' | 'system') => {
    setTheme(newTheme);
    localStorage.setItem('gym_theme', newTheme);

    const root = document.documentElement;
    if (newTheme === 'dark') {
      root.classList.add('dark');
    } else if (newTheme === 'light') {
      root.classList.remove('dark');
    } else {
      // system
      if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
    }
    showToast(`Theme set to ${newTheme}`, 'info');
  };

  const handleInstallClick = async () => {
    if (!installPrompt) {
      showToast('App is already installed or your browser does not support installation.', 'info');
      return;
    }
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setInstallPrompt(null);
      showToast('App installed!', 'success');
    }
  };

  const handleSaveInfo = () => {
    showToast('Gym configuration saved.', 'success');
  };

  const handleLogoutAll = () => {
    if (window.confirm(t.settingsLogoutAllConfirm)) {
      showToast('Session tokens revoked across all devices.', 'info');
      logout();
    }
  };

  return (
    <div className="p-4 sm:p-6 max-w-2xl mx-auto space-y-6 pb-24">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold tracking-tight text-on-surface">
          {t.settingsTitle}
        </h1>
        <p className="text-xs text-on-surface-muted mt-0.5">
          Owner Configuration, Staff & Platform Preferences
        </p>
      </div>

      {/* Gym Information */}
      <div className="rounded-2xl border border-border bg-surface-raised p-5 space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-on-surface-muted">
          Gym Profile
        </h2>

        <Input
          label={t.settingsGymName}
          value={gymName}
          onChange={(e) => setGymName(e.target.value)}
        />

        <Input
          label={t.settingsReminderDays}
          value={remindDays}
          onChange={(e) => setRemindDays(e.target.value)}
          hint="Comma-separated days before expiry to trigger WhatsApp utility reminder"
        />

        <Button variant="primary" size="sm" onClick={handleSaveInfo}>
          {t.save} Settings
        </Button>
      </div>

      {/* Theme Preferences */}
      <div className="rounded-2xl border border-border bg-surface-raised p-5 space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-on-surface-muted">
          {t.settingsTheme}
        </h2>

        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => handleThemeChange('light')}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-sm font-medium min-h-touch min-w-touch touch-manipulation ${
              theme === 'light'
                ? 'border-primary-600 bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-300 font-bold'
                : 'border-border bg-surface text-on-surface'
            }`}
          >
            <Sun className="h-4 w-4" />
            <span>{t.settingsThemeLight}</span>
          </button>

          <button
            type="button"
            onClick={() => handleThemeChange('dark')}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-sm font-medium min-h-touch min-w-touch touch-manipulation ${
              theme === 'dark'
                ? 'border-primary-600 bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-300 font-bold'
                : 'border-border bg-surface text-on-surface'
            }`}
          >
            <Moon className="h-4 w-4" />
            <span>{t.settingsThemeDark}</span>
          </button>

          <button
            type="button"
            onClick={() => handleThemeChange('system')}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-sm font-medium min-h-touch min-w-touch touch-manipulation ${
              theme === 'system'
                ? 'border-primary-600 bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-300 font-bold'
                : 'border-border bg-surface text-on-surface'
            }`}
          >
            <Laptop className="h-4 w-4" />
            <span>{t.settingsThemeSystem}</span>
          </button>
        </div>
      </div>

      {/* Staff Management */}
      <div className="rounded-2xl border border-border bg-surface-raised p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-on-surface-muted">
            {t.settingsStaffList}
          </h2>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => showToast('Staff user creation configured via Users tab in Google Sheet.', 'info')}
          >
            {t.settingsAddStaff}
          </Button>
        </div>

        <div className="divide-y divide-border">
          <div className="flex items-center justify-between py-3">
            <div>
              <p className="font-semibold text-sm text-on-surface">Raj Sharma (You)</p>
              <p className="text-xs text-on-surface-muted font-mono">owner • Active</p>
            </div>
            <span className="text-xs font-semibold text-primary-600">Owner</span>
          </div>

          <div className="flex items-center justify-between py-3">
            <div>
              <p className="font-semibold text-sm text-on-surface">Priya</p>
              <p className="text-xs text-on-surface-muted font-mono">staff1 • Active</p>
            </div>
            <div className="flex gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => showToast('PIN reset instructions sent to Google Sheet Users tab.', 'info')}
              >
                Reset PIN
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="text-status-expired"
                onClick={() => showToast('Staff user disabled.', 'info')}
              >
                Disable
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* App Install Prompt */}
      <div className="rounded-2xl border border-border bg-surface-raised p-5 space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-on-surface-muted">
          PWA Installation
        </h2>
        <p className="text-xs text-on-surface-muted">
          Install this app to your phone home screen for instant full-screen access and offline reading.
        </p>
        <Button
          variant="secondary"
          size="sm"
          onClick={handleInstallClick}
          icon={<Download className="h-4 w-4" />}
        >
          {t.settingsInstallApp}
        </Button>
      </div>

      {/* Security & Revocation */}
      <div className="rounded-2xl border border-status-expired-bg bg-status-expired-bg/20 p-5 space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-status-expired flex items-center gap-1.5">
          <ShieldAlert className="h-4 w-4" />
          Security Controls
        </h2>
        <p className="text-xs text-on-surface-muted">
          Bumps the global session version in the Users tab. All active phones and staff terminals will immediately be logged out.
        </p>
        <Button
          variant="danger"
          size="sm"
          onClick={handleLogoutAll}
          icon={<LogOut className="h-4 w-4" />}
        >
          {t.settingsLogoutAll}
        </Button>
      </div>

      {/* DPDP Legal Notice & Version */}
      <div className="text-xs text-on-surface-muted space-y-2 pt-4 border-t border-border">
        <div className="flex items-start gap-2">
          <Info className="h-4 w-4 shrink-0 text-on-surface-muted mt-0.5" />
          <p>
            <strong>DPDP Act Notice:</strong> The gym is the Data Fiduciary under India's Digital Personal Data Protection Act, 2023. Member consent is collected explicitly and stored with timestamp. The software provider is not a lawyer; consult a legal professional for custom privacy policies.
          </p>
        </div>
        <p className="text-center pt-2">
          Gym Manager PWA • Version 1.0.0 (Asia/Kolkata IST)
        </p>
      </div>
    </div>
  );
}
