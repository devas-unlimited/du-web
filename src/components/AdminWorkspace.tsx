import { useEffect, useState, type ReactNode } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  FilePenLine,
  FileCheck2,
  SquarePen,
  ChevronRight,
  ExternalLink,
  Flower2,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Search,
  ShoppingBag,
  Tags,
  Trash2,
  Users,
  CreditCard,
  X,
} from 'lucide-react';
import { Link, NavLink, useLocation, useSearchParams } from 'react-router-dom';
import { categoryKey, type Catalog, type Offer } from '@/lib/catalog';
import { categoryIcon } from '@/lib/categoryIcons';
import SortableCatalogList from '@/components/SortableCatalogList';
import { priceLabel } from '@/lib/payments';

const accents = ['bg-green-50 text-green', 'bg-maroon-50 text-maroon', 'bg-gold-50 text-amber-800'];
const panel = 'rounded-2xl border border-black/[.08] bg-white shadow-sm';
const action =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-maroon px-4 py-3 text-sm font-medium text-white hover:bg-maroon-dark';

type Props = {
  catalog: Catalog;
  section: string;
  manageUsers: boolean;
  editor?: string;
  email: string;
  busy: boolean;
  onSignOut: () => void;
  onDelete: (offer: Offer) => void;
  onReorder: (categoryId: string, groupId: string | null, ids: string[]) => Promise<void>;
  notice: ReactNode;
  children: ReactNode;
};

export default function AdminWorkspace({
  catalog,
  section,
  manageUsers,
  editor,
  email,
  busy,
  onSignOut,
  onDelete,
  onReorder,
  notice,
  children,
}: Props) {
  const { pathname } = useLocation();
  const [menu, setMenu] = useState(false);
  const category = catalog.categories.find((c) => categoryKey(c) === section);
  const overview = { path: '', name: 'Overview', icon: LayoutDashboard };
  const users = { path: 'users', name: 'Users', icon: Users };
  const payments = { path: 'payments', name: 'Payments', icon: CreditCard };
  const blog = [
    { path: 'blog', name: 'All posts', icon: BookOpen },
    { path: 'blog/new', name: 'New post', icon: SquarePen },
    { path: 'blog/drafts', name: 'Drafts', icon: FilePenLine },
    { path: 'blog/published', name: 'Published', icon: FileCheck2 },
  ];
  const management = [
    { path: 'categories', name: 'Categories', icon: Tags },
    { path: 'groups', name: 'Groups', icon: FolderTree },
  ];
  const shopNav = [
    { path: 'shop', name: 'Recordings', icon: ShoppingBag },
    { path: 'shop/new', name: 'New recording', icon: Plus },
    { path: 'shop/categories', name: 'Categories', icon: Tags },
  ];
  const offerings = catalog.categories.map((c) => ({
    path: categoryKey(c),
    name: c.name,
    icon: categoryIcon(c),
  }));
  const shopView = shopNav.find((item) => `/admin/${item.path}` === pathname.replace(/\/$/, ''));
  const current = [overview, users, payments, ...offerings, ...management].find(
    (item) => item.path === section,
  );
  const blogView = blog.find((item) => `/admin/${item.path}` === pathname.replace(/\/$/, ''));
  const title =
    section === 'blog'
      ? (blogView?.name ?? 'Edit post')
      : section === 'shop'
        ? (shopView?.name ?? 'Edit recording')
        : editor
          ? `${editor === 'new' ? 'New' : 'Edit'} ${category?.category_type ?? 'offer'}`
          : (current?.name ?? 'Page not found');
  useEffect(() => {
    document.title = `${title} | Devas Unlimited Admin`;
    setMenu(false);
  }, [title, pathname]);

  function navLink({ path, name, icon: Icon }: (typeof management)[number]) {
    return (
      <NavLink
        key={path}
        end={!path || path === 'blog' || path === 'shop'}
        to={path ? `/admin/${path}` : '/admin'}
        onClick={() => setMenu(false)}
        className={({ isActive }) =>
          `flex items-center gap-3 rounded-xl px-4 py-3 text-sm transition-colors ${isActive ? 'bg-white/15 text-gold-light' : 'text-white/80 hover:bg-white/10'}`
        }
      >
        <Icon size={18} className="shrink-0" />
        {name}
      </NavLink>
    );
  }

  return (
    <div className="min-h-screen bg-[#f6f6f1] text-[#20362e] lg:pl-64">
      <aside className="z-40 bg-[#103d31] text-white lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-64 lg:flex-col lg:overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 lg:py-8">
          <Link to="/admin" className="flex items-center gap-3" onClick={() => setMenu(false)}>
            <Flower2 className="h-9 w-9 text-gold-light" strokeWidth={1.3} />
            <span className="font-serif text-xl font-semibold">
              Devas Unlimited
              <span className="block font-sans text-[10px] font-normal uppercase tracking-[.22em] text-gold-light">
                Administration
              </span>
            </span>
          </Link>
          <button
            className="p-2 lg:hidden"
            aria-expanded={menu}
            aria-label="Toggle navigation"
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
        <div className={`${menu ? 'flex' : 'hidden'} flex-1 flex-col px-4 pb-5 lg:flex`}>
          <nav aria-label="Admin navigation">
            {navLink(overview)}
            {manageUsers && navLink(users)}
            {manageUsers && navLink(payments)}
            <section aria-labelledby="offerings-heading" className="mt-5 border-t border-white/15 pt-5">
              <h2
                id="offerings-heading"
                className="px-4 pb-3 text-[10px] font-medium uppercase tracking-[.2em] text-gold-light"
              >
                Offerings
              </h2>
              <div className="space-y-1">{offerings.map(navLink)}</div>
              <div className="mt-3 space-y-1 border-t border-white/10 pt-3">{management.map(navLink)}</div>
            </section>
            <section aria-labelledby="blog-heading" className="mt-5 border-t border-white/15 pt-5">
              <h2
                id="blog-heading"
                className="px-4 pb-3 text-[10px] font-medium uppercase tracking-[.2em] text-gold-light"
              >
                Blog
              </h2>
              <div className="space-y-1">{blog.map(navLink)}</div>
            </section>
            <section aria-labelledby="shop-heading" className="mt-5 border-t border-white/15 pt-5">
              <h2
                id="shop-heading"
                className="px-4 pb-3 text-[10px] font-medium uppercase tracking-[.2em] text-gold-light"
              >
                Shop
              </h2>
              <div className="space-y-1">{shopNav.map(navLink)}</div>
            </section>
          </nav>
          <div className="mt-auto pt-10">
            <p className="truncate border-t border-white/15 px-3 pt-5 text-xs text-white/70" title={email}>
              {email}
            </p>
            <button
              disabled={busy}
              onClick={onSignOut}
              className="flex items-center gap-2 p-3 text-sm hover:text-gold"
            >
              <LogOut size={16} />
              Sign out
            </button>
          </div>
        </div>
      </aside>
      <header className="flex items-center justify-between border-b border-black/[.07] bg-white px-5 py-5 text-xs sm:px-10">
        <div className="flex items-center gap-2 text-ink/60">
          <Link to="/admin">Dashboard</Link>
          <ChevronRight size={14} />
          {section === 'blog' ? (
            <Link to="/admin/blog">Blog</Link>
          ) : section === 'shop' ? (
            <Link to="/admin/shop">Shop</Link>
          ) : (
            current?.name
          )}
        </div>
        <a
          className="flex items-center gap-2 font-medium text-green"
          target="_blank"
          rel="noreferrer"
          href={section === 'blog' ? '/blog' : section === 'shop' ? '/shop' : '/what-we-offer'}
        >
          View site <ExternalLink size={14} />
        </a>
      </header>
      <main key={pathname} className="screen-enter mx-auto max-w-6xl px-4 py-7 sm:px-10 sm:py-10">
        <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <h1 className="font-serif text-4xl font-semibold sm:text-5xl">{title}</h1>
          {blogView && editor !== 'new' && (
            <Link className={action} to="/admin/blog/new">
              <Plus size={17} />
              New post
            </Link>
          )}
          {!editor && (category || !section) && (
            <Link className={action} to={`/admin/${category ? categoryKey(category) : 'service'}/new`}>
              <Plus size={17} />
              New {category?.category_type ?? 'offer'}
            </Link>
          )}
        </div>
        {notice}
        {!section && (
          <div className="mb-9 grid gap-4 sm:grid-cols-3">
            {catalog.categories.map((c, i) => {
              const Icon = categoryIcon(c);
              const offers = catalog.offers.filter((o) => o.category_id === c.id);
              const drafts = offers.filter((o) => !o.is_published).length;
              return (
                <Link
                  key={c.id}
                  to={`/admin/${categoryKey(c)}`}
                  className={`${panel} group p-5 transition-shadow hover:shadow-card`}
                >
                  <div className="flex items-center gap-3 text-sm font-medium">
                    <span className={`rounded-xl p-2.5 ${accents[i % 3]}`}>
                      <Icon size={20} />
                    </span>
                    {c.name}
                    <ArrowUpRight size={17} className="ml-auto text-ink/40 group-hover:text-green" />
                  </div>
                  <div className="mt-4 flex flex-wrap items-baseline gap-3">
                    <strong className="text-3xl font-medium tabular-nums">{offers.length}</strong>
                    <span className="text-xs text-ink/60">
                      {c.is_published ? `${drafts} draft${drafts === 1 ? '' : 's'}` : 'Category hidden'}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
        {!editor && (!section || category) ? (
          <OfferList
            catalog={catalog}
            categoryId={category?.id}
            onDelete={onDelete}
            onReorder={onReorder}
            busy={busy}
          />
        ) : (
          children
        )}
      </main>
    </div>
  );
}

function OfferList({
  catalog,
  categoryId,
  onDelete,
  onReorder,
  busy,
}: Pick<Props, 'catalog' | 'onDelete' | 'onReorder' | 'busy'> & { categoryId?: string }) {
  const [params, setParams] = useSearchParams();
  const query = params.get('q') || '';
  const filter = params.get('status') || '';
  function change(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true, preventScrollReset: true });
  }
  const offers = catalog.offers.filter((offer) => !categoryId || offer.category_id === categoryId);
  const rows = offers
    .map((offer) => {
      const category = catalog.categories.find((c) => c.id === offer.category_id);
      const group = catalog.groups.find((g) => g.id === offer.service_group_id);
      const status = !offer.is_published
        ? 'Draft'
        : !category?.is_published || (offer.service_group_id && !group?.is_published)
          ? 'Hidden'
          : 'Published';
      const editPath = category ? `/admin/${categoryKey(category)}/${offer.id}` : '/admin';
      return { id: offer.id, name: offer.title, offer, category, group, status, editPath };
    })
    .filter(
      ({ offer, group, status }) =>
        (!filter || status === filter) &&
        `${offer.title} ${group?.name ?? ''}`.toLowerCase().includes(query.trim().toLowerCase()),
    );
  if (!categoryId) rows.sort((a, b) => b.offer.updated_at.localeCompare(a.offer.updated_at));
  const sections = [
    ...catalog.groups.filter((group) => group.category_id === categoryId),
    { id: null, name: 'Ungrouped', is_published: true },
  ]
    .map((group) => ({
      ...group,
      items: rows.filter((row) => row.offer.service_group_id === group.id),
    }))
    .filter((group) => group.items.length > 0);

  async function reorder(groupId: string | null, ids: string[]) {
    if (!categoryId) return;
    // Only replace visible slots when the list is filtered.
    const visible = new Set(ids);
    let index = 0;
    const members = offers.filter((offer) => offer.service_group_id === groupId);
    await onReorder(
      categoryId,
      groupId,
      members.map(({ id }) => (visible.has(id) ? ids[index++] : id)),
    );
  }
  const renderRow = ({ offer, category, group, status, editPath }: (typeof rows)[number]) => (
    <div
      key={offer.id}
      className="flex min-w-0 flex-1 items-center gap-1 px-2 py-4 hover:bg-cream sm:gap-5 sm:pr-6"
    >
      <Link
        className="min-w-0 flex-1 break-words text-sm font-medium hover:text-maroon"
        to={editPath}
        state={{ from: location.pathname + location.search }}
      >
        {offer.title}
        <span className="mt-1 block text-xs font-normal text-ink/55">
          {!categoryId && `${group?.name || category?.name} · `}
          {offer.duration_text || offer.delivery_mode}
          {' · '}
          {[priceLabel(offer.domestic_price, 'INR'), priceLabel(offer.international_price, 'USD')]
            .filter(Boolean)
            .join(' / ') || 'Set price'}
        </span>
      </Link>
      <span
        className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${status === 'Published' ? 'bg-green-50 text-green' : 'bg-gold-50 text-amber-900'}`}
      >
        {status}
      </span>
      <Link
        to={editPath}
        state={{ from: location.pathname + location.search }}
        aria-label={`Edit ${offer.title}`}
        className="p-2 text-xs font-medium text-maroon hover:underline"
      >
        Edit
      </Link>
      {categoryId && (
        <button
          disabled={busy}
          onClick={() => onDelete(offer)}
          aria-label={`Delete ${offer.title}`}
          className="rounded-lg p-2 text-ink/50 hover:bg-maroon-50 hover:text-maroon"
        >
          <Trash2 size={16} />
        </button>
      )}
    </div>
  );
  return (
    <section className={`${panel} overflow-hidden`}>
      {!categoryId ? (
        <h2 className="p-5 font-serif text-2xl font-semibold">Recently updated</h2>
      ) : (
        <div className="flex flex-wrap items-center gap-3 p-4">
          <label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border px-3 py-2.5 text-sm">
            <Search size={17} />
            <input
              aria-label="Search offers"
              disabled={busy}
              type="search"
              className="min-w-0 flex-1 outline-none"
              placeholder="Search offers"
              value={query}
              onChange={(e) => change('q', e.target.value)}
            />
          </label>
          <select
            aria-label="Filter by status"
            disabled={busy}
            className="rounded-xl border bg-white px-3 py-2.5 text-sm"
            value={filter}
            onChange={(e) => change('status', e.target.value)}
          >
            <option value="">All statuses</option>
            <option>Published</option>
            <option>Draft</option>
            <option>Hidden</option>
          </select>
        </div>
      )}
      <div className="divide-y divide-black/[.07] border-t border-black/[.07]">
        {categoryId
          ? sections.map((group) => (
              <section key={group.id ?? 'ungrouped'} aria-label={group.name}>
                <h3 className="flex items-center gap-3 bg-green-50 px-5 py-3 text-sm font-semibold text-green-dark">
                  <FolderTree size={16} aria-hidden />
                  {group.name}
                  {!group.is_published && ' (hidden)'}
                  <span className="ml-auto rounded-full bg-white px-2.5 py-1 text-xs tabular-nums">
                    {group.items.length}
                  </span>
                </h3>
                <div className="divide-y divide-black/[.07]">
                  <SortableCatalogList
                    items={group.items}
                    busy={busy}
                    onReorder={(ids) => reorder(group.id, ids)}
                  >
                    {renderRow}
                  </SortableCatalogList>
                </div>
              </section>
            ))
          : rows.slice(0, 5).map(renderRow)}
        {!rows.length && <p className="p-8 text-center text-sm text-ink/60">No offers found.</p>}
      </div>
    </section>
  );
}
