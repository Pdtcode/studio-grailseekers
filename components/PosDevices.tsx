import { useCallback, useEffect, useState } from 'react'
import { Badge, Box, Button, Card, Flex, Spinner, Stack, Text } from '@sanity/ui'
import { useClient, useFormValue } from 'sanity'

import { pendingPeople, type FormStaffMember } from '../lib/posPending'

const API_BASE_URL = import.meta.env.SANITY_STUDIO_API_URL || 'https://gsdesignresearch.com'

interface Device {
  id: string
  label: string | null
  addedAt: string
  lastUsedAt: string | null
}

interface DevicePerson {
  person: { key: string; name: string; role: 'owner' | 'admin' | 'manager' | 'staff' }
  active: boolean
  devices: Device[]
}

interface Invite {
  url: string
  qr?: string
  expiresAt: string
  person?: { name: string }
}

const ROLE_NAMES = { owner: 'Owner', admin: 'Admin', manager: 'Manager', staff: 'Staff' } as const

const when = (iso: string) => new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })

/**
 * Devices on Studio → Store Setup → POS: who can sign in to the POS, on which
 * phones (passkeys), with Invite device and Remove. Saves nothing on the
 * document. Every call proves the editor is signed in to the Studio by first
 * creating a one-time `posDevicesRequests.<uuid>` doc with their own login;
 * gsweb claims it (lib/studio-request.ts, app/api/pos/passkey/studio-devices).
 */
export function PosDevices() {
  const client = useClient({ apiVersion: '2023-05-03' })
  const [people, setPeople] = useState<DevicePerson[] | null>(null)
  const [invite, setInvite] = useState<Invite | null>(null)
  const [confirming, setConfirming] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const ownerName = useFormValue(['ownerName']) as string | undefined
  const staff = useFormValue(['staff']) as FormStaffMember[] | undefined
  const pending = people ? pendingPeople(ownerName, staff, people) : []

  const call = useCallback(
    async (body: Record<string, string>) => {
      const request = await client.create({ _id: `posDevicesRequests.${crypto.randomUUID()}`, _type: 'posDevicesRequest' })
      const res = await fetch(`${API_BASE_URL}/api/pos/passkey/studio-devices`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requestId: request._id, ...body }),
      })
      const json = await res.json().catch(() => ({}))

      if (!res.ok) throw new Error(json.error || `Failed (${res.status})`)

      return json
    },
    [client],
  )

  const run = useCallback(
    async (body: Record<string, string>, after?: (json: any) => void) => {
      setBusy(true)
      setError(null)
      try {
        const json = await call(body)

        after?.(json)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Something went wrong')
      } finally {
        setBusy(false)
      }
    },
    [call],
  )

  const load = useCallback(() => run({ action: 'list' }, (json) => setPeople(json.people)), [run])

  useEffect(() => {
    load()
  }, [load])

  return (
    <Stack space={3}>
      {error && (
        <Card padding={3} radius={2} tone="critical">
          <Text size={1}>{error}</Text>
        </Card>
      )}

      {pending.length > 0 && (
        <Card padding={3} radius={2} tone="caution" border>
          <Text size={1}>
            Not in the POS yet: {pending.join(', ')}. The POS uses only published changes, so click Publish first. Then
            wait about 30 seconds and click Refresh. You can invite someone only once they're listed here.
          </Text>
        </Card>
      )}

      {invite && (
        <Card padding={3} radius={2} border tone="primary">
          <Stack space={3}>
            <Text size={1} weight="semibold">
              Set up {invite.person?.name ?? 'a'} phone
            </Text>
            <Text size={1}>
              Scan this with the phone, or open the link on it, then tap Create passkey. It works once, until{' '}
              {new Date(invite.expiresAt).toLocaleTimeString([], { timeStyle: 'short' })}. Only send it to that person:
              whoever opens it first gets the passkey.
            </Text>
            {invite.qr && (
              <Box>
                <img alt="Setup QR code" src={invite.qr} style={{ width: 200, height: 200, background: '#fff', padding: 8 }} />
              </Box>
            )}
            <Flex gap={2}>
              <Button mode="ghost" text="Copy link" onClick={() => navigator.clipboard?.writeText(invite.url)} />
              <Button
                mode="bleed"
                text="Done"
                onClick={() => {
                  setInvite(null)
                  load()
                }}
              />
            </Flex>
          </Stack>
        </Card>
      )}

      {!people ? (
        <Flex align="center" gap={2}>
          {busy && <Spinner muted />}
          <Text size={1} muted>
            {busy ? 'Loading devices…' : 'Devices not loaded'}
          </Text>
        </Flex>
      ) : (
        people.map(({ person, active, devices }) => (
          <Card key={person.key} padding={3} radius={2} border>
            <Stack space={3}>
              <Flex align="center" justify="space-between" gap={2}>
                <Flex align="center" gap={2}>
                  <Text weight="semibold">{person.name}</Text>
                  <Badge tone={person.role === 'staff' ? 'default' : 'primary'}>{ROLE_NAMES[person.role]}</Badge>
                  {!active && <Badge tone="caution">Switched off</Badge>}
                </Flex>
                {active && (
                  <Button
                    disabled={busy}
                    fontSize={1}
                    mode="ghost"
                    padding={2}
                    text="Invite device"
                    onClick={() => run({ action: 'invite', personKey: person.key }, (json) => setInvite(json))}
                  />
                )}
              </Flex>
              {devices.length === 0 ? (
                <Text size={1} muted>
                  No devices yet.
                </Text>
              ) : (
                devices.map((device) => (
                  <Flex key={device.id} align="center" justify="space-between" gap={2}>
                    <Stack space={2}>
                      <Text size={1}>{device.label || 'Phone'}</Text>
                      <Text size={0} muted>
                        Added {when(device.addedAt)}
                        {device.lastUsedAt ? ` · last used ${when(device.lastUsedAt)}` : ' · not used yet'}
                      </Text>
                    </Stack>
                    {confirming === device.id ? (
                      <Flex gap={2}>
                        <Button
                          disabled={busy}
                          fontSize={1}
                          padding={2}
                          text="Remove"
                          tone="critical"
                          onClick={() => {
                            setConfirming(null)
                            run({ action: 'remove', passkeyId: device.id }, () => load())
                          }}
                        />
                        <Button fontSize={1} mode="bleed" padding={2} text="Keep" onClick={() => setConfirming(null)} />
                      </Flex>
                    ) : (
                      <Button
                        disabled={busy}
                        fontSize={1}
                        mode="ghost"
                        padding={2}
                        text="Remove…"
                        tone="critical"
                        onClick={() => setConfirming(device.id)}
                      />
                    )}
                  </Flex>
                ))
              )}
            </Stack>
          </Card>
        ))
      )}

      <Flex>
        <Button disabled={busy} fontSize={1} mode="bleed" padding={2} text="Refresh" onClick={() => load()} />
      </Flex>
    </Stack>
  )
}
