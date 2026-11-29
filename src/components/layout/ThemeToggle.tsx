import { Monitor, Moon, Sun } from 'lucide-react';

import { type ThemePreference, useTheme } from '@/app/theme';
import { Button } from '@/components/ui/Button';

const NEXT_PREFERENCE: Record<ThemePreference, ThemePreference> = {
  dark: 'light',
  light: 'system',
  system: 'dark',
};

const PREFERENCE_LABEL: Record<ThemePreference, string> = {
  dark: 'Dark',
  light: 'Light',
  system: 'System',
};

const PREFERENCE_ICON = { dark: Moon, light: Sun, system: Monitor } as const;

/** Cycles dark → light → system. */
export function ThemeToggle() {
  const { preference, setPreference } = useTheme();
  const next = NEXT_PREFERENCE[preference];
  const Icon = PREFERENCE_ICON[preference];
  const label = `Theme: ${PREFERENCE_LABEL[preference]}. Switch to ${PREFERENCE_LABEL[next]}.`;

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      title={label}
      onClick={() => {
        setPreference(next);
      }}
    >
      <Icon aria-hidden="true" />
    </Button>
  );
}
