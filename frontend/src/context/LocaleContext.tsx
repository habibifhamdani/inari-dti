"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useSyncExternalStore,
  type ReactNode,
} from "react";

export type Locale = "en" | "id";

const STORAGE_KEY = "inari_dti_locale";
const LOCALE_EVENT = "inari-dti-locale-change";

function readStoredLocale(): Locale {
  if (typeof window === "undefined") return "en";
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw === "id" ? "id" : "en";
  } catch {
    return "en";
  }
}

function subscribeLocale(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => onStoreChange();
  window.addEventListener(LOCALE_EVENT, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(LOCALE_EVENT, handler);
    window.removeEventListener("storage", handler);
  };
}

interface LocaleContextValue {
  locale: Locale;
  isId: boolean;
  setLocale: (next: Locale) => void;
  toggleLocale: () => void;
  t: (en: string, id: string) => string;
}

const LocaleContext = createContext<LocaleContextValue>({
  locale: "en",
  isId: false,
  setLocale: () => {},
  toggleLocale: () => {},
  t: (en) => en,
});

export function LocaleProvider({ children }: { children: ReactNode }) {
  const locale = useSyncExternalStore<Locale>(
    subscribeLocale,
    readStoredLocale,
    () => "en"
  );

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
    window.dispatchEvent(new Event(LOCALE_EVENT));
  }, []);

  const toggleLocale = useCallback(() => {
    setLocale(locale === "en" ? "id" : "en");
  }, [locale, setLocale]);

  const t = useCallback(
    (en: string, id: string) => (locale === "id" ? id : en),
    [locale]
  );

  return (
    <LocaleContext.Provider
      value={{ locale, isId: locale === "id", setLocale, toggleLocale, t }}
    >
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale(): LocaleContextValue {
  return useContext(LocaleContext);
}
