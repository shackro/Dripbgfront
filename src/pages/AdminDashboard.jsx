import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  BadgePercent, CircleDollarSign, ExternalLink, LayoutGrid, LogOut, Search, ShieldCheck, UserPlus, Users,
} from 'lucide-react';
import {
  clearStaffSession,
  createStaffAccount,
  fetchAdminDarajaSettings,
  fetchAdminCmsSettings,
  fetchAdminPromotions,
  fetchAdminShowcase,
  fetchInventory,
  fetchPaymentLedger,
  fetchStaffAccounts,
  saveAdminDarajaSettings,
  saveAdminCmsSettings,
  saveAdminPromotion,
  updateAdminShowcase,
  updateInventory,
  updateStaffAccess,
  updateStaffAccount,
} from '@/api/operations';
import { useCurrency } from '@/context/CurrencyContext';

const TABS = [
  { id: 'stock', label: 'Menu availability', icon: LayoutGrid },
  { id: 'showcase', label: 'Homepage showcase', icon: LayoutGrid },
  { id: 'promos', label: 'Promotions', icon: BadgePercent },
  { id: 'ledger', label: 'Payment records', icon: CircleDollarSign },
  { id: 'daraja', label: 'M-Pesa Daraja', icon: ShieldCheck },
  { id: 'cms', label: 'CMS access', icon: ShieldCheck },
  { id: 'staff', label: 'Staff accounts', icon: Users },
];

const EMPTY_PROMOTION = { title: '', description: '', imageUrl: '', active: true };
const EMPTY_DARAJA = {
  consumerKey: '',
  consumerSecret: '',
  passkey: '',
  shortcode: '',
  accountType: 'paybill',
  environment: 'sandbox',
  callbackUrl: '',
};
const cmsAdminUrl = import.meta.env.VITE_STRAPI_URL?.trim().replace(/\/+$/, '');

function defaultWorkScreensForRole(role) {
  if (role === 'manager') return ['admin', 'staff', 'kitchen'];
  if (role === 'admin') return ['admin'];
  return role === 'kitchen' ? ['kitchen'] : ['staff'];
}

export default function AdminDashboard({ cmsOnly = false }) {
  const navigate = useNavigate();
  const { format } = useCurrency();
  const [activeTab, setActiveTab] = useState(cmsOnly ? 'cms' : 'stock');
  const [inventory, setInventory] = useState([]);
  const [inventoryDrafts, setInventoryDrafts] = useState({});
  const [showcase, setShowcase] = useState([]);
  const [showcaseDrafts, setShowcaseDrafts] = useState({});
  const [promotions, setPromotions] = useState([]);
  const [ledger, setLedger] = useState([]);
  const [staff, setStaff] = useState([]);
  const [staffAccessDrafts, setStaffAccessDrafts] = useState({});
  const [searchQuery, setSearchQuery] = useState('');
  const [promotionForm, setPromotionForm] = useState(EMPTY_PROMOTION);
  const [darajaSettings, setDarajaSettings] = useState({ configured: false });
  const [darajaForm, setDarajaForm] = useState(EMPTY_DARAJA);
  const [cmsSettings, setCmsSettings] = useState({
    configured: false,
    tokenConfigured: false,
    apiBaseUrl: '',
    source: 'none',
  });
  const [cmsConnectionVerified, setCmsConnectionVerified] = useState(false);
  const [cmsForm, setCmsForm] = useState({ apiBaseUrl: '', apiToken: '' });
  const [staffForm, setStaffForm] = useState({
    email: '',
    displayName: '',
    role: 'cashier',
    password: '',
    workScreens: ['staff'],
  });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState('');

  const refresh = useCallback(async (signal) => {
    try {
      const [nextInventory, nextShowcase, nextPromotions, nextLedger, nextStaff, nextDaraja] = await Promise.all([
        fetchInventory({ signal }),
        fetchAdminShowcase({ signal }),
        fetchAdminPromotions({ signal }),
        fetchPaymentLedger({ signal }),
        fetchStaffAccounts({ signal }),
        fetchAdminDarajaSettings({ signal }),
      ]);
      setInventory(nextInventory);
      setInventoryDrafts((current) => Object.fromEntries(nextInventory.map((item) => [item.id, current[item.id] ?? {
        stockQuantity: item.stockQuantity == null ? '' : String(item.stockQuantity),
        parLevel: item.parLevel == null ? '' : String(item.parLevel),
      }])));
      setShowcase(nextShowcase);
      setShowcaseDrafts((current) => Object.fromEntries(nextShowcase.map((slide) => [
        slide.documentId,
        current[slide.documentId] ?? slide,
      ])));
      setPromotions(nextPromotions);
      setLedger(nextLedger);
      setStaff(nextStaff);
      setStaffAccessDrafts((current) => Object.fromEntries(nextStaff.map((member) => [member.id, current[member.id] ?? {
        role: member.role,
        workScreens: member.workScreens,
      }])));
      setDarajaSettings(nextDaraja);
      setDarajaForm((current) => ({
        ...current,
        shortcode: current.shortcode || nextDaraja.shortcode,
        accountType: current.shortcode ? current.accountType : nextDaraja.accountType,
        environment: current.shortcode ? current.environment : nextDaraja.environment,
        callbackUrl: current.callbackUrl || nextDaraja.callbackUrl,
      }));
      setError('');
    } catch (requestError) {
      if (requestError.name !== 'AbortError') setError(requestError.message);
    }
  }, []);

  useEffect(() => {
    if (cmsOnly) return undefined;
    const controller = new AbortController();
    refresh(controller.signal);
    const pollId = window.setInterval(() => refresh(controller.signal), 30000);
    return () => {
      controller.abort();
      window.clearInterval(pollId);
    };
  }, [refresh, cmsOnly]);

  useEffect(() => {
    const controller = new AbortController();
    fetchAdminCmsSettings({ signal: controller.signal })
      .then((settings) => {
        setCmsSettings(settings);
        setCmsForm((current) => ({
          ...current,
          apiBaseUrl: current.apiBaseUrl || settings.apiBaseUrl,
        }));
      })
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError(requestError.message);
      });
    return () => controller.abort();
  }, []);

  const filteredInventory = useMemo(() => inventory.filter((item) => (
    item.name.toLowerCase().includes(searchQuery.trim().toLowerCase())
  )), [inventory, searchQuery]);
  const paidTotal = ledger.reduce((sum, payment) => sum + payment.amount, 0);

  const toggleAvailability = async (item) => {
    setBusyId(item.id);
    try {
      const result = await updateInventory(item.id, { isAvailable: !item.isAvailable });
      setInventory((current) => current.map((entry) => entry.id === result.id
        ? { ...entry, ...result }
        : entry));
      setNotice(`${result.name} is now ${result.isAvailable ? 'available' : 'unavailable'} on the menu.`);
      setError('');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyId('');
    }
  };

  const saveInventory = async (item) => {
    const draft = inventoryDrafts[item.id];
    const stockQuantity = draft.stockQuantity === '' ? null : Number(draft.stockQuantity);
    const parLevel = draft.parLevel === '' ? null : Number(draft.parLevel);
    if (
      (stockQuantity !== null && (!Number.isInteger(stockQuantity) || stockQuantity < 0))
      || (parLevel !== null && (!Number.isInteger(parLevel) || parLevel < 0))
    ) {
      setError('Stock and par levels must be whole numbers greater than or equal to zero.');
      return;
    }
    setBusyId(item.id);
    try {
      const result = await updateInventory(item.id, { stockQuantity, parLevel });
      setInventory((current) => current.map((entry) => entry.id === result.id ? { ...entry, ...result } : entry));
      setInventoryDrafts((current) => ({
        ...current,
        [item.id]: {
          stockQuantity: result.stockQuantity == null ? '' : String(result.stockQuantity),
          parLevel: result.parLevel == null ? '' : String(result.parLevel),
        },
      }));
      setNotice(result.stockQuantity === 0
        ? `${result.name} has reached zero stock and was automatically 86'd from the menu.`
        : `${result.name} stock settings saved.`);
      setError('');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyId('');
    }
  };

  const saveShowcaseSlide = async (slide) => {
    setBusyId(`showcase-${slide.documentId}`);
    try {
      const updated = await updateAdminShowcase(slide.documentId, showcaseDrafts[slide.documentId]);
      setShowcase((current) => current.map((entry) => entry.documentId === updated.documentId ? updated : entry));
      setShowcaseDrafts((current) => ({ ...current, [updated.documentId]: updated }));
      setNotice(`Homepage slide “${updated.tabLabel}” was saved and published.`);
      setError('');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyId('');
    }
  };

  const setShowcaseField = (slide, field, value) => {
    setShowcaseDrafts((current) => ({
      ...current,
      [slide.documentId]: { ...current[slide.documentId], [field]: value },
    }));
  };

  const togglePromotion = async (promotion) => {
    setBusyId(promotion.id);
    try {
      const updated = await saveAdminPromotion({ active: !promotion.active }, promotion.id);
      setPromotions((current) => current.map((entry) => entry.id === updated.id ? updated : entry));
      setNotice(`${updated.title} is ${updated.active ? 'active' : 'paused'}.`);
      setError('');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyId('');
    }
  };

  const createPromotion = async (event) => {
    event.preventDefault();
    setBusyId('promotion-form');
    try {
      const created = await saveAdminPromotion({
        ...promotionForm,
        imageUrl: promotionForm.imageUrl.trim() || null,
      });
      setPromotions((current) => [...current, created]);
      setPromotionForm(EMPTY_PROMOTION);
      setNotice('Promotion saved. Active promotions are available through the public menu API.');
      setError('');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyId('');
    }
  };

  const createStaff = async (event) => {
    event.preventDefault();
    setBusyId('staff-form');
    try {
      const created = await createStaffAccount(staffForm);
      setStaff((current) => [...current, created]);
      setStaffForm({ email: '', displayName: '', role: 'cashier', password: '', workScreens: ['staff'] });
      setNotice(`Account created for ${created.displayName}. Share the password securely.`);
      setError('');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyId('');
    }
  };

  const saveDaraja = async (event) => {
    event.preventDefault();
    setBusyId('daraja-form');
    try {
      const settings = await saveAdminDarajaSettings({
        ...darajaForm,
        consumerKey: darajaForm.consumerKey.trim() || undefined,
        consumerSecret: darajaForm.consumerSecret.trim() || undefined,
        passkey: darajaForm.passkey.trim() || undefined,
      });
      setDarajaSettings(settings);
      setDarajaForm((current) => ({
        ...current,
        consumerKey: '',
        consumerSecret: '',
        passkey: '',
      }));
      setNotice('Daraja settings saved securely. Credential values are not returned to the browser.');
      setError('');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyId('');
    }
  };

  const saveCmsSettings = async (event) => {
    event.preventDefault();
    setBusyId('cms-form');
    try {
      const settings = await saveAdminCmsSettings({
        apiBaseUrl: cmsForm.apiBaseUrl.trim(),
        apiToken: cmsForm.apiToken.trim() || undefined,
      });
      setCmsSettings(settings);
      setCmsForm((current) => ({ ...current, apiBaseUrl: settings.apiBaseUrl, apiToken: '' }));
      setCmsConnectionVerified(true);
      setNotice('CMS connection verified and settings saved. The API token is encrypted and will not be shown again.');
      setError('');
    } catch (requestError) {
      setCmsConnectionVerified(false);
      setError(requestError.message);
    } finally {
      setBusyId('');
    }
  };

  const toggleStaffActive = async (member) => {
    setBusyId(member.id);
    try {
      const updated = await updateStaffAccount(member.id, !member.active);
      setStaff((current) => current.map((entry) => entry.id === updated.id ? updated : entry));
      setNotice(`${updated.displayName}'s account is ${updated.active ? 'active' : 'disabled'}.`);
      setError('');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyId('');
    }
  };

  const saveStaffAccess = async (member) => {
    const draft = staffAccessDrafts[member.id] ?? member;
    const access = draft.role === 'manager' ? { role: 'manager' } : draft;
    setBusyId(`access-${member.id}`);
    try {
      const updated = await updateStaffAccess(member.id, access);
      setStaff((current) => current.map((entry) => entry.id === updated.id ? updated : entry));
      setStaffAccessDrafts((current) => ({
        ...current,
        [updated.id]: { role: updated.role, workScreens: updated.workScreens },
      }));
      setNotice(`${updated.displayName}'s role and work-screen access were updated.`);
      setError('');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyId('');
    }
  };

  const logout = () => {
    clearStaffSession();
    navigate('/staff/login', { replace: true });
  };

  return (
    <main className="min-h-screen bg-[#09090b] p-4 text-white md:p-6">
      <div className="mx-auto flex max-w-[1500px] flex-col gap-5">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/90 px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-pink-500 text-white">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-lg font-black uppercase tracking-tight">
                {cmsOnly ? 'Strapi CMS access' : 'Manager control tower'}
              </h1>
              <p className="mt-1 text-xs text-zinc-400">
                {cmsOnly ? 'Manage the encrypted Strapi connection for this restaurant.' : 'Connected to Drip Burgers operations data'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {cmsAdminUrl && (
              <a href={`${cmsAdminUrl}/admin`} className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 px-3 py-2 text-xs font-bold hover:border-pink-400">
                <ExternalLink className="h-4 w-4" /> Menu content
              </a>
            )}
            <button type="button" onClick={logout} className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 px-3 py-2 text-xs font-bold hover:border-pink-400">
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </div>
        </header>

        {error && <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">{error}</p>}
        {notice && <p role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">{notice}</p>}

        {!cmsOnly && (
          <nav role="tablist" aria-label="Manager dashboard sections" className="flex w-full flex-wrap gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-2">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                id={`admin-tab-${id}`}
                role="tab"
                aria-selected={activeTab === id}
                aria-controls="admin-tab-panel"
                onClick={() => setActiveTab(id)}
                className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-xs font-black uppercase tracking-wide transition-colors ${
                  activeTab === id ? 'bg-pink-500 text-white shadow-lg shadow-pink-500/20' : 'text-zinc-400 hover:bg-zinc-800 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" /> {label}
              </button>
            ))}
          </nav>
        )}

        <motion.section
          key={activeTab}
          id="admin-tab-panel"
          role="tabpanel"
          aria-labelledby={cmsOnly ? undefined : `admin-tab-${activeTab}`}
          aria-label={cmsOnly ? 'Strapi CMS settings' : undefined}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 md:p-6"
        >
          {activeTab === 'stock' && (
            <section className="space-y-5">
              <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
                <div>
                  <h2 className="text-sm font-black uppercase tracking-widest text-zinc-200">Menu availability</h2>
                  <p className="mt-1 text-xs text-zinc-500">Availability changes are saved and reflected in the customer menu and checkout.</p>
                </div>
                <label className="relative block w-full md:max-w-xs">
                  <span className="sr-only">Search menu items</span>
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                  <input type="search" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Search menu items" className="w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-zinc-500 focus:border-pink-500 focus:outline-none" />
                </label>
              </div>
              <div className="space-y-2">
                {filteredInventory.map((item) => (
                  <div key={item.id} className={`flex flex-wrap items-center justify-between gap-4 rounded-xl border p-4 ${item.isAvailable ? 'border-zinc-800 bg-zinc-950' : 'border-zinc-800/60 bg-zinc-950/60'}`}>
                    <div className="flex min-w-0 items-center gap-3">
                      <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${item.isAvailable ? 'bg-emerald-400' : 'bg-rose-400'}`} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold">{item.name}</p>
                        <p className="mt-1 text-[10px] uppercase tracking-wide text-zinc-500">{item.category} · {format(item.price)}</p>
                        {item.stockQuantity === 0 && <p className="mt-1 text-[10px] font-bold uppercase text-rose-300">Zero stock · auto-86'd</p>}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-end gap-2">
                      <label className="text-[9px] font-bold uppercase tracking-wide text-zinc-500">
                        Stock
                        <input
                          type="number"
                          min="0"
                          step="1"
                          value={inventoryDrafts[item.id]?.stockQuantity ?? ''}
                          onChange={(event) => setInventoryDrafts((current) => ({
                            ...current,
                            [item.id]: { ...current[item.id], stockQuantity: event.target.value },
                          }))}
                          aria-label={`${item.name} stock quantity`}
                          placeholder="Untracked"
                          className="mt-1 block w-24 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-2 text-sm text-white"
                        />
                      </label>
                      <label className="text-[9px] font-bold uppercase tracking-wide text-zinc-500">
                        Par level
                        <input
                          type="number"
                          min="0"
                          step="1"
                          value={inventoryDrafts[item.id]?.parLevel ?? ''}
                          onChange={(event) => setInventoryDrafts((current) => ({
                            ...current,
                            [item.id]: { ...current[item.id], parLevel: event.target.value },
                          }))}
                          aria-label={`${item.name} par level`}
                          placeholder="Not set"
                          className="mt-1 block w-24 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-2 text-sm text-white"
                        />
                      </label>
                      <button type="button" disabled={busyId === item.id} onClick={() => saveInventory(item)} className="rounded-lg border border-zinc-700 px-3 py-2 text-xs font-black uppercase hover:border-pink-400 disabled:opacity-50">
                        {busyId === item.id ? 'Saving…' : 'Save stock'}
                      </button>
                      <button type="button" disabled={busyId === item.id || (!item.isAvailable && item.stockQuantity === 0)} aria-pressed={item.isAvailable} onClick={() => toggleAvailability(item)} className={`rounded-lg px-3 py-2 text-xs font-black uppercase disabled:opacity-50 ${item.isAvailable ? 'text-emerald-300 hover:bg-emerald-500/10' : 'text-rose-300 hover:bg-rose-500/10'}`}>
                        {busyId === item.id ? 'Saving…' : item.isAvailable ? 'Available' : 'Unavailable'}
                      </button>
                    </div>
                  </div>
                ))}
                {filteredInventory.length === 0 && <p className="rounded-xl border border-dashed border-zinc-700 py-8 text-center text-sm text-zinc-500">No menu items match “{searchQuery}”.</p>}
              </div>
            </section>
          )}

          {activeTab === 'showcase' && (
            <section className="space-y-5">
              <div>
                <h2 className="text-sm font-black uppercase tracking-widest text-zinc-200">Homepage showcase</h2>
                <p className="mt-1 text-xs text-zinc-500">Edit copy, media and timing. Saving publishes the slide to the customer homepage.</p>
              </div>
              {showcase.map((slide) => {
                const draft = showcaseDrafts[slide.documentId] ?? slide;
                const field = (name, label, options = {}) => (
                  <label className={`block space-y-1 text-[10px] font-bold uppercase tracking-wide text-zinc-500 ${options.className ?? ''}`}>
                    <span>{label}</span>
                    <input
                      type={options.type ?? 'text'}
                      min={options.min}
                      max={options.max}
                      value={draft[name] ?? ''}
                      onChange={(event) => setShowcaseField(
                        slide,
                        name,
                        options.type === 'number' ? Number(event.target.value) : event.target.value,
                      )}
                      className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm font-normal normal-case tracking-normal text-white"
                    />
                  </label>
                );
                const selectField = (name, label, options, className = '') => (
                  <label className={`block space-y-1 text-[10px] font-bold uppercase tracking-wide text-zinc-500 ${className}`}>
                    <span>{label}</span>
                    <select
                      value={draft[name]}
                      onChange={(event) => setShowcaseField(slide, name, event.target.value)}
                      className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm font-normal normal-case tracking-normal text-white"
                    >
                      {options.map((option) => <option key={option} value={option}>{option.replaceAll('-', ' ')}</option>)}
                    </select>
                  </label>
                );
                return (
                  <article key={slide.documentId} className="space-y-4 rounded-xl border border-zinc-800 bg-zinc-950 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-black">{slide.tabLabel || 'Homepage slide'}</h3>
                        <p className="mt-1 text-[10px] text-zinc-500">Content ID: {slide.documentId}</p>
                      </div>
                      <label className="flex items-center gap-2 text-xs font-bold">
                        <input type="checkbox" checked={draft.isActive} onChange={(event) => setShowcaseField(slide, 'isActive', event.target.checked)} />
                        Published / active
                      </label>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {field('tabLabel', 'Tab label')}
                      {field('badge', 'Badge')}
                      {field('headline', 'Headline')}
                      {field('highlightWord', 'Highlighted word')}
                      {field('priceOrTag', 'Price or tag')}
                      {field('ctaLabel', 'Button label')}
                      {field('buttonLink', 'Button link')}
                      {field('scrollTargetId', 'Scroll target ID')}
                      {field('mediaUrl', 'Media URL', { className: 'sm:col-span-2' })}
                      {field('autoPlaySeconds', 'Auto-advance seconds', { type: 'number', min: 3, max: 30 })}
                      {field('sortOrder', 'Display order', { type: 'number', min: 0 })}
                      {selectField('visualType', 'Visual type', ['image', 'video'])}
                      {selectField('accentColor', 'Accent color', ['amber', 'pink', 'lime', 'sky'])}
                      {selectField('heightPreset', 'Section height', ['compact', 'standard', 'tall'])}
                      {selectField('layout', 'Media placement', ['media-left', 'media-right'])}
                      <label className="flex items-center gap-2 self-end pb-2 text-xs font-bold text-zinc-300">
                        <input type="checkbox" checked={draft.pauseOnHover} onChange={(event) => setShowcaseField(slide, 'pauseOnHover', event.target.checked)} />
                        Pause on hover
                      </label>
                      <label className="block space-y-1 text-[10px] font-bold uppercase tracking-wide text-zinc-500 sm:col-span-2 lg:col-span-3">
                        <span>Description</span>
                        <textarea
                          rows={3}
                          maxLength={2000}
                          value={draft.description}
                          onChange={(event) => setShowcaseField(slide, 'description', event.target.value)}
                          className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm font-normal normal-case tracking-normal text-white"
                        />
                      </label>
                    </div>
                    <button type="button" disabled={busyId === `showcase-${slide.documentId}`} onClick={() => saveShowcaseSlide(slide)} className="rounded-lg bg-pink-500 px-4 py-2.5 text-xs font-black uppercase text-white disabled:opacity-50">
                      {busyId === `showcase-${slide.documentId}` ? 'Publishing…' : 'Save and publish slide'}
                    </button>
                  </article>
                );
              })}
              {showcase.length === 0 && <p className="rounded-xl border border-dashed border-zinc-700 py-8 text-center text-sm text-zinc-500">No published showcase slides were found for this restaurant.</p>}
            </section>
          )}

          {activeTab === 'promos' && (
            <section className="space-y-5">
              <div>
                <h2 className="text-sm font-black uppercase tracking-widest text-zinc-200">Promotion manager</h2>
                <p className="mt-1 text-xs text-zinc-500">Active records are published to the public menu feed. Discounts/pricing are not applied by this promotion list.</p>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                {promotions.map((promotion) => (
                  <article key={promotion.id} className="flex flex-col justify-between gap-4 rounded-xl border border-zinc-800 bg-zinc-950 p-5">
                    {promotion.imageUrl && (
                      <img
                        src={promotion.imageUrl}
                        alt={promotion.title}
                        loading="lazy"
                        className="aspect-[16/9] w-full rounded-lg object-cover"
                        onError={(event) => {
                          event.currentTarget.hidden = true;
                        }}
                      />
                    )}
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="text-sm font-black">{promotion.title}</h3>
                        <span className={`shrink-0 rounded-full border px-2 py-1 text-[9px] font-black uppercase ${promotion.active ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300' : 'border-zinc-700 bg-zinc-800 text-zinc-400'}`}>{promotion.active ? 'Active' : 'Paused'}</span>
                      </div>
                      {promotion.description && <p className="mt-2 text-xs text-zinc-400">{promotion.description}</p>}
                    </div>
                    <button type="button" disabled={busyId === promotion.id} onClick={() => togglePromotion(promotion)} className="w-full rounded-xl border border-zinc-700 px-3 py-2.5 text-xs font-black uppercase disabled:opacity-50">
                      {busyId === promotion.id ? 'Saving…' : promotion.active ? 'Pause promotion' : 'Activate promotion'}
                    </button>
                  </article>
                ))}
                {promotions.length === 0 && <p className="rounded-xl border border-dashed border-zinc-700 py-8 text-center text-sm text-zinc-500">No promotions have been created.</p>}
              </div>
              <form onSubmit={createPromotion} className="grid gap-3 rounded-xl border border-zinc-800 bg-zinc-950 p-4 md:grid-cols-2">
                <h3 className="md:col-span-2 text-xs font-black uppercase tracking-widest">Create promotion</h3>
                <input required maxLength={160} value={promotionForm.title} onChange={(event) => setPromotionForm({ ...promotionForm, title: event.target.value })} placeholder="Promotion title" className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm" />
                <input type="url" maxLength={2000} value={promotionForm.imageUrl} onChange={(event) => setPromotionForm({ ...promotionForm, imageUrl: event.target.value })} placeholder="Image URL (optional)" aria-label="Promotion image URL" className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm" />
                <textarea maxLength={2000} value={promotionForm.description} onChange={(event) => setPromotionForm({ ...promotionForm, description: event.target.value })} placeholder="Description" rows={2} className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm md:col-span-2" />
                <button type="submit" disabled={busyId === 'promotion-form'} className="rounded-lg bg-pink-500 px-4 py-2.5 text-xs font-black uppercase text-white disabled:opacity-50 md:col-span-2">{busyId === 'promotion-form' ? 'Saving…' : 'Save promotion'}</button>
              </form>
            </section>
          )}

          {activeTab === 'ledger' && (
            <section className="space-y-5">
              <div className="flex flex-col justify-between gap-3 md:flex-row md:items-end">
                <div>
                  <h2 className="text-sm font-black uppercase tracking-widest text-zinc-200">Payment ledger</h2>
                  <p className="mt-1 text-xs text-zinc-500">Staff-recorded cash/manual M-Pesa and Daraja-confirmed STK payments.</p>
                </div>
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 md:text-right">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-emerald-300">Recorded total</p>
                  <p className="mt-1 font-mono text-xl font-black text-emerald-300">{format(paidTotal)}</p>
                </div>
              </div>
              <div className="overflow-x-auto rounded-xl border border-zinc-800">
                <table className="w-full min-w-[720px] text-left">
                  <thead className="bg-zinc-950 text-[9px] font-black uppercase tracking-widest text-zinc-500">
                    <tr><th className="px-3 py-3">Order</th><th className="px-3 py-3">Recorded</th><th className="px-3 py-3">Customer</th><th className="px-3 py-3">Amount</th><th className="px-3 py-3">Method / receipt</th><th className="px-3 py-3">Staff</th></tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/80 bg-zinc-900/40 text-xs">
                    {ledger.map((payment) => (
                      <tr key={payment.id}>
                        <td className="whitespace-nowrap px-3 py-3 font-mono font-bold">{payment.orderId}</td>
                        <td className="whitespace-nowrap px-3 py-3 text-zinc-400">{new Date(payment.recordedAt).toLocaleString()}</td>
                        <td className="px-3 py-3">{payment.customerName}<span className="block text-zinc-500">{payment.customerPhone}</span></td>
                        <td className="whitespace-nowrap px-3 py-3 font-mono font-bold text-amber-300">{format(payment.amount)}</td>
                        <td className="px-3 py-3">{payment.method === 'manual_mpesa' ? 'Manual M-Pesa' : payment.method === 'stk_push' ? 'Daraja STK' : 'Cash'}<span className="block font-mono text-zinc-500">{payment.receiptReference || '—'}</span></td>
                        <td className="px-3 py-3 text-zinc-400">{payment.recordedBy || 'Daraja callback'}</td>
                      </tr>
                    ))}
                    {ledger.length === 0 && <tr><td colSpan="6" className="px-3 py-8 text-center text-zinc-500">No payments have been recorded.</td></tr>}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {activeTab === 'daraja' && (
            <section className="space-y-5">
              <div>
                <h2 className="text-sm font-black uppercase tracking-widest text-zinc-200">Safaricom Daraja STK Push</h2>
                <p className="mt-1 text-xs leading-relaxed text-zinc-500">
                  Add the Daraja app credentials for this restaurant. Secret fields are encrypted before storage and are never shown again after saving.
                </p>
              </div>
              <div className={`rounded-xl border p-3 text-xs ${darajaSettings.configured ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200' : 'border-amber-500/30 bg-amber-500/10 text-amber-200'}`}>
                {darajaSettings.configured
                  ? `Daraja is configured (${darajaSettings.environment}). Replace credentials only if they have changed.`
                  : 'Daraja is not configured. Customers can use manual M-Pesa until these settings are saved.'}
              </div>
              <form onSubmit={saveDaraja} className="grid gap-3 rounded-xl border border-zinc-800 bg-zinc-950 p-4 md:grid-cols-2">
                <label className="space-y-1 text-xs font-semibold">
                  <span>Consumer key</span>
                  <input required={!darajaSettings.configured} autoComplete="new-password" type="password" maxLength={512} value={darajaForm.consumerKey} onChange={(event) => setDarajaForm({ ...darajaForm, consumerKey: event.target.value })} placeholder={darajaSettings.configured ? 'Saved securely; leave blank to keep current' : 'Daraja consumer key'} className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-sm" />
                </label>
                <label className="space-y-1 text-xs font-semibold">
                  <span>Consumer secret</span>
                  <input required={!darajaSettings.configured} autoComplete="new-password" type="password" maxLength={512} value={darajaForm.consumerSecret} onChange={(event) => setDarajaForm({ ...darajaForm, consumerSecret: event.target.value })} placeholder={darajaSettings.configured ? 'Saved securely; leave blank to keep current' : 'Daraja consumer secret'} className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-sm" />
                </label>
                <label className="space-y-1 text-xs font-semibold">
                  <span>Passkey</span>
                  <input required={!darajaSettings.configured} autoComplete="new-password" type="password" maxLength={512} value={darajaForm.passkey} onChange={(event) => setDarajaForm({ ...darajaForm, passkey: event.target.value })} placeholder={darajaSettings.configured ? 'Saved securely; leave blank to keep current' : 'Daraja STK passkey'} className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-sm" />
                </label>
                <label className="space-y-1 text-xs font-semibold">
                  <span>Business shortcode</span>
                  <input required inputMode="numeric" pattern="[0-9]{5,10}" maxLength={10} value={darajaForm.shortcode} onChange={(event) => setDarajaForm({ ...darajaForm, shortcode: event.target.value })} placeholder="Till or PayBill number" className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-sm" />
                </label>
                <label className="space-y-1 text-xs font-semibold">
                  <span>Business type</span>
                  <select value={darajaForm.accountType} onChange={(event) => setDarajaForm({ ...darajaForm, accountType: event.target.value })} className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-sm">
                    <option value="paybill">PayBill</option>
                    <option value="till">Buy Goods Till</option>
                  </select>
                </label>
                <label className="space-y-1 text-xs font-semibold">
                  <span>Daraja environment</span>
                  <select value={darajaForm.environment} onChange={(event) => setDarajaForm({ ...darajaForm, environment: event.target.value })} className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-sm">
                    <option value="sandbox">Sandbox</option>
                    <option value="production">Production</option>
                  </select>
                </label>
                <label className="space-y-1 text-xs font-semibold md:col-span-2">
                  <span>Public HTTPS callback URL</span>
                  <input required type="url" pattern="https://.+" maxLength={1000} value={darajaForm.callbackUrl} onChange={(event) => setDarajaForm({ ...darajaForm, callbackUrl: event.target.value })} placeholder="https://api.example.com/api/v1/payments/daraja/callback" className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-sm" />
                  <span className="block font-normal text-zinc-500">Use the full public endpoint ending in /api/v1/payments/daraja/callback. The backend must be reachable here for Safaricom callbacks.</span>
                </label>
                <p className="text-[11px] leading-relaxed text-zinc-500 md:col-span-2">
                  Credentials are encrypted using the backend’s STAFF_JWT_SECRET. If that server secret is rotated, re-enter Daraja credentials here.
                </p>
                <button type="submit" disabled={busyId === 'daraja-form'} className="rounded-lg bg-pink-500 px-4 py-2.5 text-xs font-black uppercase text-white disabled:opacity-50 md:col-span-2">
                  {busyId === 'daraja-form' ? 'Saving securely…' : 'Save Daraja settings'}
                </button>
              </form>
            </section>
          )}

          {activeTab === 'cms' && (
            <section className="space-y-5">
              <div>
                <h2 className="text-sm font-black uppercase tracking-widest text-zinc-200">Strapi CMS access</h2>
                <p className="mt-1 text-xs leading-relaxed text-zinc-500">
                  Manage the server-side CMS connection used for menu inventory and homepage content. Managers and CMS admins can change these settings.
                </p>
              </div>
              <div className={`rounded-xl border p-3 text-xs ${cmsConnectionVerified ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200' : 'border-amber-500/30 bg-amber-500/10 text-amber-200'}`}>
                {cmsConnectionVerified
                  ? 'CMS connection verified for menu reads. The token is stored securely and is not displayed.'
                  : cmsSettings.configured && cmsSettings.tokenConfigured
                    ? `CMS settings are present (${cmsSettings.source}), but the connection is unverified. Verify and save to test the token.`
                    : 'CMS API URL or API token is not configured.'}
              </div>
              <form onSubmit={saveCmsSettings} className="grid gap-3 rounded-xl border border-zinc-800 bg-zinc-950 p-4">
                <label className="space-y-1 text-xs font-semibold">
                  <span>Strapi REST API base URL</span>
                  <input
                    required
                    type="url"
                    maxLength={512}
                    value={cmsForm.apiBaseUrl}
                    onChange={(event) => {
                      setCmsConnectionVerified(false);
                      setCmsForm({ ...cmsForm, apiBaseUrl: event.target.value });
                    }}
                    placeholder="https://your-cms.example/api"
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-sm"
                  />
                  <span className="block font-normal text-zinc-500">Use an HTTPS URL ending in /api. Localhost is allowed for development.</span>
                </label>
                <label className="space-y-1 text-xs font-semibold">
                  <span>Strapi API token</span>
                  <input
                    required={!cmsSettings.tokenConfigured}
                    autoComplete="new-password"
                    type="password"
                    maxLength={2048}
                    value={cmsForm.apiToken}
                    onChange={(event) => {
                      setCmsConnectionVerified(false);
                      setCmsForm({ ...cmsForm, apiToken: event.target.value });
                    }}
                    placeholder={cmsSettings.tokenConfigured ? 'Configured securely; enter a new token to rotate it' : 'Paste the Strapi API token'}
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-sm"
                  />
                  <span className="block font-normal text-zinc-500">Create a token in Strapi Admin under Settings → API Tokens. Use custom scope with find and update on Menu Item and Homepage Showcase Slide. The token is encrypted by the backend and never sent back to this page.</span>
                </label>
                <p className="text-[11px] leading-relaxed text-zinc-500">
                  Create a separate token for each Strapi instance. Encryption uses the backend STAFF_JWT_SECRET; rotating that server secret requires entering the token again. Saving credentials does not grant extra permissions inside Strapi.
                </p>
                <p className="text-[11px] leading-relaxed text-zinc-500">
                  Saving first verifies the token can read Menu Items. Rejected credentials are not stored.
                </p>
                <button type="submit" disabled={busyId === 'cms-form'} className="rounded-lg bg-pink-500 px-4 py-2.5 text-xs font-black uppercase text-white disabled:opacity-50">
                  {busyId === 'cms-form' ? 'Verifying and saving…' : 'Verify & save CMS settings'}
                </button>
              </form>
            </section>
          )}

          {activeTab === 'staff' && (
            <section className="space-y-5">
              <div>
                <h2 className="text-sm font-black uppercase tracking-widest text-zinc-200">Staff access</h2>
                <p className="mt-1 text-xs text-zinc-500">Create role-based accounts with a username or work email. Passwords must contain at least 12 characters.</p>
              </div>
              <div className="space-y-2">
                {staff.map((member) => (
                  <article key={member.id} className="space-y-4 rounded-xl border border-zinc-800 bg-zinc-950 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-bold">{member.displayName}</p>
                        <p className="mt-1 text-xs text-zinc-400">{member.email} · {member.role} · {member.active ? 'Active' : 'Disabled'}</p>
                      </div>
                      <button type="button" disabled={busyId === member.id} onClick={() => toggleStaffActive(member)} className={`rounded-lg px-3 py-2 text-xs font-black uppercase disabled:opacity-50 ${member.active ? 'text-rose-300 hover:bg-rose-500/10' : 'text-emerald-300 hover:bg-emerald-500/10'}`}>
                        {busyId === member.id ? 'Saving…' : member.active ? 'Disable account' : 'Enable account'}
                      </button>
                    </div>
                    <div className="flex flex-wrap items-end gap-4 border-t border-zinc-800 pt-4">
                      <label className="space-y-1 text-[10px] font-bold uppercase tracking-wide text-zinc-500">
                        Role
                        <select
                          value={(staffAccessDrafts[member.id] ?? member).role}
                          onChange={(event) => {
                            const role = event.target.value;
                            setStaffAccessDrafts((current) => ({
                              ...current,
                              [member.id]: {
                                role,
                                workScreens: defaultWorkScreensForRole(role),
                              },
                            }));
                          }}
                          className="block rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs text-white"
                        >
                          <option value="cashier">Cashier</option>
                          <option value="kitchen">Kitchen</option>
                          <option value="admin">CMS admin</option>
                          <option value="manager">Manager</option>
                        </select>
                      </label>
                      <fieldset className="flex flex-wrap gap-3">
                        <legend className="mb-2 text-[10px] font-bold uppercase tracking-wide text-zinc-500">Work screens</legend>
                        {((staffAccessDrafts[member.id] ?? member).role === 'admin' ? ['admin'] : ['staff', 'kitchen']).map((screen) => {
                          const draft = staffAccessDrafts[member.id] ?? member;
                          const checked = draft.role === 'manager' || draft.workScreens?.includes(screen);
                          return (
                            <label key={screen} className="flex items-center gap-2 text-xs capitalize text-zinc-300">
                              <input
                                type="checkbox"
                                checked={Boolean(checked)}
                                disabled={draft.role === 'manager' || draft.role === 'admin' || (checked && (draft.workScreens ?? []).length === 1)}
                                onChange={(event) => {
                                  const screens = draft.workScreens ?? [];
                                  const workScreens = event.target.checked
                                    ? [...new Set([...screens, screen])]
                                    : screens.filter((entry) => entry !== screen);
                                  setStaffAccessDrafts((current) => ({
                                    ...current,
                                    [member.id]: { ...draft, workScreens },
                                  }));
                                }}
                              />
                              {screen === 'admin' ? 'CMS settings' : screen === 'staff' ? 'Staff / orders' : 'Kitchen'}
                            </label>
                          );
                        })}
                      </fieldset>
                      <button
                        type="button"
                        disabled={busyId === `access-${member.id}`}
                        onClick={() => saveStaffAccess(member)}
                        className="rounded-lg border border-zinc-700 px-3 py-2 text-xs font-black uppercase hover:border-pink-400 disabled:opacity-50"
                      >
                        {busyId === `access-${member.id}` ? 'Saving…' : 'Save access'}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
              <form onSubmit={createStaff} className="grid gap-3 rounded-xl border border-zinc-800 bg-zinc-950 p-4 md:grid-cols-2">
                <h3 className="flex items-center gap-2 md:col-span-2 text-xs font-black uppercase tracking-widest"><UserPlus className="h-4 w-4" /> Add staff account</h3>
                <input required maxLength={100} value={staffForm.displayName} onChange={(event) => setStaffForm({ ...staffForm, displayName: event.target.value })} placeholder="Staff display name" className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm" />
                <input required type="text" autoComplete="username" maxLength={320} value={staffForm.email} onChange={(event) => setStaffForm({ ...staffForm, email: event.target.value })} placeholder="Username or work email" className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm" />
                <select value={staffForm.role} onChange={(event) => {
                  const role = event.target.value;
                  setStaffForm({
                    ...staffForm,
                    role,
                    workScreens: defaultWorkScreensForRole(role),
                  });
                }} className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm">
                  <option value="cashier">Cashier</option><option value="kitchen">Kitchen</option><option value="admin">CMS admin</option><option value="manager">Manager</option>
                </select>
                <fieldset className="rounded-lg border border-zinc-800 p-3 md:col-span-2">
                  <legend className="px-1 text-[10px] font-bold uppercase tracking-wide text-zinc-500">Assigned work screens</legend>
                  <div className="flex flex-wrap gap-4">
                    {(staffForm.role === 'admin' ? ['admin'] : ['staff', 'kitchen']).map((screen) => (
                      <label key={screen} className="flex items-center gap-2 text-xs capitalize text-zinc-300">
                        <input
                          type="checkbox"
                          checked={staffForm.role === 'manager' || staffForm.workScreens.includes(screen)}
                          disabled={staffForm.role === 'manager' || staffForm.role === 'admin' || (staffForm.workScreens.includes(screen) && staffForm.workScreens.length === 1)}
                          onChange={(event) => {
                            const workScreens = event.target.checked
                              ? [...new Set([...staffForm.workScreens, screen])]
                              : staffForm.workScreens.filter((entry) => entry !== screen);
                            setStaffForm({ ...staffForm, workScreens });
                          }}
                        />
                        {screen === 'admin' ? 'CMS settings' : screen === 'staff' ? 'Staff / orders' : 'Kitchen'}
                      </label>
                    ))}
                    {staffForm.role === 'manager' && <p className="text-xs text-zinc-500">Managers always receive full control-room, staff and kitchen access.</p>}
                    {staffForm.role === 'admin' && <p className="text-xs text-zinc-500">CMS admins can update Strapi connection settings only.</p>}
                  </div>
                </fieldset>
                <input required type="password" minLength={12} maxLength={256} autoComplete="new-password" value={staffForm.password} onChange={(event) => setStaffForm({ ...staffForm, password: event.target.value })} placeholder="Temporary password (12+ characters)" className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm" />
                <button type="submit" disabled={busyId === 'staff-form'} className="rounded-lg bg-pink-500 px-4 py-2.5 text-xs font-black uppercase text-white disabled:opacity-50 md:col-span-2">{busyId === 'staff-form' ? 'Creating…' : 'Create staff account'}</button>
              </form>
            </section>
          )}
        </motion.section>
      </div>
    </main>
  );
}
