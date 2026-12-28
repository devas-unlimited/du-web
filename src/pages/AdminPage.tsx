import { lazy, useEffect, useLayoutEffect, useState } from 'react';
import { Link, useLocation, useMatch, useNavigate } from 'react-router-dom';
import AdminWorkspace from '@/components/AdminWorkspace';
import { uniqueSlug } from '@/lib/slug';
import SortableCatalogList from '@/components/SortableCatalogList';
import type { Session } from '@supabase/supabase-js';
import { Eye, EyeOff, Flower2, Save, Trash2, X } from 'lucide-react';
import {
  categoryKey,
  createOffer,
  deleteOffer,
  fetchAdminAccess,
  fetchCatalog,
  parseDetailSections,
  type OfferDetailSection,
  updateOffer,
  type Catalog,
  type CategoryType,
  type Offer,
  type OfferInsert,
} from '@/lib/catalog';
import { signInWithPassword, signOut, signUpWithPassword } from '@/lib/auth';
import { getSupabase } from '@/lib/supabase';
import { fetchShop, type ShopData } from '@/lib/shop';
import { categoryIcons } from '@/lib/categoryIcons';
import { priceInput, priceLabel, validatePrices } from '@/lib/payments';
import PaymentHistory from '@/components/PaymentHistory';

const AdminBlog = lazy(() => import('@/components/AdminBlog'));
const AdminShop = lazy(() => import('@/components/AdminShop'));
const AdminUsers = lazy(() => import('@/components/AdminUsers'));

const serviceModes = [
  'Online via Zoom',
  'Online only',
  'Offline at the Devas Unlimited office',
  'Online or offline at the Devas Unlimited office',
];

const categoryModes = {
  service: 'Online or offline at the Devas Unlimited office',
  retreat: 'Offline only',
  event: 'Online only',
};
const reservedCategoryPaths = [
  'groups',
  'categories',
  'blog',
  'shop',
  'users',
  'payments',
  'service',
  'retreat',
  'event',
].map((slug) => ({
  slug,
}));

const emptyForm = {
  id: '',
  category_id: '',
  service_group_id: '',
  title: '',
  summary: '',
  description: '',
  delivery_mode: serviceModes[0],
  location: '',
  duration_text: '',
  domestic_price: '',
  international_price: '',
  image_url: '',
  details: [] as OfferDetailSection[],
  is_published: false,
};

type OfferFormState = typeof emptyForm;

type AuthMode = 'sign-in' | 'sign-up';

export default function AdminPage() {
  const match = useMatch('/admin/:section?/:editor?');
  const section = match ? (match.params.section ?? '') : 'unknown';
  const editor = match?.params.editor;
  const navigate = useNavigate();
  const { state, pathname } = useLocation();
  const back = state?.from || `/admin/${section}`;
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [role, setRole] = useState<'admin' | 'editor' | null>(null);
  const isAdmin = role !== null;
  const [accessChecked, setAccessChecked] = useState(false);
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [shop, setShop] = useState<ShopData | null>(null);
  const category = catalog?.categories.find((c) => categoryKey(c) === section);
  const selectedOffer = catalog?.offers.find((o) => o.id === editor && o.category_id === category?.id);
  const [form, setForm] = useState<OfferFormState>(emptyForm);
  const [authMode, setAuthMode] = useState<AuthMode>('sign-in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Devas Unlimited | Administration';
  }, []);

  useLayoutEffect(() => {
    setMessage('');
    setError('');
  }, [pathname]);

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
      setRole(null);
      return;
    }
    let mounted = true;
    setAccessChecked(false);
    fetchAdminAccess(session.user.id)
      .then((access) => {
        if (mounted) setRole(access?.is_active ? access.role : null);
      })
      .catch(() => {
        if (mounted) setRole(null);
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

  useEffect(() => {
    if (!isAdmin || section !== 'shop') return;
    let current = true;
    fetchShop(true)
      .then((data) => {
        if (current) setShop(data);
      })
      .catch(() => {
        if (current) setError('Could not load the shop. Please refresh and try again.');
      });
    return () => {
      current = false;
    };
  }, [isAdmin, section]);

  async function refreshCatalog() {
    try {
      setError('');
      setCatalog(await fetchCatalog(true));
    } catch {
      setError('We could not load the dashboard content. Please refresh and try again.');
    }
  }

  async function refreshShop() {
    setShop(await fetchShop(true));
    setError('');
  }

  async function handleAuthSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      if (authMode === 'sign-in') {
        await signInWithPassword(email, password);
        setPassword('');
      } else {
        const nextSession = await signUpWithPassword(email, password);
        setMessage(
          nextSession
            ? ''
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
      setPassword('');
      navigate('/admin', { replace: true });
      setCatalog(null);
      setShop(null);
      setMessage('');
    } catch {
      setError('We could not sign out right now.');
    } finally {
      setBusy(false);
    }
  }

  useLayoutEffect(() => {
    if (!editor || !category) return;
    const offer = selectedOffer;
    if (!offer) {
      setForm({
        ...emptyForm,
        category_id: category.id,
        delivery_mode:
          category.category_type === 'service' ? serviceModes[0] : categoryModes[category.category_type],
      });
      return;
    }
    setForm({
      id: offer.id,
      category_id: offer.category_id,
      service_group_id: offer.service_group_id ?? '',
      title: offer.title,
      summary: offer.summary,
      description: offer.description,
      delivery_mode: offer.delivery_mode,
      location: offer.location,
      duration_text: offer.duration_text,
      domestic_price: priceInput(offer.domestic_price, 'INR'),
      international_price: priceInput(offer.international_price, 'USD'),
      image_url: offer.image_url,
      details: parseDetailSections(offer.details),
      is_published: offer.is_published,
    });
  }, [selectedOffer, category, catalog, editor, section]);

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const service = catalog?.categories.find((c) => c.id === form.category_id)?.category_type === 'service';
      const details = form.details.map((s) => ({
        ...s,
        bullets: s.bullets.map((b) => b.trim()).filter(Boolean),
      }));
      const payload: Omit<OfferInsert, 'sort_order'> = {
        category_id: form.category_id,
        service_group_id: form.service_group_id || null,
        slug: selectedOffer?.slug ?? uniqueSlug(form.title, catalog?.offers ?? [], 'offer'),
        title: form.title.trim(),
        summary: form.summary.trim(),
        description: form.description.trim(),
        delivery_mode: form.delivery_mode.trim(),
        audience: service ? 'Individual person' : 'Community gathering',
        location: form.location.trim(),
        duration_text: form.duration_text.trim(),
        domestic_price: priceLabel(form.domestic_price, 'INR'),
        international_price: priceLabel(form.international_price, 'USD'),
        image_url: form.image_url.trim(),
        details,
        is_published: form.is_published,
      };
      if (
        selectedOffer &&
        selectedOffer.category_id === payload.category_id &&
        selectedOffer.service_group_id === payload.service_group_id
      ) {
        await updateOffer(selectedOffer.id, payload);
      } else {
        const siblings =
          catalog?.offers.filter(
            (o) => o.category_id === payload.category_id && o.service_group_id === payload.service_group_id,
          ) ?? [];
        const appended = { ...payload, sort_order: (siblings[siblings.length - 1]?.sort_order ?? 0) + 1 };
        if (selectedOffer) await updateOffer(selectedOffer.id, appended);
        else await createOffer(appended);
      }
      await refreshCatalog();
      const destination = catalog?.categories.find((c) => c.id === form.category_id);
      navigate(
        !destination || destination.id === category?.id ? back : `/admin/${categoryKey(destination)}`,
        {
          replace: true,
          state: { saved: true },
        },
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save this offer.');
      window.scrollTo(0, 0);
    } finally {
      setBusy(false);
    }
  }

  async function reorderOffers(categoryId: string, groupId: string | null, ids: string[]) {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const { error } = await getSupabase().rpc('reorder_offers', {
        parent_category: categoryId,
        parent_group: groupId,
        ordered_ids: ids,
      });
      if (error) throw error;
      await refreshCatalog();
      setMessage('Order saved.');
    } catch {
      setError('Could not save the offer order. Refresh and try again.');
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

  if (!catalog)
    return (
      <PageShell>
        {error ? (
          <p role="alert" className="p-6 text-center text-maroon">
            {error}
          </p>
        ) : (
          <Loading text="Loading dashboard…" />
        )}
      </PageShell>
    );
  return (
    <AdminWorkspace
      catalog={catalog}
      section={section}
      manageUsers={role === 'admin'}
      editor={editor}
      email={session.user.email ?? ''}
      onSignOut={handleSignOut}
      onDelete={handleDelete}
      onReorder={reorderOffers}
      busy={busy}
      notice={
        error ? (
          <p role="alert" className="mb-5 rounded-xl bg-maroon-50 p-4 text-maroon">
            {error}
          </p>
        ) : (
          (message || state?.saved) && (
            <p role="status" className="mb-5 rounded-xl bg-green-50 p-4 text-green">
              {message || (section === 'shop' ? 'Recording saved.' : 'Offer saved.')}
            </p>
          )
        )
      }
    >
      {section === 'payments' ? (
        role === 'admin' ? (
          <PaymentHistory />
        ) : (
          <p>Only administrators can manage payments.</p>
        )
      ) : section === 'users' ? (
        role === 'admin' ? (
          <AdminUsers />
        ) : (
          <p>Only administrators can manage users.</p>
        )
      ) : section === 'blog' ? (
        <AdminBlog key={pathname} editor={editor} />
      ) : section === 'shop' && !shop ? (
        !error && <Loading text="Loading shop…" />
      ) : section === 'shop' && shop ? (
        <AdminShop
          key={pathname}
          shop={shop}
          reload={refreshShop}
          editor={editor}
          busy={busy}
          setBusy={setBusy}
          onError={setError}
          onSaved={(message) => setMessage(message)}
        />
      ) : category && (editor === 'new' || selectedOffer) ? (
        <OfferForm
          form={form}
          setForm={setForm}
          categories={catalog.categories}
          groups={catalog.groups}
          busy={busy}
          onSubmit={handleSave}
          onCancel={() => navigate(back, { replace: true })}
        />
      ) : section === 'groups' || section === 'categories' ? (
        <CatalogSettings catalog={catalog} reload={refreshCatalog} groups={section === 'groups'} />
      ) : (
        <Link to="/admin">Back to overview</Link>
      )}
    </AdminWorkspace>
  );
}

function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-[radial-gradient(ellipse_at_top,#d5e8df,transparent_70%)] px-3 py-12">
      <Link
        to="/"
        className="mx-auto flex w-fit items-center gap-2 font-serif text-2xl font-semibold text-green-dark"
      >
        <Flower2 />
        Devas Unlimited
      </Link>
      {children}
    </main>
  );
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
    <div className="screen-enter mx-auto max-w-md px-2 py-10">
      <div className="rounded-[2rem] bg-white p-7 shadow-cardHover sm:p-10">
        <p className="text-[0.7rem] font-semibold uppercase tracking-[0.25em] text-maroon">Admin dashboard</p>
        <h1 className="mt-4 font-serif text-4xl font-medium text-ink">
          {authMode === 'sign-in' ? 'Sign in' : 'Create an editor account'}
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

function CatalogSettings({
  catalog,
  reload,
  groups,
}: {
  catalog: Catalog;
  reload: () => Promise<void>;
  groups: boolean;
}) {
  const [categoryId, setCategoryId] = useState(catalog.categories[0]?.id ?? '');
  const items: (Catalog['groups'][number] | Catalog['categories'][number])[] = groups
    ? catalog.groups.filter((g) => g.category_id === categoryId)
    : catalog.categories;
  const [id, setId] = useState(items[0]?.id ?? '');
  const [status, setStatus] = useState('');
  const item = items.find((row) => row.id === id);
  const category = item && 'category_type' in item ? item : undefined;
  const kind = groups ? 'group' : 'category';
  const formatLocked = !!category && catalog.offers.some((o) => o.category_id === category.id);
  const [orderStatus, setOrderStatus] = useState('');
  const busy = status === 'Saving...' || status === 'Deleting...' || orderStatus === 'Saving order...';
  const linkedCount = catalog.offers.filter((o) => o.service_group_id === id).length;

  async function reorder(ids: string[]) {
    setStatus('');
    setOrderStatus('Saving order...');
    const { error } = await getSupabase().rpc('reorder_catalog', {
      ordered_ids: ids,
      parent_category: groups ? categoryId : null,
    });
    if (error) return setOrderStatus('Could not save the order. Refresh and try again.');
    await reload();
    setOrderStatus('Order saved.');
  }

  async function removeGroup() {
    if (!groups || !item || linkedCount || busy) return;
    if (!window.confirm(`Delete the empty group "${item.name}"? This cannot be undone.`)) return;
    setStatus('Deleting...');
    const { error } = await getSupabase()
      .from('offer_service_groups')
      .delete()
      .eq('category_id', categoryId)
      .eq('id', item.id)
      .select('id')
      .single();
    if (error) {
      setStatus(
        error.code === '23503'
          ? 'This group still has offers. Refresh and move them first.'
          : 'Could not delete this group.',
      );
      return;
    }
    setId(items.find((row) => row.id !== item.id)?.id ?? '');
    await reload();
    setStatus('Group deleted.');
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const fields = {
      name: String(data.get('name')).trim(),
      description: String(data.get('description')).trim(),
      is_published: data.has('published'),
    };
    if (!fields.name) return setStatus('A name is required.');
    const nextOrder = (items[items.length - 1]?.sort_order ?? 0) + 1;
    const format = (data.get('format') ?? category?.category_type ?? 'service') as CategoryType;
    const icon = String(data.get('icon') ?? '') || null;
    const categoryFields = { ...fields, ...(icon || category?.icon ? { icon } : {}) };
    const formatFields = { category_type: format, delivery_mode: categoryModes[format] };
    setStatus('Saving...');
    const db = getSupabase();
    const table = groups ? 'offer_service_groups' : 'offer_categories';
    const query = item
      ? db
          .from(table)
          .update({
            ...categoryFields,
            ...(category && category.category_type !== format ? formatFields : {}),
          })
          .eq('id', item.id)
      : groups
        ? db.from('offer_service_groups').insert({
            ...fields,
            sort_order: nextOrder,
            slug: uniqueSlug(fields.name, catalog.groups, 'group'),
            category_id: categoryId,
          })
        : db.from('offer_categories').insert({
            ...categoryFields,
            sort_order: nextOrder,
            ...formatFields,
            slug: uniqueSlug(fields.name, [...catalog.categories, ...reservedCategoryPaths], 'category'),
          });
    const result = await query.select('id').single();
    if (result.error) return setStatus('Could not save. Refresh and try again.');
    await reload();
    setId(result.data.id);
    setStatus('Saved.');
  }
  return (
    <div className="grid items-start gap-5 text-sm md:grid-cols-[minmax(190px,1fr)_2fr]">
      {groups && (
        <div className="flex flex-wrap gap-2 md:col-span-2" role="group" aria-label="Group category">
          {catalog.categories.map((category) => (
            <button
              key={category.id}
              disabled={busy}
              aria-pressed={category.id === categoryId}
              className="rounded-xl border bg-white px-4 py-3 font-medium hover:bg-cream aria-pressed:bg-green-dark aria-pressed:text-white"
              onClick={() => {
                setCategoryId(category.id);
                setOrderStatus('');
                setId(catalog.groups.find((g) => g.category_id === category.id)?.id ?? '');
                setStatus('');
              }}
            >
              {category.name}
            </button>
          ))}
        </div>
      )}
      <div className="space-y-1 rounded-2xl border bg-white p-3">
        {items.length > 1 && (
          <p className="px-2 pb-2 text-xs text-ink/60">Drag to reorder. Changes save automatically.</p>
        )}
        <SortableCatalogList key={categoryId} items={items} selectedId={id} busy={busy} onReorder={reorder}>
          {(row) => (
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setId(row.id);
                setOrderStatus('');
                setStatus('');
              }}
              aria-pressed={row.id === id}
              className="min-w-0 flex-1 break-words px-2 py-3 text-left"
            >
              {row.name}
              {!row.is_published && ' (hidden)'}
            </button>
          )}
        </SortableCatalogList>
        <p role="status" className="px-2 text-xs text-ink/70">
          {orderStatus}
        </p>
        <button
          disabled={busy}
          className="p-4 font-medium text-maroon"
          onClick={() => {
            setId('');
            setStatus('');
          }}
        >
          + New {kind}
        </button>
      </div>
      <div key={`${categoryId}:${id}`} className="screen-enter rounded-2xl border bg-white p-6">
        <h2 className="font-serif text-2xl font-semibold">{item?.name ?? `New ${kind}`}</h2>
        <form
          key={id}
          onSubmit={save}
          className="mt-4 grid gap-4 [&_input:not([type=checkbox])]:block [&_input:not([type=radio])]:rounded-lg [&_input:not([type=radio])]:bg-cream [&_input:not([type=radio])]:p-3"
        >
          <label>
            Name
            <input name="name" required defaultValue={item?.name} className="w-full" />
          </label>
          {!groups && (
            <label>
              Offer format
              <select
                name="format"
                defaultValue={category?.category_type ?? 'service'}
                disabled={formatLocked}
                className="mt-1 block w-full rounded-lg bg-cream p-3 disabled:text-ink/60"
              >
                <option value="service">Individual (online or at the office)</option>
                <option value="retreat">In-person group</option>
                <option value="event">Online group</option>
              </select>
              {formatLocked && (
                <span className="mt-2 block text-xs text-ink/60">
                  Move existing offers to another category before changing the format.
                </span>
              )}
            </label>
          )}
          {!groups && (
            <fieldset className="min-w-0">
              <legend className="mb-2">Category icon</legend>
              <div className="flex flex-wrap gap-2">
                {Object.entries({ Automatic: null, ...categoryIcons }).map(([name, Icon]) => (
                  <label key={name} title={name} className="cursor-pointer">
                    <input
                      className="peer sr-only"
                      type="radio"
                      name="icon"
                      aria-label={name}
                      value={Icon ? name : ''}
                      defaultChecked={Icon ? category?.icon === name : !category?.icon}
                    />
                    <span className="grid h-11 min-w-11 place-items-center rounded-xl border bg-cream px-3 text-green-dark hover:border-green peer-checked:border-green-dark peer-checked:bg-green-dark peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-gold-dark peer-focus-visible:ring-offset-2">
                      {Icon ? <Icon size={20} aria-hidden /> : name}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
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
            <input name="published" type="checkbox" defaultChecked={item?.is_published} /> Published (hiding
            this also hides its offers)
          </label>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button disabled={busy} className="w-fit rounded-full bg-maroon px-6 py-3 text-white">
              Save {item ? 'changes' : kind}
            </button>
            {groups && item && (
              <button
                type="button"
                onClick={removeGroup}
                disabled={busy || linkedCount > 0}
                className="inline-flex items-center gap-2 p-2 text-maroon disabled:opacity-50"
              >
                <Trash2 size={16} /> Delete group
              </button>
            )}
          </div>
          {groups && item && linkedCount > 0 && (
            <p className="text-xs text-ink/70">
              {linkedCount} linked {linkedCount === 1 ? 'offer' : 'offers'}. Move or ungroup{' '}
              {linkedCount === 1 ? 'it' : 'them'} before deleting this group.
            </p>
          )}
          <span role="status">{status}</span>
        </form>
      </div>
    </div>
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
  const [tab, setTab] = useState('Basics');
  const [validation, setValidation] = useState('');
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    function invalid(screen: string, message: string) {
      setTab(screen);
      setValidation(message);
      window.scrollTo(0, 0);
    }
    if (!form.title.trim() || !selectedCategory)
      return invalid('Basics', 'Enter a title and choose a category.');
    if (!validatePrices(form.domestic_price, form.international_price))
      return invalid(
        'Pricing',
        'Enter numbers of at least 1 with up to two decimals, without symbols or commas.',
      );
    if (form.details.some((s) => !s.heading.trim()))
      return invalid('Content', 'Add a heading to each section.');
    setValidation('');
    onSubmit(event);
  }
  const changeSection = (index: number, patch: Partial<OfferDetailSection>) =>
    setForm((current) => ({
      ...current,
      details: current.details.map((section, i) => (i === index ? { ...section, ...patch } : section)),
    }));
  return (
    <form noValidate onSubmit={submit} className="rounded-2xl border bg-white p-4 shadow-sm sm:p-8">
      <div className="flex items-center justify-between gap-1 border-b">
        <div className="flex text-xs font-medium sm:gap-5 sm:text-sm">
          {['Basics', 'Pricing', 'Content'].map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={tab === name}
              onClick={() => setTab(name)}
              className="border-b-2 border-transparent px-2 py-4 text-ink/60 transition-colors hover:text-green aria-pressed:border-maroon aria-pressed:text-maroon"
            >
              {name}
            </button>
          ))}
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
      {validation && (
        <p role="alert" className="mt-4 text-sm text-maroon">
          {validation}
        </p>
      )}
      <div key={tab} className="screen-enter mt-6 grid gap-4 sm:grid-cols-2">
        {tab === 'Basics' && (
          <>
            <Field label="Title" value={form.title} onChange={(title) => set('title', title)} wide required />
            <SelectField
              label="Category"
              value={form.category_id}
              onChange={(v) => {
                const type = categories.find((c) => c.id === v)?.category_type;
                setForm((current) => ({
                  ...current,
                  category_id: v,
                  service_group_id: '',
                  delivery_mode:
                    type === 'service'
                      ? serviceModes[0]
                      : type === 'retreat'
                        ? 'Offline only'
                        : 'Online only',
                  location: '',
                }));
              }}
              options={categories.map((category) => ({
                value: category.id,
                label: category.name,
              }))}
            />
            <SelectField
              label="Group (optional)"
              value={form.service_group_id}
              onChange={(v) => set('service_group_id', v)}
              options={[
                {
                  value: '',
                  label: 'Ungrouped',
                },
                ...groups
                  .filter((g) => g.category_id === form.category_id)
                  .map((group) => ({
                    value: group.id,
                    label: group.name + (group.is_published ? '' : ' (hidden)'),
                  })),
              ]}
            />
            <Field label="Summary" value={form.summary} onChange={(v) => set('summary', v)} wide />
            <TextArea
              label="Description"
              value={form.description}
              onChange={(v) => set('description', v)}
              wide
            />
            <Field label="Image URL" value={form.image_url} onChange={(v) => set('image_url', v)} wide />
          </>
        )}
        {tab === 'Pricing' && (
          <>
            <h2 className="font-serif text-2xl font-semibold sm:col-span-2">Delivery and pricing</h2>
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
              label="India price (INR)"
              value={form.domestic_price}
              onChange={(v) => set('domestic_price', v)}
            />
            <Field
              label="International price (USD)"
              value={form.international_price}
              onChange={(v) => set('international_price', v)}
            />
            <p className="text-xs leading-relaxed text-ink/60 sm:col-span-2">
              Enter numbers only. Leave a currency blank to disable it. Leave both blank to turn off Razorpay
              checkout.
            </p>
          </>
        )}
        {tab === 'Content' && (
          <div className="space-y-3 sm:col-span-2">
            <h3 className="font-serif text-2xl font-semibold">Detail sections</h3>
            {form.details.map((section, i) => (
              <details
                key={i}
                className="space-y-3 rounded-xl border p-4"
                ref={(el) => {
                  if (el && !section.heading) el.open = true;
                }}
              >
                <summary className="cursor-pointer text-sm font-medium">
                  {i + 1}. {section.heading || 'New section'}
                </summary>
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
              </details>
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
        )}
      </div>
      <div className="sticky bottom-0 mt-7 flex flex-wrap items-center justify-end gap-3 border-t bg-white/95 py-4 backdrop-blur">
        <label className="mr-auto flex w-full items-center gap-2 text-sm text-ink sm:w-auto">
          <input
            type="checkbox"
            checked={form.is_published}
            onChange={(e) => set('is_published', e.target.checked)}
            className="h-4 w-4 accent-maroon"
          />
          Published
          {form.is_published ? <Eye size={16} /> : <EyeOff size={16} />}
        </label>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-full border border-black/10 px-4 py-3 text-sm font-medium text-ink/65 hover:border-ink"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-full bg-maroon px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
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
