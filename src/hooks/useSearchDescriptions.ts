import { useEffect, useState } from 'react';
import { loadSearchDescriptions, searchDescriptionsLoaded } from '@/data/gameCatalog';

/**
 * Loads the long game descriptions for search once `active` is true (the
 * visitor is searching) and re-renders when they arrive, so results then
 * include matches from descriptions too.
 */
export function useSearchDescriptions(active: boolean): boolean {
  const [loaded, setLoaded] = useState(searchDescriptionsLoaded);
  useEffect(() => {
    if (!active || loaded) return;
    let cancelled = false;
    void loadSearchDescriptions().then(() => {
      if (!cancelled) setLoaded(searchDescriptionsLoaded());
    });
    return () => {
      cancelled = true;
    };
  }, [active, loaded]);
  return loaded;
}
