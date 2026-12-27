import { defineField, defineType } from "sanity";

import { PosDevices } from "../components/PosDevices";

/**
 * Settings for the point of sale at gsdesignresearch.com/pos.
 *
 * There is exactly one of these, with the fixed id `settings.pos` (see
 * sanity.config.ts). The dot in the id keeps it out of the public API.
 *
 * Sign-in is by passkey only (no PINs): the owner invites each phone from the
 * POS (Admin → Devices) or from the Devices section below, which is also the
 * owner's way back in after losing their phone.
 */

export default defineType({
  name: "posSettings",
  title: "POS",
  type: "document",
  fields: [
    defineField({
      name: "enabled",
      title: "POS on",
      type: "boolean",
      description:
        "ON: staff can sign in at gsdesignresearch.com/pos and take sales. OFF: the POS is closed and everyone signed in is locked out. Takes up to 30 seconds to apply after publishing.",
      initialValue: false,
    }),
    defineField({
      name: "ownerName",
      title: "Owner name",
      type: "string",
      description: "Your name, shown on the POS and on the sales you make.",
      initialValue: "Owner",
    }),
    defineField({
      name: "staff",
      title: "Staff",
      type: "array",
      description:
        "Everyone else who sells with the POS. Add them here, then invite their phone from the POS (Admin → Devices); they sign in with a passkey (Face ID or fingerprint). Their name is saved on each sale they make. Staff can sell; Admins can also refund and manage the POS.",
      of: [
        {
          type: "object",
          name: "posStaffMember",
          title: "Staff member",
          fields: [
            defineField({
              name: "name",
              title: "Name",
              type: "string",
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: "role",
              title: "Role",
              type: "string",
              description:
                "Staff can sell. Manager can also refund, use the POS Admin screen and invite or remove phones for staff and themselves. Admin is the same as the owner under another title. Sales are always saved under the person's own name.",
              options: {
                list: [
                  { title: "Staff", value: "staff" },
                  { title: "Manager", value: "manager" },
                  { title: "Admin", value: "admin" },
                ],
                layout: "radio",
                direction: "horizontal",
              },
              initialValue: "staff",
            }),
            defineField({
              name: "active",
              title: "Can sign in",
              type: "boolean",
              description: "Turn off to lock this person out on all their phones straight away (within 30 seconds).",
              initialValue: true,
            }),
          ],
          preview: {
            select: { name: "name", active: "active", role: "role" },
            prepare: ({ name, active, role }) => ({
              title: name || "Unnamed",
              subtitle: `${role === "admin" ? "Admin" : role === "manager" ? "Manager" : "Staff"} · ${active === false ? "⚪️ Can't sign in" : "🟢 Can sign in"}`,
            }),
          },
        },
      ],
    }),
    defineField({
      name: "devices",
      title: "Devices",
      type: "string",
      description:
        "Phones that can sign in to the POS (each one a passkey: Face ID or fingerprint). Invite device makes a one-time link or QR for that person's phone, also for yourself if you lost yours. Remove signs that phone out at once. New staff appear here after you publish (allow 30 seconds).",
      components: { input: PosDevices },
    }),
  ],
  preview: {
    select: { enabled: "enabled" },
    prepare({ enabled }) {
      return { title: "POS", subtitle: enabled ? "🟢 POS on" : "⚪️ POS off" };
    },
  },
});
