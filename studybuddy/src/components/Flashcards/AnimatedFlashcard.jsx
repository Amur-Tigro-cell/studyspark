import { useState } from 'react'
import { motion } from 'framer-motion'

export default function Flashcard() {
  const [flipped, setFlipped] = useState(false)

  return (
    <motion.div
      onClick={() => setFlipped((prev) => !prev)}
      animate={{ rotateY: flipped ? 180 : 0 }}
      transition={{ duration: 0.6 }}
      style={{
        width: 300,
        height: 200,
        background: '#fff',
        borderRadius: 12,
        cursor: 'pointer',
        display: 'grid',
        placeItems: 'center',
      }}
    >
      {flipped ? 'Answer Side' : 'Question Side'}
    </motion.div>
  )
}
