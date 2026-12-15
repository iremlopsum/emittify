import { motion } from 'motion/react'
import { Github, Package } from 'lucide-react'

import { Button } from './ui/button'

import { BLOB_BREATHING_MOTION, EASE_INOUT_BREATHING, FADE_UP_MOTION, SPRING_CONFIG } from '../constants/animations'

// Alpha at every 12.5% of the radius: the falloff of a 384px circle under blur(128px). A gradient draws the same
// glow without a blur filter, which the browser re-renders on every frame of the breathing animation.
const GLOW_FALLOFF = [67.5, 63.1, 51.2, 35.6, 20.9, 10.2, 4.1, 1.3, 0]

const glow = (color: string) => ({
  background: `radial-gradient(closest-side, ${GLOW_FALLOFF.map(
    (alpha, i) => `color-mix(in oklab, ${color} ${alpha}%, transparent) ${i * 12.5}%`,
  ).join(', ')})`,
})

// Tailwind's purple-500, cyan-500 and pink-500
const GLOWS = [
  { position: 'top-0 left-1/4', color: 'oklch(62.7% 0.265 303.9)', delay: 0 },
  { position: 'top-1/3 right-1/4', color: 'oklch(71.5% 0.143 215.221)', delay: 1 },
  { position: 'bottom-1/4 left-1/2', color: 'oklch(65.6% 0.241 354.308)', delay: 2 },
]

export function Hero() {
  return (
    <section className="relative min-h-screen flex items-center justify-center px-6 overflow-hidden">
      {/* Animated gradient background */}
      <div className="absolute inset-0 opacity-30">
        {GLOWS.map(({ position, color, delay }) => (
          <motion.div
            key={position}
            className={`absolute ${position} w-96 h-96`}
            {...BLOB_BREATHING_MOTION}
            transition={{ ...EASE_INOUT_BREATHING, delay }}>
            {/* The blur spread the glow 320px past the circle, so the gradient covers that area too */}
            <div className="absolute -inset-80" style={glow(color)} />
          </motion.div>
        ))}
      </div>

      <div className="relative z-10 max-w-5xl mx-auto text-center">
        <motion.div {...FADE_UP_MOTION} transition={{ ...SPRING_CONFIG, duration: 0.8 }}>
          <div className="mb-6">
            <span className="text-6xl inline-block">🛩</span>
          </div>

          <h1 className="mb-6 bg-linear-to-r from-purple-400 via-cyan-400 to-pink-400 bg-clip-text text-transparent">
            Emittify
          </h1>

          <p className="mb-4 text-gray-300">A Tiny Event Emitter</p>

          <p className="text-xl text-gray-400 mb-12 max-w-2xl mx-auto">TypeScript-first with caching & deduplication</p>

          <div className="flex flex-wrap gap-4 justify-center mb-16">
            <Button
              size="lg"
              className="bg-linear-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600">
              <Github className="mr-2 h-5 w-5" />
              View on GitHub
            </Button>
            <Button size="lg" variant="outline" className="border-gray-700 hover:bg-gray-800">
              <Package className="mr-2 h-5 w-5" />
              npm Package
            </Button>
          </div>

          {/* Animated code snippet */}
          <motion.div
            {...FADE_UP_MOTION}
            transition={{ ...SPRING_CONFIG, duration: 0.8, delay: 0.3 }}
            className="max-w-2xl mx-auto">
            <div className="bg-[#1e1e2e] rounded-lg p-6 border border-gray-800 shadow-2xl">
              <pre className="text-left text-sm overflow-x-auto">
                <code className="text-gray-300">
                  <span className="text-purple-400">import</span> Emittify <span className="text-purple-400">from</span>{' '}
                  <span className="text-green-400">'@iremlopsum/emittify'</span>
                  {'\n'}
                  {'\n'}
                  <span className="text-cyan-400">const</span> emitter = <span className="text-purple-400">new</span>{' '}
                  <span className="text-yellow-400">Emittify</span>(){'\n'}
                  {'\n'}
                  <span className="text-gray-500">// Send events</span>
                  {'\n'}
                  emitter.<span className="text-cyan-400">send</span>(
                  <span className="text-green-400">'user-login'</span>, {'{'} userId:{' '}
                  <span className="text-orange-400">123</span> {'}'}){'\n'}
                  {'\n'}
                  <span className="text-gray-500">// Listen for events</span>
                  {'\n'}
                  emitter.<span className="text-cyan-400">listen</span>(
                  <span className="text-green-400">'user-login'</span>, (data) {'=> {'}
                  {'\n'}
                  {'  '}console.<span className="text-cyan-400">log</span>(data.userId){'\n'}
                  {'}'})
                </code>
              </pre>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  )
}
