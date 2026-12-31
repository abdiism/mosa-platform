import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowRight, Loader2, Search } from 'lucide-react';
import './ui.css';

export interface CommandPaletteItem {
  id: string;
  label: string;
  subtitle?: string;
  badge?: string;
  icon?: ReactNode;
  keywords?: string[];
  onSelect: () => void;
}

export interface CommandPaletteSection {
  id: string;
  title: string;
  items: CommandPaletteItem[];
}

export interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  query: string;
  onQueryChange: (nextQuery: string) => void;
  sections: CommandPaletteSection[];
  liveResultsSection?: CommandPaletteSection | null;
  loading?: boolean;
  placeholder?: string;
  emptyText?: string;
  footerHint?: string;
}

export function CommandPalette({
  open,
  onClose,
  query,
  onQueryChange,
  sections,
  liveResultsSection,
  loading = false,
  placeholder = 'Search anything...',
  emptyText = 'No matches found.',
  footerHint = '↑↓ navigate · Enter open · Esc close',
}: CommandPaletteProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const visibleSections = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filteredStatic = sections
      .map((section) => {
        if (!q) {
          return {
            ...section,
            items: section.items.slice(0, 5),
          };
        }
        const matched = section.items.filter((item) => {
          const haystack = [
            item.label,
            item.subtitle ?? '',
            item.badge ?? '',
            ...(item.keywords ?? []),
          ]
            .join(' ')
            .toLowerCase();
          return haystack.includes(q);
        });
        return { ...section, items: matched };
      })
      .filter((section) => section.items.length > 0);

    if (liveResultsSection && liveResultsSection.items.length > 0) {
      return [liveResultsSection, ...filteredStatic];
    }
    return filteredStatic;
  }, [sections, liveResultsSection, query]);

  const flatItems = useMemo(
    () => visibleSections.flatMap((section) => section.items),
    [visibleSections],
  );

  useEffect(() => {
    setActiveIndex(0);
  }, [query, open]);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 10);

    const handleGlobalKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleGlobalKey);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', handleGlobalKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (flatItems.length === 0) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % flatItems.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((prev) => (prev - 1 + flatItems.length) % flatItems.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const target = flatItems[activeIndex];
      if (target) {
        target.onSelect();
        onClose();
      }
    }
  };

  let runningIndex = -1;

  return (
    <div
      className="mosa-cmd-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="mosa-cmd-panel" role="dialog" aria-modal="true" aria-label={placeholder}>
        <div className="mosa-cmd-search-row">
          {loading ? (
            <Loader2 size={17} className="mosa-muted" style={{ animation: 'mosaSpin 0.8s linear infinite' }} />
          ) : (
            <Search size={17} className="mosa-muted" />
          )}
          <input
            ref={inputRef}
            type="text"
            className="mosa-cmd-input"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            aria-label={placeholder}
          />
          <kbd className="mosa-cmd-kbd">ESC</kbd>
        </div>

        <div className="mosa-cmd-results">
          {visibleSections.length === 0 ? (
            <div className="mosa-cmd-empty">{emptyText}</div>
          ) : (
            visibleSections.map((section) => (
              <div key={section.id}>
                <div className="mosa-cmd-group-title">{section.title}</div>
                {section.items.map((item) => {
                  runningIndex += 1;
                  const isActive = runningIndex === activeIndex;
                  const itemIdx = runningIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`mosa-cmd-item ${isActive ? 'mosa-cmd-item--active' : ''}`}
                      onMouseEnter={() => setActiveIndex(itemIdx)}
                      onClick={() => {
                        item.onSelect();
                        onClose();
                      }}
                    >
                      <span className="mosa-cmd-item__left">
                        {item.icon && <span className="mosa-cmd-item__icon">{item.icon}</span>}
                        <span style={{ minWidth: 0 }}>
                          <div className="mosa-cmd-item__label">{item.label}</div>
                          {item.subtitle && <div className="mosa-cmd-item__sub">{item.subtitle}</div>}
                        </span>
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                        {item.badge && (
                          <span className="mosa-badge mosa-badge--default mosa-badge--sm">{item.badge}</span>
                        )}
                        <ArrowRight size={14} className="mosa-muted" />
                      </span>
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        <div className="mosa-cmd-footer">
          <span>{footerHint}</span>
          <span className="tabular-nums">{flatItems.length}</span>
        </div>
      </div>
    </div>
  );
}
