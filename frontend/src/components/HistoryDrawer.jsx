import {
  Drawer, DrawerBody, DrawerHeader, DrawerOverlay, DrawerContent, DrawerCloseButton,
  VStack, HStack, Badge, Text, IconButton, Spinner, Center, Box, Icon, useColorModeValue
} from '@chakra-ui/react'
import { DeleteIcon } from '@chakra-ui/icons'
import { Clock } from 'lucide-react'

function getScoreColor(score) {
  if (score >= 0.65) return 'green'
  if (score >= 0.4) return 'orange'
  return 'red'
}

export default function HistoryDrawer({ isOpen, onClose, history, historyLoading, onDelete, onLoad }) {
  const drawerBg = useColorModeValue('gray.50', '#0a0a0a')
  const cardBg = useColorModeValue('white', '#141414')

  return (
    <Drawer isOpen={isOpen} placement='right' onClose={onClose} size="md">
      <DrawerOverlay bg="blackAlpha.200" backdropFilter="blur(4px)" />
      <DrawerContent bg={drawerBg}>
        <DrawerCloseButton />
        <DrawerHeader borderBottomWidth='1px' borderColor="border.subtle" fontSize="sm" fontWeight="600" color="text.secondary">
          Query History
        </DrawerHeader>
        <DrawerBody py={4}>
          {historyLoading ? (
            <Center py={10}><Spinner size="md" color="text.faint" /></Center>
          ) : (
            <VStack spacing={2} align="stretch">
              {history.length === 0 && (
                <Center py={10}>
                  <VStack spacing={2}>
                    <Icon as={Clock} boxSize={6} color="text.faint" />
                    <Text color="text.faint" fontSize="sm" fontWeight="400">No queries yet</Text>
                  </VStack>
                </Center>
              )}
              {history.map((item) => (
                <Box
                  key={item.id}
                  cursor="pointer"
                  onClick={() => onLoad(item)}
                  bg={cardBg}
                  border="1px solid" borderColor="border.subtle"
                  borderRadius="xl" p={4}
                  _hover={{ borderColor: 'border.input', shadow: 'sm' }}
                  transition="all 0.2s"
                >
                  <HStack justify="space-between" align="start" mb={2}>
                    <Badge colorScheme={getScoreColor(item.final_score)} fontSize="10px" variant="subtle">
                      {(item.final_score * 100).toFixed(0)}%
                    </Badge>
                    <IconButton
                      icon={<DeleteIcon />}
                      size="xs" variant="ghost" colorScheme="red"
                      aria-label="Delete"
                      onClick={(e) => onDelete(e, item.id)}
                      opacity={0.3} _hover={{ opacity: 1 }}
                    />
                  </HStack>
                  <Text fontWeight="500" fontSize="sm" noOfLines={2} mb={2} color="text.secondary">
                    {item.prompt}
                  </Text>
                  <HStack justify="space-between">
                    <Text fontSize="10px" color="text.faint" fontWeight="400">
                      {new Date(item.timestamp).toLocaleDateString(undefined, {
                        month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
                      })}
                    </Text>
                    <Text fontSize="10px" color="text.faint">{item.winning_provider}</Text>
                  </HStack>
                </Box>
              ))}
            </VStack>
          )}
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  )
}
