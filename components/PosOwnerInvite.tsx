import { useState } from 'react'
import { Box, Button, Card, Flex, Stack, Text } from '@sanity/ui'
import { useClient } from 'sanity'

const API_BASE_URL = import.meta.env.SANITY_STUDIO_API_URL || 'https://gsdesignresearch.com'

/**
 * "Invite a new owner device" on Studio → Store Setup → POS. Saves nothing on
 * the document. Like the order export, it proves the editor is signed in to
 * the Studio by creating a one-time `posInviteRequests.<uuid>` doc with their
 * own login; gsweb claims it (lib/studio-request.ts) and returns a one-time
 * owner setup link (app/api/pos/passkey/studio-invite).
 */
export function PosOwnerInvite() {
  const client = useClient({ apiVersion: '2023-05-03' })
  const [busy, setBusy] = useState(false)
  const [invite, setInvite] = useState<{ url: string; qr?: string; expiresAt: string } | null>(null)
  const [error, setError] = useState<string | null>(null)

  const make = async () => {
    setBusy(true)
    setError(null)
    try {
      const request = await client.create({ _id: `posInviteRequests.${crypto.randomUUID()}`, _type: 'posInviteRequest' })
      const res = await fetch(`${API_BASE_URL}/api/pos/passkey/studio-invite`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requestId: request._id }),
      })
      const body = await res.json().catch(() => ({}))

      if (!res.ok) throw new Error(body.error || `Failed (${res.status})`)
      setInvite(body)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Stack space={3}>
      <Flex>
        <Button disabled={busy} text={busy ? 'Making link…' : 'Invite a new owner device'} tone="primary" onClick={make} />
      </Flex>
      {error && (
        <Card padding={3} radius={2} tone="critical">
          <Text size={1}>{error}</Text>
        </Card>
      )}
      {invite && (
        <Card padding={3} radius={2} border>
          <Stack space={3}>
            <Text size={1}>
              Scan this with your new phone, or open the link on it, then tap Create passkey. It works once, until{' '}
              {new Date(invite.expiresAt).toLocaleTimeString([], { timeStyle: 'short' })}. Don&apos;t send it to anyone else.
            </Text>
            {invite.qr && (
              <Box>
                <img alt="Owner setup QR code" src={invite.qr} style={{ width: 200, height: 200, background: '#fff', padding: 8 }} />
              </Box>
            )}
            <Flex gap={2}>
              <Button mode="ghost" text="Copy link" onClick={() => navigator.clipboard?.writeText(invite.url)} />
              <Button mode="bleed" text="Hide" onClick={() => setInvite(null)} />
            </Flex>
          </Stack>
        </Card>
      )}
    </Stack>
  )
}
