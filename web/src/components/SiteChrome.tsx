import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";

export function SiteChrome({
  handle,
  avatarUrl,
  signedIn,
  hideFooter,
  hideNav,
  children,
}: {
  handle?: string | null;
  avatarUrl?: string | null;
  signedIn?: boolean;
  hideFooter?: boolean;
  hideNav?: boolean;
  children: React.ReactNode;
}) {
  return (
    <>
      {!hideNav ? (
        <Nav handle={handle} avatarUrl={avatarUrl} signedIn={signedIn} />
      ) : null}
      <div className="flex min-h-0 w-full min-w-0 flex-1 flex-col">
        {children}
      </div>
      {!hideFooter ? <Footer /> : null}
    </>
  );
}
