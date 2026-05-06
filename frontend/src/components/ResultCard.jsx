import {
  Box, Text, Accordion, AccordionItem,
  AccordionButton, AccordionPanel, AccordionIcon,
  HStack, VStack, Badge, Icon, Divider, useColorModeValue
} from '@chakra-ui/react'
import { motion } from 'framer-motion'
import { Award, ShieldCheck, ShieldAlert, ShieldX } from 'lucide-react'
import ScoreRing from './ScoreRing'

const MotionBox = motion(Box)

function getConfLevel(score, isLight) {
  if (score >= 0.65) return {
    label: 'High Confidence',
    accent: isLight ? '#059669' : '#34d399',
    icon: ShieldCheck,
  }
  if (score >= 0.4) return {
    label: 'Moderate',
    accent: isLight ? '#d97706' : '#fbbf24',
    icon: ShieldAlert,
  }
  return {
    label: 'Low Confidence',
    accent: isLight ? '#dc2626' : '#f87171',
    icon: ShieldX,
  }
}

export default function ResultCard({ result }) {
  const isLight = useColorModeValue(true, false)
  const winnerBg = useColorModeValue('gray.50', 'whiteAlpha.50')
  const winnerBorder = useColorModeValue('gray.200', 'whiteAlpha.100')
  const badgeBgW = useColorModeValue('gray.800', 'gray.100')
  const badgeColorW = useColorModeValue('white', 'gray.900')
  const scoreLabelGreen = useColorModeValue('green.500', 'green.300')
  const scoreLabelAmber = useColorModeValue('orange.400', 'orange.300')
  const scoreLabelRed = useColorModeValue('red.400', 'red.300')

  if (!result) return null

  const score = result.winner?.final_score
  const conf = getConfLevel(score ?? 0, isLight)

  return (
    <Box>

      <Box bg="bg.card" borderRadius="2xl" p={6} mb={3} border="1px solid" borderColor="border.subtle">


        <HStack mb={3} spacing={2}>
          <Badge bg="bg.badge" color="text.muted" fontSize="10px">
            {result.winner?.response.provider_name}
          </Badge>
        </HStack>


        <Text fontSize="md" lineHeight="1.9" color="text.secondary" fontWeight="400" mb={5}>
          {result.winner?.response.text}
        </Text>

        <Divider borderColor="border.subtle" mb={5} />


        <HStack justify="space-between" align="center">

          <HStack spacing={2}>
            <Icon as={conf.icon} boxSize={4} color={conf.accent} />
            <VStack spacing={0} align="start">
              <HStack spacing={1.5}>
                <Text fontSize="sm" fontWeight="600" color={conf.accent}>
                  {conf.label}
                </Text>
                <Text fontSize="sm" fontWeight="600" color={conf.accent}>
                  {score != null ? `${(score * 100).toFixed(0)}%` : ''}
                </Text>
              </HStack>
            </VStack>
          </HStack>


          <HStack spacing={5}>
            <ScoreRing label="Evidence" score={result.winner?.evidence_score || 0} size={56} />
            <ScoreRing label="Consensus" score={result.winner?.consensus_score || 0} size={56} />
            <ScoreRing label="Clarity" score={result.winner?.sentiment_score || 0} size={56} />
          </HStack>
        </HStack>
      </Box>


      {result.winner?.evidence_snippets?.length > 0 && (
        <Box bg="bg.card" borderRadius="2xl" p={6} mb={3} border="1px solid" borderColor="border.subtle">
          <Text fontSize="xs" fontWeight="500" color="text.muted" mb={4}>Evidence Sources</Text>
          <VStack align="stretch" spacing={2}>
            {result.winner.evidence_snippets.map((snip, i) => (
              <Text key={i} fontSize="sm" color="text.secondary" bg="bg.evidence" p={4} borderRadius="xl"
                borderLeft="2px solid" borderColor="border.input" fontWeight="400" lineHeight="1.8">
                {snip.substring(0, 300)}
              </Text>
            ))}
          </VStack>
        </Box>
      )}


      <Accordion allowToggle>
        <AccordionItem border="none">
          <AccordionButton
            bg="bg.card" borderRadius="2xl" border="1px solid" borderColor="border.subtle"
            py={4} px={6}
            _hover={{ bg: 'bg.card.hover' }}
            _expanded={{ borderBottomRadius: 0 }}
          >
            <Box flex='1' textAlign='left'>
              <Text fontSize="xs" fontWeight="500" color="text.muted">
                All Model Responses ({result.all_candidates?.length || 0})
              </Text>
            </Box>
            <AccordionIcon color="text.faint" />
          </AccordionButton>
          <AccordionPanel
            bg="bg.card" borderBottomRadius="2xl" border="1px solid" borderColor="border.subtle"
            borderTop="none" px={6} pb={6}
          >
            <VStack align="stretch" spacing={2} mt={2}>
              {result.all_candidates?.map((cand, idx) => {
                const isWinner = cand.candidate_id === result.winner?.candidate_id
                return (
                  <MotionBox
                    key={cand.candidate_id}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.04 }}
                  >
                    <Box
                      p={4}
                      bg={isWinner ? winnerBg : 'bg.card'}
                      border="1px solid"
                      borderColor={isWinner ? winnerBorder : 'border.subtle'}
                      borderRadius="xl"
                    >
                      <HStack justify="space-between" mb={2}>
                        <HStack spacing={2}>
                          <Badge bg={isWinner ? badgeBgW : 'bg.badge'} color={isWinner ? badgeColorW : 'text.muted'} fontSize="10px">
                            {cand.response.provider_name}
                          </Badge>
                          {isWinner && (
                            <HStack spacing={1}>
                              <Icon as={Award} boxSize={3} color="text.muted" />
                              <Text fontSize="10px" fontWeight="500" color="text.muted">BEST</Text>
                            </HStack>
                          )}
                        </HStack>
                        <Text fontSize="xs" fontWeight="600" color="text.faint">
                          {(cand.final_score * 100).toFixed(0)}%
                        </Text>
                      </HStack>

                      <Text fontSize="sm" color="text.muted" noOfLines={3} mb={3} lineHeight="1.8" fontWeight="400">
                        {cand.response.text}
                      </Text>

                      <HStack spacing={5}>
                        {[
                          { label: 'Evi', value: cand.evidence_score },
                          { label: 'Con', value: cand.consensus_score },
                          { label: 'Cla', value: cand.sentiment_score }
                        ].map(({ label, value }) => (
                          <HStack key={label} spacing={1}>
                            <Text fontSize="10px" color="text.faint">{label}</Text>
                            <Text fontSize="10px" fontWeight="500"
                              color={value >= 0.7 ? scoreLabelGreen : value >= 0.4 ? scoreLabelAmber : scoreLabelRed}>
                              {(value * 100).toFixed(0)}
                            </Text>
                          </HStack>
                        ))}
                      </HStack>
                    </Box>
                  </MotionBox>
                )
              })}
            </VStack>
          </AccordionPanel>
        </AccordionItem>
      </Accordion>
    </Box>
  )
}
