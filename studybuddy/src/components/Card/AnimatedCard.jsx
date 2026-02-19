import { motion } from 'framer-motion'

export default function Card({ children }) {
  return (
    <motion.div
      whileHover={{ y: -5 }}
      transition={{ type: 'spring', stiffness: 200 }}
      style={{
        padding: 20,
        borderRadius: 16,
        background: '#fff',
        boxShadow: '0 5px 15px rgba(0,0,0,0.1)',
      }}
    >
      {children}
    </motion.div>
  )
}
