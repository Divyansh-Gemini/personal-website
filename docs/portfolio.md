# Divyansh Gemini Portfolio

## Overview

A personal portfolio website for Divyansh Gemini.

The project consists of:

- Public portfolio website
- Protected admin dashboard for managing portfolio content
- Supabase database for dynamic content
- Supabase Storage for portfolio media
- EmailJS for contact-form email notifications

The public website must not hardcode editable portfolio content. Content managed through the admin dashboard must be
stored in Supabase.

---

# Design Reference

A Figma design reference image is stored inside the project directory.

The design reference should be used to understand:

- Overall visual direction
- Layout
- Section structure
- Component relationships
- Spacing
- Typography hierarchy
- Colors
- Borders
- Corner radii
- Visual proportions

The Figma reference is **not a pixel-perfect implementation specification**.

Do not blindly reproduce exact spacing, font sizes, or font weights from the reference image. Use the design as a visual
direction and apply appropriate responsive, accessibility, and UI/UX principles when implementing it.

The final implementation should preserve the overall visual character of the design while adapting naturally across
screen sizes.

---

# Typography

## Default Font

The default font family throughout the website and admin dashboard should be:

**JetBrains Mono**

Use JetBrains Mono consistently unless a section explicitly specifies another font.

Do not introduce additional decorative fonts without an explicit requirement.

## Photography Font

The Photography section should use:

**Kalam**

Kalam should be used specifically for the photography section's intended creative typography, particularly its heading
and other elements where defined by the design.

Do not use Kalam as the default application font.

---

# Icons

Use icon libraries instead of manually drawing or recreating icons.

Preferred libraries:

- Phosphor Icons
- Simple Icons

Use:

- Phosphor Icons for general UI icons, actions, navigation, arrows, controls, etc.
- Simple Icons for recognizable brand/service logos such as GitHub, LinkedIn, X, Stack Overflow, Medium, etc.

Do not use arbitrary Unicode characters or emoji as replacements for proper interface icons when an appropriate library
icon exists.

Icons should maintain consistent:

- Size
- Stroke/fill style
- Alignment
- Visual weight

---

# Public Website

## Navigation

The public website should have:

- `{Divyansh Gemini}` logo/name
- `#experience`
- `#education`
- `#projects`
- `#photography`
- `#achievements`
- `#contact`
- Theme toggle

The name/logo should navigate to the homepage.

The navigation should adapt appropriately for mobile devices.

Navigation items corresponding to disabled sections must not be displayed.

---

# Sections

Each configurable section must have:

- Unique section key
- Display title where applicable
- Visibility status

The admin should be able to enable or disable each section independently.

Sections:

- Hero
- Experience
- Education
- Projects
- Photography
- Achievements
- Contact

If a section is disabled:

- It must not be rendered on the public website.
- Its navigation item must not be displayed.
- Its content must not be deleted.

Re-enabling a section should restore its previously stored content.

---

# Hero

The hero section should support editable content:

- Greeting / introduction
- Name
- Professional title
- Description
- Profile image
- Resume URL

The hero should support:

- Light theme
- Dark theme
- Responsive layout

The exact text and media should be editable from the admin dashboard.

---

# Experience

Experience entries should contain:

- Company name
- Company logo
- Role / designation
- Start date
- End date
- Current status
- Description
- Visibility

Experience entries must always be displayed chronologically using the start date, with the latest start date first.

Manual ordering must not be supported.

For an ongoing experience:

- End date should be empty/null.
- Current status should be enabled.
- The public website should display `Present`.

---

# Education

Education entries should contain:

- Institution name
- Institution logo
- Degree
- Field / program
- Start date
- End date
- CGPA
- Description
- Visibility

Education entries must always be displayed chronologically using the start date, with the latest start date first.

Manual ordering must not be supported.

---

# Projects

Projects should contain:

- Project name
- Slug
- Short description
- Cover image
- Technologies
- GitHub URL
- Live/demo URL
- Visibility
- Featured status

A project may be:

- Visible on the public Projects page
- Featured on the homepage
- Hidden completely

`is_visible` and `is_featured` are separate concepts.

For example:

- Visible + Featured → appears on homepage and Projects page
- Visible + Not Featured → appears only on Projects page
- Hidden → appears nowhere publicly

The homepage should display only featured projects.

The Projects page should display all visible projects.

---

# Photography

Photography is a major personal section of the portfolio.

Each photograph should contain:

- Title
- Image
- Thumbnail / optimized image where applicable
- Description
- Location
- Capture date
- Camera
- Lens
- Focal length
- Aperture
- Shutter speed
- ISO
- Visibility
- Featured status

All photography metadata other than the image itself should be optional.

The homepage should display featured photographs.

The dedicated Photography page should display all visible photographs.

---

## Photography Detail View

Clicking a photograph should open a detailed view.

The detail view should display:

- Large photograph
- Title
- Description, if available
- Location, if available
- Capture date, if available
- Camera, if available
- Lens, if available
- Focal length, if available
- Aperture, if available
- Shutter speed, if available
- ISO, if available

Metadata that has not been provided should not be displayed as empty fields.

The detail view should support navigating back to the photography collection.

The Photography section should use **Kalam** for its designated creative typography.

---

# Achievements

Achievements should contain:

- Year / date
- Title
- Organization
- Organization logo
- Description
- Visibility

Achievements should be displayed chronologically, with the latest achievement first.

The organization logo should appear alongside the organization information.

---

## Achievement Media

Each achievement can have multiple media items.

Achievement media is **always image-only**.

Media can include:

- Certificate
- Award photograph
- Group photograph
- Event photograph
- Other supporting photographs

Each media item should contain:

- Image
- Alt text
- Optional caption
- Display order

The admin should be able to:

- Add media
- Remove media
- Replace media
- Change media order

Clicking an achievement image should allow the visitor to view it at a larger size.

---

# Contact

The contact section should contain:

### Introduction

- Heading
- Description

### Contact Form

The form should contain:

- Name
- Email
- Message

All submitted messages should be stored in Supabase.

A successful submission should show a clear success state.

The form should provide appropriate validation and error states.

---

## Contact Email Notification

On successful contact-form submission, an email notification should also be triggered using **EmailJS**.

The flow should be:

```text
User submits form
        ↓
Validate input
        ↓
Rate-limit check
        ↓
Store message in Supabase
        ↓
Trigger EmailJS notification
        ↓
Show success state
```

The contact message should remain stored in Supabase even if the EmailJS notification fails.

EmailJS failure must not cause the stored contact message to be lost.

The UI should handle email notification failure appropriately without exposing internal implementation details to the
visitor.

EmailJS credentials/configuration must never expose sensitive secrets that should remain server-side.

---

## Contact Form Rate Limiting

The contact form must include spam protection.

A maximum of:

**10 messages per day per user/device**

should be allowed.

The rate limit must not rely solely on client-side JavaScript.

The implementation should use an appropriate server-side/database-backed mechanism.

A visitor exceeding the limit should receive a clear message explaining that the daily submission limit has been
reached.

The rate-limit mechanism should account for:

- Device/user identification where available
- Submission date
- Number of submissions
- Appropriate server-side validation

Do not expose internal rate-limit implementation details to users.

---

# Footer

The footer should contain:

- Name
- Professional title
- Email
- Social media links
- Copyright

Social links should support:

- GitHub
- LinkedIn
- X
- Stack Overflow
- Medium
- Other links if added later

Social links and email should be editable through the admin dashboard.

Use Simple Icons for recognizable social/brand icons.

---

# Site Settings

Global website content should be configurable from the admin dashboard.

Settings may include:

- Name
- Professional title
- Email
- Profile image
- Resume URL
- Social links
- Copyright text

The admin should not need to modify source code for normal portfolio content changes.

---

# Admin Dashboard

The admin dashboard is a protected interface for managing the portfolio.

The dashboard should provide management for:

- Site settings
- Section visibility
- Hero
- Experience
- Education
- Projects
- Photography
- Achievements
- Achievement media
- Contact messages

---

# Admin Authentication

Only the portfolio administrator should be able to access the admin dashboard.

Use Supabase Authentication.

The public website does not require authentication.

Admin authorization must be enforced server-side and through appropriate Supabase RLS policies.

No public registration is required.

---

# Section Management

The admin should be able to:

- View all sections
- Enable/disable sections
- Edit section titles where supported

Disabling a section must not delete its content.

Re-enabling a section should restore the previously stored content.

---

# Experience Management

The admin should be able to:

- Create experience
- Edit experience
- Delete experience
- Upload/change company logo
- Set current status
- Set visibility

Experience ordering is automatically determined by start date.

The admin must not manually reorder experiences.

---

# Education Management

The admin should be able to:

- Create education entry
- Edit education entry
- Delete education entry
- Upload/change institution logo
- Set visibility

Education ordering is automatically determined by start date.

The admin must not manually reorder education entries.

---

# Project Management

The admin should be able to:

- Create project
- Edit project
- Delete project
- Upload/change project cover image
- Add/edit technologies
- Add GitHub URL
- Add live/demo URL
- Toggle visibility
- Toggle featured status

---

# Photography Management

The admin should be able to:

- Upload photographs
- Edit photograph metadata
- Replace photographs
- Delete photographs
- Toggle visibility
- Toggle featured status

The admin should be able to manage all photography metadata defined in the Photography section.

Image uploads should support:

- File validation
- Image preview
- Lossless compression before upload
- Appropriate upload progress/error handling

---

# Achievement Management

The admin should be able to:

- Create achievement
- Edit achievement
- Delete achievement
- Upload/change organization logo
- Toggle visibility

For each achievement, the admin should be able to:

- Add multiple images
- Remove images
- Replace images
- Reorder images
- Add/edit captions

---

# Media Upload & Image Processing

All uploaded portfolio images should go through client-side or server-side image processing before being uploaded to
Supabase Storage.

**Lossless compression must be applied before uploading images.**

The compression process must:

- Preserve visual quality
- Reduce unnecessary file size
- Preserve image dimensions unless resizing is explicitly required
- Preserve appropriate image metadata where required
- Produce a valid image format supported by the application

The original uncompressed file should not be uploaded when the compressed version is sufficient.

Image processing should be handled consistently across:

- Profile images
- Company logos
- Education logos
- Project images
- Photography
- Achievement media

Image type and file-size validation must happen before upload.

Do not trust client-provided MIME types as the only validation mechanism.

---

# Contact Message Management

The admin should be able to:

- View submitted messages
- View message details
- Mark messages as read/unread
- Delete messages

Messages should be ordered with the newest submissions first.

Contact messages should never be publicly accessible.

---

# Media Management

Portfolio media should be stored using Supabase Storage.

Media categories should include:

- Profile
- Company logos
- Education logos
- Project images
- Photography
- Achievement media

The database should store the required storage reference/path and metadata for each media item.

Deleting or replacing media should not leave unnecessary orphaned files in storage.

---

# Visibility Rules

Visibility should exist at both section and content-item level where applicable.

Example:

```text
Projects
is_visible = true

Quest
is_visible = true

Old Project
is_visible = false
```

Only Quest should appear publicly.

Visibility must be enforced both in public data queries and through appropriate database access policies.

---

# Featured Content

Featured status and visibility are separate concepts.

For supported entities:

```text
is_visible
is_featured
```

Examples:

```text
Visible + Featured
→ Appears on homepage and dedicated page

Visible + Not Featured
→ Appears only on dedicated page

Hidden
→ Appears nowhere publicly
```

This applies to:

- Projects
- Photography

Additional featured content types may be introduced later if required.

---

# Homepage Rules

The homepage should contain, when enabled:

1. Hero
2. Experience
3. Education
4. Featured Projects
5. Featured Photography
6. Achievements
7. Contact

Only content marked as visible should be displayed.

For sections supporting featured content:

- Homepage → featured + visible content
- Dedicated page → all visible content

---

# Data Ordering

## Experience

Sort by:

```text
start_date DESC
```

## Education

Sort by:

```text
start_date DESC
```

## Achievements

Sort by achievement date/year descending.

## Contact Messages

Sort by submission date/time descending.

## Achievement Media

Use explicit `sort_order` ascending.

Photography and projects should use their defined featured/content ordering strategy.

---

# Data Integrity

The database should enforce appropriate:

- Foreign keys
- NOT NULL constraints
- Unique constraints
- Check constraints
- Indexes
- Cascading behavior where appropriate

Deleting a parent record must not leave invalid child records.

For example:

```text
Achievement
    └── Achievement Media
```

Deleting an achievement should handle its associated media references correctly.

---

# Responsive Design

The public website must work across:

- Desktop
- Tablet
- Mobile

The admin dashboard should primarily optimize for desktop/tablet workflows while remaining usable on smaller screens.

Photography and media galleries must adapt appropriately to different screen sizes.

---

# Theme

The public website supports:

- Light theme
- Dark theme

Theme preference should persist across visits.

Both themes must maintain:

- Readability
- Sufficient contrast
- Consistent visual hierarchy
- Accessible interactive states

The admin dashboard should use the same underlying design system.

---

# Accessibility

The website should follow accessibility best practices.

Requirements include:

- Semantic HTML
- Proper heading hierarchy
- Keyboard navigation
- Accessible interactive controls
- Meaningful image alt text
- Visible focus states
- Sufficient color contrast
- Accessible form validation and error messages

Decorative images should not have unnecessary alt text.

---

# Public Website Performance

The public portfolio should be optimized for fast loading.

Requirements include:

- Use Next.js image optimization where appropriate.
- Avoid loading large photography images before they are needed.
- Lazy-load below-the-fold media where appropriate.
- Use responsive image sizes.
- Avoid unnecessary client-side JavaScript.
- Use appropriate caching/revalidation strategies.
- Do not sacrifice content correctness for aggressive caching.

Lossless compression should happen before media is uploaded to Supabase Storage.

---

# SEO

Use appropriate:

- Page titles
- Meta descriptions
- Canonical URLs
- Open Graph metadata
- Twitter/X metadata where applicable
- Semantic HTML
- Image alt text

Photography and project pages should have meaningful metadata where applicable.

Do not expose private administrative information through public metadata.

---

# Technical Stack

- Next.js with App Router
- TypeScript
- Supabase Database
- Supabase Authentication
- Supabase Storage
- Tailwind CSS
- React
- Phosphor Icons
- Simple Icons
- EmailJS

Use APIs and conventions appropriate for the installed versions of all dependencies.

---

# Database

All editable portfolio content must be stored in Supabase.

Expected primary entities include:

- Site Sections
- Site Settings
- Experiences
- Education
- Projects
- Photos
- Achievements
- Achievement Media
- Contact Messages
- Contact Rate Limits / Rate-Limit Records

The exact database schema must be defined through SQL migrations.

Database changes must never depend on manually modifying the production database without a corresponding migration.

---

# Security

- Never expose Supabase service-role credentials to the browser.
- Never expose database credentials in client-side code.
- Protect admin routes.
- Enforce authorization server-side.
- Use Supabase RLS appropriately.
- Public users must not be able to modify portfolio content.
- Public users must not be able to read private contact messages.
- Do not rely solely on client-side validation or authorization.
- Protect the contact form against automated abuse and spam.

---

# Non-Goals

The following are not part of the portfolio CMS unless explicitly added later:

- Drag-and-drop page builder
- Arbitrary page layout editing
- Editing CSS/design tokens from the admin dashboard
- User registration
- Public user accounts
- Comments
- Likes
- Public content submissions
- Blog/CMS publishing system
- Analytics dashboard
- Resume builder
- Skill proficiency/rating system

The admin controls portfolio content and visibility, while the application's code controls the visual design and layout.

---

# Future Extensibility

The architecture should allow future additions without requiring major restructuring.

Potential future additions may include:

- Blog/articles
- More project metadata
- Project detail pages
- Photography albums
- Additional social platforms
- Additional achievement types
- Analytics
- Content drafts/publishing
- Scheduled visibility

These should not be implemented unless explicitly requested.