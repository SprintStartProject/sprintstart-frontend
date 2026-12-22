export function MapLegend({ withContacts }: { withContacts: boolean }) {
  return (
    <ul
      className="absolute bottom-3 left-3 z-10 space-y-1.5 rounded-lg border border-app-border bg-app-surface/85 px-3 py-2 text-xs text-app-text-muted backdrop-blur-sm"
      aria-label="Legend"
    >
      <li className="flex items-center gap-2">
        <i className="h-2.5 w-2.5 rounded-full bg-app-brand" />
        Team
      </li>
      {withContacts && (
        <li className="flex items-center gap-2">
          <i className="h-2.5 w-2.5 rounded-[3px] border-2 border-app-text-muted" />
          External
        </li>
      )}
      <li className="flex items-center gap-2">
        <i className="h-2.5 w-2.5 rounded-full bg-app-danger-solid" />
        Leaving
      </li>
      <li className="flex items-center gap-2">
        <i className="block h-0.5 w-3 bg-app-text-muted" />
        <i className="block h-1 w-4 rounded bg-app-text-muted" />
        Shared knowledge
      </li>
    </ul>
  );
}
