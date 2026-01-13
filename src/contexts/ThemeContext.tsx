import React, { createContext, useContext, useEffect, useState } from 'react';

interface ThemeContextType {
  isDarkMode: boolean;
  toggleDarkMode: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isDarkMode, setIsDarkMode] = useState(() => {
    try {
      // Check if dark mode was previously set
      const saved = localStorage.getItem('theme');
      if (saved) {
        const isDark = saved === 'dark';
        // Apply theme immediately to prevent flash
        if (isDark) {
          document.documentElement.classList.add('dark');
        } else {
          document.documentElement.classList.remove('dark');
        }
        return isDark;
      }
      // Default to system preference
      const systemPreference = window.matchMedia('(prefers-color-scheme: dark)').matches;
      // Apply system preference immediately
      if (systemPreference) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      return systemPreference;
    } catch (error) {
      console.error('Error loading theme preference:', error);
      document.documentElement.classList.remove('dark');
      return false; // Default to light mode if error
    }
  });

  useEffect(() => {
    try {
      // Apply theme to document
      if (isDarkMode) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      
      // Save preference
      const themeValue = isDarkMode ? 'dark' : 'light';
      localStorage.setItem('theme', themeValue);
    } catch (error) {
      console.error('Error applying theme:', error);
    }
  }, [isDarkMode]);

  const toggleDarkMode = () => {
    setIsDarkMode(prev => !prev);
  };

  return (
    <ThemeContext.Provider value={{ isDarkMode, toggleDarkMode }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};