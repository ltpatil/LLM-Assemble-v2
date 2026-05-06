import { Box, HStack, VStack, Text, Icon, useColorModeValue } from '@chakra-ui/react'
import { ShieldCheck, ShieldAlert, ShieldX } from 'lucide-react'

function useLevel(score) {
  const isLight = useColorModeValue(true, false)

  if (score >= 0.65) return {
    label: 'High Confidence',
    sub: 'Well-supported by external evidence',
    accent: isLight ? '#059669' : '#34d399',
    bg: isLight ? '#f0fdf4' : 'rgba(5,150,105,0.08)',
    border: isLight ? '#bbf7d0' : 'rgba(52,211,153,0.15)',
    text: isLight ? '#166534' : '#6ee7b7',
    icon: ShieldCheck,
  }
  if (score >= 0.4) return {
    label: 'Moderate Confidence',
    sub: 'Some evidence found — consider verifying',
    accent: isLight ? '#d97706' : '#fbbf24',
    bg: isLight ? '#fffbeb' : 'rgba(217,119,6,0.08)',
    border: isLight ? '#fde68a' : 'rgba(251,191,36,0.15)',
    text: isLight ? '#92400e' : '#fcd34d',
    icon: ShieldAlert,
  }
  return {
    label: 'Low Confidence',
    sub: 'Limited evidence — verify independently',
    accent: isLight ? '#dc2626' : '#f87171',
    bg: isLight ? '#fef2f2' : 'rgba(220,38,38,0.08)',
    border: isLight ? '#fecaca' : 'rgba(248,113,113,0.15)',
    text: isLight ? '#991b1b' : '#fca5a5',
    icon: ShieldX,
  }
}

export default function ConfidenceBadge({ score }) {
  const l = useLevel(score ?? 0)
  if (score == null) return null

  return (
    <Box
      w="100%" p={4}
      bg={l.bg}
      border="1px solid" borderColor={l.border}
      borderRadius="2xl" mb={4}
      position="relative" overflow="hidden"
    >
      <Box
        position="absolute" left={0} top={0} bottom={0}
        w="3px" bg={l.accent} borderLeftRadius="2xl"
      />
      <HStack spacing={3} pl={2}>
        <Icon as={l.icon} boxSize={5} color={l.accent} />
        <VStack align="start" spacing={0} flex={1}>
          <HStack spacing={2}>
            <Text fontSize="sm" fontWeight="600" color={l.text}>{l.label}</Text>
            <Text fontSize="sm" fontWeight="600" color={l.accent}>{(score * 100).toFixed(0)}%</Text>
          </HStack>
          <Text fontSize="xs" color={l.text} opacity={0.6} fontWeight="400">{l.sub}</Text>
        </VStack>
      </HStack>
    </Box>
  )
}
