import { Box, useColorModeValue } from '@chakra-ui/react'

export default function Logo({ size = 36 }) {
  const bg = useColorModeValue('#f0fdf4', '#0d1f14')
  const c1 = useColorModeValue('#bbf7d0', '#166534')
  const c2 = useColorModeValue('#a7f3d0', '#15803d')
  const c3 = useColorModeValue('#6ee7b7', '#059669')
  const dot = useColorModeValue('#059669', '#34d399')

  return (
    <Box w={`${size}px`} h={`${size}px`} flexShrink={0}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect width="40" height="40" rx="12" fill={bg} />
        <circle cx="16" cy="17" r="7" fill={c1} opacity="0.7" />
        <circle cx="24" cy="17" r="7" fill={c2} opacity="0.6" />
        <circle cx="20" cy="24" r="7" fill={c3} opacity="0.5" />
        <circle cx="20" cy="19.5" r="3" fill={dot} />
      </svg>
    </Box>
  )
}
