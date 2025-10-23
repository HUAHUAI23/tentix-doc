# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**tentix-doc** is a documentation site for Tentix, an AI-native customer service platform. The project is built with Next.js 16 and Fumadocs, a documentation framework optimized for MDX content. The documentation covers API endpoints, architectural concepts, and user guides for the Tentix system.

**Tentix** (Ten + Ticketing System) provides 10x faster customer support through:
- AI-driven ticket responses using LangGraph workflows
- Vector-based knowledge retrieval (PostgreSQL + pgvector)
- Real-time communication (WebSocket + SSE)
- Multi-channel integrations (Feishu/Lark)

## Common Commands

### Development
```bash
npm run dev          # Start dev server with Turbo (http://localhost:3000)
# or
pnpm dev
# or
yarn dev
```

### Build & Production
```bash
npm run build        # Build for production
npm start            # Start production server
```

### Linting
```bash
npm run lint         # Run ESLint
```

### Post-Install
```bash
npm run postinstall  # Runs fumadocs-mdx to process MDX files
```

## Architecture & Structure

### Technology Stack
- **Framework**: Next.js 16 with App Router
- **Documentation**: Fumadocs MDX (v13.0.0 + UI v16.0.1)
- **Content**: MDX files with frontmatter
- **Styling**: Tailwind CSS v4
- **Package Manager**: Supports npm/pnpm/yarn/bun
- **Runtime**: React 19

### Key Directory Structure

```
tentix-doc/
├── content/docs/           # MDX documentation files
│   ├── index.mdx          # Documentation homepage
│   └── *.mdx              # Individual doc pages
├── src/
│   ├── app/               # Next.js App Router
│   │   ├── (home)/        # Landing page route group
│   │   ├── docs/          # Documentation pages
│   │   │   ├── layout.tsx # Docs layout with sidebar/navigation
│   │   │   └── [[...slug]]/page.tsx # Dynamic doc page routes
│   │   ├── api/search/    # Search API endpoint
│   │   ├── og/docs/       # Open Graph image generation
│   │   └── llms-full.txt/ # LLM-optimized content export
│   └── lib/
│       ├── source.ts      # Content source configuration
│       └── layout.shared.tsx # Shared layout options
├── source.config.ts       # Fumadocs MDX config
├── 文档目录要求.md         # Chinese doc structure requirements
├── 架构.md                # Architecture diagram (RAG workflow)
└── API_DOCUMENTATION_GUIDE.md # Comprehensive API reference
```

### Content Management (Fumadocs MDX)

**Content Source** (`src/lib/source.ts`):
- Uses `fumadocs-core/source` loader with base URL `/docs`
- Automatically generates page tree from `content/docs/` directory
- Includes lucide-icons plugin for icon support
- Provides `getPageImage()` for OG image generation
- Provides `getLLMText()` for AI-friendly content export

**Configuration** (`source.config.ts`):
- Frontmatter schema validation
- Meta schema for `meta.json` files
- Post-processing includes processed markdown output
- Customizable MDX options

**MDX Files**:
- Stored in `content/docs/`
- Support frontmatter (title, description, etc.)
- Can include React components via `mdx-components.tsx`
- Automatically indexed for search

### Routing Architecture

1. **Home Route** (`app/(home)/`): Landing page with separate layout
2. **Docs Route** (`app/docs/`): Documentation with `DocsLayout` from Fumadocs UI
   - Dynamic catch-all route: `[[...slug]]/page.tsx`
   - Renders MDX content from `content/docs/`
   - Includes sidebar navigation generated from page tree
3. **API Routes**:
   - `/api/search`: Full-text search powered by Fumadocs
   - `/api/llms-full.txt`: Exports all docs in LLM-friendly format
   - `/og/docs/[...slug]`: Dynamic OG image generation

### Layout System

**Shared Options** (`src/lib/layout.shared.tsx`):
- `baseOptions()` provides common configuration for both home and docs layouts
- Navigation bar configuration (`nav.title`, `nav.links`)
- Can be customized per layout while keeping consistency

**Docs Layout** (`src/app/docs/layout.tsx`):
- Uses `DocsLayout` from `fumadocs-ui/layouts/docs`
- Provides sidebar with auto-generated page tree
- Includes search, theme toggle, and navigation

## Important Context

### Tentix Platform Background

This documentation site serves the **Tentix** platform, which has the following technical architecture:

**Backend**:
- Bun runtime with Hono framework
- PostgreSQL with Drizzle ORM and pgvector extension
- Monorepo managed by Turborepo
- Authentication: JWT with AES-CBC encryption
- Storage: MinIO (S3-compatible)

**AI Workflow**:
- Query refinement using LangChain
- Vector search with pgvector (1536 dimensions)
- LangGraph-based agent workflow
- Context injection from unified knowledge base

**Key API Modules** (documented in `API_DOCUMENTATION_GUIDE.md`):
1. Auth (`/api/auth`) - Login, register, third-party auth, Sealos integration
2. User (`/api/user`) - Profile, tickets, config
3. Ticket (`/api/ticket`) - CRUD, transfer, status updates
4. Chat (`/api/chat`) - WebSocket, SSE, AI auto-reply
5. Admin (`/api/admin`) - User management, staff lists
6. Feedback (`/api/feedback`) - Message, staff, ticket feedback
7. File (`/api/file`) - Presigned URLs for MinIO
8. Feishu (`/api/feishu`) - OAuth integration
9. KB (`/api/kb`) - Knowledge base management

### Documentation Requirements

Per `文档目录要求.md`, the docs should cover:
- Quick start guide (Tentix operation manual, API key setup)
- Third-party integrations (FastGPT)
- Deployment manual
- Technical manuals (RAG intro, hybrid search, rerank)

### RAG Architecture

The `架构.md` file contains a Mermaid diagram showing:
- New ticket or message triggers query refinement
- LangChain generates ideal queries
- Vector search in unified `knowledge_base` table
- Top-K results injected as context for Agent
- Agent generates final response

## Development Guidelines

### Adding New Documentation

1. Create MDX file in `content/docs/`
2. Add frontmatter (title, description, etc.)
3. Content will be auto-indexed for search
4. Page tree updates automatically
5. No manual routing needed

### Customizing Layout

- Edit `src/lib/layout.shared.tsx` for shared config (logo, nav links)
- Edit individual layouts for route-specific changes
- Use Fumadocs UI components for consistency

### Working with MDX

- Use `mdx-components.tsx` to define custom React components
- Fumadocs provides built-in components (Callout, Card, etc.)
- Processed markdown available via `page.data.getText('processed')`

### Search Functionality

- Powered by `fumadocs-core` search
- Automatically indexes all MDX content
- API route: `/api/search/route.ts`
- No additional setup required

### Building for Production

- Run `npm run build` to generate static pages
- MDX files are processed during build
- `postinstall` hook ensures MDX processing runs after deps install
- Output is optimized Next.js build

## Special Features

### LLM Content Export

The `/llms-full.txt` route exports all documentation in a single text file optimized for LLM consumption:
- Includes processed markdown without frontmatter
- Each page prefixed with title and URL
- Useful for AI tools to reference documentation

### Open Graph Images

Dynamic OG image generation at `/og/docs/[...slug]/route.tsx`:
- Auto-generates images for each doc page
- Used for social media previews
- Configured via `getPageImage()` in `source.ts`

### Icon Support

Lucide icons can be used directly in MDX via the `lucideIconsPlugin`:
```mdx
<Icon name="arrow-right" />
```

## Troubleshooting

**MDX not updating**: Run `npm run postinstall` or `fumadocs-mdx` manually

**Search not working**: Ensure all MDX files have valid frontmatter and the search API route is built

**Build failures**: Check MDX syntax, ensure all imports in `mdx-components.tsx` are valid

**TypeScript errors**: Fumadocs generates types in `.source/` - ensure this is not gitignored
