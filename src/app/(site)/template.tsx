// Re-mounts on every navigation, giving each page a short rise-in.
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
