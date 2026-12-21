export function LoadingState({ label = 'Memuat data keluarga...' }: { label?: string }) {
  return (
    <div className="flex min-h-[220px] flex-col items-center justify-center gap-3 px-4 py-10 text-center">
      <div
        className="h-9 w-9 animate-spin rounded-full border-3 border-[var(--border-default)] border-t-[var(--accent)]"
        aria-hidden="true"
      />
      <p className="text-sm font-medium text-[var(--text-secondary)]">{label}</p>
    </div>
  );
}
