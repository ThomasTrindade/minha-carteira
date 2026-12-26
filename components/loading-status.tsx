export function LoadingStatus({ children }: { children: string }) {
  return (
    <p role="status" className="text-sm text-zinc-600 dark:text-zinc-300">
      {children}
    </p>
  );
}
