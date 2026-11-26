export function NumberPlate({ registration, compact = false }: {
  registration: string;
  compact?: boolean;
}) {
  return (
    <span className={`large-plate${compact ? ' compact-plate' : ''}`} aria-label={`Registration number ${registration}`}>
      <span className="plate-country" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="9" stroke="currentColor" />
          <circle cx="12" cy="12" r="3" stroke="currentColor" />
          <path d="M12 3v6m0 6v6M3 12h6m6 0h6M6 6l4 4m4 4 4 4M6 18l4-4m4-4 4-4" stroke="currentColor" />
        </svg>
        IND
      </span>
      <span className="plate-registration" aria-hidden="true">
        {registration.replace(/^([A-Z]{2})(\d{1,2})([A-Z]{1,3})(\d{4})$/, '$1 $2 $3 $4')}
      </span>
    </span>
  );
}
