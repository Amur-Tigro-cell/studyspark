import { motion } from 'framer-motion'

export default function AnimatedButton({ children }) {
  return (
    <motion.button
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 300 }}
      className="btn"
    >
      {children}
    </motion.button>
  )
}
