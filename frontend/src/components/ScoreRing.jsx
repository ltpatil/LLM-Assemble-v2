import { Box, Text, VStack, useColorModeValue } from '@chakra-ui/react'
import { useEffect, useState } from 'react'

export default function ScoreRing({ label, score, size = 80 }) {
  const [animatedPct, setAnimatedPct] = useState(0)
  const pct = Math.round(score * 100)
  const trackColor = useColorModeValue('#f3f4f6', '#1e1e1e')
  const textColor = useColorModeValue('gray.700', 'gray.200')

  const green = useColorModeValue('#059669', '#34d399')
  const amber = useColorModeValue('#d97706', '#fbbf24')
  const red = useColorModeValue('#dc2626', '#f87171')
  const color = score >= 0.7 ? green : score >= 0.4 ? amber : red

  const radius = (size - 10) / 2
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (animatedPct / 100) * circumference

  useEffect(() => {
    const timer = setTimeout(() => setAnimatedPct(pct), 100)
    return () => clearTimeout(timer)
  }, [pct])

  return (
    <VStack spacing={1.5}>
      <Box position="relative" w={`${size}px`} h={`${size}px`}>
        <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
          <circle
            cx={size / 2} cy={size / 2} r={radius}
            fill="none" stroke={trackColor} strokeWidth="5"
          />
          <circle
            cx={size / 2} cy={size / 2} r={radius}
            fill="none" stroke={color} strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            style={{ transition: 'stroke-dashoffset 0.8s cubic-bezier(0.4, 0, 0.2, 1)' }}
          />
        </svg>
        <Box
          position="absolute" top="0" left="0"
          w="100%" h="100%"
          display="flex" alignItems="center" justifyContent="center"
        >
          <Text fontSize="md" fontWeight="600" color={textColor}>{pct}</Text>
        </Box>
      </Box>
      <Text fontSize="xs" fontWeight="500" color="text.muted">{label}</Text>
    </VStack>
  )
}
