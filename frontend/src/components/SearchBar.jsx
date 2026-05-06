import { VStack, Input, Button, InputGroup, InputLeftElement, Icon, useColorModeValue } from '@chakra-ui/react'
import { Search } from 'lucide-react'

export default function SearchBar({ prompt, setPrompt, loading, onSearch }) {
  const focusColor = useColorModeValue('gray.400', 'gray.500')

  return (
    <VStack spacing={3} w="100%" mb={8}>
      <InputGroup size="lg">
        <InputLeftElement pointerEvents="none" h="100%">
          <Icon as={Search} color="text.placeholder" boxSize={4} />
        </InputLeftElement>
        <Input
          placeholder="Ask any question..."
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && onSearch()}
          isDisabled={loading}
          borderRadius="2xl"
          bg="bg.input"
          border="1px solid"
          borderColor="border.input"
          py={7}
          pl={12}
          fontSize="sm"
          fontWeight="400"
          color="text.primary"
          _placeholder={{ color: 'text.placeholder' }}
          boxShadow="0 1px 2px rgba(0,0,0,0.03)"
          _hover={{ borderColor: focusColor }}
          _focus={{
            boxShadow: '0 0 0 2px rgba(0,0,0,0.05)',
            borderColor: focusColor
          }}
          transition="all 0.2s"
        />
      </InputGroup>
      <Button
        size="lg"
        w="100%"
        borderRadius="2xl"
        bg="btn.solid.bg"
        color="btn.solid.text"
        py={7}
        fontSize="sm"
        fontWeight="500"
        _hover={{ bg: 'btn.solid.hover', transform: 'translateY(-1px)', boxShadow: 'md' }}
        _active={{ transform: 'translateY(0)' }}
        transition="all 0.2s"
        onClick={onSearch}
        isLoading={loading}
        loadingText="Querying models..."
      >
        Ask LLMASSEMBLE
      </Button>
    </VStack>
  )
}
