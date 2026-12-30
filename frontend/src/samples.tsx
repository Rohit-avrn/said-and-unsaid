export interface SampleRequest {
  id: string;
  label: string;
  shortLabel: string;
  text: string;
}

export const SAMPLE_REQUESTS: SampleRequest[] = [
  {
    id: 'vague',
    label: 'Vague Startup Redesign',
    shortLabel: 'Startup Redesign',
    text: 'Hey! Looking to get a modern, simple website built for our consulting firm ASAP. We want something clean and sleek like Apple or Stripe, with a contact form, maybe a blog, and mobile friendly design. Budget is flexible depending on what makes sense. Let us know how fast you can turn this around!',
  },
  {
    id: 'detailed',
    label: 'Marketing Site + CMS',
    shortLabel: 'Marketing + CMS',
    text: 'Hi team — we need a 6-page marketing website built in Webflow by November 15, 2026. Our budget is capped at $12,000. Key features must include a HubSpot lead capture form, a filterable case-study blog CMS, and WCAG AA accessibility compliance. Our internal marketing team will supply all written copy and brand photography by October 20, 2026. Hosting and DNS setup will be handled on your side. We are aiming for a clean, modern feel and maybe some subtle scroll animations. Please confirm availability.',
  },
  {
    id: 'app',
    label: 'Mobile Coaching MVP',
    shortLabel: 'Mobile MVP',
    text: "We are launching a fitness coaching MVP mobile app for iOS and Android in Q1. Users need account signup/login, Stripe subscription billing, workout video streaming, and push notifications. We also need an admin dashboard for coaches to upload plans. We don't have final branding yet, and our copywriter is still being hired. Looking for a scalable, user-friendly build under $25k if possible, ideally ready for beta testing soon.",
  },
];

export const MAX_REQUEST_CHARS = 5000;
