# Bright Effect - Brand and Content Assets Needed

Phase 1 found no brand assets in the workspace, no brand repository, and no brand files attached to the project messages. Nothing has been invented to fill the gap: the site will use neutral, clearly marked placeholders until the real files arrive.

This document lists exactly what is needed, in the format that avoids rework, and where each item is used.

**How to deliver.** One folder (Google Drive link, WeTransfer, or committed to the repository under `docs/brand/`) is enough. File names should say what they are, for example `logo-primary.svg`, `logo-white.png`. Anything delivered here is treated as the official source and replaces a placeholder without further questions.

---

## 1. Logo

| Asset                                | Format                        | Spec                                          | Used in                                                      |
| ------------------------------------ | ----------------------------- | --------------------------------------------- | ------------------------------------------------------------ |
| Primary logo                         | SVG preferred, PNG fallback   | transparent background, at least 1000 px wide | header on light background, admin login, invoice-style pages |
| Reversed logo (for dark backgrounds) | SVG or PNG                    | transparent, white or light version           | footer, dark sections, hero overlay                          |
| Square or icon-only mark             | SVG or PNG                    | at least 512 × 512                            | favicon, social avatars, mobile header, Open Graph fallback  |
| Favicon                              | ICO or PNG set (32, 180, 512) | from the square mark                          | browser tab, mobile home screen                              |
| Monochrome version (optional)        | SVG                           | single color                                  | watermark on project covers, print-style sections            |

Rules already in force from the brief: the existing logo is not redesigned, recolored, stretched, or replaced. If only one version exists, say so and the layout adapts to that version instead of generating a second one.

## 2. Colors

| Item                    | What to send                                                          | Used in                                         |
| ----------------------- | --------------------------------------------------------------------- | ----------------------------------------------- |
| Official palette        | HEX (and CMYK if print material exists) for each color                | design tokens in `client/src/styles/tokens.css` |
| Role of each color      | which is primary, which is accent, which is background, which is text | button, link, and section styling               |
| Prohibited combinations | any pairing the brand forbids                                         | accessibility and contrast checks               |

No color is added to the palette. If a tint or shade is needed for hover states or borders, it is derived from the official color and listed in the tokens file as a derived value, not presented as a brand color.

## 3. Typography

| Item                          | What to send                                                        | Used in                    |
| ----------------------------- | ------------------------------------------------------------------- | -------------------------- |
| Arabic typeface               | font files (WOFF2) plus license, or the name if it is a Google Font | all Arabic UI and content  |
| Latin typeface                | same                                                                | all English UI and content |
| Weights in use                | which weights are official                                          | headings, body, buttons    |
| Line height and spacing rules | from any brand guideline, if one exists                             | Arabic line height tokens  |

If the brand has no Arabic typeface, the pair is proposed in Phase 2 for approval, not chosen silently.

## 4. Brand guidelines

Any document that exists: PDF, InDesign export, or a shared link. Useful sections: logo clear space and minimum size, do and do not examples, color usage, photography direction, tone of voice in Arabic and English, and any existing stationery or social templates. If no guideline exists, say so, and Phase 2 builds a short one from the assets that do exist.

## 5. Imagery

| Item                                    | Format                                        | Used in                                                |
| --------------------------------------- | --------------------------------------------- | ------------------------------------------------------ |
| Project photographs and mockups         | JPG or PNG, 1600 px or wider on the long edge | portfolio grid, project details, service pages         |
| Hero visual (image or video)            | image 2400 px wide, or MP4 under 10 MB        | homepage hero                                          |
| Office or team photographs (optional)   | JPG, 1600 px wide                             | about page, if the team section is used                |
| Client logos                            | SVG or PNG with transparency                  | clients strip, only for clients who agreed to be shown |
| Background or texture assets (optional) | as supplied                                   | section backgrounds                                    |

Each project image needs to be matched to its project. A folder per project, named after the project, is the least error-prone way to send them.

## 6. Business content (not design files, but needed before launch)

None of this can be written by the developer without inventing facts, and the brief forbids inventing any of it.

| Item                        | Detail needed                                                                                                            | Where it appears                      |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------- |
| Company name                | exact Arabic and English form                                                                                            | header, footer, page titles, SEO      |
| Company description         | one paragraph for the about preview, and a longer story for the about page                                               | home, about                           |
| Mission, vision, values     | text for each, both languages                                                                                            | about                                 |
| Strengths                   | the real differentiators                                                                                                 | about, "why choose us" section        |
| Statistics                  | only real, verifiable numbers, with the label for each (for example projects delivered, years of experience)             | statistics section                    |
| Services                    | final list, with Arabic and English titles and descriptions; the seven categories in the brief are marked as suggestions | services pages                        |
| Projects                    | for each: title, description, client (if it may be named), category, services used, date, images                         | portfolio                             |
| Clients                     | names and logos, with permission to display                                                                              | clients strip                         |
| Testimonials                | the quote, the person, their role and company, and permission to publish                                                 | testimonials section                  |
| Contact details             | main phone, any additional numbers, WhatsApp number with country code, email, address (optional), working hours          | contact page, footer, WhatsApp button |
| Social links                | only the accounts that exist and should appear                                                                           | header, footer, contact               |
| Google Maps link (optional) | share link for the location                                                                                              | contact page                          |

## 7. Placeholder policy until assets arrive

1. Every placeholder is a neutral gray block or a neutral type sample, labelled in the admin as placeholder, never a look-alike logo or an invented color palette.
2. Placeholder images are generated locally and carry no third-party rights question.
3. The tokens file marks placeholder values with a comment and the Phase 2 ticket that will replace them.
4. A build check fails if a placeholder asset is still referenced in a production build, so a placeholder cannot reach the live site unnoticed.
5. No statistics, client, or testimonial placeholder is shown on the public site. Those sections stay hidden until real data exists, which the `isVisible` and `isPublished` flags already allow.

## 8. What blocks what

| Missing item                        | Blocks                                                                                       |
| ----------------------------------- | -------------------------------------------------------------------------------------------- |
| Logo, colors, fonts                 | Phase 2 (visual directions), and the final look of Phase 6                                   |
| Cloudinary account credentials      | Phase 4 media module testing against the real provider (a local provider covers development) |
| Company text, services, projects    | Phase 6 content population, and launch                                                       |
| Statistics, clients, testimonials   | the corresponding homepage sections only                                                     |
| Contact details and WhatsApp number | the contact page, footer, and WhatsApp button                                                |
| Hosting decision                    | Phase 8 deployment only. Nothing in Phases 3 to 7 depends on it                              |
