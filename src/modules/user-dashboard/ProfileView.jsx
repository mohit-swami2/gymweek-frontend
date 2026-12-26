import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Dumbbell, Trophy, Flame, Check } from 'lucide-react';
import { fitnessApi } from '../../common/api/fitnessApi.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { ProfileSkeleton } from './ProfileSkeleton.jsx';
import { TelegramSettings } from '../telegram/TelegramSettings.jsx';
import { ProfileStreakAwards } from './ProfileStreakAwards.jsx';
import { PageHero } from '../../common/components/PageHero.jsx';
import './profile.css';

const GOALS = [
  { id: 'strength', label: 'Strength' },
  { id: 'muscle', label: 'Muscle' },
  { id: 'endurance', label: 'Endurance' },
  { id: 'weightLoss', label: 'Weight loss' },
  { id: 'general', label: 'General fitness' },
];

export function ProfileView() {
  const { user, updateUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [stats, setStats] = useState(null);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([fitnessApi.getProfile(), fitnessApi.getStats()])
      .then(([profRes, statsRes]) => {
        setProfile(profRes.data[0]);
        setStats(statsRes.data[0]);
        setForm({
          name: profRes.data[0]?.name,
          displayName: profRes.data[0]?.displayName,
          age: profRes.data[0]?.age,
          height: profRes.data[0]?.height,
          weight: profRes.data[0]?.weight,
          fitnessGoal: profRes.data[0]?.fitnessGoal || 'general',
        });
      })
      .catch((err) => toast.error(err.message || 'Could not load your profile'))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fitnessApi.updateProfile(form);
      setProfile(res.data[0]);
      updateUser(res.data[0]);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <ProfileSkeleton />;

  const displayName = form.displayName || form.name || user?.name || 'Profile';
  const goal = GOALS.find((g) => g.id === form.fitnessGoal);

  return (
    <div className="profile-page">
      <PageHero
        eyebrow="Your GymWeek profile"
        title={displayName}
        description={`${user?.email || ''}${goal ? ` · Goal: ${goal.label}` : ''}`}
        className="training-hero profile-page__hero"
      />

      {stats && (
        <div className="profile-stats">
          {[
            { label: 'Workouts', value: stats.totalWorkouts, icon: Flame },
            { label: 'Volume', value: `${(stats.totalVolume / 1000).toFixed(0)}K kg`, icon: Dumbbell },
            { label: 'Personal records', value: stats.prCount, icon: Trophy },
          ].map(({ label, value, icon: Icon }) => (
            <div key={label} className="profile-stat">
              <span className="training-icon"><Icon size={20} /></span>
              <div>
                <div className="profile-stat__label">{label}</div>
                <div className="profile-stat__value">{value}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="profile-layout">
        <div className="card profile-details">
          <div className="profile-hero">
            <div className="profile-hero__avatar" aria-hidden="true">
              {user?.name?.charAt(0)?.toUpperCase()}
            </div>
            <div>
              <h2 className="profile-hero__name">Personal information</h2>
              <p className="profile-hero__email">{user?.email}</p>
            </div>
          </div>

          <div className="profile-form__grid">
            {[
              { key: 'name', label: 'Name', type: 'text' },
              { key: 'displayName', label: 'Display Name', type: 'text' },
              { key: 'age', label: 'Age', type: 'number' },
              { key: 'height', label: 'Height (cm)', type: 'number' },
              { key: 'weight', label: 'Weight (kg)', type: 'number' },
            ].map(({ key, label, type }) => (
              <div key={key} className="profile-form__field">
                <label htmlFor={`profile-${key}`}>{label}</label>
                <input id={`profile-${key}`} type={type} value={form[key] || ''} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
              </div>
            ))}
          </div>

          <div className="profile-form__field">
            <span className="profile-form__label" id="profile-goal-label">Fitness Goal</span>
            <div className="profile-form__goal-grid" role="group" aria-labelledby="profile-goal-label">
              {GOALS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  aria-pressed={form.fitnessGoal === g.id}
                  className={`profile-form__goal-option${form.fitnessGoal === g.id ? ' profile-form__goal-option--active' : ''}`}
                  onClick={() => setForm({ ...form, fitnessGoal: g.id })}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>

          <div className="profile-form__actions">
            <button type="button" className="btn-primary" onClick={handleSave} disabled={saving}>
              <Check size={16} /> {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </div>
        <TelegramSettings />
      </div>
      <ProfileStreakAwards />
    </div>
  );
}
