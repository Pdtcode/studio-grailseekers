/**
 * Which edits on the POS page haven't reached the POS yet: the POS reads only
 * the published settings, about 30 seconds late. Compares what the form shows
 * with the people the Devices list got back from gsweb, and returns the names
 * that differ (new, renamed, role changed, switched on or off).
 */

export interface FormStaffMember {
  _key?: string
  name?: string
  active?: boolean
  role?: string
}

export interface ListedPerson {
  person: { key: string; name: string; role: 'owner' | 'admin' | 'manager' | 'staff' }
  active: boolean
}

export function pendingPeople(ownerName: string | undefined, staff: FormStaffMember[] | undefined, listed: ListedPerson[]): string[] {
  const byKey = new Map(listed.map((entry) => [entry.person.key, entry]))
  const pending: string[] = []

  const owner = byKey.get('owner')
  const wantOwner = ownerName?.trim() || 'Owner'

  if (owner && owner.person.name !== wantOwner) pending.push(wantOwner)

  for (const member of staff ?? []) {
    if (!member._key) continue
    const name = member.name?.trim() || 'Staff'
    const role = member.role === 'admin' || member.role === 'manager' ? member.role : 'staff'
    const wantActive = member.active !== false
    const entry = byKey.get(`staff-${member._key}`)
    const listedActive = Boolean(entry?.active)

    if (wantActive !== listedActive || (wantActive && entry && (entry.person.name !== name || entry.person.role !== role))) {
      pending.push(name)
    }
  }

  return pending
}
