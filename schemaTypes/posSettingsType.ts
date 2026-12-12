import { defineField, defineType } from "sanity";

/**
 * Settings for the point of sale at gsdesignresearch.com/pos.
 *
 * There is exactly one of these, with the fixed id `settings.pos` (see
 * sanity.config.ts). The dot in the id keeps it out of the public API, so the
 * PIN can only be read by Studio users and the website's server.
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
      name: "pin",
      title: "Staff PIN",
      type: "string",
      description:
        "The PIN staff type to sign in to the POS (4 to 8 digits). Changing it signs out every phone. Share it only with staff who sell at events.",
      validation: (Rule) =>
        Rule.custom((value, context) => {
          const enabled = (context.document as { enabled?: boolean } | undefined)?.enabled;

          if (enabled && !value?.trim()) return "Set a PIN, or turn the POS off";
          if (value && !/^\d{4,8}$/.test(value.trim())) return "Use 4 to 8 digits";

          return true;
        }),
    }),
  ],
  preview: {
    select: { enabled: "enabled" },
    prepare({ enabled }) {
      return { title: "POS", subtitle: enabled ? "🟢 POS on" : "⚪️ POS off" };
    },
  },
});
