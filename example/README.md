# Emittify Example - Vite + React + Tailwind + Motion

This is a demonstration project showcasing the **Emittify** event emitter library with a modern React stack.

## 🚀 Tech Stack

- **Vite** - Next generation frontend tooling
- **React 18** - UI library
- **TypeScript** - Type safety
- **Tailwind CSS** - Utility-first CSS framework
- **Motion** (`motion/react`) - Animation library
- **three.js** - WebGL fluid background
- **Emittify** - Type-safe event emitter

## 🎯 Features Demonstrated

- ✨ **Event Emission**: Send and listen to events across components
- 💾 **Event Caching**: Cached events provide initial values to new listeners
- 🎨 **Event Deduplication**: Prevents redundant emissions when values haven't changed
- ⚛️ **React Hooks**: `useEventListener` for reactive state, `useListen` for callbacks without re-renders
- 🎭 **Animations**: Motion animations triggered by events
- 🌓 **Theme Switching**: Persistent theme preference using cached events

## 📦 Installation

The demo uses the library from the parent folder (`"emittify": "file:.."`), so build the library first:

```bash
# In the repository root
yarn install
yarn build

# Then in example/
yarn install
```

Yarn copies the library into `node_modules` when it installs. After changing the library, run `yarn build` in the root
again and `yarn install --force` here.

## 🏃 Running the Example

```bash
# Start development server
yarn dev
```

Then open [http://localhost:5173](http://localhost:5173) in your browser.

## 🏗️ Build for Production

```bash
# Build the project
yarn build

# Preview the production build
yarn preview
```

The production build is served under `/emittify/`, the GitHub Pages path, so the preview runs at
[http://localhost:4173/emittify/](http://localhost:4173/emittify/).

## 📚 What's Inside

### Event Definitions (`events/index.ts`)

`ExampleEvents` types every event, and `exampleEmitter` is the shared emitter the examples use. It caches the theme,
stats, form and API events, and deduplicates most of them.

| Event                                           | Used by             |
| ----------------------------------------------- | ------------------- |
| `mouse-position`, `mouse-particles`             | Mouse Trail         |
| `stats-messages`, `stats-users`, `stats-alerts` | Live Stats          |
| `notification`                                  | Smart Notifications |
| `theme`                                         | Theme Sync          |
| `api-data-deduped`, `api-data-no-dedup`         | API Polling         |
| `form-data`                                     | Form Sync           |
| `scroll-position`                               | Scroll Parallax     |

### Page (`src/App.tsx`)

Lays out the landing page sections (`src/components/`), the interactive examples, the fluid background
(`LiquidEther`) and the blur at the bottom of the page (`GradualBlur`).

### Interactive Examples (`src/components/examples/`)

- **Mouse Trail**: real-time events with particle effects, and a position readout that uses `useListen`
- **Live Stats**: cached events give new subscribers their values right away
- **Smart Notifications**: deep deduplication prevents notification spam
- **Theme Sync**: a cached theme keeps all components in sync
- **API Polling**: deduplication skips updates when the data hasn't changed
- **Form Sync**: two forms stay in sync with shallow deduplication
- **Scroll Parallax**: high-frequency scroll events with optional throttling

## 🎓 Learn More

- [Emittify Documentation](../README.md)
- [Vite Documentation](https://vitejs.dev/)
- [React Documentation](https://react.dev/)
- [Tailwind CSS](https://tailwindcss.com/)
- [Motion](https://motion.dev/)

## 📝 License

MIT
