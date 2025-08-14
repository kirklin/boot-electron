# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is an **Electron application template** that provides a robust foundation for building desktop applications. Built with React, TypeScript, and Vite, it demonstrates a service-oriented architecture using dependency injection via TSyringe. The template includes example features like desktop capture, themes, shortcuts, configuration management, and a modern UI built with shadcn/ui components.

**Template Features**:

- Complete service-oriented architecture with dependency injection
- Modular feature organization with clear separation of concerns
- Type-safe IPC communication between main and renderer processes
- Modern React UI with shadcn/ui component system
- Built-in theme system, shortcuts management, and configuration handling
- Production-ready build pipeline with Electron Forge

## Development Commands

- `pnpm start` - Start the Electron app in development mode using Electron Forge
- `pnpm package` - Package the app for distribution
- `pnpm make` - Build distributable packages (installers, etc.)
- `pnpm publish` - Publish the app
- `pnpm lint:fix` - Fix ESLint issues automatically
- `pnpm ui` - Add shadcn/ui components using the CLI

## Architecture

### Main Process (`src/main/`)

- **Dependency Injection**: Uses TSyringe container with service identifiers defined in `service-identifiers.ts`
- **Service-Oriented**: All features are implemented as services registered at app startup in `main.ts`
- **IPC Communication**: Centralized through `ipc-router.ts` which connects main process services to renderer APIs
- **Feature Organization**: Each feature has its own directory with service, IPC handler, and related files

Key services:

- `WindowsMainService`: Window management
- `CapturerMainService`: Desktop capture functionality
- `ConfigurationService`: App settings and configuration
- `ShortcutsService`: Global shortcuts management
- `ThemeMainService`: Theme switching
- `CommandsService`: Command palette functionality
- `LifecycleMainService`: App lifecycle management

### Preload (`src/preload/`)

- **API Bridge**: Exposes safe APIs to renderer process via `preload.ts`
- **Feature APIs**: Each feature has its own API file in `apis/` directory
- **Type Safety**: APIs are typed and exposed through `api.d.ts` in renderer

### Renderer (`src/renderer/`)

- **React + TypeScript**: Modern React with TypeScript
- **Routing**: React Router for navigation
- **UI Components**: shadcn/ui component library with Tailwind CSS
- **Theme System**: Light/dark theme support via context
- **Feature Pages**: Organized by feature (capturer, settings, shortcuts)

### Project Structure Patterns

1. **Feature-Based Organization**: Each feature has main service, IPC handlers, preload API, and renderer components
2. **Service Registration**: All services registered as singletons in main process startup
3. **Lifecycle Management**: DisposableStore pattern for cleanup
4. **Type Safety**: Full TypeScript coverage with proper API definitions

### Build Configuration

- **Electron Forge**: Primary build tool configured in `forge.config.ts`
- **Vite**: Separate configs for main (`vite.main.config.ts`), preload (`vite.preload.config.ts`), and renderer (`vite.renderer.config.ts`)
- **Security**: Electron fuses configured for security best practices
- **Packaging**: Multiple target formats (Squirrel, ZIP, RPM, DEB)

## Key Implementation Notes

- All services must implement proper disposal via the DisposableStore pattern
- IPC communication follows a consistent pattern: service → IPC handler → preload API → renderer
- UI components use the established shadcn/ui patterns and Tailwind styling
- New features should follow the existing service-oriented architecture
- Global shortcuts are managed centrally through the ShortcutsService

### React Development Guidelines

- **React Hooks**: Use React 19's `use` hook instead of `useContext` for consuming Context. This is enforced by ESLint rule `react/no-use-context`
- **Context Consumption**: Always use `use(Context)` for consuming React Context values
- **Performance**: Use `useMemo` and `useCallback` to optimize Context providers and prevent unnecessary re-renders
- **Type Safety**: All Context types must be properly typed with TypeScript interfaces

Example:

```tsx
// ✅ Correct - Using React 19 'use' hook
import { use } from "react";

function MyComponent() {
  const context = use(MyContext);
  return <div>{context.value}</div>;
}
```

```tsx
// ❌ Incorrect - Using legacy useContext
// eslint-disable-next-line react/no-use-context
import { useContext } from "react";

function AnotherComponent() {
  // eslint-disable-next-line react/no-use-context
  const context = useContext(MyContext); // ESLint error
  return <div>{context.value}</div>;
}
```

### Layout System

- **Unified Layout**: Use the new unified layout system (`~/renderer/layout/main`) for consistent UI structure
- **Layout Modes**: Support multiple layout modes (standard, compact, fullscreen) through configuration
- **Responsive Design**: All layouts must be responsive and adapt to different screen sizes
- **Theme Integration**: Layout components should integrate with the theme system

### Code Documentation Guidelines

- **Important Functions**: Use both `@en` and `@zh` annotations for critical public APIs and main service methods
- **General Comments**: Use English for regular code comments and documentation
- **Comment Format**: Follow JSDoc format for important function documentation

### Storage Architecture

The project uses a three-layer storage infrastructure inspired by VSCode:

1. **FileService**: Low-level file operations with event notifications
2. **StorageService**: Key-value storage with scopes (APPLICATION, PROFILE) and targets (USER, MACHINE)
3. **ConfigurationService**: High-level configuration management with layered settings (DEFAULT → APPLICATION → USER → USER_LOCAL)

**Configuration Files Location**:

- User settings: `~/.boot-electron/settings.json`
- Local settings: `~/.boot-electron/settings-local.json`
- Storage data: `{userDataPath}/storage/`
