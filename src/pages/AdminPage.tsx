import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { Edit3, Eye, EyeOff, LogOut, Plus, Save, Trash2, X } from 'lucide-react';
import {
  createOffer,
  deleteOffer,
  fetchAdminAccess,
  fetchCatalog,
  parseDetailSections,
  type OfferDetailSection,
  updateOffer,
  type Catalog,
  type Offer,
  type OfferInsert,
} from '@/lib/catalog';
import { signInWithPassword, signOut, signUpWithPassword } from '@/lib/auth';
import { getSupabase } from '@/lib/supabase';

const serviceModes = [
  'Online via Zoom',
  'Online only',
  'Offline at the Devas Unlimited office',
  'Online or offline at the Devas Unlimited office',
];

const emptyForm = {
  id: '',
  category_id: '',
  service_group_id: '',
  slug: '',
  title: '',
  summary: '',
  description: '',
  delivery_mode: serviceModes[0],
  location: '',
  duration_text: '',
  domestic_price: '',
  international_price: '',
  image_url: '',
  registration_url: '',
  details: [] as OfferDetailSection[],
  sort_order: '0',
  is_published: false,
};

type OfferFormState = typeof emptyForm;

type AuthMode = 'sign-in' | 'sign-up';

export default function AdminPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [accessChecked, setAccessChecked] = useState(false);
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [selectedOffer, setSelectedOffer] = useState<Offer | null>(null);
  const [form, setForm] = useState<OfferFormState>(emptyForm);
  const [authMode, setAuthMode] = useState<AuthMode>('sign-in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    const supabase = getSupabase();
    supabase.auth.getSession().then(({ data }) => {
      if (mounted) {
        setSession(data.session);
        setAuthLoading(false);
      }
    });
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (mounted) setSession(nextSession);
    });
    return () => {
      mounted = false;
      data.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!session?.user.id) {
      setAccessChecked(!authLoading);
      setIsAdmin(false);
      return;
    }
    let mounted = true;
    setAccessChecked(false);
    fetchAdminAccess(session.user.id)
      .then((access) => {
        if (mounted) setIsAdmin(Boolean(access?.is_active));
      })
      .catch(() => {
        if (mounted) setIsAdmin(false);
      })
      .finally(() => {
        if (mounted) setAccessChecked(true);
      });
    return () => {
      mounted = false;
    };
  }, [session?.user.id, authLoading]);

  useEffect(() => {
    if (!isAdmin) return;
    refreshCatalog();
  }, [isAdmin]);

  async function refreshCatalog() {
    try {
      setError('');
      setCatalog(await fetchCatalog(true));
    } catch {
      setError('We could not load the dashboard content. Please refresh and try again.');
    }
  }

  async function handleAuthSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      if (authMode === 'sign-in') {
        await signInWithPassword(email, password);
        setMessage('Signed in. Checking your admin access…');
      } else {
        const nextSession = await signUpWithPassword(email, password);
        setMessage(
          nextSession
            ? 'Account created. Checking your admin access…'
            : 'Account created. Check your email if confirmation is required. An administrator must grant catalog access before you can edit content.',
        );
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'We could not complete that request.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOut() {
    setBusy(true);
    try {
      await signOut();
      setCatalog(null);
      setMessage('');
    } catch {
      setError('We could not sign out right now.');
    } finally {
      setBusy(false);
    }
  }

  function openNew() {
    const serviceCategory = catalog?.categories.find((category) => category.category_type === 'service');
    const firstGroup = catalog?.groups.find((group) => group.category_id === serviceCategory?.id);
    setSelectedOffer(null);
    setForm({
      ...emptyForm,
      category_id: serviceCategory?.id ?? '',
      service_group_id: firstGroup?.id ?? '',
    });
    setError('');
    setMessage('');
  }

  function openEdit(offer: Offer) {
    window.scrollTo(0, 0);
    setSelectedOffer(offer);
    setForm({
      id: offer.id,
      category_id: offer.category_id,
      service_group_id: offer.service_group_id ?? '',
      slug: offer.slug,
      title: offer.title,
      summary: offer.summary,
      description: offer.description,
      delivery_mode: offer.delivery_mode,
      location: offer.location,
      duration_text: offer.duration_text,
      domestic_price: offer.domestic_price,
      international_price: offer.international_price,
      image_url: offer.image_url,
      registration_url: offer.registration_url,
      details: parseDetailSections(offer.details),
      sort_order: String(offer.sort_order),
      is_published: offer.is_published,
    });
    setError('');
    setMessage('');
  }

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const service = catalog?.categories.find((c) => c.id === form.category_id)?.category_type === 'service';
      if (service && !form.service_group_id) throw new Error('Choose a service group.');
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(form.slug.trim()))
        throw new Error('Use lowercase letters, numbers and hyphens for the slug.');
      if (form.registration_url && !/^https:\/\/[^\s]+$/.test(form.registration_url.trim()))
        throw new Error('Registration links must begin with https://');
      if (!Number.isInteger(Number(form.sort_order))) throw new Error('Sort order must be a whole number.');
      const details = form.details.map((s) => ({
        ...s,
        bullets: s.bullets.map((b) => b.trim()).filter(Boolean),
      }));
      const payload: OfferInsert = {
        category_id: form.category_id,
        service_group_id: form.service_group_id || null,
        slug: form.slug.trim(),
        title: form.title.trim(),
        summary: form.summary.trim(),
        description: form.description.trim(),
        delivery_mode: form.delivery_mode.trim(),
        audience: service ? 'Individual person' : 'Community gathering',
        registration_url: form.registration_url.trim(),
        location: form.location.trim(),
        duration_text: form.duration_text.trim(),
        domestic_price: form.domestic_price.trim(),
        international_price: form.international_price.trim(),
        image_url: form.image_url.trim(),
        details,
        sort_order: Number(form.sort_order) || 0,
        is_published: form.is_published,
      };
      if (!payload.category_id || !payload.slug || !payload.title)
        throw new Error('Category, slug, and title are required.');
      if (selectedOffer) {
        await updateOffer(selectedOffer.id, payload);
        setMessage('Offer saved.');
      } else {
        await createOffer(payload);
        setMessage('Offer created.');
      }
      await refreshCatalog();
      setSelectedOffer(null);
      setForm(emptyForm);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save this offer.');
      window.scrollTo(0, 0);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(offer: Offer) {
    if (!window.confirm(`Remove “${offer.title}”? This cannot be undone.`)) return;
    setBusy(true);
    setError('');
    try {
      await deleteOffer(offer.id);
      if (selectedOffer?.id === offer.id) {
        setSelectedOffer(null);
        setForm(emptyForm);
      }
      await refreshCatalog();
      setMessage('Offer removed.');
    } catch {
      setError('Could not remove this offer.');
    } finally {
      setBusy(false);
    }
  }

  if (authLoading || (session && !accessChecked))
    return (
      <PageShell>
        <Loading text="Checking access…" />
      </PageShell>
    );
  if (!session)
    return (
      <PageShell>
        <AuthForm
          authMode={authMode}
          setAuthMode={setAuthMode}
          email={email}
          setEmail={setEmail}
          password={password}
          setPassword={setPassword}
          busy={busy}
          error={error}
          message={message}
          onSubmit={handleAuthSubmit}
        />
      </PageShell>
    );
  if (!isAdmin)
    return (
      <PageShell>
        <AccessDenied email={session.user.email ?? ''} onSignOut={handleSignOut} busy={busy} />
      </PageShell>
    );

  const categories = catalog?.categories ?? [];
  const groups = catalog?.groups ?? [];
  const offers = catalog?.offers ?? [];

  return (
    <PageShell>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="flex flex-col justify-between gap-5 border-b border-black/10 pb-8 sm:flex-row sm:items-end">
          <div>
            <p className="text-[0.7rem] font-semibold uppercase tracking-[0.25em] text-maroon">
              Devas Unlimited
            </p>
            <h1 className="mt-3 font-serif text-5xl font-medium text-ink">Offer Dashboard</h1>
            <p className="mt-3 text-sm text-ink/60">
              Manage services, retreats, and events shown on the public page.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleSignOut}
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-full border border-black/10 px-4 py-2.5 text-sm text-ink/65 hover:border-maroon hover:text-maroon"
            >
              <LogOut className="h-4 w-4" /> Sign out
            </button>
            <button
              type="button"
              onClick={openNew}
              disabled={!catalog || busy}
              className="inline-flex items-center gap-2 rounded-full bg-maroon px-5 py-3 text-sm font-semibold text-white hover:bg-maroon-dark"
            >
              <Plus className="h-4 w-4" /> New offer
            </button>
          </div>
        </div>
        {message && <p className="mt-6 rounded-2xl bg-green-50 px-5 py-3 text-sm text-green">{message}</p>}
        {error && <p className="mt-6 rounded-2xl bg-maroon-50 px-5 py-3 text-sm text-maroon">{error}</p>}

        {catalog && <CatalogSettings catalog={catalog} reload={refreshCatalog} />}
        {form.category_id ? (
          <div className="mt-10 grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
            <div className="order-last lg:order-first">
              <h2 className="font-serif text-3xl font-semibold text-ink">
                {selectedOffer ? 'Edit offer' : 'Create an offer'}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-ink/60">
                Save as a draft or select Published to show this offer in a published category and group.
              </p>
              <OfferList
                offers={offers}
                selectedId={selectedOffer?.id ?? ''}
                onEdit={openEdit}
                onDelete={handleDelete}
              />
            </div>
            <OfferForm
              form={form}
              setForm={setForm}
              categories={categories}
              groups={groups}
              busy={busy}
              onSubmit={handleSave}
              onCancel={() => {
                setSelectedOffer(null);
                setForm(emptyForm);
              }}
            />
          </div>
        ) : (
          <div className="mt-10">
            <OfferList offers={offers} selectedId="" onEdit={openEdit} onDelete={handleDelete} />
          </div>
        )}
      </div>
    </PageShell>
  );
}

function PageShell({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-ivory pt-24">{children}</div>;
}

function Loading({ text }: { text: string }) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center gap-3 text-sm text-ink/60">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-maroon border-t-transparent" />
      {text}
    </div>
  );
}

function AuthForm({
  authMode,
  setAuthMode,
  email,
  setEmail,
  password,
  setPassword,
  busy,
  error,
  message,
  onSubmit,
}: {
  authMode: AuthMode;
  setAuthMode: (mode: AuthMode) => void;
  email: string;
  setEmail: (value: string) => void;
  password: string;
  setPassword: (value: string) => void;
  busy: boolean;
  error: string;
  message: string;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:py-24">
      <div className="rounded-[2rem] bg-white p-7 shadow-cardHover sm:p-10">
        <p className="text-[0.7rem] font-semibold uppercase tracking-[0.25em] text-maroon">
          Private workspace
        </p>
        <h1 className="mt-4 font-serif text-4xl font-medium text-ink">
          {authMode === 'sign-in' ? 'Sign in to manage content' : 'Create an editor account'}
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-ink/60">
          {authMode === 'sign-in'
            ? 'Use your approved administrator account to update the public catalogue.'
            : 'New accounts need to be approved in the project before they can edit the catalogue.'}
        </p>
        <form onSubmit={onSubmit} className="mt-8 space-y-4">
          <label className="block text-sm font-medium text-ink">
            Email
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-2 w-full rounded-xl border border-black/10 bg-ivory px-4 py-3 outline-none transition focus:border-maroon"
            />
          </label>
          <label className="block text-sm font-medium text-ink">
            Password
            <input
              required
              minLength={6}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-2 w-full rounded-xl border border-black/10 bg-ivory px-4 py-3 outline-none transition focus:border-maroon"
            />
          </label>
          {error && <p className="rounded-xl bg-maroon-50 px-4 py-3 text-sm text-maroon">{error}</p>}
          {message && <p className="rounded-xl bg-green-50 px-4 py-3 text-sm text-green">{message}</p>}
          <button
            disabled={busy}
            className="w-full rounded-full bg-maroon py-3.5 text-sm font-semibold text-white disabled:opacity-50"
          >
            {busy ? 'Please wait…' : authMode === 'sign-in' ? 'Sign in' : 'Create account'}
          </button>
        </form>
        <button
          type="button"
          onClick={() => setAuthMode(authMode === 'sign-in' ? 'sign-up' : 'sign-in')}
          className="mt-6 w-full text-center text-sm text-green hover:underline"
        >
          {authMode === 'sign-in' ? 'Need an account? Create one' : 'Already have an account? Sign in'}
        </button>
      </div>
    </div>
  );
}

function AccessDenied({ email, onSignOut, busy }: { email: string; onSignOut: () => void; busy: boolean }) {
  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center sm:py-32">
      <div className="rounded-[2rem] bg-white p-8 shadow-cardHover sm:p-12">
        <EyeOff className="mx-auto h-9 w-9 text-maroon" />
        <h1 className="mt-5 font-serif text-4xl font-medium text-ink">Access pending</h1>
        <p className="mt-4 text-sm leading-relaxed text-ink/60">
          The account <strong className="font-medium text-ink">{email}</strong> is signed in, but it has not
          been approved to manage catalogue content yet.
        </p>
        <button
          type="button"
          onClick={onSignOut}
          disabled={busy}
          className="mt-7 rounded-full border border-black/10 px-6 py-3 text-sm font-medium hover:border-maroon hover:text-maroon"
        >
          Sign out
        </button>
      </div>
    </div>
  );
}

function OfferList({
  offers,
  selectedId,
  onEdit,
  onDelete,
}: {
  offers: Offer[];
  selectedId: string;
  onEdit: (offer: Offer) => void;
  onDelete: (offer: Offer) => void;
}) {
  return (
    <div className="mt-8 space-y-3">
      {offers.map((offer) => (
        <div
          key={offer.id}
          className={`flex items-center justify-between gap-4 rounded-2xl border bg-white p-4 shadow-sm transition ${selectedId === offer.id ? 'border-maroon' : 'border-black/[0.06]'}`}
        >
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-ink">{offer.title}</p>
            <p className="mt-1 flex items-center gap-2 text-xs text-ink/50">
              <span className={`h-2 w-2 rounded-full ${offer.is_published ? 'bg-green' : 'bg-gold-dark'}`} />
              {offer.is_published ? 'Published' : 'Draft'}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => onEdit(offer)}
              aria-label={`Edit ${offer.title}`}
              className="rounded-lg p-2 text-ink/50 hover:bg-cream hover:text-maroon"
            >
              <Edit3 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(offer)}
              aria-label={`Delete ${offer.title}`}
              className="rounded-lg p-2 text-ink/50 hover:bg-maroon-50 hover:text-maroon"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      ))}
      {offers.length === 0 && <p className="rounded-2xl bg-white p-5 text-sm text-ink/60">No offers yet.</p>}
    </div>
  );
}

function CatalogSettings({ catalog, reload }: { catalog: Catalog; reload: () => Promise<void> }) {
  const [id, setId] = useState('');
  const [status, setStatus] = useState('');
  const items = [...catalog.categories, ...catalog.groups];
  const item = items.find((row) => row.id === id);
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const fields = {
      name: String(data.get('name')).trim(),
      description: String(data.get('description')).trim(),
      sort_order: Number(data.get('order')),
      is_published: data.has('published'),
    };
    if (!fields.name) return setStatus('A name is required.');
    setStatus('Saving...');
    const db = getSupabase();
    const result = item
      ? await db
          .from('category_type' in item ? 'offer_categories' : 'offer_service_groups')
          .update(fields)
          .eq('id', item.id)
          .select('id')
          .single()
      : await db
          .from('offer_service_groups')
          .insert({
            ...fields,
            slug: String(data.get('slug')).trim(),
            category_id: catalog.categories.find((c) => c.category_type === 'service')?.id ?? '',
          })
          .select('id')
          .single();
    if (result.error) return setStatus('Could not save. Check the name and unique slug.');
    setId(result.data.id);
    await reload();
    setStatus('Saved.');
  }
  return (
    <details className="mt-6 rounded-2xl bg-white p-5 text-sm">
      <summary className="cursor-pointer font-semibold text-green">
        Manage categories and service groups
      </summary>
      <div className="mt-5 max-w-2xl">
        <SelectField
          label="Category or service group"
          value={id}
          onChange={(v) => {
            setId(v);
            setStatus('');
          }}
          options={[
            { value: '', label: 'New service group' },
            ...items.map((row) => ({ value: row.id, label: row.name })),
          ]}
        />
        <form
          key={id}
          onSubmit={save}
          className="mt-4 grid gap-4 [&_input:not([type=checkbox])]:block [&_input]:rounded-lg [&_input]:bg-cream [&_input]:p-3"
        >
          <label>
            Name
            <input name="name" required defaultValue={item?.name} className="w-full" />
          </label>
          {!item && (
            <label>
              Slug
              <input name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" />
            </label>
          )}
          <label>
            Description
            <textarea
              name="description"
              className="block w-full rounded-lg bg-cream p-3"
              defaultValue={item?.description}
            />
          </label>
          <label>
            Sort order
            <input name="order" type="number" defaultValue={item?.sort_order ?? 0} />
          </label>
          <label>
            <input name="published" type="checkbox" defaultChecked={item?.is_published} /> Published (hiding
            this also hides its offers)
          </label>
          <button
            disabled={status === 'Saving...'}
            className="w-fit rounded-full bg-maroon px-6 py-3 text-white"
          >
            Save {item ? 'changes' : 'group'}
          </button>
          <span role="status">{status}</span>
        </form>
      </div>
    </details>
  );
}

function OfferForm({
  form,
  setForm,
  categories,
  groups,
  busy,
  onSubmit,
  onCancel,
}: {
  form: OfferFormState;
  setForm: React.Dispatch<React.SetStateAction<OfferFormState>>;
  categories: Catalog['categories'];
  groups: Catalog['groups'];
  busy: boolean;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}) {
  const set = (key: keyof OfferFormState, value: string | boolean) =>
    setForm((current) => ({ ...current, [key]: value }));
  const selectedCategory = categories.find((category) => category.id === form.category_id);
  const serviceCategory = selectedCategory?.category_type === 'service';
  const changeSection = (index: number, patch: Partial<OfferDetailSection>) =>
    setForm((current) => ({
      ...current,
      details: current.details.map((section, i) => (i === index ? { ...section, ...patch } : section)),
    }));
  return (
    <form onSubmit={onSubmit} className="rounded-[2rem] bg-white p-6 shadow-card sm:p-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[0.7rem] uppercase tracking-[0.2em] text-maroon">Catalog editor</p>
          <h2 className="mt-2 font-serif text-3xl font-semibold text-ink">Offer details</h2>
        </div>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Close editor"
          className="rounded-full p-2 text-ink/50 hover:bg-cream hover:text-ink"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <Field label="Title" value={form.title} onChange={(v) => set('title', v)} required />
        <Field label="Slug" value={form.slug} onChange={(v) => set('slug', v)} required />
        <SelectField
          label="Category"
          value={form.category_id}
          onChange={(v) => {
            const type = categories.find((c) => c.id === v)?.category_type;
            setForm((current) => ({
              ...current,
              category_id: v,
              service_group_id: groups.find((g) => g.category_id === v)?.id ?? '',
              delivery_mode:
                type === 'service' ? serviceModes[0] : type === 'retreat' ? 'Offline only' : 'Online only',
              location: '',
            }));
          }}
          options={categories.map((category) => ({
            value: category.id,
            label: category.name,
          }))}
        />
        {serviceCategory && (
          <SelectField
            label="Service group"
            value={form.service_group_id}
            onChange={(v) => set('service_group_id', v)}
            options={[
              {
                value: '',
                label: 'Choose a group',
              },
              ...groups
                .filter((g) => g.category_id === form.category_id)
                .map((group) => ({ value: group.id, label: group.name })),
            ]}
          />
        )}
        <Field label="Summary" value={form.summary} onChange={(v) => set('summary', v)} wide />
        <TextArea label="Description" value={form.description} onChange={(v) => set('description', v)} wide />
        {serviceCategory ? (
          <SelectField
            label="Delivery mode"
            value={form.delivery_mode}
            onChange={(v) => set('delivery_mode', v)}
            options={serviceModes.map((value) => ({ value, label: value }))}
          />
        ) : (
          <p className="text-sm text-green">{form.delivery_mode}</p>
        )}
        <p className="self-center text-sm text-green">
          {serviceCategory ? 'Individual person' : 'Community gathering'}
        </p>
        <Field label="Location" value={form.location} onChange={(v) => set('location', v)} />
        <Field label="Duration" value={form.duration_text} onChange={(v) => set('duration_text', v)} />
        <Field
          label="Within India price"
          value={form.domestic_price}
          onChange={(v) => set('domestic_price', v)}
        />
        <Field
          label="International price"
          value={form.international_price}
          onChange={(v) => set('international_price', v)}
        />
        <Field label="Image URL" value={form.image_url} onChange={(v) => set('image_url', v)} wide />
        <Field
          label="Registration URL (HTTPS, or leave blank for email)"
          value={form.registration_url}
          onChange={(v) => set('registration_url', v)}
          wide
        />
        <Field label="Sort order" value={form.sort_order} onChange={(v) => set('sort_order', v)} />
        <label className="flex items-center gap-3 self-end pb-2 text-sm text-ink">
          <input
            type="checkbox"
            checked={form.is_published}
            onChange={(e) => set('is_published', e.target.checked)}
            className="h-4 w-4 accent-maroon"
          />{' '}
          Published{' '}
          <span className="text-ink/40">
            {form.is_published ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
          </span>
        </label>
        <div className="space-y-5 sm:col-span-2">
          <h3 className="font-serif text-2xl font-semibold">Detail sections</h3>
          {form.details.map((section, i) => (
            <fieldset key={i} className="space-y-3 rounded-xl border p-4">
              <Field
                label="Heading"
                required
                value={section.heading}
                onChange={(heading) => changeSection(i, { heading })}
              />
              <TextArea label="Body" value={section.body} onChange={(body) => changeSection(i, { body })} />
              <TextArea
                label="Bullet points (one per line)"
                value={section.bullets.join('\n')}
                onChange={(v) => changeSection(i, { bullets: v.split('\n') })}
              />
              <button
                type="button"
                className="text-sm text-maroon"
                onClick={() => setForm({ ...form, details: form.details.filter((_, j) => j !== i) })}
              >
                Remove section
              </button>
            </fieldset>
          ))}
          <button
            type="button"
            className="text-sm font-semibold text-green"
            onClick={() =>
              setForm({ ...form, details: [...form.details, { heading: '', body: '', bullets: [] }] })
            }
          >
            + Add section
          </button>
        </div>
      </div>
      <div className="mt-7 flex flex-wrap justify-end gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-full border border-black/10 px-6 py-3 text-sm font-medium text-ink/65 hover:border-ink"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-full bg-maroon px-7 py-3 text-sm font-semibold text-white disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          {busy ? 'Saving…' : 'Save offer'}
        </button>
      </div>
    </form>
  );
}

function Field({
  label,
  value,
  onChange,
  required = false,
  wide = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  wide?: boolean;
}) {
  return (
    <label className={`block text-sm font-medium text-ink ${wide ? 'sm:col-span-2' : ''}`}>
      {label}
      <input
        required={required}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-2 w-full rounded-xl border border-black/10 bg-ivory px-4 py-3 text-sm font-normal outline-none transition focus:border-maroon"
      />
    </label>
  );
}
function TextArea({
  label,
  value,
  onChange,
  wide = false,
  rows = 5,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  wide?: boolean;
  rows?: number;
}) {
  return (
    <label className={`block text-sm font-medium text-ink ${wide ? 'sm:col-span-2' : ''}`}>
      {label}
      <textarea
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-2 w-full resize-y rounded-xl border border-black/10 bg-ivory px-4 py-3 text-sm font-normal outline-none transition focus:border-maroon"
      />
    </label>
  );
}
function SelectField({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <label className="block text-sm font-medium text-ink">
      {label}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-2 w-full rounded-xl border border-black/10 bg-ivory px-4 py-3 text-sm font-normal outline-none transition focus:border-maroon"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
