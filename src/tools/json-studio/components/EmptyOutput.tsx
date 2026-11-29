export function EmptyOutput({ children }: { children: string }) {
  return (
    <p className="rounded-xl border border-dashed border-border-strong px-5 py-10 text-center text-sm text-fg-muted">
      {children}
    </p>
  );
}
