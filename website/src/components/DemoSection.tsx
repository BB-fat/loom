import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

const USER_TEXT = 'I want to write a report about '
const GHOST_TEXT = 'climate change and its economic impact on...'

type Phase = 'typing' | 'waiting' | 'ghost-in' | 'ghost-pause' | 'ghost-out'

export default function DemoSection() {
  const [typedChars, setTypedChars] = useState(0)
  const [phase, setPhase] = useState<Phase>('typing')
  const [ghostVisible, setGhostVisible] = useState(false)

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>

    if (phase === 'typing') {
      if (typedChars < USER_TEXT.length) {
        timeout = setTimeout(() => {
          setTypedChars((n) => n + 1)
        }, 80)
      } else {
        timeout = setTimeout(() => setPhase('waiting'), 500)
      }
    } else if (phase === 'waiting') {
      timeout = setTimeout(() => {
        setGhostVisible(true)
        setPhase('ghost-in')
      }, 300)
    } else if (phase === 'ghost-in') {
      timeout = setTimeout(() => setPhase('ghost-pause'), 800)
    } else if (phase === 'ghost-pause') {
      timeout = setTimeout(() => {
        setGhostVisible(false)
        setPhase('ghost-out')
      }, 2500)
    } else if (phase === 'ghost-out') {
      timeout = setTimeout(() => {
        setTypedChars(0)
        setPhase('typing')
      }, 600)
    }

    return () => clearTimeout(timeout)
  }, [phase, typedChars])

  return (
    <section className="py-24 px-4 flex flex-col items-center">
      <motion.div
        className="w-full max-w-2xl"
        initial={{ opacity: 0, y: 40 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-80px' }}
        transition={{ duration: 0.7 }}
      >
        {/* Section label */}
        <p className="text-center text-sm text-slate-500 mb-8 tracking-widest uppercase">
          See it in action · 实际演示
        </p>

        {/* Browser chrome */}
        <div
          className="rounded-2xl overflow-hidden border border-white/10"
          style={{ background: '#12121a' }}
        >
          {/* Browser top bar */}
          <div
            className="flex items-center gap-2 px-4 py-3 border-b border-white/10"
            style={{ background: '#1a1a26' }}
          >
            {/* Traffic lights */}
            <div className="w-3 h-3 rounded-full bg-red-500/70" />
            <div className="w-3 h-3 rounded-full bg-yellow-500/70" />
            <div className="w-3 h-3 rounded-full bg-green-500/70" />
            {/* URL bar */}
            <div className="ml-4 flex-1 bg-white/5 rounded-full px-4 py-1 text-xs text-slate-500 truncate">
              docs.example.com / report
            </div>
          </div>

          {/* Editor area */}
          <div className="p-8">
            <div className="mb-3 text-xs text-slate-600 uppercase tracking-widest">
              Draft · Untitled Report
            </div>
            <div
              className="min-h-[80px] text-base leading-relaxed font-mono"
              style={{ color: '#f1f5f9' }}
            >
              <span>{USER_TEXT.slice(0, typedChars)}</span>
              {/* Cursor blink when typing */}
              {phase === 'typing' && (
                <motion.span
                  className="inline-block w-0.5 h-4 align-middle ml-px"
                  style={{ background: '#7c3aed' }}
                  animate={{ opacity: [1, 0, 1] }}
                  transition={{ duration: 0.8, repeat: Infinity }}
                />
              )}
              {/* Ghost text */}
              <AnimatePresence>
                {ghostVisible && (
                  <motion.span
                    key="ghost"
                    className="font-mono"
                    style={{ color: '#6d28d9', opacity: 0 }}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 0.7 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.8 }}
                  >
                    {GHOST_TEXT}
                  </motion.span>
                )}
              </AnimatePresence>
            </div>

            {/* Ghost text hint */}
            <AnimatePresence>
              {ghostVisible && (
                <motion.div
                  className="mt-4 flex items-center gap-2"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.4 }}
                >
                  <span
                    className="text-xs px-2 py-0.5 rounded-full border font-mono"
                    style={{
                      borderColor: 'rgba(109,40,217,0.4)',
                      color: '#8b5cf6',
                      background: 'rgba(109,40,217,0.08)',
                    }}
                  >
                    Tab
                  </span>
                  <span className="text-xs text-slate-600">
                    to accept · 按 Tab 接受建议
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Caption */}
        <p className="text-center text-sm text-slate-600 mt-4">
          Ghost text appears as you type, powered by AI.
          <span className="ml-2 text-slate-700">AI 自动预测你的下一句话。</span>
        </p>
      </motion.div>
    </section>
  )
}
