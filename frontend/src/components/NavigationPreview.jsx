import { roleOptions } from '../config/roles.js'

export function NavigationPreview({ role, onRoleChange }) {
  return (
    <label className="flex items-center gap-2 text-sm text-ink-500">
      <span className="hidden sm:inline">Navigation preview</span>
      <span className="sr-only sm:hidden">Navigation preview role</span>
      <select
        aria-label="Navigation preview role"
        value={role}
        onChange={(event) => onRoleChange(event.target.value)}
        className="max-w-44 rounded-lg border border-line bg-white px-3 py-2 text-sm font-medium text-ink-700 shadow-sm"
      >
        {roleOptions.map((option) => (
          <option key={option} value={option}>{option}</option>
        ))}
      </select>
    </label>
  )
}
