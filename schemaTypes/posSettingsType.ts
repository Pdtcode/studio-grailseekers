import { defineField, defineType } from "sanity";

import { PosOwnerInvite } from "../components/PosOwnerInvite";

/**
 * Settings for the point of sale at gsdesignresearch.com/pos.
 *
 * There is exactly one of these, with the fixed id `settings.pos` (see
 * sanity.config.ts). The dot in the id keeps it out of the public API.
 *
 * Sign-in is by passkey only (no PINs): the owner invites each phone from the
 * POS (Admin → Devices). "Invite a new owner device" below is the owner's way
 * back in from the Studio after losing their phone.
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
      name: "ownerDevice",
      title: "Owner sign-in",
      type: "string",
      description:
        "Lost your phone, or setting up the POS for the first time? Make a one-time link here and open it on your new phone to create your owner passkey. Remove the old phone in the POS under Admin → Devices.",
      components: { input: PosOwnerInvite },
    }),
    defineField({
      name: "staff",
      title: "Staff",
      type: "array",
      description:
        "Everyone else who sells with the POS. Add them here, then invite their phone from the POS (Admin → Devices); they sign in with a passkey (Face ID or fingerprint). Their name is saved on each sale they make. Staff can sell but can't refund.",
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
              name: "active",
              title: "Can sign in",
              type: "boolean",
              description: "Turn off to lock this person out on all their phones straight away (within 30 seconds).",
              initialValue: true,
            }),
          ],
          preview: {
            select: { name: "name", active: "active" },
            prepare: ({ name, active }) => ({
              title: name || "Unnamed",
              subtitle: active === false ? "⚪️ Can't sign in" : "🟢 Can sign in",
            }),
          },
        },
      ],
    }),
  ],
  preview: {
    select: { enabled: "enabled" },
    prepare({ enabled }) {
      return { title: "POS", subtitle: enabled ? "🟢 POS on" : "⚪️ POS off" };
    },
  },
});
