import React from 'react';
import { motion } from 'motion/react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { cn } from './cn';

export interface ThemeToggleProps {
  className?: string;
  showLabel?: boolean;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ className, showLabel = false }) => {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <motion.button
      type="button"
      onClick={toggleTheme}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      className={cn(
        'relative inline-flex items-center justify-center p-2 rounded-xl transition-colors cursor-pointer select-none',
        'border border-ca-border/80 dark:border-ca-border/80 light:border-ca-border',
        'bg-ca-surface-raised/80 hover:bg-ca-surface-raised dark:bg-ca-surface-raised/80 dark:hover:bg-ca-surface-raised light:bg-ca-surface-raised light:hover:bg-ca-surface-raised',
        'text-ca-text-muted hover:text-ca-text dark:text-ca-text-muted light:text-ca-text-muted',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ca-primary focus-visible:ring-offset-2',
        className
      )}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
    >
      <div className="relative w-5 h-5 flex items-center justify-center">
        <motion.div
          initial={false}
          animate={{
            scale: isDark ? 1 : 0,
            rotate: isDark ? 0 : 90,
            opacity: isDark ? 1 : 0
          }}
          transition={{ duration: 0.25, ease: 'easeInOut' }}
          className="absolute inset-0 flex items-center justify-center text-amber-400"
        >
          <Moon className="w-4 h-4" aria-hidden="true" />
        </motion.div>

        <motion.div
          initial={false}
          animate={{
            scale: isDark ? 0 : 1,
            rotate: isDark ? -90 : 0,
            opacity: isDark ? 0 : 1
          }}
          transition={{ duration: 0.25, ease: 'easeInOut' }}
          className="absolute inset-0 flex items-center justify-center text-ca-primary"
        >
          <Sun className="w-4 h-4" aria-hidden="true" />
        </motion.div>
      </div>

      {showLabel && (
        <span className="ml-2 text-xs font-medium">
          {isDark ? 'Dark Mode' : 'Light Mode'}
        </span>
      )}
    </motion.button>
  );
};
