# Engineering Standards

Strict development, architecture, and verification guidelines for the portfolio.

## 1. TypeScript & Type Safety
- **Strict Mode**: TypeScript strict mode enabled at all times.
- **No `any`**: Explicitly ban `any` and unvalidated type assertions. Use precise interfaces, type unions, or `unknown` with type guards.
- **Component Props**: Define strict typing for all React component props.

## 2. Component Architecture
- **React Server Components (RSC) by Default**: All page and layout components must be Server Components unless client-side state, lifecycle hooks (`useEffect`, `useState`), or browser APIs are required.
- **Client Components at Leaves**: Isolate `"use client"` directives to the smallest possible leaf components (e.g., interactive toggles, mobile menu buttons, copy-to-clipboard buttons).
- **Modularity & Reusability**: Store layout components in `src/components/layout/`, shared UI components in `src/components/ui/`, and helper functions in `src/lib/`.

## 3. Dependency Management
- **Zero-Cost & Lean**: No paid third-party SaaS SDKs or heavy runtime client libraries. Keep client-side bundle size minimal.
- **Icons & Styling**: Prefer `lucide-react` for iconography, Tailwind CSS for styling, and `clsx` + `tailwind-merge` (`cn` helper) for dynamic class composition.

## 4. Verification Workflow
- **Lint & Build Gates**: Before completing any task, run:
  - `npm run lint`
  - `npm run build`
- All lint warnings and build errors must be resolved prior to finalizing work.

## 5. Next.js 16 Cache Components
- **Local Data & MDX Caching**: When reading local files/MDX in Server Components or `generateMetadata`, apply `"use cache"` at the component/function level.
- **No Deprecated Segment Configs**: Never export deprecated route segment configs (`dynamic`, `revalidate`, `fetchCache`, `dynamicParams`).
- **Concrete Static Params**: Every dynamic route using `generateStaticParams` must return at least one concrete param.

## 6. Output Standard: Execution Summary
Every task or phase must conclude with a structured **Execution Summary** detailing:
- **Files Created/Modified**: List of all touched file paths.
- **Installed Packages**: Newly added packages (production / dev).
- **Routes Verified**: All routes tested/built.
- **Build/Lint Status**: Result of `npm run lint` and `npm run build`.
- **Any Warnings/Notes**: Notable architectural decisions or future considerations.

