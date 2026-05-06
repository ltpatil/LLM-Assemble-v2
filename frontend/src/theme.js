import { extendTheme } from '@chakra-ui/react'

const theme = extendTheme({
  config: {
    initialColorMode: 'light',
    useSystemColorMode: false,
  },
  fonts: {
    heading: `'Inter', system-ui, sans-serif`,
    body: `'Inter', system-ui, sans-serif`,
  },
  colors: {
    brand: {
      50: '#f0f9ff',
      100: '#e0f2fe',
      200: '#bae6fd',
      300: '#7dd3fc',
      400: '#38bdf8',
      500: '#0ea5e9',
      600: '#0284c7',
      700: '#0369a1',
      800: '#075985',
      900: '#0c4a6e',
    },
  },
  semanticTokens: {
    colors: {
      'bg.page': { default: '#fafafa', _dark: '#0a0a0a' },
      'bg.card': { default: 'white', _dark: '#141414' },
      'bg.card.hover': { default: 'gray.50', _dark: '#1a1a1a' },
      'bg.input': { default: 'white', _dark: '#141414' },
      'bg.header': { default: 'rgba(250,250,250,0.85)', _dark: 'rgba(10,10,10,0.85)' },
      'bg.badge': { default: 'gray.100', _dark: '#1e1e1e' },
      'bg.ring': { default: '#f3f4f6', _dark: '#1e1e1e' },
      'bg.evidence': { default: 'gray.50', _dark: '#111' },
      'border.subtle': { default: 'gray.100', _dark: '#1e1e1e' },
      'border.input': { default: 'gray.200', _dark: '#2a2a2a' },
      'text.primary': { default: 'gray.700', _dark: 'gray.200' },
      'text.secondary': { default: 'gray.600', _dark: 'gray.400' },
      'text.muted': { default: 'gray.500', _dark: 'gray.500' },
      'text.faint': { default: 'gray.400', _dark: 'gray.600' },
      'text.placeholder': { default: 'gray.300', _dark: 'gray.600' },
      'btn.solid.bg': { default: 'gray.800', _dark: 'gray.100' },
      'btn.solid.text': { default: 'white', _dark: 'gray.900' },
      'btn.solid.hover': { default: 'gray.700', _dark: 'gray.300' },
    },
  },
  styles: {
    global: (props) => ({
      body: {
        bg: 'bg.page',
        color: 'text.primary',
      },
    }),
  },
  components: {
    Button: {
      baseStyle: {
        fontWeight: '500',
        borderRadius: 'xl',
      },
    },
    Badge: {
      baseStyle: {
        borderRadius: 'full',
        px: 2,
        py: 0.5,
        fontWeight: '500',
        fontSize: 'xs',
      },
    },
  },
})

export default theme
