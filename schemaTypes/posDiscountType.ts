import { defineArrayMember, defineField, defineType } from "sanity";

/**
 * A discount for in-person (POS) sales, no code needed. Also created and
 * edited from the POS Admin screen (owner only). Either applies by itself to
 * every POS sale it fits, or is picked by staff at the till. One discount per
 * sale: the best one. Never applies on the website.
 * The website works it out server-side (gsweb lib/pos/discounts.ts).
 */
export default defineType({
  name: "posDiscount",
  title: "POS Discount",
  type: "document",
  fields: [
    defineField({
      name: "name",
      title: "Name",
      type: "string",
      description: 'Shown at the till, on the receipt and on the order, e.g. "Friends 10%" or "Pop-up $5 off".',
      validation: (Rule) => Rule.required().max(60),
    }),
    defineField({
      name: "isActive",
      title: "On",
      type: "boolean",
      initialValue: true,
    }),
    defineField({
      name: "applies",
      title: "How it's applied",
      type: "string",
      options: {
        list: [
          { title: "Automatically, to every POS sale it fits", value: "auto" },
          { title: "Picked by staff at the till", value: "pick" },
        ],
        layout: "radio",
      },
      initialValue: "pick",
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "type",
      title: "Discount type",
      type: "string",
      options: {
        list: [
          { title: "Percentage", value: "percentage" },
          { title: "Fixed amount ($)", value: "fixed" },
        ],
        layout: "radio",
      },
      initialValue: "percentage",
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "value",
      title: "Amount",
      type: "number",
      description: "Percent off (e.g. 10), or dollars off (e.g. 5).",
      validation: (Rule) =>
        Rule.required()
          .positive()
          .custom((value, context) =>
            (context.document as { type?: string })?.type === "percentage" && typeof value === "number" && value > 100
              ? "A percentage can't be more than 100"
              : true,
          ),
    }),
    defineField({
      name: "startsAt",
      title: "Starts",
      type: "datetime",
      description: "Optional, e.g. the start of a pop-up event.",
    }),
    defineField({
      name: "endsAt",
      title: "Ends",
      type: "datetime",
      description: "Optional.",
      validation: (Rule) =>
        Rule.custom((endsAt, context) => {
          const startsAt = (context.document as { startsAt?: string })?.startsAt;

          return endsAt && startsAt && endsAt <= startsAt ? "Must be after the start" : true;
        }),
    }),
    defineField({
      name: "minSpend",
      title: "Minimum spend ($)",
      type: "number",
      description: "Optional: only for sales whose items add up to at least this.",
      validation: (Rule) => Rule.min(0),
    }),
    defineField({
      name: "productSlugs",
      title: "Only these products",
      type: "array",
      of: [defineArrayMember({ type: "string" })],
      description: "Optional: product link names (slugs). Leave empty for every product. Easier to pick in the POS Admin screen.",
    }),
  ],
  preview: {
    select: { name: "name", type: "type", value: "value", applies: "applies", isActive: "isActive" },
    prepare: ({ name, type, value, applies, isActive }) => ({
      title: name,
      subtitle: [
        type === "fixed" ? `$${value} off` : `${value}% off`,
        applies === "auto" ? "automatic" : "picked at the till",
        isActive ? null : "off",
      ]
        .filter(Boolean)
        .join(" · "),
    }),
  },
});
