import { Box, HStack, Text, Icon, VStack, keyframes, useColorModeValue } from '@chakra-ui/react'
import { CheckCircleIcon } from '@chakra-ui/icons'
import { Database, Cpu, ShieldCheck, BarChart3, Trophy } from 'lucide-react'

const pulse = keyframes`
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
`

const PHASES = [
  { key: 'cache', label: 'Cache', icon: Database },
  { key: 'models', label: 'Models', icon: Cpu },
  { key: 'evaluate', label: 'Evidence', icon: ShieldCheck },
  { key: 'scoring', label: 'Scoring', icon: BarChart3 },
  { key: 'selecting', label: 'Result', icon: Trophy },
]

function getPhaseState(phaseKey, steps) {
  const stepTypes = steps.map(s => s.step)
  if (phaseKey === 'cache') {
    if (stepTypes.includes('cache_hit')) return 'done'
    if (stepTypes.includes('cache')) return stepTypes.length > 1 ? 'done' : 'active'
    return 'pending'
  }
  if (phaseKey === 'models') {
    if (stepTypes.includes('models_done')) return 'done'
    if (stepTypes.includes('model_query') || stepTypes.includes('model_done') || stepTypes.includes('models')) return 'active'
    if (stepTypes.includes('cache') && stepTypes.length > 1 && !stepTypes.includes('models_done')) {
      if (stepTypes.includes('evaluate') || stepTypes.includes('consensus') || stepTypes.includes('scoring')) return 'done'
    }
    return 'pending'
  }
  if (phaseKey === 'evaluate') {
    if (stepTypes.includes('scoring') || stepTypes.includes('selecting')) return 'done'
    if (stepTypes.includes('evaluate') || stepTypes.includes('consensus')) return 'active'
    return 'pending'
  }
  if (phaseKey === 'scoring') {
    if (stepTypes.includes('selecting')) return 'done'
    if (stepTypes.includes('scoring')) return 'active'
    return 'pending'
  }
  if (phaseKey === 'selecting') {
    if (stepTypes.includes('selecting')) return 'active'
    return 'pending'
  }
  return 'pending'
}

function getModelCount(steps) {
  const done = steps.filter(s => s.step === 'model_done').length
  const failed = steps.filter(s => s.step === 'model_fail').length
  const querying = steps.filter(s => s.step === 'model_query').length
  return { done, failed, total: querying || done + failed }
}

export default function ProgressSteps({ steps }) {
  const modelInfo = getModelCount(steps)
  const latest = steps.length ? steps[steps.length - 1].detail : ''

  const doneBg = useColorModeValue('green.50', 'rgba(5,150,105,0.1)')
  const activeBg = useColorModeValue('gray.100', 'whiteAlpha.100')
  const pendingBg = useColorModeValue('gray.50', 'whiteAlpha.50')
  const doneLine = useColorModeValue('green.200', 'green.800')
  const pendingLine = useColorModeValue('gray.100', 'whiteAlpha.100')

  return (
    <Box mb={6} bg="bg.card" borderRadius="2xl" border="1px solid" borderColor="border.subtle" p={5}>
      <HStack spacing={1} justify="center" mb={3}>
        {PHASES.map((phase, idx) => {
          const state = getPhaseState(phase.key, steps)
          let label = phase.label
          if (phase.key === 'models' && state === 'active') {
            label = `${modelInfo.done}/${modelInfo.total}`
          }

          const isActive = state === 'active'
          const isDone = state === 'done'

          return (
            <HStack key={phase.key} spacing={0}>
              <VStack spacing={1}>
                <Box
                  w={7} h={7}
                  borderRadius="lg"
                  display="flex"
                  alignItems="center"
                  justifyContent="center"
                  bg={isDone ? doneBg : isActive ? activeBg : pendingBg}
                  animation={isActive ? `${pulse} 1.5s ease-in-out infinite` : undefined}
                  transition="all 0.3s"
                >
                  {isDone ? (
                    <CheckCircleIcon boxSize={3} color="green.400" />
                  ) : (
                    <Icon as={phase.icon} boxSize={3} color={isActive ? 'text.secondary' : 'text.faint'} />
                  )}
                </Box>
                <Text
                  fontSize="xs"
                  fontWeight="500"
                  color={isDone ? 'green.500' : isActive ? 'text.secondary' : 'text.faint'}
                  whiteSpace="nowrap"
                >
                  {label}
                </Text>
              </VStack>
              {idx < PHASES.length - 1 && (
                <Box w={5} h="1px" mx={1} mt={-3} bg={isDone ? doneLine : pendingLine} />
              )}
            </HStack>
          )
        })}
      </HStack>

      {latest && (
        <Text fontSize="xs" color="text.faint" textAlign="center" fontWeight="400">{latest}</Text>
      )}
    </Box>
  )
}
