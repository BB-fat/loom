---
name: website-manager
description: Manage and update the Loom official website (basebit.top). Use when user requests website modifications, content updates, or design changes. Automatically deploys changes and offers to commit/push. Handles hero section, demo section, footer, and overall page content.
---

# Website Manager

Manage updates to the Loom official website deployed at basebit.top.

## Workflow

### 1. Understand Requirements

When receiving a website modification request:

**If the request is clear:**
- Proceed directly to implementation

**If the request is ambiguous:**
- Ask 1-2 clarifying questions to understand:
  - Which section/component to modify
  - What specific content changes are needed
  - Desired styling or design approach

Examples of clarifying questions:
- "Which section would you like to modify? Hero, Demo, or Footer?"
- "What text should replace the current headline?"
- "Should this be a new section or modify an existing one?"

### 2. Review Design Guidelines

Before making changes, review the design specifications in `references/DESIGN_SPEC.md` to ensure:
- Color palette consistency (Primary: #7c3aed, Info: #4f46e5)
- Typography standards (font sizes, weights)
- Component styles (buttons, cards, inputs)
- Dark mode considerations

### 3. Understand Website Structure

The website consists of three main components:

- **Hero** (`website/src/components/Hero.tsx`):
  - Logo and branding
  - Main headline: "更聪明地书写，保持心流"
  - Description text
  - CTA button (Chrome Web Store link)
  - Badge text: "免费 · 适用于所有网站 · 无需注册"

- **DemoSection** (`website/src/components/DemoSection.tsx`):
  - Product demonstration or feature showcase

- **Footer** (`website/src/components/Footer.tsx`):
  - Copyright notice
  - Privacy Policy link
  - Terms of Service link

### 4. Implement Changes

When modifying the website:

1. **Edit component files** in `website/src/components/`
2. **Follow design guidelines** from DESIGN_SPEC.md
3. **Use Tailwind CSS** for all styling
4. **Test locally** if requested (run `npm run dev` in website directory)

### 5. Deploy Changes

After implementing changes:

1. Build and deploy using the deployment script:
   ```bash
   ./website/deploy.sh --build
   ```

2. The script will:
   - Build the project (`npm run build`)
   - Copy dist files to `/var/www/basebit.top`
   - Confirm deployment completion

### 6. Offer to Commit and Push

After successful deployment, ask the user:

"Changes have been deployed to basebit.top. Would you like to commit and push these changes to the repository?"

If yes:
- Create a git commit with a descriptive message
- Push to remote repository

If no:
- Let the user know changes are deployed but not committed

## Common Modifications

### Updating Text Content

- Hero headline: Edit `<motion.h1>` in `Hero.tsx:44-53`
- Hero description: Edit `<motion.p>` in `Hero.tsx:56-63`
- CTA button text: Edit `<span>` in `Hero.tsx:90`
- Badge text: Edit `<motion.p>` in `Hero.tsx:94-101`
- Footer copyright: Edit in `Footer.tsx:8`

### Styling Changes

- Use Tailwind CSS classes for all styling
- Follow color palette from DESIGN_SPEC.md
- Maintain dark mode support where applicable
- Keep animations using Framer Motion

### Adding New Components

1. Create component file in `website/src/components/`
2. Import and add to `App.tsx`
3. Follow existing component structure
4. Apply design guidelines from DESIGN_SPEC.md

## Notes

- The website uses React + Vite + Tailwind CSS
- Framer Motion for animations
- All text is in Chinese (Simplified)
- The deploy script requires root access to write to `/var/www/basebit.top`
- Always review DESIGN_SPEC.md before making visual changes
