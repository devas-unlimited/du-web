import { useState, type FormEvent } from 'react';
import { getSupabase, type Profile, type SiteUser } from '@/lib/supabase';

type Props = {
  userId: string;
  profile: Profile | SiteUser | null;
  onSaved: (profile: Profile) => void;
  onCancel?: () => void;
  givenName?: string;
  familyName?: string;
};

export default function ProfileForm({ userId, profile, onSaved, onCancel, givenName, familyName }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const value = (key: string) => String(form.get(key) ?? '').trim();
    const fields = {
      first_name: value('first_name'),
      last_name: value('last_name'),
      phone: value('phone').replace(/[\s().-]/g, ''),
      place: value('place'),
    };
    if (!fields.first_name || !fields.last_name || !fields.place)
      return setError('Complete all four fields.');
    if (!/^\+?\d{7,15}$/.test(fields.phone))
      return setError('Enter a phone number with 7 to 15 digits, including your country code.');
    setBusy(true);
    setError('');
    const profiles = getSupabase().from('user_profiles');
    const request = profile?.completed_at
      ? profiles.update(fields).eq('user_id', userId)
      : profiles.insert({ user_id: userId, ...fields });
    const { data, error } = await request.select().single();
    setBusy(false);
    if (error) return setError('Could not save this profile. Refresh and try again.');
    onSaved(data);
  }
  return (
    <form
      onSubmit={submit}
      className="mt-6 grid gap-4 text-left text-sm font-medium sm:grid-cols-2 [&_input]:mt-2 [&_input]:w-full [&_input]:rounded-xl [&_input]:border [&_input]:bg-ivory [&_input]:p-3 [&_input]:font-normal [&_input]:outline-green"
    >
      <label>
        First name
        <input
          name="first_name"
          autoComplete="given-name"
          defaultValue={profile?.first_name ?? givenName}
          maxLength={80}
          required
        />
      </label>
      <label>
        Last name
        <input
          name="last_name"
          autoComplete="family-name"
          defaultValue={profile?.last_name ?? familyName}
          maxLength={80}
          required
        />
      </label>
      <label>
        Phone number
        <input
          type="tel"
          name="phone"
          autoComplete="tel"
          defaultValue={profile?.phone ?? ''}
          placeholder="+91 98765 43210"
          maxLength={30}
          required
        />
      </label>
      <label>
        Place
        <input
          name="place"
          autoComplete="address-level2"
          placeholder="City or town"
          defaultValue={profile?.place ?? ''}
          maxLength={120}
          required
        />
      </label>
      {error && (
        <p role="alert" className="text-maroon sm:col-span-2">
          {error}
        </p>
      )}
      <div className="mt-2 flex items-center justify-end gap-5 sm:col-span-2">
        {onCancel && (
          <button type="button" disabled={busy} onClick={onCancel}>
            Cancel
          </button>
        )}
        <button disabled={busy} className="rounded-full bg-maroon px-6 py-3 text-white disabled:opacity-60">
          {busy ? 'Saving…' : 'Save profile'}
        </button>
      </div>
    </form>
  );
}
