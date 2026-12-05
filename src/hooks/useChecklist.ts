import { useCallback } from 'react';
import { useLocalStorage } from './useLocalStorage';

const STORAGE_KEY = 'heinrich80er_ideen_checked_v1';

export function useChecklist() {
  const [checkedIds, setCheckedIds] = useLocalStorage<string[]>(STORAGE_KEY, []);

  const isChecked = useCallback(
    (id: string) => checkedIds.includes(id),
    [checkedIds]
  );

  const toggle = useCallback(
    (id: string) => {
      setCheckedIds((prev) =>
        prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
      );
    },
    [setCheckedIds]
  );

  const exportJson = useCallback(() => {
    const payload = {
      app: 'Heinrich 80er — Replay ’26',
      exportedAt: new Date().toISOString(),
      checkedIds,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'heinrich80er-ideen-stand.json';
    a.click();
    URL.revokeObjectURL(url);
  }, [checkedIds]);

  const importJson = useCallback(
    (jsonText: string): { ok: boolean; count: number } => {
      try {
        const parsed = JSON.parse(jsonText);
        if (Array.isArray(parsed?.checkedIds)) {
          const valid = parsed.checkedIds.filter((x: unknown) => typeof x === 'string');
          setCheckedIds(Array.from(new Set(valid)));
          return { ok: true, count: valid.length };
        }
        return { ok: false, count: 0 };
      } catch {
        return { ok: false, count: 0 };
      }
    },
    [setCheckedIds]
  );

  return { checkedIds, isChecked, toggle, exportJson, importJson };
}
