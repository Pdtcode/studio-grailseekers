import { defineField, defineType } from "sanity";

/**
 * Settings for the point of sale at gsdesignresearch.com/pos.
 *
 * There is exactly one of these, with the fixed id `settings.pos` (see
 * sanity.config.ts). The dot in the id keeps it out of the public API, so the
 * PINs can only be read by Studio users and the website's server.
 */

// Every PIN signs in exactly one person, so no two may match
function pinsInUse(doc: unknown, skipKey?: string): string[] {
  const d = doc as { pin?: string; staff?: Array<{ _key?: string; pin?: string }> } | undefined
  const staff = (d?.staff ?? []).filter((m) => m._key !== skipKey).map((m) => m.pin?.trim() ?? "")

  return [...(skipKey === "owner" ? [] : [d?.pin?.trim() ?? ""]), ...staff].filter(Boolean)
}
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
      name: "pin",
      title: "Owner PIN",
      type: "string",
      description:
        "Your own PIN (4 to 8 digits). Only this PIN can refund sales. Keep it to yourself. Changing it signs out every phone, staff included.",
      validation: (Rule) =>
        Rule.custom((value, context) => {
          const enabled = (context.document as { enabled?: boolean } | undefined)?.enabled;

          if (enabled && !value?.trim()) return "Set your PIN, or turn the POS off";
          if (value && !/^\d{4,8}$/.test(value.trim())) return "Use 4 to 8 digits";
          if (value && pinsInUse(context.document, "owner").includes(value.trim())) {
            return "A staff member already has this PIN";
          }

          return true;
        }),
    }),
    defineField({
      name: "staff",
      title: "Staff",
      type: "array",
      description:
        "Everyone else who sells with the POS. Each person signs in with their own PIN, and their name is saved on each sale they make. Staff can sell but can't refund.",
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
              name: "pin",
              title: "PIN",
              type: "string",
              description: "4 to 8 digits. Changing it signs only this person out.",
              validation: (Rule) =>
                Rule.custom((value, context) => {
                  const key = (context.parent as { _key?: string } | undefined)?._key;

                  if (!value?.trim()) return "Give them a PIN";
                  if (!/^\d{4,8}$/.test(value.trim())) return "Use 4 to 8 digits";
                  if (pinsInUse(context.document, key).includes(value.trim())) {
                    return "Someone else already has this PIN";
                  }

                  return true;
                }),
            }),
            defineField({
              name: "active",
              title: "Can sign in",
              type: "boolean",
              description: "Turn off to lock this person out straight away (within 30 seconds).",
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
