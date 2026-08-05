export default function AppTemplate({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="app-enter flex min-h-0 flex-1 flex-col">{children}</div>;
}
