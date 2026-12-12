import { defineArrayMember, defineField, defineType } from "sanity";

// A chapter in the Grails section of the homepage: a drop, collab, event or
// anything else worth showing off. Chapters run in story order ("order").
export default defineType({
  name: "project",
  title: "Grail",
  type: "document",
  fields: [
    defineField({
      name: "title",
      title: "Title",
      type: "string",
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "slug",
      title: "Link name",
      type: "slug",
      description: "Used to link straight to this chapter, e.g. gsdesignresearch.com/#crewneck.",
      options: { source: "title", maxLength: 40 },
    }),
    defineField({
      name: "order",
      title: "Position in the story",
      type: "number",
      description:
        "Chapters run from the lowest number to the highest. Leave gaps (10, 20, 30…) so a new chapter can go in between.",
      validation: (Rule) => Rule.required().integer().min(0),
    }),
    defineField({
      name: "quote",
      title: "Quote (optional)",
      type: "string",
      description: "A line from the post or a customer, word for word. Shown in quote marks.",
    }),
    defineField({
      name: "description",
      title: "Description",
      type: "text",
      rows: 5,
      description:
        "What it is and the story behind it. A few real sentences also help the homepage show up on Google.",
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "date",
      title: "Date (optional)",
      type: "date",
      description: "When it happened. Breaks ties when two chapters share a position.",
    }),
    defineField({
      name: "images",
      title: "Images",
      type: "array",
      description:
        "The first image is shown largest; more photos rotate in. With a video, the first image is its cover: use a still from the video, the same shape.",
      of: [
        defineArrayMember({
          type: "image",
          options: { hotspot: true },
          fields: [
            defineField({
              name: "alt",
              title: "Image description",
              type: "string",
              description: "What's in the image, for Google and screen readers.",
              validation: (Rule) => Rule.required(),
            }),
          ],
        }),
      ],
      validation: (Rule) => Rule.required().min(1),
    }),
    defineField({
      name: "video",
      title: "Video (optional)",
      type: "file",
      description: "An MP4 export of a reel. Keep it short: large files load slowly.",
      options: { accept: "video/mp4,video/webm" },
    }),
    defineField({
      name: "videoDescription",
      title: "Video description",
      type: "string",
      description: "What happens in the video, for Google and screen readers. The title is used if empty.",
      hidden: ({ parent }) => !parent?.video,
    }),
    defineField({
      name: "linkUrl",
      title: "Link (optional)",
      type: "url",
      description:
        "A page on this site, like /store/products/crewneck, or another site starting with https:// (SoundCloud, an article…).",
      validation: (Rule) => Rule.uri({ scheme: ["https"], allowRelative: true }),
    }),
    defineField({
      name: "linkLabel",
      title: "Link text",
      type: "string",
      description: 'For example "Listen on SoundCloud".',
      hidden: ({ parent }) => !parent?.linkUrl,
    }),
    defineField({
      name: "isActive",
      title: "Show on website",
      type: "boolean",
      initialValue: true,
    }),
  ],
  orderings: [
    {
      title: "Story order",
      name: "storyOrder",
      by: [{ field: "order", direction: "asc" }],
    },
    {
      title: "Newest first",
      name: "dateDesc",
      by: [{ field: "date", direction: "desc" }],
    },
  ],
  preview: {
    select: { title: "title", order: "order", active: "isActive", media: "images.0" },
    prepare: ({ title, order, active, media }) => ({
      title,
      subtitle: [order != null ? `#${order}` : "No position", active === false ? "hidden" : null]
        .filter(Boolean)
        .join(" · "),
      media,
    }),
  },
});
