/// <reference path="../setup.d.ts" />

import * as React from 'react'
import { render } from '@testing-library/react'

import Emitter from '../../react/index'

// Import utilities from testing library
const { waitFor, screen } = require('@testing-library/react')
const { act } = React as any

describe('React Emitter', () => {
  describe('useEventListener() Hook', () => {
    it('should return initial fallback value on mount', () => {
      interface Events {
        counter: number
      }
      const emitter = new Emitter<Events>()

      const TestComponent = () => {
        const count = emitter.useEventListener('counter', 0)
        return <div data-testid="count">{count}</div>
      }

      render(<TestComponent />)

      expect(screen.getByTestId('count')).toHaveTextContent('0')
    })

    it('should return cached value if exists (overrides fallback)', () => {
      interface Events {
        counter: number
      }
      const emitter = new Emitter<Events>({ cachedEvents: ['counter'] })

      emitter.send('counter', 42)

      const TestComponent = () => {
        const count = emitter.useEventListener('counter', 0)
        return <div data-testid="count">{count}</div>
      }

      render(<TestComponent />)

      expect(screen.getByTestId('count')).toHaveTextContent('42')
    })

    it('should update value when event is sent', async () => {
      interface Events {
        counter: number
      }
      const emitter = new Emitter<Events>()

      const TestComponent = () => {
        const count = emitter.useEventListener('counter', 0)
        return <div data-testid="count">{count}</div>
      }

      render(<TestComponent />)

      expect(screen.getByTestId('count')).toHaveTextContent('0')

      act(() => {
        emitter.send('counter', 5)
      })

      await waitFor(() => {
        expect(screen.getByTestId('count')).toHaveTextContent('5')
      })

      act(() => {
        emitter.send('counter', 10)
      })

      await waitFor(() => {
        expect(screen.getByTestId('count')).toHaveTextContent('10')
      })
    })

    it('should update multiple components using same hook', async () => {
      interface Events {
        message: string
      }
      const emitter = new Emitter<Events>()

      const Component1 = () => {
        const message = emitter.useEventListener('message', 'default')
        return <div data-testid="message-1">{message}</div>
      }

      const Component2 = () => {
        const message = emitter.useEventListener('message', 'default')
        return <div data-testid="message-2">{message}</div>
      }

      render(
        <>
          <Component1 />
          <Component2 />
        </>,
      )

      expect(screen.getByTestId('message-1')).toHaveTextContent('default')
      expect(screen.getByTestId('message-2')).toHaveTextContent('default')

      act(() => {
        emitter.send('message', 'updated')
      })

      await waitFor(() => {
        expect(screen.getByTestId('message-1')).toHaveTextContent('updated')
        expect(screen.getByTestId('message-2')).toHaveTextContent('updated')
      })
    })

    it('should clean up listener on unmount', () => {
      interface Events {
        counter: number
      }
      const emitter = new Emitter<Events>()
      const clearSpy = jest.fn()

      // Override the listen method to spy on the returned clearListener
      const originalListen = emitter.listen.bind(emitter)
      const listenSpy = jest.fn((key, callback) => {
        const listener = originalListen(key, callback)
        return {
          ...listener,
          clearListener: () => {
            clearSpy()
            listener.clearListener()
          },
        }
      })
      emitter.listen = listenSpy as any

      const TestComponent = () => {
        const count = emitter.useEventListener('counter', 0)
        return <div data-testid="count">{count}</div>
      }

      const { unmount } = render(<TestComponent />)

      expect(listenSpy).toHaveBeenCalledTimes(1)
      expect(clearSpy).not.toHaveBeenCalled()

      unmount()

      expect(clearSpy).toHaveBeenCalledTimes(1)
    })

    it('should not trigger updates after unmount', async () => {
      interface Events {
        counter: number
      }
      const emitter = new Emitter<Events>()
      const renderSpy = jest.fn()

      const TestComponent = () => {
        const count = emitter.useEventListener('counter', 0)
        renderSpy()
        return <div data-testid="count">{count}</div>
      }

      const { unmount } = render(<TestComponent />)

      const initialRenderCount = renderSpy.mock.calls.length

      unmount()

      act(() => {
        emitter.send('counter', 5)
      })

      // Wait a bit to ensure no re-renders happened
      await new Promise(resolve => setTimeout(resolve, 100))

      expect(renderSpy).toHaveBeenCalledTimes(initialRenderCount)
    })

    it('should work with multiple instances in same component', async () => {
      interface Events {
        counter: number
        message: string
      }
      const emitter = new Emitter<Events>()

      const TestComponent = () => {
        const count = emitter.useEventListener('counter', 0)
        const message = emitter.useEventListener('message', 'default')
        return (
          <div>
            <div data-testid="count">{count}</div>
            <div data-testid="message">{message}</div>
          </div>
        )
      }

      render(<TestComponent />)

      expect(screen.getByTestId('count')).toHaveTextContent('0')
      expect(screen.getByTestId('message')).toHaveTextContent('default')

      act(() => {
        emitter.send('counter', 42)
      })

      await waitFor(() => {
        expect(screen.getByTestId('count')).toHaveTextContent('42')
      })

      expect(screen.getByTestId('message')).toHaveTextContent('default')

      act(() => {
        emitter.send('message', 'hello')
      })

      await waitFor(() => {
        expect(screen.getByTestId('message')).toHaveTextContent('hello')
      })

      expect(screen.getByTestId('count')).toHaveTextContent('42')
    })

    it('should work with different event types', async () => {
      interface Events {
        'string-event': string
        'number-event': number
        'boolean-event': boolean
        'object-event': { id: number; name: string }
      }
      const emitter = new Emitter<Events>()

      const TestComponent = () => {
        const stringValue = emitter.useEventListener('string-event', 'default')
        const numberValue = emitter.useEventListener('number-event', 0)
        const booleanValue = emitter.useEventListener('boolean-event', false)
        const objectValue = emitter.useEventListener('object-event', { id: 0, name: 'default' })

        return (
          <div>
            <div data-testid="string">{stringValue}</div>
            <div data-testid="number">{numberValue}</div>
            <div data-testid="boolean">{booleanValue.toString()}</div>
            <div data-testid="object">{JSON.stringify(objectValue)}</div>
          </div>
        )
      }

      render(<TestComponent />)

      act(() => {
        emitter.send('string-event', 'hello')
        emitter.send('number-event', 42)
        emitter.send('boolean-event', true)
        emitter.send('object-event', { id: 1, name: 'test' })
      })

      await waitFor(() => {
        expect(screen.getByTestId('string')).toHaveTextContent('hello')
        expect(screen.getByTestId('number')).toHaveTextContent('42')
        expect(screen.getByTestId('boolean')).toHaveTextContent('true')
        expect(screen.getByTestId('object')).toHaveTextContent(JSON.stringify({ id: 1, name: 'test' }))
      })
    })

    it('should maintain type safety for event values', () => {
      interface Events {
        'typed-event': { userId: number; username: string }
      }
      const emitter = new Emitter<Events>()

      const TestComponent = () => {
        const value = emitter.useEventListener('typed-event', { userId: 0, username: 'default' })

        // Type checking - these should not cause TypeScript errors
        const userId: number = value.userId
        const username: string = value.username

        return (
          <div>
            <div data-testid="user-id">{userId}</div>
            <div data-testid="username">{username}</div>
          </div>
        )
      }

      render(<TestComponent />)

      expect(screen.getByTestId('user-id')).toHaveTextContent('0')
      expect(screen.getByTestId('username')).toHaveTextContent('default')
    })

    it('should re-render component when value changes', async () => {
      interface Events {
        counter: number
      }
      const emitter = new Emitter<Events>()
      const renderSpy = jest.fn()

      const TestComponent = () => {
        const count = emitter.useEventListener('counter', 0)
        renderSpy(count)
        return <div data-testid="count">{count}</div>
      }

      render(<TestComponent />)

      expect(renderSpy).toHaveBeenCalledWith(0)

      act(() => {
        emitter.send('counter', 1)
      })

      await waitFor(() => {
        expect(renderSpy).toHaveBeenCalledWith(1)
      })

      act(() => {
        emitter.send('counter', 2)
      })

      await waitFor(() => {
        expect(renderSpy).toHaveBeenCalledWith(2)
      })
    })

    it('should handle rapid event changes', async () => {
      interface Events {
        counter: number
      }
      const emitter = new Emitter<Events>()

      const TestComponent = () => {
        const count = emitter.useEventListener('counter', 0)
        return <div data-testid="count">{count}</div>
      }

      render(<TestComponent />)

      act(() => {
        for (let i = 1; i <= 10; i++) {
          emitter.send('counter', i)
        }
      })

      await waitFor(() => {
        expect(screen.getByTestId('count')).toHaveTextContent('10')
      })
    })

    it('should work with button clicks', async () => {
      interface Events {
        counter: number
      }
      const emitter = new Emitter<Events>()

      const TestComponent = () => {
        const count = emitter.useEventListener('counter', 0)

        return (
          <div>
            <div data-testid="count">{count}</div>
            <button data-testid="increment" onClick={() => emitter.send('counter', count + 1)}>
              Increment
            </button>
          </div>
        )
      }

      render(<TestComponent />)

      expect(screen.getByTestId('count')).toHaveTextContent('0')

      const button = screen.getByTestId('increment')

      act(() => {
        button.click()
      })

      await waitFor(() => {
        expect(screen.getByTestId('count')).toHaveTextContent('1')
      })

      act(() => {
        button.click()
      })

      await waitFor(() => {
        expect(screen.getByTestId('count')).toHaveTextContent('2')
      })
    })

    it('should handle cached events with multiple components mounting at different times', async () => {
      interface Events {
        message: string
      }
      const emitter = new Emitter<Events>({ cachedEvents: ['message'] })

      emitter.send('message', 'initial')

      const Component = ({ id }: { id: string }) => {
        const message = emitter.useEventListener('message', 'default')
        return <div data-testid={`message-${id}`}>{message}</div>
      }

      const { rerender } = render(<Component id="1" />)

      expect(screen.getByTestId('message-1')).toHaveTextContent('initial')

      rerender(
        <>
          <Component id="1" />
          <Component id="2" />
        </>,
      )

      expect(screen.getByTestId('message-1')).toHaveTextContent('initial')
      expect(screen.getByTestId('message-2')).toHaveTextContent('initial')

      act(() => {
        emitter.send('message', 'updated')
      })

      await waitFor(() => {
        expect(screen.getByTestId('message-1')).toHaveTextContent('updated')
        expect(screen.getByTestId('message-2')).toHaveTextContent('updated')
      })
    })
  })

  describe('Memory Leak Prevention', () => {
    it('should not accumulate listeners after multiple mount/unmount cycles', () => {
      interface Events {
        counter: number
      }
      const emitter = new Emitter<Events>()

      // Track listener count by intercepting listen and clear
      let listenerCount = 0
      const originalListen = emitter.listen.bind(emitter)

      emitter.listen = jest.fn((key, callback) => {
        listenerCount++
        const listener = originalListen(key, callback)
        return {
          ...listener,
          clearListener: () => {
            listenerCount--
            listener.clearListener()
          },
        }
      }) as any

      const TestComponent = () => {
        const count = emitter.useEventListener('counter', 0)
        return <div>{count}</div>
      }

      // Mount and unmount multiple times
      for (let i = 0; i < 5; i++) {
        const { unmount } = render(<TestComponent />)
        unmount()
      }

      expect(listenerCount).toBe(0)
    })

    it('should clean up all listeners from multiple hooks in same component', () => {
      interface Events {
        'event-1': string
        'event-2': number
        'event-3': boolean
      }
      const emitter = new Emitter<Events>()

      let listenerCount = 0
      const originalListen = emitter.listen.bind(emitter)

      emitter.listen = jest.fn((key, callback) => {
        listenerCount++
        const listener = originalListen(key, callback)
        return {
          ...listener,
          clearListener: () => {
            listenerCount--
            listener.clearListener()
          },
        }
      }) as any

      const TestComponent = () => {
        emitter.useEventListener('event-1', 'default')
        emitter.useEventListener('event-2', 0)
        emitter.useEventListener('event-3', false)
        return <div>Test</div>
      }

      const { unmount } = render(<TestComponent />)

      expect(listenerCount).toBe(3)

      unmount()

      expect(listenerCount).toBe(0)
    })

    it('should handle component updates without adding duplicate listeners', () => {
      interface Events {
        counter: number
      }
      const emitter = new Emitter<Events>()

      let listenerCount = 0
      const originalListen = emitter.listen.bind(emitter)

      emitter.listen = jest.fn((key, callback) => {
        listenerCount++
        return originalListen(key, callback)
      }) as any

      const TestComponent = ({ value }: { value: number }) => {
        const count = emitter.useEventListener('counter', 0)
        return <div data-testid="count">{count + value}</div>
      }

      const { rerender } = render(<TestComponent value={0} />)

      const initialListenerCount = listenerCount

      // Rerender with different prop (should not add new listeners)
      rerender(<TestComponent value={10} />)
      rerender(<TestComponent value={20} />)
      rerender(<TestComponent value={30} />)

      expect(listenerCount).toBe(initialListenerCount)
    })
  })

  describe('Integration with Base Emitter Methods', () => {
    it('should work alongside regular listen() calls', async () => {
      interface Events {
        counter: number
      }
      const emitter = new Emitter<Events>()
      const regularCallback = jest.fn()

      emitter.listen('counter', regularCallback)

      const TestComponent = () => {
        const count = emitter.useEventListener('counter', 0)
        return <div data-testid="count">{count}</div>
      }

      render(<TestComponent />)

      act(() => {
        emitter.send('counter', 42)
      })

      await waitFor(() => {
        expect(screen.getByTestId('count')).toHaveTextContent('42')
        expect(regularCallback).toHaveBeenCalledWith(42)
      })
    })

    it('should respect clearAllCache()', async () => {
      interface Events {
        'cached-event': string
      }
      const emitter = new Emitter<Events>({ cachedEvents: ['cached-event'] })

      emitter.send('cached-event', 'cached-value')
      emitter.clearAllCache()

      const TestComponent = () => {
        const value = emitter.useEventListener('cached-event', 'fallback')
        return <div data-testid="value">{value}</div>
      }

      render(<TestComponent />)

      expect(screen.getByTestId('value')).toHaveTextContent('fallback')
    })

    it('should respect clearCache()', async () => {
      interface Events {
        'event-1': string
        'event-2': string
      }
      const emitter = new Emitter<Events>({ cachedEvents: ['event-1', 'event-2'] })

      emitter.send('event-1', 'value-1')
      emitter.send('event-2', 'value-2')
      emitter.clearCache('event-1')

      const TestComponent = () => {
        const value1 = emitter.useEventListener('event-1', 'fallback-1')
        const value2 = emitter.useEventListener('event-2', 'fallback-2')
        return (
          <div>
            <div data-testid="value-1">{value1}</div>
            <div data-testid="value-2">{value2}</div>
          </div>
        )
      }

      render(<TestComponent />)

      expect(screen.getByTestId('value-1')).toHaveTextContent('fallback-1')
      expect(screen.getByTestId('value-2')).toHaveTextContent('value-2')
    })
  })

  describe('Falsy, undefined and function values', () => {
    interface Events {
      rating: number
      cleared: number | undefined
      formatter: (value: number) => string
      'rating-a': number
      'rating-b': number
    }

    it('starts from a cached 0 instead of the fallback', () => {
      const emitter = new Emitter<Events>({ cachedEvents: ['rating'] })

      emitter.send('rating', 0)

      const TestComponent = () => {
        const rating = emitter.useEventListener('rating', 4)
        return <div data-testid="rating">{String(rating)}</div>
      }

      render(<TestComponent />)

      expect(screen.getByTestId('rating')).toHaveTextContent('0')
    })

    it('uses the fallback when nothing is cached', () => {
      const emitter = new Emitter<Events>({ cachedEvents: ['cleared'] })

      const TestComponent = () => {
        const value = emitter.useEventListener('cleared', 4)
        return <div data-testid="value">{String(value)}</div>
      }

      render(<TestComponent />)

      expect(screen.getByTestId('value')).toHaveTextContent('4')
    })

    it('uses the fallback when the cached value is undefined', () => {
      const emitter = new Emitter<Events>({ cachedEvents: ['cleared'] })

      emitter.send('cleared', 2)
      emitter.send('cleared', undefined)

      const TestComponent = () => {
        const value = emitter.useEventListener('cleared', 4)
        return <div data-testid="value">{String(value)}</div>
      }

      render(<TestComponent />)

      expect(screen.getByTestId('value')).toHaveTextContent('4')
    })

    it('follows later sends, including 0', () => {
      const emitter = new Emitter<Events>({ cachedEvents: ['rating'] })

      const TestComponent = () => {
        const rating = emitter.useEventListener('rating', 4)
        return <div data-testid="rating">{String(rating)}</div>
      }

      render(<TestComponent />)

      act(() => {
        emitter.send('rating', 2)
      })
      expect(screen.getByTestId('rating')).toHaveTextContent('2')

      act(() => {
        emitter.send('rating', 0)
      })
      expect(screen.getByTestId('rating')).toHaveTextContent('0')
    })

    it('stores a function payload as a value instead of calling it', () => {
      const emitter = new Emitter<Events>()
      const formatter = jest.fn((value: number) => `${value} stars`)
      let received: Events['formatter'] | undefined

      const TestComponent = () => {
        received = emitter.useEventListener('formatter')
        return null
      }

      render(<TestComponent />)

      act(() => {
        emitter.send('formatter', formatter)
      })

      expect(formatter).not.toHaveBeenCalled()
      expect(received).toBe(formatter)
    })

    it('starts from a cached function payload without calling it', () => {
      const emitter = new Emitter<Events>({ cachedEvents: ['formatter'] })
      const formatter = jest.fn((value: number) => `${value} stars`)
      let received: Events['formatter'] | undefined

      emitter.send('formatter', formatter)

      const TestComponent = () => {
        received = emitter.useEventListener('formatter')
        return null
      }

      render(<TestComponent />)

      expect(formatter).not.toHaveBeenCalled()
      expect(received).toBe(formatter)
    })

    it('re-subscribes when key changes', () => {
      const emitter = new Emitter<Events>()

      const TestComponent = ({ eventKey }: { eventKey: 'rating-a' | 'rating-b' }) => {
        const rating = emitter.useEventListener(eventKey, -1)
        return <div data-testid="rating">{String(rating)}</div>
      }

      const { rerender } = render(<TestComponent eventKey="rating-a" />)

      rerender(<TestComponent eventKey="rating-b" />)

      act(() => {
        emitter.send('rating-b', 3)
      })
      expect(screen.getByTestId('rating')).toHaveTextContent('3')

      act(() => {
        emitter.send('rating-a', 9)
      })
      expect(screen.getByTestId('rating')).toHaveTextContent('3')
    })
  })

  describe('useSyncExternalStore semantics', () => {
    interface Events {
      'rating-a': number
      'rating-b': number
      cleared: number | undefined
      settings: { theme: string }
    }

    it('shows the new key value right after the key changes', () => {
      const emitter = new Emitter<Events>({ cachedEvents: ['rating-b'] })

      const TestComponent = ({ eventKey }: { eventKey: 'rating-a' | 'rating-b' }) => {
        const rating = emitter.useEventListener(eventKey, -1)
        return <div data-testid="rating">{String(rating)}</div>
      }

      const { rerender } = render(<TestComponent eventKey="rating-a" />)

      act(() => {
        emitter.send('rating-a', 5)
      })
      expect(screen.getByTestId('rating')).toHaveTextContent('5')

      // 'rating-b' has never been sent, so the fallback is shown instead of the stale 'rating-a' value
      rerender(<TestComponent eventKey="rating-b" />)
      expect(screen.getByTestId('rating')).toHaveTextContent('-1')

      // A key change behaves like a fresh mount: 'rating-a' is not cached and may have changed while the
      // component was not subscribed to it, so the fallback is shown rather than the old 5
      rerender(<TestComponent eventKey="rating-a" />)
      expect(screen.getByTestId('rating')).toHaveTextContent('-1')

      // A value cached for 'rating-b' while the component was not subscribed to it is picked up

      emitter.send('rating-b', 7)
      rerender(<TestComponent eventKey="rating-b" />)
      expect(screen.getByTestId('rating')).toHaveTextContent('7')
    })

    it('shows the fallback when undefined is sent', () => {
      const emitter = new Emitter<Events>({ cachedEvents: ['cleared'] })

      const TestComponent = () => {
        const value = emitter.useEventListener('cleared', 4)
        return <div data-testid="value">{String(value)}</div>
      }

      render(<TestComponent />)

      act(() => {
        emitter.send('cleared', 2)
      })
      expect(screen.getByTestId('value')).toHaveTextContent('2')

      act(() => {
        emitter.send('cleared', undefined)
      })
      expect(screen.getByTestId('value')).toHaveTextContent('4')
    })

    it('sees a cached value sent during the commit phase', () => {
      const emitter = new Emitter<Events>({ cachedEvents: ['rating-a'] })

      const Reader = () => {
        const rating = emitter.useEventListener('rating-a', -1)
        return <div data-testid="rating">{String(rating)}</div>
      }
      const Writer = () => {
        React.useLayoutEffect(() => {
          emitter.send('rating-a', 3)
        }, [])
        return null
      }

      act(() => {
        render(
          <>
            <Reader />
            <Writer />
          </>,
        )
      })

      expect(screen.getByTestId('rating')).toHaveTextContent('3')
    })

    it('accepts an inline object fallback without re-rendering in a loop', () => {
      const emitter = new Emitter<Events>()
      const consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined)
      let renders = 0

      const TestComponent = () => {
        renders++
        const settings = emitter.useEventListener('settings', { theme: 'light' })
        return <div data-testid="theme">{settings.theme}</div>
      }

      render(<TestComponent />)

      act(() => {
        emitter.send('settings', { theme: 'dark' })
      })

      expect(screen.getByTestId('theme')).toHaveTextContent('dark')
      expect(renders).toBeLessThan(5)
      expect(consoleError).not.toHaveBeenCalled()

      consoleError.mockRestore()
    })
  })

  describe('useListen() Hook', () => {
    interface Events {
      'rating-a': number
      'rating-b': number
      cleared: number | undefined
    }

    it('calls the callback on each send without re-rendering', () => {
      const emitter = new Emitter<Events>()
      const received: number[] = []
      let renders = 0

      const TestComponent = () => {
        renders++
        emitter.useListen('rating-a', value => received.push(value))
        return null
      }

      render(<TestComponent />)

      act(() => {
        emitter.send('rating-a', 1)
        emitter.send('rating-a', 2)
      })

      expect(received).toEqual([1, 2])
      expect(renders).toBe(1)
    })

    it('calls the latest callback after a re-render without re-subscribing', () => {
      const emitter = new Emitter<Events>()
      const listenSpy = jest.spyOn(emitter, 'listen')
      const received: string[] = []

      const TestComponent = ({ label }: { label: string }) => {
        emitter.useListen('rating-a', value => received.push(`${label}:${value}`))
        return null
      }

      const { rerender } = render(<TestComponent label="first" />)

      act(() => {
        emitter.send('rating-a', 1)
      })

      rerender(<TestComponent label="second" />)

      act(() => {
        emitter.send('rating-a', 2)
      })

      expect(received).toEqual(['first:1', 'second:2'])
      expect(listenSpy).toHaveBeenCalledTimes(1)
    })

    it('replays the cached value on mount', () => {
      const emitter = new Emitter<Events>({ cachedEvents: ['rating-a'] })
      const callback = jest.fn()

      emitter.send('rating-a', 0)

      const TestComponent = () => {
        emitter.useListen('rating-a', callback)
        return null
      }

      render(<TestComponent />)

      expect(callback).toHaveBeenCalledTimes(1)
      expect(callback).toHaveBeenCalledWith(0)
    })

    it('does not replay a cached undefined', () => {
      const emitter = new Emitter<Events>({ cachedEvents: ['cleared'] })
      const callback = jest.fn()

      emitter.send('cleared', undefined)

      const TestComponent = () => {
        emitter.useListen('cleared', callback)
        return null
      }

      render(<TestComponent />)

      expect(callback).not.toHaveBeenCalled()
    })

    it('re-subscribes when the key changes and replays the new key cached value', () => {
      const emitter = new Emitter<Events>({ cachedEvents: ['rating-b'] })
      const received: number[] = []

      emitter.send('rating-b', 7)

      const TestComponent = ({ eventKey }: { eventKey: 'rating-a' | 'rating-b' }) => {
        emitter.useListen(eventKey, value => received.push(value))
        return null
      }

      const { rerender } = render(<TestComponent eventKey="rating-a" />)

      rerender(<TestComponent eventKey="rating-b" />)
      expect(received).toEqual([7])

      act(() => {
        emitter.send('rating-a', 1)
        emitter.send('rating-b', 2)
      })

      expect(received).toEqual([7, 2])
    })

    it('stops calling the callback after unmount', () => {
      const emitter = new Emitter<Events>()
      const callback = jest.fn()

      const TestComponent = () => {
        emitter.useListen('rating-a', callback)
        return null
      }

      const { unmount } = render(<TestComponent />)

      unmount()

      act(() => {
        emitter.send('rating-a', 1)
      })

      expect(callback).not.toHaveBeenCalled()
    })

    it("reaches the new callback when a child's layout effect sends during an update", () => {
      const emitter = new Emitter<Events>()
      const received: string[] = []

      // Child layout effects run before the parent's, so this fails if the callback ref is updated in a
      // layout effect instead of an insertion effect
      const Child = ({ value }: { value: number }) => {
        React.useLayoutEffect(() => {
          if (value) emitter.send('rating-a', value)
        }, [value])
        return null
      }
      const Parent = ({ label, value }: { label: string; value: number }) => {
        emitter.useListen('rating-a', sent => received.push(`${label}:${sent}`))
        return <Child value={value} />
      }

      const { rerender } = render(<Parent label="old" value={0} />)

      rerender(<Parent label="new" value={1} />)

      expect(received).toEqual(['new:1'])
    })
  })

  describe('Hooks destructured from the emitter', () => {
    interface Events {
      rating: number
    }

    // The README suggests exporting the hooks by name so the rules-of-hooks lint rule checks their calls
    it('keep working when called by name', () => {
      const emitter = new Emitter<Events>({ cachedEvents: ['rating'] })
      const { useEventListener, useListen } = emitter
      const received: number[] = []

      emitter.send('rating', 1)

      const TestComponent = () => {
        const rating = useEventListener('rating', 0)
        useListen('rating', value => received.push(value))
        return <div data-testid="rating">{rating}</div>
      }

      render(<TestComponent />)

      act(() => {
        emitter.send('rating', 2)
      })

      expect(screen.getByTestId('rating')).toHaveTextContent('2')
      expect(received).toEqual([1, 2])
    })
  })
})
