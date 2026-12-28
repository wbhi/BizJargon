import { useRef, useState } from 'react';
import { AlertCircle, ArrowUpRight, Loader2, Search, X } from 'lucide-react';

interface SearchBarProps {
  onSearch: (query: string) => void;
  isLoading?: boolean;
  errorMessage?: string | null;
  onClearError?: () => void;
  size?: 'hero' | 'compact';
  autoFocus?: boolean;
  inputRefExternal?: React.RefObject<HTMLInputElement>;
  placeholder?: string;
  submitLabel?: string;
}

export function SearchBar({
  onSearch,
  isLoading = false,
  errorMessage = null,
  onClearError,
  size = 'hero',
  autoFocus = false,
  inputRefExternal,
  placeholder,
  submitLabel = 'Explore',
}: SearchBarProps) {
  const [value, setValue] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);
  const internalRef = useRef<HTMLInputElement>(null);

  const inputRef = inputRefExternal || internalRef;
  const displayedError = localError || errorMessage;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) {
      setLocalError('Enter a company name or stock ticker first (for example, Apple, Stripe, or Nike).');
      inputRef.current?.focus();
      return;
    }
    if (trimmed.length < 2) {
      setLocalError('Type at least 2 characters so BizJargon can verify the right company.');
      inputRef.current?.focus();
      return;
    }
    setLocalError(null);
    onClearError?.();
    onSearch(trimmed);
  };

  const isHero = size === 'hero';

  return (
    <div className="w-full relative">
      <form onSubmit={handleSubmit} noValidate>
        <div
          className={`flex flex-row items-center gap-1.5 sm:gap-3 bg-white transition-all ${
            isHero ? 'p-1 sm:p-2 pl-2.5 sm:pl-5 rounded-[6px] min-h-[40px] sm:min-h-[54px] lg:min-h-[64px]' : 'p-1.5 pl-3 sm:pl-3.5 rounded-[8px]'
          }`}
          style={{
            border: displayedError
              ? '1.5px solid var(--red-600)'
              : focused
                ? '1.5px solid var(--brand-600)'
                : '1px solid #c6c4bc',
            boxShadow: displayedError
              ? 'var(--shadow-red)'
              : focused
                ? '0 0 0 3px rgba(22, 75, 53, 0.1)'
                : 'none',
          }}
        >
          <div className="flex items-center gap-1.5 sm:gap-2.5 flex-1 min-w-0">
            <Search
              size={isHero ? 16 : 15}
              strokeWidth={1.9}
              className="shrink-0 sm:w-[20px] sm:h-[20px]"
              style={{ color: displayedError ? 'var(--red-600)' : 'var(--grey-400)' }}
              aria-hidden="true"
            />

            <input
              ref={inputRef}
              type="text"
              value={value}
              autoFocus={autoFocus}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              onChange={(e) => {
                setValue(e.target.value);
                if (localError) setLocalError(null);
                if (errorMessage) onClearError?.();
              }}
              placeholder={placeholder || 'Enter a company name...'}
              aria-label="Company name or stock ticker"
              aria-invalid={Boolean(displayedError)}
              className={`w-full min-w-0 bg-transparent outline-none ${
                isHero ? 'text-[0.76rem] sm:text-[0.98rem] lg:text-[1.0625rem] py-1 sm:py-2' : 'text-[0.84rem] sm:text-[0.9375rem] py-1 sm:py-1.5'
              }`}
              style={{ color: 'var(--grey-900)' }}
            />

            {value && (
              <button
                type="button"
                onClick={() => {
                  setValue('');
                  setLocalError(null);
                  onClearError?.();
                  inputRef.current?.focus();
                }}
                aria-label="Clear search"
                className="p-1 sm:p-1.5 rounded-md shrink-0 hover:bg-[var(--grey-100)] cursor-pointer transition-colors"
                style={{ color: 'var(--grey-500)' }}
              >
                <X size={14} strokeWidth={2} />
              </button>
            )}
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className={`btn-base btn-primary rounded-[5px] ${
              isHero ? 'h-[32px] sm:h-[44px] lg:h-[48px] px-2.5 sm:px-6 lg:px-7 text-[0.72rem] sm:text-[0.92rem] lg:text-[0.95rem] gap-1 sm:gap-1.5' : 'py-2 px-3 sm:px-4 text-[0.8rem] sm:text-[0.875rem]'
            }`}
          >
            {isLoading ? (
              <>
                <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                <span>Verifying</span>
              </>
            ) : (
              <>
                <span>{submitLabel}</span>
                <ArrowUpRight size={15} strokeWidth={2} aria-hidden="true" />
              </>
            )}
          </button>
        </div>

        {/* Inline error feedback */}
        {displayedError && (
          <p
            role="alert"
            className="mt-2 inline-flex items-center gap-1.5 text-[0.875rem] font-medium reveal"
            style={{ color: 'var(--red-700)' }}
          >
            <AlertCircle size={15} strokeWidth={2} className="shrink-0" aria-hidden="true" />
            <span>{displayedError}</span>
          </p>
        )}
      </form>
    </div>
  );
}
