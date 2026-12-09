import { roleOptions } from '../config/roles.js'

export function NavigationPreview({ role, onRoleChange }) {
  return (
    <label className="flex min-w-0 shrink items-center gap-2 text-xs text-ink-500">
      <span className="hidden font-medium text-ink-500 sm:inline">Role preview</span>
      <span className="sr-only sm:hidden">Navigation preview role</span>
      <select
        aria-label="Navigation preview role"
        value={role}
        onChange={(event) => onRoleChange(event.target.value)}
        className="h-9 w-32 min-w-0 max-w-48 rounded-lg border border-line-strong bg-white px-2.5 text-[13px] font-medium text-ink-950 shadow-2xs transition-colors hover:border-brand-500/60 sm:w-auto sm:px-3"
      >
        {roleOptions.map((option) => (
          <option key={option} value={option}>{option}</option>
        ))}
      </select>
    </label>
  )
}
