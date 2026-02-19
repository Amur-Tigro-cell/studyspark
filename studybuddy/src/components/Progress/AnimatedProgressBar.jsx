import { motion } from 'framer-motion'

export default function ProgressBar({ progress = 0 }) {
  return (
    <div style={{ background: '#eee', height: 10, borderRadius: 5 }}>
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
        transition={{ duration: 1 }}
        style={{
          background: '#6366f1',
          height: '100%',
          borderRadius: 5,
        }}
      />
    </div>
  )
}
