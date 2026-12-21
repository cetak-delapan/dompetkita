import { useEffect, useState } from 'react';
import { Copy, RefreshCw, Share2, Trash2, Shield, Users } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import { useToast } from '../contexts/ToastContext';
import { regenerateInviteCode, removeFamilyMember, updateFamilyName } from '../lib/firestoreService';
import { formatDateId, getInitials } from '../lib/format';
import type { FamilyMember } from '../types';
import { LoadingState } from '../components/ui/LoadingState';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';

export function FamilyPage() {
  const { user } = useAuth();
  const { family, members, currentMember, loading } = useData();
  const { showToast } = useToast();

  const isAdmin = currentMember?.role === 'admin' || family?.createdBy === user?.uid;

  const [familyName, setFamilyName] = useState(family?.name ?? '');
  const [busy, setBusy] = useState(false);
  const [regenConfirm, setRegenConfirm] = useState(false);
  const [removing, setRemoving] = useState<FamilyMember | null>(null);

  useEffect(() => {
    if (family?.name) setFamilyName(family.name);
  }, [family?.name]);

  const inviteLink =
    family?.inviteCode && typeof window !== 'undefined'
      ? `${window.location.origin}/?join=${family.inviteCode}`
      : '';

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(`${label} disalin ke clipboard.`, 'success');
    } catch {
      showToast(`Tidak bisa menyalin otomatis. Salin manual: ${text}`, 'info');
    }
  };

  const handleShare = async () => {
    if (!family?.inviteCode) return;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Gabung ke ${family.name} di DompetKami`,
          text: `Ayo kelola keuangan keluarga bersama di DompetKami. Gunakan kode undangan: ${family.inviteCode}`,
          url: inviteLink,
        });
      } catch {
        // User cancelled share sheet
      }
    } else {
      await copyText(inviteLink, 'Link undangan');
    }
  };

  const handleRegenerate = async () => {
    if (!family || !user) return;
    setBusy(true);
    try {
      const code = await regenerateInviteCode(family, user.uid);
      showToast(`Kode undangan baru dibuat: ${code}`, 'success');
      setRegenConfirm(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal membuat ulang kode.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleRename = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!family || !familyName.trim()) return;
    setBusy(true);
    try {
      await updateFamilyName(family.id, familyName);
      showToast('Nama keluarga diperbarui.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengubah nama keluarga.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveMember = async () => {
    if (!family || !removing) return;
    setBusy(true);
    try {
      await removeFamilyMember(family.id, removing.uid);
      showToast(`${removing.displayName} dikeluarkan dari keluarga.`, 'success');
      setRemoving(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengeluarkan anggota.', 'error');
    } finally {
      setBusy(false);
    }
  };

  if (loading || !family) return <LoadingState />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">Anggota Keluarga</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Semua anggota melihat dan mencatat pada dompet bersama secara sinkron.
        </p>
      </div>

      {/* Invite Code Card */}
      <section className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-card)] p-5">
        <h2 className="text-sm font-bold text-[var(--text-primary)]">Kode Undangan Keluarga</h2>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">
          Bagikan kode atau link ini ke pasangan atau anggota keluarga lain agar mereka bisa langsung bergabung setelah daftar akun.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <div className="flex h-12 flex-1 items-center justify-center rounded-xl border border-dashed border-[var(--accent)] bg-teal-50 px-4 text-xl font-extrabold tracking-[0.22em] text-teal-900 dark:bg-teal-950/60 dark:text-teal-200">
            {family.inviteCode}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => copyText(family.inviteCode, 'Kode undangan')}
              className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-[var(--border-default)] px-3.5 text-xs font-semibold hover:bg-[var(--surface-subtle)]"
            >
              <Copy className="h-4 w-4" aria-hidden="true" />
              Salin Kode
            </button>
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 text-xs font-semibold text-white hover:bg-teal-800"
            >
              <Share2 className="h-4 w-4" aria-hidden="true" />
              Bagikan Link
            </button>
          </div>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => setRegenConfirm(true)}
            className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Buat ulang kode undangan (kode lama tidak berlaku lagi)
          </button>
        )}
      </section>

      {/* Rename Family (Admin only) */}
      {isAdmin && (
        <section className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-card)] p-5">
          <form onSubmit={handleRename} className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label htmlFor="fam-rename" className="mb-1.5 block text-sm font-semibold">
                Nama Keluarga
              </label>
              <input
                id="fam-rename"
                type="text"
                required
                value={familyName}
                onChange={(e) => setFamilyName(e.target.value)}
                className="h-11 w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-page)] px-3.5 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="h-11 rounded-xl border border-[var(--border-default)] px-5 text-sm font-semibold hover:bg-[var(--surface-subtle)] disabled:opacity-50"
            >
              Simpan Nama
            </button>
          </form>
        </section>
      )}

      {/* Member List */}
      <section aria-labelledby="members-heading">
        <div className="mb-2.5 flex items-center gap-2 px-1">
          <Users className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
          <h2 id="members-heading" className="text-sm font-bold">
            Daftar Anggota ({members.length})
          </h2>
        </div>

        <div className="divide-y divide-[var(--border-default)] overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--surface-card)]">
          {members.map((m) => (
            <div key={m.uid} className="flex items-center gap-3.5 px-4 py-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-700 text-xs font-bold text-white">
                {getInitials(m.displayName)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate text-sm font-bold text-[var(--text-primary)]">
                    {m.displayName} {m.uid === user?.uid ? '(Kamu)' : ''}
                  </p>
                  {m.role === 'admin' && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-900 dark:bg-teal-950/60 dark:text-teal-200">
                      <Shield className="h-3 w-3" aria-hidden="true" />
                      Admin
                    </span>
                  )}
                </div>
                <p className="truncate text-xs text-[var(--text-secondary)]">
                  {m.email} · Bergabung {formatDateId(m.joinedAt?.slice(0, 10))}
                </p>
              </div>
              {isAdmin && m.uid !== user?.uid && (
                <button
                  type="button"
                  onClick={() => setRemoving(m)}
                  aria-label={`Keluarkan ${m.displayName}`}
                  className="flex h-10 w-10 items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/60 dark:hover:text-rose-300"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      <ConfirmDialog
        open={regenConfirm}
        onClose={() => setRegenConfirm(false)}
        onConfirm={handleRegenerate}
        title="Buat ulang kode undangan?"
        message="Kode lama akan langsung tidak berlaku. Anggota yang sudah bergabung tidak terpengaruh."
        confirmLabel="Buat Kode Baru"
        busy={busy}
        danger={false}
      />

      <ConfirmDialog
        open={Boolean(removing)}
        onClose={() => setRemoving(null)}
        onConfirm={handleRemoveMember}
        title={`Keluarkan ${removing?.displayName}?`}
        message="Anggota ini tidak akan lagi dapat mengakses data keuangan keluarga ini."
        confirmLabel="Keluarkan"
        busy={busy}
      />
    </div>
  );
}
