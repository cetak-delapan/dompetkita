import { useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Tags } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import { useToast } from '../contexts/ToastContext';
import { CATEGORY_ICON_CHOICES, WALLET_COLORS } from '../lib/defaults';
import { addCategory, deleteCategory, updateCategory } from '../lib/firestoreService';
import { getIconComponent } from '../lib/iconMap';
import type { Category, CategoryType } from '../types';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { LoadingState } from '../components/ui/LoadingState';
import { EmptyState } from '../components/ui/EmptyState';

export function CategoriesPage() {
  const { profile } = useAuth();
  const { categories, loading } = useData();
  const { showToast } = useToast();

  const [tab, setTab] = useState<CategoryType>('expense');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);

  const [name, setName] = useState('');
  const [icon, setIcon] = useState(CATEGORY_ICON_CHOICES[0]);
  const [color, setColor] = useState(WALLET_COLORS[0]);
  const [busy, setBusy] = useState(false);

  const filtered = useMemo(() => categories.filter((c) => c.type === tab), [categories, tab]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setIcon(CATEGORY_ICON_CHOICES[0]);
    setColor(WALLET_COLORS[0]);
    setModalOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    setName(cat.name);
    setIcon(cat.icon);
    setColor(cat.color);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile?.familyId || !name.trim()) return;
    setBusy(true);
    try {
      if (editing) {
        await updateCategory(profile.familyId, editing.id, { name: name.trim(), icon, color });
        showToast('Kategori diperbarui.', 'success');
      } else {
        await addCategory(profile.familyId, { name: name.trim(), type: tab, icon, color });
        showToast('Kategori baru ditambahkan.', 'success');
      }
      setModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan kategori.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!profile?.familyId || !deleting) return;
    setBusy(true);
    try {
      await deleteCategory(profile.familyId, deleting.id);
      showToast('Kategori dihapus.', 'success');
      setDeleting(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus kategori.', 'error');
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingState />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">Kategori Kustom</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Sesuaikan kategori pemasukan dan pengeluaran keluarga.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Tambah Kategori
        </button>
      </div>

      <div className="grid grid-cols-2 gap-1 rounded-xl bg-[var(--surface-subtle)] p-1" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'expense'}
          onClick={() => setTab('expense')}
          className={`h-10 rounded-lg text-sm font-semibold ${
            tab === 'expense' ? 'bg-[var(--surface-card)] text-[var(--text-primary)] shadow-sm' : 'text-[var(--text-secondary)]'
          }`}
        >
          Pengeluaran
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'income'}
          onClick={() => setTab('income')}
          className={`h-10 rounded-lg text-sm font-semibold ${
            tab === 'income' ? 'bg-[var(--surface-card)] text-[var(--text-primary)] shadow-sm' : 'text-[var(--text-secondary)]'
          }`}
        >
          Pemasukan
        </button>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Tags}
          title="Belum ada kategori"
          description="Tambahkan kategori agar laporan pengeluaran dan pemasukan mudah dianalisis."
        />
      ) : (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((cat) => {
            const Icon = getIconComponent(cat.icon);
            return (
              <div
                key={cat.id}
                className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--border-default)] bg-[var(--surface-card)] px-4 py-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white"
                    style={{ backgroundColor: cat.color }}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <span className="truncate text-sm font-semibold text-[var(--text-primary)]">{cat.name}</span>
                </div>
                <div className="flex shrink-0 gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(cat)}
                    aria-label={`Edit kategori ${cat.name}`}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]"
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleting(cat)}
                    aria-label={`Hapus kategori ${cat.name}`}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/60 dark:hover:text-rose-300"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Kategori' : `Tambah Kategori ${tab === 'income' ? 'Pemasukan' : 'Pengeluaran'}`}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label htmlFor="cat-name" className="mb-1.5 block text-sm font-medium">
              Nama Kategori
            </label>
            <input
              id="cat-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Jajan Anak, Sedekah"
              className="h-11 w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-page)] px-3.5 text-sm"
            />
          </div>

          <div>
            <span className="mb-1.5 block text-sm font-medium">Pilih Ikon</span>
            <div className="grid grid-cols-5 gap-2">
              {CATEGORY_ICON_CHOICES.map((iconName) => {
                const ChoiceIcon = getIconComponent(iconName);
                const selected = icon === iconName;
                return (
                  <button
                    key={iconName}
                    type="button"
                    onClick={() => setIcon(iconName)}
                    aria-label={`Pilih ikon ${iconName}`}
                    className={`flex h-11 items-center justify-center rounded-xl border transition-colors ${
                      selected
                        ? 'border-[var(--accent)] bg-teal-50 text-teal-900 dark:bg-teal-950/60 dark:text-teal-200'
                        : 'border-[var(--border-default)] bg-[var(--surface-page)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <ChoiceIcon className="h-4 w-4" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-sm font-medium">Warna</span>
            <div className="flex flex-wrap gap-2">
              {WALLET_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setColor(hex)}
                  aria-label={`Pilih warna ${hex}`}
                  className={`h-8 w-8 rounded-lg border-2 ${color === hex ? 'border-[var(--text-primary)]' : 'border-transparent'}`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="h-11 w-full rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
          >
            {busy ? 'Menyimpan...' : editing ? 'Simpan Perubahan' : 'Tambahkan Kategori'}
          </button>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title={`Hapus kategori "${deleting?.name}"?`}
        message="Transaksi lama tetap tersimpan dan akan tampil sebagai kategori umum."
        busy={busy}
      />
    </div>
  );
}
