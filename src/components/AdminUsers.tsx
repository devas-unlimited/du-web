import { useEffect, useState } from 'react';
import { ChevronDown, RefreshCw, Search, UserRound } from 'lucide-react';
import { getSupabase, type SiteUser } from '@/lib/supabase';
import ProfileForm from '@/components/ProfileForm';

function date(value: string | null) {
  return value ? new Date(value).toLocaleDateString('en-IN', { dateStyle: 'medium' }) : 'Never';
}

export default function AdminUsers() {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [offset, setOffset] = useState(0);
  const [users, setUsers] = useState<SiteUser[]>([]);
  const [selected, setSelected] = useState('');
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const total = users[0]?.total ?? 0;

  useEffect(() => {
    let current = true;
    setLoading(true);
    setSelected('');
    setError('');
    const timer = window.setTimeout(async () => {
      const { data, error } = await getSupabase().rpc('list_site_users', {
        search_text: search.trim(),
        status_filter: filter,
        page_offset: offset,
      });
      if (!current) return;
      if (error) setError('Unable to load users. Check your access and refresh.');
      else if (!data.length && offset) setOffset(Math.max(0, offset - 20));
      setUsers(data ?? []);
      setLoading(false);
    }, 250);
    return () => {
      current = false;
      window.clearTimeout(timer);
    };
  }, [search, filter, offset, revision]);

  function refresh(notice = '') {
    setMessage(notice);
    setRevision((n) => n + 1);
  }
  return (
    <div className="overflow-hidden rounded-2xl border bg-white text-sm shadow-sm">
      <div className="flex flex-wrap items-center gap-3 border-b p-4">
        <label className="flex min-w-0 flex-[1_1_16rem] items-center gap-3 rounded-xl border px-4 py-3">
          <Search size={17} />
          <input
            type="search"
            aria-label="Search users"
            placeholder="Name, email, phone or place"
            className="min-w-0 flex-1"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setOffset(0);
              setMessage('');
            }}
          />
        </label>
        <select
          aria-label="Profile status"
          value={filter}
          className="rounded-xl border bg-cream px-4 py-3"
          onChange={(e) => {
            setFilter(e.target.value);
            setOffset(0);
            setMessage('');
          }}
        >
          <option value="all">All users</option>
          <option value="active">Active profiles</option>
          <option value="pending">Incomplete profiles</option>
          <option value="suspended">Suspended profiles</option>
        </select>
        <button aria-label="Refresh users" className="rounded-lg border p-3" onClick={() => refresh()}>
          <RefreshCw size={17} />
        </button>
      </div>
      {message && (
        <p role="status" className="bg-green-50 p-4 text-green">
          {message}
        </p>
      )}
      {loading ? (
        <p className="p-6" role="status">
          Loading users…
        </p>
      ) : error ? (
        <p className="p-6 text-maroon" role="alert">
          {error}
        </p>
      ) : !users.length ? (
        <p className="p-8 text-center">No matching users.</p>
      ) : (
        <>
          {users.map((user) => {
            const open = user.user_id === selected;
            const name = user.completed_at ? `${user.first_name} ${user.last_name}` : 'Profile incomplete';
            return (
              <div key={user.user_id} className="border-b">
                <button
                  aria-expanded={open}
                  onClick={() => setSelected(open ? '' : user.user_id)}
                  className="flex w-full items-center gap-3 p-4 text-left hover:bg-cream sm:p-5"
                >
                  <UserRound size={20} className="hidden text-green sm:block" />
                  <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                    <span className="font-medium">{name}</span>
                    {user.staff_role && (
                      <span className="ml-2 text-xs capitalize text-green">{user.staff_role}</span>
                    )}
                    <span className="mt-1 block text-xs text-ink/60">{user.email || 'No email'}</span>
                  </span>
                  <span className="hidden max-w-[25%] break-words text-ink/70 md:block">{user.place}</span>
                  <span
                    className={`rounded-full px-3 py-1 text-xs ${user.is_suspended ? 'bg-maroon-50 text-maroon' : user.completed_at ? 'bg-green-50 text-green' : 'bg-gold-50 text-amber-900'}`}
                  >
                    {user.is_suspended ? 'Suspended' : user.completed_at ? 'Active' : 'Incomplete'}
                  </span>
                  <ChevronDown size={16} className={open ? 'rotate-180' : ''} />
                </button>
                {open && <UserDetails user={user} refresh={refresh} />}
              </div>
            );
          })}
          <div className="flex flex-wrap items-center gap-4 p-5 text-xs">
            <span className="mr-auto">
              {offset + 1}–{offset + users.length} of {total}
            </span>
            <button
              disabled={!offset}
              className="text-maroon disabled:opacity-40"
              onClick={() => setOffset(offset - 20)}
            >
              Previous
            </button>
            <button
              disabled={offset + users.length >= total}
              className="text-maroon disabled:opacity-40"
              onClick={() => setOffset(offset + 20)}
            >
              Next
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function UserDetails({ user, refresh }: { user: SiteUser; refresh: (notice: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const action = user.is_suspended ? 'Reactivate' : 'Suspend';
  async function toggle() {
    if (
      !window.confirm(
        `${action} the profile for ${user.email}? This changes profile access only, not Google sign-in.`,
      )
    )
      return;
    setBusy(true);
    const { error } = await getSupabase().rpc('set_profile_suspended', {
      target_id: user.user_id,
      suspended: !user.is_suspended,
    });
    setBusy(false);
    if (error) setError('Unable to update profile status. Please refresh and try again.');
    else refresh(user.is_suspended ? 'Profile reactivated.' : 'Profile suspended.');
  }
  return (
    <section className="screen-enter bg-cream/60 px-5 pb-6 pt-4 sm:px-12">
      <dl className="grid grid-cols-2 gap-4 text-sm [overflow-wrap:anywhere] lg:grid-cols-4 [&_dt]:mb-1 [&_dt]:text-xs [&_dt]:text-ink/60">
        <div>
          <dt>Phone number</dt>
          <dd>{user.phone || 'Not provided'}</dd>
        </div>
        <div>
          <dt>Place</dt>
          <dd>{user.place || 'Not provided'}</dd>
        </div>
        <div>
          <dt>Joined</dt>
          <dd>{date(user.joined_at)}</dd>
        </div>
        <div>
          <dt>Last sign-in</dt>
          <dd>{date(user.last_sign_in_at)}</dd>
        </div>
      </dl>
      {editing ? (
        <ProfileForm
          userId={user.user_id}
          profile={user}
          onSaved={() => refresh('Profile saved.')}
          onCancel={() => setEditing(false)}
        />
      ) : (
        <div className="mt-6 flex flex-wrap gap-4">
          <button
            disabled={busy}
            className="rounded-full border border-green px-5 py-2 text-green"
            onClick={() => setEditing(true)}
          >
            {user.completed_at ? 'Edit profile' : 'Complete profile'}
          </button>
          {user.completed_at && !user.staff_role && (
            <button disabled={busy} className="text-maroon" onClick={toggle}>
              {action} profile
            </button>
          )}
        </div>
      )}
      {error && (
        <p role="alert" className="mt-3 text-maroon">
          {error}
        </p>
      )}
    </section>
  );
}
