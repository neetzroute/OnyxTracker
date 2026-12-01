/**
 * Utilities for multi-assignee support stored cleanly in `task.assignee_name`
 * as a comma-separated string (e.g. "Avrin, Kirik"), fully backward-compatible
 * with single-assignee values and null.
 */

export function parseAssignees(assigneeName: string | null | undefined): string[] {
  if (!assigneeName) return [];
  const seen = new Set<string>();
  const result: string[] = [];

  for (const part of assigneeName.split(',')) {
    const clean = part.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(clean);
    }
  }
  return result;
}

export function formatAssignees(assignees: string[]): string | null {
  const seen = new Set<string>();
  const cleaned: string[] = [];

  for (const name of assignees) {
    const clean = name.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      cleaned.push(clean);
    }
  }

  return cleaned.length > 0 ? cleaned.join(', ') : null;
}

export function hasAssignee(
  assigneeName: string | null | undefined,
  username: string | null | undefined
): boolean {
  if (!assigneeName || !username) return false;
  const target = username.trim().toLowerCase();
  return parseAssignees(assigneeName).some((a) => a.toLowerCase() === target);
}

export function addAssigneeName(
  assigneeName: string | null | undefined,
  username: string
): string | null {
  const list = parseAssignees(assigneeName);
  const clean = username.trim();
  if (!clean) return formatAssignees(list);
  if (!list.some((a) => a.toLowerCase() === clean.toLowerCase())) {
    list.push(clean);
  }
  return formatAssignees(list);
}

export function removeAssigneeName(
  assigneeName: string | null | undefined,
  username: string
): string | null {
  const target = username.trim().toLowerCase();
  const list = parseAssignees(assigneeName).filter((a) => a.toLowerCase() !== target);
  return formatAssignees(list);
}
