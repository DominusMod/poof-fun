import DiscoverTabs from './DiscoverTabs';

/**
 * Shared Discover shell: Trending / New / Mainstream tabs render
 * on one line above every Discover list, so users can switch
 * sections before the token tables load.
 */
export default function DiscoverLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <DiscoverTabs />
      {children}
    </div>
  );
}
