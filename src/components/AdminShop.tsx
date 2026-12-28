import { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Eye, EyeOff, Plus, Save, Trash2, X } from 'lucide-react';
import {
  createRecording,
  deleteRecording,
  updateRecording,
  type ShopCategory,
  type ShopRecording,
  type ShopRecordingInsert,
} from '@/lib/shop';
import { parseDetailSections, type OfferDetailSection } from '@/lib/catalog';
import { uniqueSlug } from '@/lib/slug';
import { getSupabase } from '@/lib/supabase';
import SortableCatalogList from '@/components/SortableCatalogList';

const emptyForm = {
  id: '',
  category_id: '',
  title: '',
  subtitle: '',
  summary: '',
  about: '',
  media_type: 'Video' as 'Video' | 'Audio',
  duration_minutes: '',
  price_inr: '',
  price_usd: '',
  image_url: '',
  buy_url: '',
  details: [] as OfferDetailSection[],
  is_published: false,
};

type FormState = typeof emptyForm;

export default function AdminShop({
  shop,
  reload,
  editor,
  busy,
  setBusy,
  onError,
  onSaved,
}: {
  shop: { categories: ShopCategory[]; recordings: ShopRecording[] };
  reload: () => Promise<void>;
  editor?: string;
  busy: boolean;
  setBusy: (value: boolean) => void;
  onError: (message: string) => void;
  onSaved: (message: string) => void;
}) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const editing = shop.recordings.find((r) => r.id === editor);
  const [form, setForm] = useState<FormState>(emptyForm);

  useEffect(() => {
    if (!editor || !shop.categories.length) return;
    if (!editing) {
      setForm({ ...emptyForm, category_id: shop.categories[0].id });
      return;
    }
    setForm({
      id: editing.id,
      category_id: editing.category_id,
      title: editing.title,
      subtitle: editing.subtitle,
      summary: editing.summary,
      about: editing.about,
      media_type: editing.media_type,
      duration_minutes: editing.duration_minutes ? String(editing.duration_minutes) : '',
      price_inr: editing.price_inr,
      price_usd: editing.price_usd,
      image_url: editing.image_url,
      buy_url: editing.buy_url,
      details: parseDetailSections(editing.details),
      is_published: editing.is_published,
    });
  }, [editing, editor, shop.categories]);

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    try {
      const slug = editing?.slug ?? uniqueSlug(form.title, shop.recordings, 'recording');
      const siblings = shop.recordings.filter((row) => row.category_id === form.category_id);
      const payload: ShopRecordingInsert = {
        sort_order:
          editing?.category_id === form.category_id
            ? editing.sort_order
            : (siblings[siblings.length - 1]?.sort_order ?? 0) + 1,
        category_id: form.category_id,
        slug,
        title: form.title.trim(),
        subtitle: form.subtitle.trim(),
        summary: form.summary.trim(),
        about: form.about.trim(),
        media_type: form.media_type,
        duration_minutes: Number(form.duration_minutes) || 0,
        price_inr: form.price_inr.trim(),
        price_usd: form.price_usd.trim(),
        image_url: form.image_url.trim(),
        buy_url: form.buy_url.trim(),
        details: form.details.map((s) => ({
          ...s,
          bullets: s.bullets.map((b) => b.trim()).filter(Boolean),
        })),
        is_published: form.is_published,
      };
      if (editing) await updateRecording(editing.id, payload);
      else await createRecording(payload);
      await reload();
      onSaved('Recording saved.');
      navigate('/admin/shop', { replace: true, state: { saved: true } });
    } catch (cause) {
      onError(cause instanceof Error ? cause.message : 'Could not save this recording.');
      window.scrollTo(0, 0);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(recording: ShopRecording) {
    if (!window.confirm(`Remove “${recording.title}”? This cannot be undone.`)) return;
    setBusy(true);
    try {
      await deleteRecording(recording.id);
      await reload();
      onSaved('Recording removed.');
    } catch {
      onError('Could not remove this recording.');
    } finally {
      setBusy(false);
    }
  }

  async function reorder(ids: string[], categoryId: string | null) {
    setBusy(true);
    try {
      const { error } = await getSupabase().rpc('reorder_shop', {
        ordered_ids: ids,
        parent_category: categoryId,
      });
      if (error) throw error;
      await reload();
      onSaved('Order saved.');
    } catch {
      onError('Could not save the order. Refresh and try again.');
    } finally {
      setBusy(false);
    }
  }

  if (editor === 'categories')
    return (
      <ShopCategories
        shop={shop}
        reload={reload}
        busy={busy}
        setBusy={setBusy}
        onError={onError}
        onReorder={(ids) => reorder(ids, null)}
      />
    );

  if (!shop.categories.length)
    return (
      <Link to="/admin/shop/categories" className="text-maroon underline">
        Create a category before adding recordings
      </Link>
    );

  if (editor === 'new' || editing)
    return (
      <RecordingForm
        form={form}
        setForm={setForm}
        categories={shop.categories}
        busy={busy}
        onSubmit={handleSave}
        onCancel={() => navigate('/admin/shop', { replace: true })}
      />
    );

  const rows = shop.recordings.map((recording) => ({ ...recording, name: recording.title }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-3">
        <Link
          to="/admin/shop/new"
          className="inline-flex items-center gap-2 rounded-xl bg-maroon px-4 py-3 text-sm font-medium text-white hover:bg-maroon-dark"
        >
          <Plus size={17} />
          New recording
        </Link>
        <Link
          to="/admin/shop/categories"
          className="inline-flex items-center gap-2 rounded-xl border border-black/10 bg-white px-4 py-3 text-sm font-medium hover:border-green hover:text-green"
        >
          Manage categories
        </Link>
      </div>

      {rows.length ? (
        shop.categories.map((category) => {
          const items = rows.filter((row) => row.category_id === category.id);
          if (!items.length) return null;
          return (
            <section
              key={category.id}
              className="divide-y divide-black/[.07] rounded-2xl border border-black/[.08] bg-white shadow-sm"
            >
              <h2 className="rounded-t-2xl bg-green-50 px-5 py-3 text-sm font-semibold text-green-dark">
                {category.name} ({items.length})
              </h2>
              <SortableCatalogList items={items} busy={busy} onReorder={(ids) => reorder(ids, category.id)}>
                {(recording) => {
                  const status = !recording.is_published
                    ? 'Draft'
                    : !category?.is_published
                      ? 'Hidden'
                      : 'Published';
                  return (
                    <div
                      key={recording.id}
                      className="flex min-w-0 flex-1 items-center gap-1 px-2 py-4 hover:bg-cream sm:gap-5 sm:pr-6"
                    >
                      <Link
                        className="min-w-0 flex-1 break-words px-2 text-sm font-medium hover:text-maroon"
                        to={`/admin/shop/${recording.id}`}
                        state={{ from: pathname }}
                      >
                        {recording.title}
                        <span className="mt-1 block text-xs font-normal text-ink/55">
                          {category?.name ?? 'Uncategorised'} · {recording.media_type}
                          {recording.duration_minutes ? ` · ${recording.duration_minutes} min` : ''}
                          {recording.buy_url ? ' · Checkout' : ' · Email enquiries'}
                        </span>
                      </Link>
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                          status === 'Published' ? 'bg-green-50 text-green' : 'bg-gold-50 text-amber-900'
                        }`}
                      >
                        {status}
                      </span>
                      <Link
                        to={`/admin/shop/${recording.id}`}
                        state={{ from: pathname }}
                        aria-label={`Edit ${recording.title}`}
                        className="p-2 text-xs font-medium text-maroon hover:underline"
                      >
                        Edit
                      </Link>
                      <button
                        disabled={busy}
                        onClick={() => handleDelete(recording)}
                        aria-label={`Delete ${recording.title}`}
                        className="rounded-lg p-2 text-ink/50 hover:bg-maroon-50 hover:text-maroon"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  );
                }}
              </SortableCatalogList>
            </section>
          );
        })
      ) : (
        <p className="rounded-2xl border bg-white p-8 text-center text-sm text-ink/60">
          No recordings yet. Add your first one.
        </p>
      )}
    </div>
  );
}

function RecordingForm({
  form,
  setForm,
  categories,
  busy,
  onSubmit,
  onCancel,
}: {
  form: FormState;
  setForm: React.Dispatch<React.SetStateAction<FormState>>;
  categories: ShopCategory[];
  busy: boolean;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}) {
  const set = (key: keyof FormState, value: string | boolean) =>
    setForm((current) => ({ ...current, [key]: value }));
  const [tab, setTab] = useState('Basics');
  const [validation, setValidation] = useState('');
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    function invalid(screen: string, message: string) {
      setTab(screen);
      setValidation(message);
      window.scrollTo(0, 0);
    }
    if (!form.title.trim()) return invalid('Basics', 'Enter a title.');
    if (!form.category_id) return invalid('Basics', 'Select a category.');
    if (
      form.buy_url &&
      (!/^https:\/\/[^\s]+$/.test(form.buy_url.trim()) || !URL.canParse(form.buy_url.trim()))
    )
      return invalid('Pricing', 'Buy links must begin with https://');
    if (
      form.image_url &&
      (!/^https:\/\/[^\s]+$/.test(form.image_url.trim()) || !URL.canParse(form.image_url.trim()))
    )
      return invalid('Basics', 'Image links must begin with https://');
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
            <Field label="Title" value={form.title} onChange={(v) => set('title', v)} wide required />
            <Field label="Subtitle" value={form.subtitle} onChange={(v) => set('subtitle', v)} wide />
            <Field label="Summary" value={form.summary} onChange={(v) => set('summary', v)} wide />
            <label className="block text-sm font-medium text-ink sm:col-span-2">
              About this recording
              <textarea
                rows={4}
                value={form.about}
                onChange={(e) => set('about', e.target.value)}
                className="mt-2 w-full resize-y rounded-xl border border-black/10 bg-ivory px-4 py-3 text-sm font-normal outline-none transition focus:border-maroon"
              />
            </label>
            <SelectField
              label="Category"
              value={form.category_id}
              onChange={(v) => set('category_id', v)}
              options={categories.map((c) => ({
                value: c.id,
                label: c.name + (c.is_published ? '' : ' (hidden)'),
              }))}
            />
            <SelectField
              label="Format"
              value={form.media_type}
              onChange={(v) => set('media_type', v)}
              options={[
                { value: 'Video', label: 'Video' },
                { value: 'Audio', label: 'Audio' },
              ]}
            />
            <Field
              label="Duration (minutes)"
              value={form.duration_minutes}
              onChange={(v) => set('duration_minutes', v.replace(/[^\d]/g, ''))}
            />
            <Field label="Image URL" value={form.image_url} onChange={(v) => set('image_url', v)} wide />
          </>
        )}
        {tab === 'Pricing' && (
          <>
            <Field label="Price (e.g. ₹1,499)" value={form.price_inr} onChange={(v) => set('price_inr', v)} />
            <Field
              label="International price (e.g. $19)"
              value={form.price_usd}
              onChange={(v) => set('price_usd', v)}
            />
            <Field
              label="Buy link (HTTPS payment page, or leave blank for email)"
              value={form.buy_url}
              onChange={(v) => set('buy_url', v)}
              wide
            />
            <p className="text-xs leading-relaxed text-ink/55 sm:col-span-2">
              Use a hosted checkout that handles payment and recording access. Never paste a private download
              link here. Without checkout, visitors can enquire by email.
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
                <label className="block text-sm font-medium text-ink">
                  Body
                  <textarea
                    rows={3}
                    value={section.body}
                    onChange={(e) => changeSection(i, { body: e.target.value })}
                    className="mt-2 w-full resize-y rounded-xl border border-black/10 bg-ivory px-4 py-3 text-sm font-normal outline-none transition focus:border-maroon"
                  />
                </label>
                <label className="block text-sm font-medium text-ink">
                  Bullet points (one per line)
                  <textarea
                    rows={3}
                    value={section.bullets.join('\n')}
                    onChange={(e) => changeSection(i, { bullets: e.target.value.split('\n') })}
                    className="mt-2 w-full resize-y rounded-xl border border-black/10 bg-ivory px-4 py-3 text-sm font-normal outline-none transition focus:border-maroon"
                  />
                </label>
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
          {busy ? 'Saving…' : 'Save recording'}
        </button>
      </div>
    </form>
  );
}

function ShopCategories({
  shop,
  reload,
  busy,
  setBusy,
  onError,
  onReorder,
}: {
  shop: { categories: ShopCategory[]; recordings: ShopRecording[] };
  onReorder: (ids: string[]) => Promise<void>;
  reload: () => Promise<void>;
  busy: boolean;
  setBusy: (value: boolean) => void;
  onError: (message: string) => void;
}) {
  const [id, setId] = useState('');
  const [status, setStatus] = useState('');
  const editing = shop.categories.find((c) => c.id === id);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get('name')).trim();
    if (!name) return setStatus('A name is required.');
    setBusy(true);
    const fields = {
      name,
      description: String(data.get('description')).trim(),
      is_published: data.has('published'),
    };
    const db = getSupabase();
    const result = editing
      ? await db.from('shop_categories').update(fields).eq('id', editing.id).select('id').maybeSingle()
      : await db
          .from('shop_categories')
          .insert({
            ...fields,
            slug: uniqueSlug(name, shop.categories, 'category'),
            sort_order: (shop.categories[shop.categories.length - 1]?.sort_order ?? 0) + 1,
          })
          .select('id')
          .maybeSingle();
    if (result.error || !result.data) {
      setBusy(false);
      onError('Could not save this category. Refresh and try again.');
      return;
    }
    try {
      await reload();
      setId(result.data.id);
      setStatus('Saved.');
    } catch {
      onError('Category saved. Refresh to see the changes.');
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!editing || busy) return;
    const linked = shop.recordings.some((r) => r.category_id === editing.id);
    if (linked) return setStatus('Move its recordings to another category before deleting this one.');
    if (!window.confirm(`Delete the category "${editing.name}"? This cannot be undone.`)) return;
    setBusy(true);
    const { error } = await getSupabase()
      .from('shop_categories')
      .delete()
      .eq('id', editing.id)
      .select('id')
      .single();
    try {
      if (error) return setStatus('Could not delete this category.');
      setId('');
      await reload();
      setStatus('Category deleted.');
    } catch {
      onError('Category deleted. Refresh to see the changes.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid items-start gap-5 text-sm md:grid-cols-[minmax(190px,1fr)_2fr]">
      <div className="space-y-1 rounded-2xl border bg-white p-3">
        <SortableCatalogList items={shop.categories} selectedId={id} busy={busy} onReorder={onReorder}>
          {(category) => (
            <button
              key={category.id}
              type="button"
              disabled={busy}
              onClick={() => {
                setId(category.id);
                setStatus('');
              }}
              aria-pressed={category.id === id}
              className="min-w-0 w-full break-words rounded-xl px-3 py-3 text-left hover:bg-cream aria-pressed:bg-green-dark aria-pressed:text-white"
            >
              {category.name}
              {!category.is_published && ' (hidden)'}
            </button>
          )}
        </SortableCatalogList>
        <button
          disabled={busy}
          className="w-full p-4 text-left font-medium text-maroon"
          onClick={() => {
            setId('');
            setStatus('');
          }}
        >
          + New category
        </button>
      </div>
      <div key={id} className="screen-enter rounded-2xl border bg-white p-6">
        <h2 className="font-serif text-2xl font-semibold">{editing?.name ?? 'New category'}</h2>
        <form
          key={id}
          onSubmit={save}
          className="mt-4 grid gap-4 [&_input:not([type=checkbox])]:block [&_input:not([type=checkbox])]:rounded-lg [&_input:not([type=checkbox])]:bg-cream [&_input:not([type=checkbox])]:p-3"
        >
          <label>
            Name
            <input name="name" required defaultValue={editing?.name} className="w-full" />
          </label>
          <label>
            Description
            <textarea
              name="description"
              className="block w-full rounded-lg bg-cream p-3"
              defaultValue={editing?.description}
            />
          </label>
          <label>
            <input name="published" type="checkbox" defaultChecked={editing?.is_published ?? true} />{' '}
            Published
          </label>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button disabled={busy} className="w-fit rounded-full bg-maroon px-6 py-3 text-white">
              Save {editing ? 'changes' : 'category'}
            </button>
            {editing && (
              <button
                type="button"
                onClick={remove}
                disabled={busy}
                className="inline-flex items-center gap-2 p-2 text-maroon disabled:opacity-50"
              >
                <Trash2 size={16} /> Delete category
              </button>
            )}
          </div>
          <span role="status">{status}</span>
        </form>
      </div>
    </div>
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
