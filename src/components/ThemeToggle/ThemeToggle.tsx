import { ToggleSwitch } from 'flowbite-react';
import { Moon, Sun } from 'flowbite-react-icons/outline';
import { useState } from 'react';
import { applyTheme, getStoredTheme, type Theme } from '../../lib/theme';

type ThemeToggleProps = {
  className?: string;
};

export function ThemeToggle({ className = 'px-2 pb-2' }: ThemeToggleProps) {
  const [theme, setTheme] = useState<Theme>(getStoredTheme);

  function handleChange(checked: boolean) {
    const next: Theme = checked ? 'dark' : 'light';
    applyTheme(next);
    setTheme(next);
  }

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <Sun className="h-4 w-4 text-gray-400" />
      <ToggleSwitch checked={theme === 'dark'} onChange={handleChange} sizing="sm" />
      <Moon className="h-4 w-4 text-gray-400" />
    </div>
  );
}
