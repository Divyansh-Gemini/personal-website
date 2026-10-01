<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read
the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next`
package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at
`node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted
change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Project Development Guidelines

## 1. Requirements & Scope

* Read `docs/portfolio.md` before implementing any feature or making changes to existing functionality.
* Treat the requirements document as the source of truth for product behavior, content structure, and scope.
* Do not silently change finalized product decisions.
* If a requirement is ambiguous or a consequential product or architectural decision is required, ask for clarification
  before proceeding.
* Do not introduce features, pages, sections, or workflows that are not required without discussing their purpose first.
* Keep the public portfolio focused on personal identity, professional experience, projects, education, photography,
  achievements, and contact.

## 2. Content Management & Dynamic Data

* Public website content must not be hardcoded in React components.
* Content that is intended to be editable from the admin dashboard must be stored in Supabase.
* Fetch content from Supabase through a dedicated data-access layer rather than directly from UI components wherever
  practical.
* Keep content/data concerns separate from presentation concerns.
* The admin dashboard must allow editing the content that is defined as editable in the requirements document.
* Do not duplicate the same content in both the database and application source code.
* UI labels and static interface copy may remain in the codebase when they are part of the application interface rather
  than portfolio content.
* Changes made through the admin dashboard should be reflected on the public website without requiring a code change.

## 3. Section & Item Visibility

* Each configurable public section must have a section-level visibility control.
* Repeatable content items such as experiences, education entries, projects, photographs, and achievements must have
  their own visibility controls where defined by the requirements.
* Hidden content must not appear on the public website.
* Visibility should not require deleting content.
* Prefer soft visibility controls such as `is_visible` over destructive deletion when the requirement is to temporarily
  hide content.
* Homepage-specific content should support separate featured controls where required.
* Do not use frontend-only visibility checks as a substitute for appropriate database access control.

## 4. Ordering & Content Rules

* Follow the ordering rules defined in `docs/portfolio.md`.
* Experience and education must always be ordered chronologically by start date, latest start date first.
* Do not introduce manual `sort_order` controls for experience or education unless the requirements explicitly change.
* Use database queries with explicit ordering rather than relying on insertion order.
* Where manual ordering is meaningful, such as achievement media galleries, use an explicit ordering field.
* Handle ongoing experiences correctly using a nullable end date and/or current-state field as defined by the schema.
* Validate dates and other structured content before saving.

## 5. Database & Supabase

* Whenever a database-related change is required, create or update the corresponding SQL migration file in
  `supabase/migrations/`.
* All database changes must be executable through the Supabase SQL Editor.
* Use clear, descriptive, sequential migration filenames.
* Include tables, columns, relationships, constraints, indexes, functions, triggers, and RLS policies in the appropriate
  migration files.
* Never make database changes only through application code or by assuming that the database has been updated.
* Use appropriate foreign keys and referential actions.
* Add indexes for columns frequently used for filtering, ordering, or relationships.
* Use appropriate `NOT NULL`, `UNIQUE`, `CHECK`, and other constraints where they represent actual business rules.
* Before applying a migration, review its impact on existing data and relationships.
* Do not store secrets, service-role keys, or other privileged credentials in client-side code.
* Never expose the Supabase service-role key to the browser.

## 6. Supabase Storage & Media

* Use Supabase Storage for portfolio media rather than storing binary files directly in database columns.
* Store stable storage paths or URLs and relevant metadata in the database.
* Keep media organized into logical storage buckets/folders.
* Profile images, company/institution logos, project images, photography, and achievement media should have predictable
  storage organization.
* Achievement media is image-only unless the requirements explicitly change.
* Photography must support the metadata defined in the requirements, including information such as title, location,
  capture date, camera, lens, focal length, aperture, shutter speed, ISO, and description where applicable.
* Do not assume that every photo has every metadata field. Optional metadata must be handled gracefully.
* Use appropriate image optimization and responsive image handling for the public website.
* Do not expose private storage resources publicly unless the content is explicitly intended to be public.

## 7. Admin Authentication & Authorization

* The admin dashboard is a protected area and must require authentication.
* Public visitors must never have access to admin functionality.
* Authorization must be enforced server-side and through Supabase Row Level Security where applicable.
* Never rely solely on hiding admin UI elements for security.
* Keep admin authentication and authorization logic separate from public portfolio rendering.
* Do not introduce public registration unless explicitly required.
* Do not allow authenticated users to modify data unless they have the required administrative permissions.
* Never expose privileged Supabase credentials to client-side code.

## 8. Row Level Security

* Enable Row Level Security for application tables where appropriate.
* Public website access should only expose the minimum data required to render public content.
* Public users must only be able to read content that is intended to be publicly visible.
* Admin users must have the permissions required to manage portfolio content.
* Public clients must never be allowed to insert, update, or delete portfolio content.
* Review RLS policies whenever a new table, relationship, or access pattern is introduced.
* Do not bypass RLS from client-side code.

## 9. UI/UX Design

* Follow established industry best practices for UI/UX design, accessibility, usability, and responsive layouts.
* The portfolio should feel like a personal website, not a generic developer template or resume document.
* Prioritize clean visual hierarchy, typography, whitespace, consistency, and personal identity.
* Preserve the established visual language of the portfolio unless a deliberate redesign is requested.
* Avoid unnecessary gradients, glassmorphism, excessive animations, decorative 3D elements, skill bars, or generic
  "AI-generated portfolio" patterns.
* Design both public website and admin dashboard for desktop and mobile experiences where applicable.
* Include appropriate loading, empty, error, success, and confirmation states.
* Use confirmation dialogs for destructive or irreversible admin actions.
* Provide clear feedback after create, update, delete, upload, visibility, and ordering operations.
* Do not make important content inaccessible because of hover-only interactions.
* Ensure keyboard accessibility and appropriate semantic HTML.

## 10. Design System & Theming

* Establish a centralized, reusable design system for the entire application.
* Keep colors, typography, font families, font sizes, spacing, corner radii, shadows, borders, and other design tokens
  centralized and easy to modify.
* Avoid hardcoding design values repeatedly across individual components.
* Use shared theme tokens and reusable UI components wherever practical.
* The public portfolio must support both light and dark themes.
* Ensure both themes maintain proper contrast, readability, accessibility, and visual consistency.
* Admin dashboard components should use the same underlying design system while remaining optimized for
  content-management
  workflows.
* A design-system change should be possible by updating centralized configuration or tokens rather than modifying every
  component individually.

## 11. Architecture & Code Quality

* Follow clean architecture principles and maintain a clear separation of concerns.
* Use modular, reusable, and maintainable code.
* Avoid unnecessary duplication.
* Follow the DRY principle while avoiding over-engineering and unnecessary abstractions.
* Keep components focused on a single responsibility.
* Separate presentation, business logic, data access, validation, and authentication appropriately.
* Prefer server-side data fetching where appropriate for public portfolio content.
* Keep client components limited to cases that actually require client-side interactivity.
* Use clear naming conventions and a consistent project structure.
* Prefer type-safe implementations and follow established Next.js, React, TypeScript, and Supabase best practices.
* Reuse existing components, utilities, schemas, and patterns before introducing new ones.
* Keep database types synchronized with the application types.
* Validate user-entered admin content before persisting it.

## 12. Forms & Validation

* Admin forms must validate required fields and structured data before submission.
* Use consistent validation schemas across relevant server and client boundaries.
* Display useful validation errors close to the relevant fields.
* Preserve user-entered values when validation fails.
* Prevent duplicate submissions where appropriate.
* Handle upload failures, database failures, and network failures gracefully.
* Never silently discard user changes.

## 13. Media Uploads

* Media uploads must be handled through controlled admin workflows.
* Validate file type and size before upload.
* Do not trust client-provided MIME types or filenames as the only validation mechanism.
* Generate safe storage paths and avoid filename collisions.
* When replacing media, ensure the previous file is handled correctly according to the requirements.
* Do not leave orphaned files in storage when they are no longer referenced, unless there is an intentional retention
  policy.
* Image previews should be available where useful before saving content.

## 14. Public Website Performance

* Optimize the public portfolio for fast initial loading and smooth navigation.
* Use Next.js image optimization appropriately.
* Avoid loading large photography and achievement images before they are needed.
* Lazy-load below-the-fold media where appropriate.
* Avoid unnecessary client-side JavaScript on public pages.
* Use caching and revalidation strategies appropriate for mostly content-driven data.
* Do not sacrifice correctness or content freshness merely for aggressive caching.
* Ensure dynamic content updates are reflected according to the application's chosen revalidation strategy.

## 15. SEO & Accessibility

* Use semantic HTML and meaningful heading hierarchy.
* Provide appropriate page titles, descriptions, canonical URLs, and other relevant metadata.
* Provide meaningful `alt` text for portfolio images.
* Decorative images should not contain unnecessary accessible text.
* Ensure sufficient color contrast in both light and dark themes.
* Ensure interactive elements have accessible names and keyboard support.
* Photography and project pages should have meaningful metadata where applicable.
* Do not expose private administrative information through metadata or public page content.

## 16. Development Workflow

* Before implementation, inspect the existing codebase and understand relevant dependencies, conventions, and
  architecture.
* Read the relevant Next.js documentation from `node_modules/next/dist/docs/` before using unfamiliar or changed APIs.
* For significant changes, explain the proposed approach and identify affected files.
* Implement changes in small, reviewable increments.
* When changing the database schema, create the migration before relying on the new schema in application code.
* After implementation, run relevant linting, type checks, tests, and build validation.
* Verify both public and admin workflows after significant changes.
* Verify that existing functionality is not unintentionally broken.
* Summarize the changes made, migrations added or updated, and validation performed.
* Do not claim that a migration, test, build, or validation succeeded unless it was actually executed and verified.

# Project Requirements

The complete product requirements and functional specifications are documented in:

- [Portfolio Requirements](./docs/portfolio.md)

Read this document before making changes to the portfolio's features, content model, database schema, admin dashboard,
authentication,
media handling, visibility rules, or public website behavior.