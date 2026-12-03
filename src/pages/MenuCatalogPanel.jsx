import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  createMenuCategory,
  createMenuItem,
  deleteMenuCategory,
  deleteMenuItem,
  fetchAdminCatalog,
  updateMenuCategory,
  updateMenuItem,
  uploadMenuImage,
} from '@/api/operations';

const EMPTY_ITEM = {
  name: '',
  description: '',
  price: '',
  categoryId: '',
  isAvailable: true,
  isPublished: true,
  stockQuantity: '',
  parLevel: '',
  station: '',
  statusBadge: 'none',
  spiceLevel: '',
  isHalal: false,
  isVegetarian: false,
  isVegan: false,
  inclusions: '',
  primaryImageId: null,
  galleryMediaIds: [],
  suggestedAddonIds: [],
  sortOrder: 0,
  imageUrl: null,
};

function itemForm(item) {
  if (!item) return EMPTY_ITEM;
  return {
    ...EMPTY_ITEM,
    name: item.name ?? '',
    description: item.description ?? '',
    price: String(item.price ?? ''),
    categoryId: item.category?.documentId ?? '',
    isAvailable: item.is_available === true,
    isPublished: item.isPublished !== false,
    stockQuantity: item.stockQuantity == null ? '' : String(item.stockQuantity),
    parLevel: item.parLevel == null ? '' : String(item.parLevel),
    station: item.station ?? '',
    statusBadge: item.status_badge ?? 'none',
    spiceLevel: item.spice_level ?? '',
    isHalal: item.is_halal === true,
    isVegetarian: item.is_vegetarian === true,
    isVegan: item.is_vegan === true,
    inclusions: (item.inclusions ?? []).map((value) => (
      typeof value === 'string' ? value : value.label
    )).filter(Boolean).join('\n'),
    primaryImageId: item.primaryImageId ?? null,
    galleryMediaIds: item.galleryMediaIds ?? [],
    suggestedAddonIds: item.suggestedAddonIds ?? [],
    sortOrder: item.sortOrder ?? 0,
    imageUrl: item.image?.url ?? null,
  };
}

const inputClass = 'w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-sm text-white';

export default function MenuCatalogPanel() {
  const [catalog, setCatalog] = useState({ categories: [], items: [] });
  const [selectedId, setSelectedId] = useState('');
  const [form, setForm] = useState(EMPTY_ITEM);
  const [categoryName, setCategoryName] = useState('');
  const [categoryIcon, setCategoryIcon] = useState('🍽️');
  const [imageFile, setImageFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const result = await fetchAdminCatalog();
      setCatalog(result);
      setSelectedId((current) => current && result.items.some((item) => item.documentId === current)
        ? current
        : '');
      setError('');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const selectedItem = useMemo(
    () => catalog.items.find((item) => item.documentId === selectedId) ?? null,
    [catalog.items, selectedId],
  );
  const mediaLibrary = useMemo(() => {
    const images = new Map();
    for (const item of catalog.items) {
      const imageIds = item.primaryImageId
        ? [item.primaryImageId, ...(item.galleryMediaIds ?? [])]
        : (item.galleryMediaIds ?? []);
      (item.images ?? []).forEach((image, index) => {
        const id = imageIds[index];
        if (id && image?.url && !images.has(id)) {
          images.set(id, { id, url: image.url, name: item.name, alternativeText: image.alternative_text ?? item.name });
        }
      });
    }
    return [...images.values()];
  }, [catalog.items]);

  useEffect(() => {
    setForm(itemForm(selectedItem));
    setImageFile(null);
  }, [selectedItem]);

  const setField = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  const saveCategory = async (event) => {
    event.preventDefault();
    if (!categoryName.trim()) return;
    setBusy(true);
    try {
      await createMenuCategory({ name: categoryName.trim(), iconEmoji: categoryIcon });
      setCategoryName('');
      setNotice('Menu category created.');
      await refresh();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  const removeCategory = async (category) => {
    if (!window.confirm(`Delete category "${category.name}"? Items in it will remain uncategorized.`)) return;
    setBusy(true);
    try {
      await deleteMenuCategory(category.documentId);
      setNotice(`${category.name} was deleted.`);
      await refresh();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  const renameCategory = async (category) => {
    const name = window.prompt('Category name', category.name);
    if (name === null || !name.trim() || name.trim() === category.name) return;
    setBusy(true);
    try {
      await updateMenuCategory(category.documentId, { name: name.trim() });
      setNotice(`Category updated to “${name.trim()}”.`);
      await refresh();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  const saveItem = async (event) => {
    event.preventDefault();
    const price = Number(form.price);
    const stockQuantity = form.stockQuantity === '' ? null : Number(form.stockQuantity);
    const parLevel = form.parLevel === '' ? null : Number(form.parLevel);
    if (!Number.isFinite(price) || price < 0) {
      setError('Enter a valid non-negative menu price.');
      return;
    }
    if (
      (stockQuantity !== null && (!Number.isInteger(stockQuantity) || stockQuantity < 0))
      || (parLevel !== null && (!Number.isInteger(parLevel) || parLevel < 0))
    ) {
      setError('Stock and par levels must be whole numbers greater than or equal to zero.');
      return;
    }

    setBusy(true);
    try {
      const uploadedImage = imageFile
        ? await uploadMenuImage(imageFile, form.name)
        : null;
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        price,
        categoryId: form.categoryId || null,
        isAvailable: form.isAvailable,
        isPublished: form.isPublished,
        stockQuantity,
        parLevel,
        station: form.station || null,
        statusBadge: form.statusBadge,
        spiceLevel: form.spiceLevel || null,
        isHalal: form.isHalal,
        isVegetarian: form.isVegetarian,
        isVegan: form.isVegan,
        inclusions: form.inclusions.split('\n').map((value) => value.trim()).filter(Boolean),
        primaryImageId: uploadedImage?.id ?? form.primaryImageId,
        galleryMediaIds: form.galleryMediaIds,
        suggestedAddonIds: form.suggestedAddonIds,
        sortOrder: Number(form.sortOrder) || 0,
      };
      const saved = selectedId
        ? await updateMenuItem(selectedId, payload)
        : await createMenuItem(payload);
      setSelectedId(saved.documentId);
      setNotice(`${saved.name} saved to the PostgreSQL menu.`);
      setError('');
      setImageFile(null);
      await refresh();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  const removeItem = async () => {
    if (!selectedItem || !window.confirm(`Delete "${selectedItem.name}" from the menu?`)) return;
    setBusy(true);
    try {
      await deleteMenuItem(selectedId);
      setSelectedId('');
      setForm(EMPTY_ITEM);
      setNotice(`${selectedItem.name} was deleted.`);
      await refresh();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-5">
      <header>
        <h2 className="text-sm font-black uppercase tracking-widest text-zinc-200">Menu catalog and media</h2>
        <p className="mt-1 text-xs text-zinc-500">
          Edit menu content in the restaurant database. JPEG, PNG, and WebP images are stored in PostgreSQL (8 MiB maximum).
        </p>
      </header>

      {error && <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">{error}</p>}
      {notice && <p role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">{notice}</p>}

      <div className="grid gap-5 xl:grid-cols-[minmax(240px,0.8fr)_minmax(420px,1.2fr)]">
        <aside className="space-y-4">
          <form onSubmit={saveCategory} className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-950 p-4">
            <h3 className="text-xs font-black uppercase tracking-widest text-zinc-300">Categories</h3>
            <div className="flex gap-2">
              <input aria-label="Category icon" value={categoryIcon} onChange={(event) => setCategoryIcon(event.target.value)} maxLength={16} className="w-16 rounded-lg border border-zinc-700 bg-zinc-900 px-2 text-center" />
              <input aria-label="New category name" value={categoryName} onChange={(event) => setCategoryName(event.target.value)} required maxLength={120} placeholder="New category" className={inputClass} />
              <button disabled={busy} className="rounded-lg bg-pink-500 px-3 text-xs font-black uppercase disabled:opacity-50">Add</button>
            </div>
            <ul className="divide-y divide-zinc-800">
              {catalog.categories.map((category) => (
                <li key={category.documentId} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span>{category.icon_emoji} {category.name}</span>
                  <div className="flex gap-3">
                    <button type="button" disabled={busy} onClick={() => renameCategory(category)} className="text-xs text-pink-300 hover:text-pink-200 disabled:opacity-50">Rename</button>
                    <button type="button" disabled={busy} onClick={() => removeCategory(category)} className="text-xs text-rose-300 hover:text-rose-200 disabled:opacity-50">Delete</button>
                  </div>
                </li>
              ))}
            </ul>
          </form>

          <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-black uppercase tracking-widest text-zinc-300">Menu items ({catalog.items.length})</h3>
              <button type="button" onClick={() => setSelectedId('')} className="text-xs font-bold text-pink-300 hover:text-pink-200">New item</button>
            </div>
            <div className="max-h-[520px] space-y-1 overflow-y-auto">
              {catalog.items.map((item) => (
                <button
                  type="button"
                  key={item.documentId}
                  onClick={() => setSelectedId(item.documentId)}
                  className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm ${
                    selectedId === item.documentId ? 'bg-pink-500/15 text-pink-100' : 'text-zinc-300 hover:bg-zinc-900'
                  }`}
                >
                  <span className="truncate">{item.name}</span>
                  <span className="shrink-0 text-xs text-zinc-500">{item.is_available ? 'Live' : '86d'}</span>
                </button>
              ))}
              {loading && <p className="p-3 text-xs text-zinc-500">Loading catalog…</p>}
              {!loading && catalog.items.length === 0 && <p className="p-3 text-xs text-zinc-500">No catalog items yet.</p>}
            </div>
          </div>
        </aside>

        <form onSubmit={saveItem} className="space-y-4 rounded-xl border border-zinc-800 bg-zinc-950 p-4">
          <h3 className="text-xs font-black uppercase tracking-widest text-zinc-300">
            {selectedId ? `Edit ${selectedItem?.name ?? 'menu item'}` : 'Create menu item'}
          </h3>
          <div className="grid gap-3 md:grid-cols-2">
            <label className="space-y-1 text-xs font-semibold">
              <span>Name</span>
              <input required value={form.name} onChange={(event) => setField('name', event.target.value)} maxLength={180} className={inputClass} />
            </label>
            <label className="space-y-1 text-xs font-semibold">
              <span>Price (KES)</span>
              <input required type="number" min="0" step="0.01" value={form.price} onChange={(event) => setField('price', event.target.value)} className={inputClass} />
            </label>
            <label className="space-y-1 text-xs font-semibold">
              <span>Category</span>
              <select value={form.categoryId} onChange={(event) => setField('categoryId', event.target.value)} className={inputClass}>
                <option value="">Uncategorized</option>
                {catalog.categories.map((category) => <option key={category.documentId} value={category.documentId}>{category.name}</option>)}
              </select>
            </label>
            <label className="space-y-1 text-xs font-semibold">
              <span>Stock quantity (blank = not tracked)</span>
              <input type="number" min="0" step="1" value={form.stockQuantity} onChange={(event) => setField('stockQuantity', event.target.value)} className={inputClass} />
            </label>
            <label className="space-y-1 text-xs font-semibold">
              <span>Par level</span>
              <input type="number" min="0" step="1" value={form.parLevel} onChange={(event) => setField('parLevel', event.target.value)} className={inputClass} />
            </label>
            <label className="space-y-1 text-xs font-semibold">
              <span>Kitchen station</span>
              <select value={form.station} onChange={(event) => setField('station', event.target.value)} className={inputClass}>
                <option value="">Not assigned</option><option value="grill">Grill</option><option value="cold_bar">Cold bar</option>
              </select>
            </label>
            <label className="space-y-1 text-xs font-semibold">
              <span>Featured label</span>
              <select value={form.statusBadge} onChange={(event) => setField('statusBadge', event.target.value)} className={inputClass}>
                <option value="none">None</option><option value="best_seller">Best seller</option><option value="chefs_choice">Chef&apos;s choice</option>
              </select>
            </label>
            <label className="space-y-1 text-xs font-semibold">
              <span>Spice level</span>
              <select value={form.spiceLevel} onChange={(event) => setField('spiceLevel', event.target.value)} className={inputClass}>
                <option value="">Not specified</option><option value="mild">Mild</option><option value="medium">Medium</option><option value="hot">Hot</option>
              </select>
            </label>
          </div>
          <label className="block space-y-1 text-xs font-semibold">
            <span>Description</span>
            <textarea value={form.description} onChange={(event) => setField('description', event.target.value)} maxLength={4000} rows={3} className={inputClass} />
          </label>
          <label className="block space-y-1 text-xs font-semibold">
            <span>Inclusions (one per line)</span>
            <textarea value={form.inclusions} onChange={(event) => setField('inclusions', event.target.value)} rows={3} className={inputClass} />
          </label>
          <div className="space-y-2">
            <label className="block space-y-1 text-xs font-semibold">
              <span>Dish photo (JPEG, PNG, WebP; max 8 MiB)</span>
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setImageFile(event.target.files?.[0] ?? null)} className="block w-full text-sm text-zinc-300 file:mr-3 file:rounded-lg file:border-0 file:bg-zinc-800 file:px-3 file:py-2 file:text-xs file:font-bold file:text-white" />
            </label>
            {imageFile && <p className="text-xs text-zinc-400">Selected: {imageFile.name}</p>}
            {!imageFile && form.imageUrl && <img src={form.imageUrl} alt="" className="h-28 w-40 rounded-lg border border-zinc-800 object-cover" />}
          </div>
          {mediaLibrary.length > 0 && (
            <fieldset className="space-y-2">
              <legend className="text-xs font-semibold">Reuse images already stored in the database</legend>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {mediaLibrary.map((image) => (
                  <label key={image.id} className="flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900 p-2 text-xs">
                    <input
                      type="radio"
                      name="primary-menu-image"
                      checked={form.primaryImageId === image.id}
                      onChange={() => {
                        setField('primaryImageId', image.id);
                        setField('imageUrl', image.url);
                        setField('galleryMediaIds', form.galleryMediaIds.filter((id) => id !== image.id));
                      }}
                    />
                    <img src={image.url} alt="" className="h-10 w-10 rounded object-cover" />
                    <span className="min-w-0 flex-1 truncate">{image.alternativeText}</span>
                  </label>
                ))}
              </div>
              {mediaLibrary.filter((image) => image.id !== form.primaryImageId).length > 0 && (
                <div className="flex flex-wrap gap-3 text-xs text-zinc-300">
                  {mediaLibrary.filter((image) => image.id !== form.primaryImageId).map((image) => (
                    <label key={image.id} className="flex items-center gap-1">
                      <input
                        type="checkbox"
                        checked={form.galleryMediaIds.includes(image.id)}
                        onChange={(event) => {
                          const next = event.target.checked
                            ? [...form.galleryMediaIds, image.id]
                            : form.galleryMediaIds.filter((id) => id !== image.id);
                          if (next.length > 2) {
                            setError('A menu item can have up to two additional gallery images.');
                            return;
                          }
                          setField('galleryMediaIds', next);
                        }}
                      />
                      Add {image.alternativeText} to gallery
                    </label>
                  ))}
                </div>
              )}
            </fieldset>
          )}
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs">
            {[
              ['isAvailable', 'Available for orders'],
              ['isPublished', 'Published on customer menu'],
              ['isHalal', 'Halal'],
              ['isVegetarian', 'Vegetarian'],
              ['isVegan', 'Vegan'],
            ].map(([field, label]) => (
              <label key={field} className="flex items-center gap-2">
                <input type="checkbox" checked={form[field]} onChange={(event) => setField(field, event.target.checked)} />
                {label}
              </label>
            ))}
          </div>
          <div className="flex flex-wrap gap-2 border-t border-zinc-800 pt-4">
            <button type="submit" disabled={busy} className="rounded-lg bg-pink-500 px-4 py-2.5 text-xs font-black uppercase text-white disabled:opacity-50">
              {busy ? 'Saving…' : selectedId ? 'Save menu item' : 'Create menu item'}
            </button>
            {selectedId && <button type="button" disabled={busy} onClick={removeItem} className="rounded-lg border border-rose-500/40 px-4 py-2.5 text-xs font-black uppercase text-rose-200 disabled:opacity-50">Delete item</button>}
          </div>
        </form>
      </div>
    </section>
  );
}
