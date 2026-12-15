<h1 align="center">
  <a href="https://github.com/iremlopsum/emittify/" target="_blank" rel="noopener noreferrer">
    🛩 Emittify
  </a>
</h1>

<h4 align="center">
  <strong>A tiny event emitter.</strong>
</h4>

<p align="center">
  <a href="https://www.npmjs.org/package/@iremlopsum/emittify">
    <img src="https://badge.fury.io/js/@iremlopsum%2Femittify.svg" alt="Current npm package version." />
  </a>
  <a href="https://iremlopsum.github.io/emittify/" target="_blank" rel="noopener noreferrer">
    <img src="https://img.shields.io/badge/🌐-Live%20Demo-blue" alt="Live Demo" />
  </a>
  <a href="#">
    <img src="https://img.shields.io/badge/PRs-welcome-brightgreen.svg" alt="PRs welcome!" />
  </a>
</p>

## 🎯 Purpose

Emittify is a tiny event emitter written with first class Typescript support.
It supports caching, event deduplication, and has React hooks.

> 🌐 **[Try the live demo →](https://iremlopsum.github.io/emittify/)** - Interactive examples showcasing all features

## 🏗️ Installation

```sh
yarn add @iremlopsum/emittify
```

- **Zero dependencies.** React is an **optional** peer dependency: the core (`@iremlopsum/emittify`) works in any
  framework or plain JS/TS. You only need `react` (>= 18) if you import the hooks from `@iremlopsum/emittify/react`.
- **ESM-only**, for Node `^20.19.0 || >=22.12.0` and any bundler. `require('@iremlopsum/emittify')` also works on those
  Node versions (via Node's `require(esm)`), and returns the module namespace, so use `.default`.

Upgrading from 1.x? See the [2.0.0 migration notes](./CHANGELOG.md#200).

## 💻 Usage

### 🆕 Creating an Emitter with types

```ts
// events-core.ts

// Import the emittify module.
import Emittify from '@iremlopsum/emittify'
// Importing toast notification component props type to use in the emittify module.
import type { ToastNotificationPropsType } from '@components/ToastNotification'

// Type for the emitter key is the name of the event and value is the type of the event.
interface EventsType {
  'direct-message-count': number
  'toast-notification': ToastNotificationPropsType
}

const emitter = new Emittify<EventsType>({
  // Cache is used to cache events and provide initial values to new listeners
  cachedEvents: ['direct-message-count'],

  // Deduplication prevents emitting events when values haven't changed
  deduplicatedEvents: [
    { event: 'direct-message-count', comparison: 'shallow' }, // For primitives/simple objects
    { event: 'toast-notification', comparison: 'deep' }, // For nested objects
  ],
})

export default emitter
```

### 📧 Sending and listening to events

```ts
// File where you want to use it
import emitter from './events-core'

// Register a listener for the 'toast-notification' event.
emitter.listen('toast-notification', data => {
  const { message, type } = data // All is typed and auto-completed

  console.log({ message, type })
})

// Emit the 'toast-notification' event.
// All is typed and auto-completed.
emitter.send('toast-notification', {
  message: 'Hello World',
  type: 'success',
})

// Emit the 'direct-message-count' event.
emitter.send('direct-message-count', 10)

// Get the cached event.
const cachedEvent = emitter.getCache('direct-message-count', 0) // Can provide second argument as default value if none is sent yet.
```

### 🎛️ Event Deduplication

Event deduplication prevents redundant emissions when the same value is sent multiple times. This is useful for reducing unnecessary re-renders, network calls, or other side effects.

#### Why Use Deduplication?

- **Performance**: Avoid triggering listeners when data hasn't actually changed
- **Spam Prevention**: Prevent rapid identical events from flooding your system
- **React Optimization**: Reduce unnecessary component re-renders
- **Network Efficiency**: Skip redundant API calls or state updates

#### Comparison Strategies

##### 🔍 Deep Comparison

Deep comparison recursively checks all nested properties. Use for complex objects and arrays.

```ts
interface EventsType {
  'user-profile': {
    id: number
    name: string
    settings: { theme: string; notifications: boolean }
  }
}

const emitter = new Emittify<EventsType>({
  deduplicatedEvents: [{ event: 'user-profile', comparison: 'deep' }],
})

// First send always emits
emitter.send('user-profile', {
  id: 1,
  name: 'John',
  settings: { theme: 'dark', notifications: true },
}) // ✅ Emitted

// Same nested values - blocked
emitter.send('user-profile', {
  id: 1,
  name: 'John',
  settings: { theme: 'dark', notifications: true },
}) // ❌ Blocked

// Changed nested value - emitted
emitter.send('user-profile', {
  id: 1,
  name: 'John',
  settings: { theme: 'light', notifications: true },
}) // ✅ Emitted (theme changed)
```

##### 📏 Shallow Comparison

Shallow comparison only checks first-level properties. Faster, but doesn't detect nested changes.

```ts
interface EventsType {
  counter: number
  status: { active: boolean; count: number }
}

const emitter = new Emittify<EventsType>({
  deduplicatedEvents: [
    { event: 'counter', comparison: 'shallow' },
    { event: 'status', comparison: 'shallow' },
  ],
})

// Primitives work the same as deep comparison
emitter.send('counter', 5) // ✅ Emitted
emitter.send('counter', 5) // ❌ Blocked
emitter.send('counter', 10) // ✅ Emitted

// Shallow only checks top-level properties
emitter.send('status', { active: true, count: 5 }) // ✅ Emitted
emitter.send('status', { active: true, count: 5 }) // ❌ Blocked (same values)
emitter.send('status', { active: false, count: 5 }) // ✅ Emitted (active changed)
```

#### When to Use Which Strategy?

| Use Case                             | Strategy  | Why                                  |
| ------------------------------------ | --------- | ------------------------------------ |
| Primitives (string, number, boolean) | `shallow` | Faster, works the same as deep       |
| Flat objects                         | `shallow` | 10x faster than deep                 |
| Nested objects                       | `deep`    | Detects changes in nested properties |
| Arrays                               | `deep`    | Compares array contents              |
| Large objects (>1000 keys)           | `shallow` | Better performance                   |

#### Treat payloads as immutable

The cache and deduplication keep a reference to the value you send, not a copy. If you mutate an object after sending
it and send it again, deduplication compares the object with itself and drops the change. Send a new object instead:

```ts
emitter.send('form-state', { ...state, name: 'New name' }) // ✅ new object
state.name = 'New name'
emitter.send('form-state', state) // ❌ same object, dropped as a duplicate
```

#### Working with Cached Events

Deduplication works seamlessly with caching:

```ts
const emitter = new Emittify<EventsType>({
  cachedEvents: ['counter'],
  deduplicatedEvents: [{ event: 'counter', comparison: 'shallow' }],
})

emitter.send('counter', 5) // ✅ Emitted and cached
emitter.send('counter', 5) // ❌ Blocked, but cache still updated

// New listeners get cached value
emitter.listen('counter', callback) // Receives 5 immediately
```

#### Clearing Deduplication State

Sometimes you want to reset deduplication to force re-emission:

```ts
// Clear for specific event
emitter.clearDeduplicationCache('counter')
emitter.send('counter', 5) // ✅ Will emit even if 5 was the previous value

// Clear for all events
emitter.clearAllDeduplicationCache()
```

#### Real-World Examples

##### API Polling with Deduplication

```ts
interface EventsType {
  'api-data': { users: User[]; timestamp: number }
}

const emitter = new Emittify<EventsType>({
  cachedEvents: ['api-data'],
  deduplicatedEvents: [{ event: 'api-data', comparison: 'deep' }],
})

// Poll API every 5 seconds
setInterval(async () => {
  const data = await fetchFromAPI()
  // Only emits if data actually changed
  emitter.send('api-data', data)
}, 5000)
```

##### Form State Management

```ts
interface EventsType {
  'form-state': { name: string; email: string; isValid: boolean }
}

const emitter = new Emittify<EventsType>({
  deduplicatedEvents: [{ event: 'form-state', comparison: 'deep' }],
})

// Multiple rapid updates
input.addEventListener('input', () => {
  const state = getFormState()
  // Only emits when state actually changes
  emitter.send('form-state', state)
})
```

### 🧪 Mocking in tests

`@iremlopsum/emittify/mock` exports a class with the same methods as the React emitter, each a spy. By default
`listen()` returns `{ event, clearListener }`, `getCache()` / `useEventListener()` return the fallback value, and
`useListen()` returns nothing. To run a `useListen()` callback in a test, call the one from the latest render:
`emitter.useListen.mock.lastCall[1](value)`. Earlier calls hold callbacks from earlier renders.

**Jest** — in a [setup file](https://jestjs.io/docs/configuration#setupfiles-array):

```js
jest.mock('@iremlopsum/emittify', () => require('@iremlopsum/emittify/mock'))
jest.mock('@iremlopsum/emittify/react', () => require('@iremlopsum/emittify/mock'))
```

**Vitest** — spies come from `vi.fn`:

```ts
import { vi } from 'vitest'

vi.mock('@iremlopsum/emittify/react', async () => {
  const { default: EmittifyMock } = await import('@iremlopsum/emittify/mock')
  return {
    default: class extends EmittifyMock {
      constructor() {
        super(vi.fn)
      }
    },
  }
})
```

With Vitest `globals: true`, `new EmittifyMock()` picks up the global `vi.fn` on its own.

### 🪝 Hooks

#### React

```ts
import Emittify from '@iremlopsum/emittify/react'
```

#### Usage

```tsx
import { useRef } from 'react'

// import previously created emitter
import emitter from '../core/events-core.ts'

const Component = () => {
  // Returns the cached value if one exists, otherwise the fallback (second argument), and re-renders on every send
  const count = emitter.useEventListener('direct-message-count', 0)

  return <button onClick={() => emitter.send('direct-message-count', 100)}>{count}</button>
}

const PointerReadout = () => {
  const latitude = useRef<HTMLSpanElement>(null)

  // Calls the callback on every send without re-rendering the component
  emitter.useListen('map-pointer', ({ lat }) => {
    if (latitude.current) latitude.current.textContent = lat.toFixed(6)
  })

  return <span ref={latitude} />
}
```

Use `useEventListener()` when the value decides what the component renders. Use `useListen()` when the component only
reacts to the event, for example by writing to the DOM or calling an imperative API.

#### Linting hook calls

The rules-of-hooks check in `eslint-plugin-react-hooks` treats a member call such as `emitter.useListen()` as a hook
only when the object's name starts with a capital letter, so it doesn't check `emitter.useEventListener()` or
`emitter.useListen()`. The hooks are bound to the emitter, so you can export them by name and have every call checked:

```ts
// events-core.ts
export const { useEventListener, useListen } = emitter
```

### 🗂 Methods

#### `send()`

```ts
// Send an event with specified name and value.
emittify.send('event-name', value)
```

#### `listen()`

```ts
// Listen to events with specified name and triggers a callback on each event.
const listener = emittify.listen('event-name', callback)

// Listener is an object.
listener.event // Name of the event
listener.clearListener() // Clears the listener
```

The same callback can be registered more than once; each registration is cleared on its own. A listener added while
an event is being sent only receives later sends, and a listener cleared during a send is not called.

If a listener throws, the other listeners still run and `send()` does not throw. The error is re-thrown asynchronously
(in a microtask), so it still reaches `window.onerror`, Node's `uncaughtException` and error trackers such as Sentry.
The same applies when the callback throws on the cached value that `listen()` replays: `listen()` does not throw, and
the listener is still registered.

If the event is in `cachedEvents` and has a cached value, the callback is called immediately with that value.
Falsy values such as `0`, `false`, `''` and `null` are replayed like any other value. A cached `undefined` is treated as
"no value" (for example after `send('event-name', undefined)` to clear it) and is not replayed. Active listeners still
receive every `send()`, including `undefined`.

#### `useEventListener()`

```ts
// Subscribes to the event and returns its latest value, or `initialValue` when nothing (or `undefined`) has been
// received. Starts from the cached value if one exists (same rules as `getCache()`).
emittify.useEventListener('event-name', initialValue)
```

Built on `useSyncExternalStore`, so it is safe under concurrent rendering. Changing the event name behaves like a
fresh mount: it shows the new event's cached value or `initialValue`, never the previous event's value. Function
payloads are returned as values. Without `initialValue` the return type includes `undefined`.

#### `useListen()`

```ts
// Calls the callback with each value sent for the event. Never re-renders the component and returns nothing.
emittify.useListen('event-name', value => {})
```

The callback from the latest render is the one that runs, so it sees current props and state. The hook re-subscribes
only when the event name changes, not when the callback changes. Like `listen()`, it replays the cached value when it
subscribes: on mount and after the event name changes. In development, `StrictMode` runs effects twice, so the cached
value is replayed twice on mount.

It subscribes in an effect, as `useEventListener()` does. A value sent before that effect runs, for example from a
child's mount effect, only arrives if the event is cached.

#### `getCache()`

```ts
// Gets the cached value for event name, or `initialValue` if nothing is cached.
emittify.getCache('event-name', initialValue)
```

Cached `0`, `false`, `''` and `null` are returned as-is. A cached `undefined` counts as "no value", so
`getCache()` returns `initialValue` after `send('event-name', undefined)`. Without `initialValue` the return type
includes `undefined`.

#### `clearCache()`

```ts
// Clears cache for given event name.
emittify.clearCache('event-name')
```

#### `clearAllCache()`

```ts
// Clears all of the cache.
emittify.clearAllCache()
```

#### `clearAll()`

```ts
// Removes all listeners, cached values and deduplication state. The options passed to the constructor are kept.
emittify.clearAll()
```

That includes the listeners of hooks in components that are still mounted. Those components stop receiving events
until they remount or their event name changes: `useEventListener()` keeps returning the last value it received, and
`useListen()` stops calling its callback. Call `clearAll()` when no component using the hooks is mounted, for example
between tests.

#### `clearDeduplicationCache()`

```ts
// Clears the previous value for a specific deduplicated event.
// The next send will always emit since there's no previous value to compare.
emittify.clearDeduplicationCache('event-name')
```

#### `clearAllDeduplicationCache()`

```ts
// Clears all previous values for deduplicated events.
// Next sends will always emit since there are no previous values to compare.
emittify.clearAllDeduplicationCache()
```

## 🛠️ Development

### Setup

To set up the development environment, run:

```sh
yarn setup
```

This command will:

- Install all dependencies
- Set up git hooks for code quality

### Pre-commit Hook

The project includes a pre-commit hook that automatically runs before each commit to ensure code quality. The hook performs:

1. **TypeScript Type Checking** - Validates all TypeScript types
2. **Code Formatting** - Checks Prettier formatting
3. **Test Suite** - Runs the full test suite

If any check fails, the commit will be blocked until the issues are fixed.

#### Manual Hook Installation

If you need to reinstall the git hooks manually:

```sh
bash scripts/install-hooks.sh
```

#### Bypassing the Hook

While not recommended, you can bypass the pre-commit hook in emergency situations:

```sh
git commit --no-verify -m "your message"
```

### Available Scripts

```sh
# Run tests
yarn test

# Run tests in watch mode
yarn test:watch

# Run tests with coverage report
yarn test:coverage

# Build the project
yarn build

# Load the built package in plain Node (run after build)
yarn test:dist

# Check the bundle size budget (run after build)
yarn size

# Lint the published package shape (publint, arethetypeswrong)
yarn lint:package

# Clean build artifacts
yarn clean:build
```

## 💖 Code of Conduct

This library has adopted a Code of Conduct that we expect project participants to adhere to. Please read the [full text](./CODE_OF_CONDUCT.md) so that you can understand what actions will and will not be tolerated.

## 📰 License

Emittify is licensed under the [MIT License](./LICENSE).
