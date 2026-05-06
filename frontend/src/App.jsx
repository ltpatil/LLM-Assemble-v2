import { useState, useEffect } from 'react'
import axios from 'axios'
import {
  Box, Container, VStack, Heading, Text, Button,
  Alert, AlertIcon, useToast, useDisclosure, HStack, Badge, Icon,
  IconButton, useColorMode, useColorModeValue
} from '@chakra-ui/react'
import { TimeIcon, MoonIcon, SunIcon } from '@chakra-ui/icons'
import { motion, AnimatePresence } from 'framer-motion'
import { Sparkles, ShieldCheck, Zap } from 'lucide-react'

import Logo from './components/Logo'
import SearchBar from './components/SearchBar'
import ResultCard from './components/ResultCard'
import ProgressSteps from './components/ProgressSteps'
import HistoryDrawer from './components/HistoryDrawer'

const MotionBox = motion(Box)

const BASE_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000"
const API_URL = `${BASE_URL}/api`
const API_TOKEN = import.meta.env.VITE_API_TOKEN || ""

const authHeaders = { Authorization: `Bearer ${API_TOKEN}` }

function App() {
  const [prompt, setPrompt] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [progressSteps, setProgressSteps] = useState([])
  const [history, setHistory] = useState([])
  const [historyLoading, setHistoryLoading] = useState(false)

  const { isOpen, onOpen, onClose } = useDisclosure()
  const { colorMode, toggleColorMode } = useColorMode()
  const toast = useToast()

  const badgeBg = useColorModeValue('gray.100', 'whiteAlpha.100')
  const badgeColor = useColorModeValue('gray.500', 'gray.400')
  const featureBg = useColorModeValue('gray.100', 'whiteAlpha.100')
  const featureIcon = useColorModeValue('gray.500', 'gray.400')

  const fetchHistory = async () => {
    setHistoryLoading(true)
    try {
      const response = await axios.get(`${API_URL}/history`, { headers: authHeaders })
      setHistory(response.data)
    } catch (err) {
      console.error("Failed to load history", err)
    } finally {
      setHistoryLoading(false)
    }
  }

  const deleteHistoryItem = async (e, id) => {
    e.stopPropagation()
    try {
      await axios.delete(`${API_URL}/history/${id}`, { headers: authHeaders })
      setHistory(prev => prev.filter(item => item.id !== id))
      toast({ title: "Deleted", status: "success", duration: 1000, size: "sm" })
    } catch (err) {
      toast({ title: "Error", description: "Could not delete item", status: "error" })
    }
  }

  useEffect(() => {
    if (isOpen) fetchHistory()
  }, [isOpen])

  const handleSearch = async () => {
    if (!prompt.trim()) return
    setLoading(true)
    setError(null)
    setResult(null)
    setProgressSteps([])

    try {
      const response = await fetch(`${API_URL}/aggregate/stream`, {
        method: 'POST',
        headers: { ...authHeaders, 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt })
      })

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}))
        throw new Error(errData.detail || `HTTP ${response.status}`)
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop()

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const msg = JSON.parse(line.slice(6))
              if (msg.step === 'done') {
                setResult(msg.result)
                fetchHistory()
              } else if (msg.step === 'error') {
                setError(msg.detail)
              } else {
                setProgressSteps(prev => [...prev, msg])
              }
            } catch (e) {}
          }
        }
      }
    } catch (err) {
      const msg = err.message || "Failed to connect to the Aggregator API"
      setError(msg)
      toast({ title: "Connection Error", description: msg, status: "error", duration: 5000, isClosable: true })
    } finally {
      setLoading(false)
    }
  }

  const loadHistoryItem = (item) => {
    setPrompt(item.prompt)

    let parsedCandidates = []
    let parsedSnippets = []

    try {
      parsedCandidates = item.all_candidates_json ? JSON.parse(item.all_candidates_json) : []
      parsedSnippets = item.evidence_snippets_json ? JSON.parse(item.evidence_snippets_json) : []
    } catch (e) {
      console.error("Error parsing history JSON", e)
    }

    setResult({
      winner: {
        response: {
          provider_name: item.winning_provider,
          text: item.winning_text,
          model_name: "Archive"
        },
        final_score: item.final_score,
        evidence_score: item.evidence_score,
        consensus_score: item.consensus_score,
        sentiment_score: item.sentiment_score,
        evidence_snippets: parsedSnippets
      },
      all_candidates: parsedCandidates,
      explainability: "Loaded from History Archive"
    })
    onClose()
  }

  return (
    <Box minH="100vh" position="relative">

      <Box
        borderBottom="1px solid"
        borderColor="border.subtle"
        py={4}
        position="sticky"
        top={0}
        zIndex={10}
        bg="bg.header"
        backdropFilter="blur(12px)"
      >
        <Container maxW="container.md">
          <HStack justify="space-between" align="center">
            <HStack
              spacing={3}
              cursor="pointer"
              onClick={() => { setResult(null); setError(null); setProgressSteps([]); setPrompt(''); }}
            >
              <Logo size={34} />
              <VStack spacing={0} align="start">
                <HStack spacing={2} align="baseline">
                  <Heading as="h1" size="sm" fontWeight="700" color="text.primary">
                    LLMASSEMBLE
                  </Heading>
                  <Badge bg={badgeBg} color={badgeColor} fontSize="9px">
                    v2.0
                  </Badge>
                </HStack>
                <Text fontSize="xs" color="text.faint">
                  Multi-Model Evidence Aggregation
                </Text>
              </VStack>
            </HStack>

            <HStack spacing={1}>
              <IconButton
                icon={colorMode === 'light' ? <MoonIcon /> : <SunIcon />}
                onClick={toggleColorMode}
                variant="ghost"
                size="sm"
                color="text.faint"
                _hover={{ bg: 'bg.card.hover', color: 'text.secondary' }}
                aria-label="Toggle color mode"
              />
              <Button
                leftIcon={<TimeIcon />}
                variant="ghost"
                onClick={onOpen}
                size="sm"
                color="text.faint"
                fontWeight="400"
                _hover={{ bg: 'bg.card.hover', color: 'text.secondary' }}
              >
                History
              </Button>
            </HStack>
          </HStack>
        </Container>
      </Box>

      <Container maxW="container.md" pt={10} pb={20}>

        <AnimatePresence mode="wait">
          {!result && !loading && !error && (
            <MotionBox
              key="hero"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
              textAlign="center"
              mb={10}
            >
              <Heading size="md" fontWeight="600" mb={2} color="text.primary">
                Ask anything. Get verified answers.
              </Heading>
              <Text fontSize="sm" color="text.faint" maxW="400px" mx="auto" lineHeight="1.7" fontWeight="400">
                Queries 4 models in parallel, cross-checks with NLI and web search,
                then tells you how much to trust the answer.
              </Text>

              <HStack justify="center" mt={8} spacing={8}>
                {[
                  { icon: Zap, label: '4 Models', sub: 'parallel queries' },
                  { icon: ShieldCheck, label: 'NLI Verified', sub: 'claim checking' },
                  { icon: Sparkles, label: 'Confidence', sub: 'trust scoring' },
                ].map(({ icon, label, sub }) => (
                  <VStack key={label} spacing={1.5}>
                    <Box p={2.5} bg={featureBg} borderRadius="xl">
                      <Icon as={icon} boxSize={4} color={featureIcon} />
                    </Box>
                    <Text fontSize="xs" fontWeight="500" color="text.secondary">{label}</Text>
                    <Text fontSize="xs" color="text.faint">{sub}</Text>
                  </VStack>
                ))}
              </HStack>
            </MotionBox>
          )}
        </AnimatePresence>

        <SearchBar prompt={prompt} setPrompt={setPrompt} loading={loading} onSearch={handleSearch} />

        <AnimatePresence>
          {loading && progressSteps.length > 0 && (
            <MotionBox
              key="progress"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <ProgressSteps steps={progressSteps} />
            </MotionBox>
          )}
        </AnimatePresence>

        {error && (
          <Alert status="error" variant="subtle" borderRadius="xl" mb={6}>
            <AlertIcon />{error}
          </Alert>
        )}

        <AnimatePresence>
          {result && (
            <MotionBox
              key="result"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: 'easeOut' }}
            >
              <ResultCard result={result} />
            </MotionBox>
          )}
        </AnimatePresence>

      </Container>

      <HistoryDrawer
        isOpen={isOpen}
        onClose={onClose}
        history={history}
        historyLoading={historyLoading}
        onDelete={deleteHistoryItem}
        onLoad={loadHistoryItem}
      />
    </Box>
  )
}

export default App
