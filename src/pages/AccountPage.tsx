import { useContext, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Flower2, LogOut, Pencil } from 'lucide-react';
import type { User } from '@supabase/supabase-js';
import ProfileForm from '@/components/ProfileForm';
import PaymentHistory from '@/components/PaymentHistory';
import { AccountContext } from '@/hooks/useAccount';
import { configured, getSupabase, type Profile } from '@/lib/supabase';

export default function AccountPage() {
  const user = useContext(AccountContext);
  useEffect(() => {
    document.title = `${user ? 'My account' : 'Sign in'} | Devas Unlimited`;
  }, [user]);
  return (
    <main className="grid min-h-[88vh] place-items-center bg-[radial-gradient(ellipse_at_top,#d5e8df,transparent_70%)] px-4 pb-16 pt-32">
      <div className="screen-enter w-full max-w-xl rounded-[2rem] bg-white p-6 text-center shadow-cardHover sm:p-10">
        <Flower2 className="mx-auto mb-5 text-green" size={42} strokeWidth={1.3} />
        {user === undefined ? (
          <p role="status">Checking your account…</p>
        ) : user ? (
          <Member key={user.id} user={user} />
        ) : (
          <SignIn />
        )}
      </div>
    </main>
  );
}

function SignIn() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(
    /[?#&]error=/.test(window.location.href) ? 'Google sign-in was not completed. Please try again.' : '',
  );
  async function start() {
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/auth/v1/settings`, {
        headers: { apikey: import.meta.env.VITE_SUPABASE_ANON_KEY },
      });
      if (!response.ok) throw new Error();
      if (!(await response.json()).external?.google) {
        setError('Google sign-in is not enabled yet. Please try again later.');
        setBusy(false);
        return;
      }
      const result = await getSupabase().auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/account`,
          queryParams: { prompt: 'select_account' },
        },
      });
      if (result.error) throw result.error;
    } catch {
      setBusy(false);
      setError('Could not start Google sign-in. Please try again.');
    }
  }
  return (
    <>
      <h1 className="font-serif text-5xl text-green-dark">Sign in</h1>
      <p className="mt-4 text-sm leading-6 text-ink/70">
        Use your Google account to join Devas Unlimited or return to your profile.
      </p>
      <button
        disabled={!configured || busy}
        onClick={start}
        className="mt-8 inline-flex items-center gap-3 rounded-full border px-7 py-3 text-sm font-medium shadow-sm hover:bg-cream disabled:opacity-60"
      >
        <span aria-hidden className="text-xl font-bold text-green">
          G
        </span>
        {busy ? 'Connecting…' : 'Continue with Google'}
      </button>
      {!configured && <p className="mt-4 text-sm">Sign-in is unavailable in this preview.</p>}
      {error && (
        <p role="alert" className="mt-4 text-sm text-maroon">
          {error}
        </p>
      )}
    </>
  );
}

function Member({ user }: { user: User }) {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<Profile | null | undefined>();
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!profile || profile.is_suspended) return;
    const path = sessionStorage.getItem('checkout-return');
    sessionStorage.removeItem('checkout-return');
    if (path && /^\/(shop|what-we-offer)\/[a-z0-9-]+$/.test(path)) navigate(path, { replace: true });
  }, [profile, navigate]);
  useEffect(() => {
    let current = true;
    setError('');
    getSupabase()
      .from('user_profiles')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!current) return;
        if (error) setError('We could not load your profile.');
        else setProfile(data);
      });
    return () => {
      current = false;
    };
  }, [user.id, retry]);

  async function logout() {
    sessionStorage.removeItem('checkout-return');
    const { error } = await getSupabase().auth.signOut({ scope: 'local' });
    if (error) setError('Could not sign out. Try again.');
  }
  return (
    <>
      <h1 className="font-serif text-4xl text-green-dark">
        {profile === null ? 'Complete your profile' : 'My account'}
      </h1>
      <p className="mt-3 break-all text-sm text-ink/60">{user.email}</p>
      {error && (
        <p className="mt-4 text-sm text-maroon" role="alert">
          {error}{' '}
          <button className="underline" onClick={() => setRetry(retry + 1)}>
            Retry
          </button>
        </p>
      )}
      {profile === undefined ? (
        !error && (
          <p role="status" className="mt-6">
            Loading profile…
          </p>
        )
      ) : profile?.is_suspended ? (
        <p className="mt-6">Your profile is suspended. Please contact Devas Unlimited for help.</p>
      ) : !profile || editing ? (
        <>
          {!profile && <p className="mt-5 text-sm text-green">We’ll only ask for these details once.</p>}
          <ProfileForm
            userId={user.id}
            profile={profile}
            givenName={user.user_metadata.given_name}
            familyName={user.user_metadata.family_name}
            onCancel={profile ? () => setEditing(false) : undefined}
            onSaved={(data) => {
              setProfile(data);
              setEditing(false);
              setError('');
            }}
          />
        </>
      ) : (
        <div className="mt-6 rounded-2xl bg-cream p-6 text-sm leading-7 [overflow-wrap:anywhere]">
          <p className="font-serif text-3xl font-semibold">
            {profile.first_name} {profile.last_name}
          </p>
          <p className="mt-2">{profile.phone}</p>
          <p>{profile.place}</p>
          <button
            onClick={() => setEditing(true)}
            className="mt-4 inline-flex items-center gap-2 text-maroon"
          >
            <Pencil size={15} />
            Edit profile
          </button>
        </div>
      )}
      {profile && !editing && <PaymentHistory userId={user.id} />}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 text-sm">
        <Link className="text-green" to="/">
          Back home
        </Link>
        <button onClick={logout} className="inline-flex items-center gap-2 text-maroon">
          <LogOut size={16} />
          Sign out
        </button>
      </div>
    </>
  );
}
