import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatPhone(value: string): string {
  // Remove all non-numeric characters
  const numbers = value.replace(/\D/g, '')
  
  // Apply Brazilian phone format: (XX) XXXXX-XXXX
  if (numbers.length <= 2) {
    return `(${numbers}`
  } else if (numbers.length <= 7) {
    return `(${numbers.slice(0, 2)}) ${numbers.slice(2)}`
  } else if (numbers.length <= 11) {
    return `(${numbers.slice(0, 2)}) ${numbers.slice(2, 7)}-${numbers.slice(7)}`
  } else {
    return `(${numbers.slice(0, 2)}) ${numbers.slice(2, 7)}-${numbers.slice(7, 11)}`
  }
}

/**
 * Texto de localização de uma ONG para a linha do MapPin.
 *
 * Existia um encadeamento de ternários repetido em 5 telas que cobria
 * 'online' / 'ambos' / 'itinerante' e mandava TODO o resto para
 * "Localização não disponível" — inclusive 'presencial', que é o caso da
 * grande maioria das ONGs. O endereço estava no banco o tempo todo.
 */
/**
 * A foto da ONG fica em `ongs.thumbnail_url` (URL pública do bucket `ongs`).
 * Cadastro novo deixa a coluna vazia; no perfil, string em branco vira null.
 * A listagem trata como "sem foto": vazio, sentinela ("null", "placeholder"…)
 * e arquivos genéricos do site (logo, favicon, og-image, default.png).
 */
const ONG_PHOTO_SENTINELS = new Set([
  'null',
  'undefined',
  'none',
  'nil',
  'n/a',
  'na',
  '-',
  'placeholder',
  'default',
  'sem foto',
  'sem-foto',
  'no photo',
  'no-photo',
  'no image',
  'no-image',
])

const ONG_PLACEHOLDER_FILE =
  /(?:^|\/)(?:placeholder|no[-_]?image|no[-_]?photo|sem[-_]?foto|default[-_](?:image|avatar|logo|thumb|photo)|logo-vmais|logo-white|og-image|favicon|apple-touch-icon|android-chrome|atados-logo)(?:[._-]|$)/i

const ONG_GENERIC_DEFAULT_FILE =
  /(?:^|\/)default\.(?:png|jpe?g|webp|gif|svg|avif)(?:$|\?)/i

/** URL da foto, ou null quando falta, está vazia ou é um placeholder. */
export function ongPhotoUrl(thumbnailUrl: string | null | undefined): string | null {
  if (typeof thumbnailUrl !== 'string') return null
  const value = thumbnailUrl.trim()
  if (!value) return null
  if (ONG_PHOTO_SENTINELS.has(value.toLowerCase())) return null

  let path = value.toLowerCase()
  if (path.startsWith('http://') || path.startsWith('https://')) {
    try {
      path = decodeURIComponent(new URL(value).pathname).toLowerCase()
    } catch {
      path = value.toLowerCase()
    }
  }

  if (ONG_PLACEHOLDER_FILE.test(path) || ONG_GENERIC_DEFAULT_FILE.test(path)) return null

  const lower = value.toLowerCase()
  const isImageRef =
    lower.startsWith('http://') ||
    lower.startsWith('https://') ||
    lower.startsWith('/') ||
    lower.startsWith('data:image/')
  return isImageRef ? value : null
}

export function ongHasPhoto(thumbnailUrl: string | null | undefined): boolean {
  return ongPhotoUrl(thumbnailUrl) !== null
}

/** ONGs com foto primeiro; a ordem relativa de cada grupo permanece. */
export function sortOngsWithPhotoFirst<T extends { thumbnail_url?: string | null }>(
  ongs: readonly T[]
): T[] {
  const withPhoto: T[] = []
  const withoutPhoto: T[] = []
  for (const ong of ongs) {
    if (ongHasPhoto(ong.thumbnail_url)) withPhoto.push(ong)
    else withoutPhoto.push(ong)
  }
  return [...withPhoto, ...withoutPhoto]
}

export function formatLocalizacao(ong: {
  localizacao_tipo?: string | null
  endereco_fisico?: string | null
}): string {
  const endereco = ong.endereco_fisico?.trim()

  switch (ong.localizacao_tipo) {
    case 'online':
      return 'Online'
    case 'ambos':
      return endereco ? `${endereco} (também online)` : 'Online e Presencial'
    case 'itinerante':
      return endereco || 'Sem local fixo'
    case 'presencial':
      return endereco || 'Presencial'
    default:
      return endereco || 'Localização não disponível'
  }
}

// Utility function to clear browser storage and force fresh authentication
export function clearBrowserStorage() {
  try {
    // Clear localStorage
    localStorage.clear()
    // Clear sessionStorage
    sessionStorage.clear()
    // Clear cookies (if any)
    document.cookie.split(";").forEach(function(c) { 
      document.cookie = c.replace(/^ +/, "").replace(/=.*/, "=;expires=" + new Date().toUTCString() + ";path=/"); 
    })
  } catch (error) {
    console.warn('Could not clear browser storage:', error)
  }
}

// Utility function to detect browser switching issues
export function detectBrowserIssues(): boolean {
  try {
    // Check if we can access localStorage
    const testKey = '__browser_test__'
    localStorage.setItem(testKey, 'test')
    const result = localStorage.getItem(testKey)
    localStorage.removeItem(testKey)
    
    if (result !== 'test') {
      return true // Browser storage is not working properly
    }
    
    return false
  } catch (error) {
    return true // Browser storage is not accessible
  }
}

// Get browser information for debugging
export function getBrowserInfo(): {
  userAgent: string
  browser: string
  version: string
  platform: string
  cookiesEnabled: boolean
  localStorageEnabled: boolean
  sessionStorageEnabled: boolean
} {
  const userAgent = navigator.userAgent
  let browser = 'Unknown'
  let version = 'Unknown'
  
  // Detect browser
  if (userAgent.includes('Chrome')) {
    browser = 'Chrome'
    version = userAgent.match(/Chrome\/(\d+)/)?.[1] || 'Unknown'
  } else if (userAgent.includes('Firefox')) {
    browser = 'Firefox'
    version = userAgent.match(/Firefox\/(\d+)/)?.[1] || 'Unknown'
  } else if (userAgent.includes('Safari')) {
    browser = 'Safari'
    version = userAgent.match(/Version\/(\d+)/)?.[1] || 'Unknown'
  } else if (userAgent.includes('Edge')) {
    browser = 'Edge'
    version = userAgent.match(/Edge\/(\d+)/)?.[1] || 'Unknown'
  }
  
  // Test storage capabilities
  let localStorageEnabled = false
  let sessionStorageEnabled = false
  
  try {
    localStorage.setItem('test', 'test')
    localStorage.removeItem('test')
    localStorageEnabled = true
  } catch (e) {
    localStorageEnabled = false
  }
  
  try {
    sessionStorage.setItem('test', 'test')
    sessionStorage.removeItem('test')
    sessionStorageEnabled = true
  } catch (e) {
    sessionStorageEnabled = false
  }
  
  return {
    userAgent,
    browser,
    version,
    platform: navigator.platform,
    cookiesEnabled: navigator.cookieEnabled,
    localStorageEnabled,
    sessionStorageEnabled
  }
}

// Retry function with exponential backoff
export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  baseDelay: number = 1000
): Promise<T> {
  let lastError: any
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn()
    } catch (error) {
      lastError = error
      
      if (attempt === maxRetries) {
        throw error
      }
      
      // Calculate delay with exponential backoff
      const delay = baseDelay * Math.pow(2, attempt)
      console.log(`🔄 Tentativa ${attempt + 1} falhou, tentando novamente em ${delay}ms...`)
      
      await new Promise(resolve => setTimeout(resolve, delay))
    }
  }
  
  throw lastError
}

// Check if error is retryable
export function isRetryableError(error: any): boolean {
  if (!error) return false
  
  const message = error.message || ''
  const code = error.code || ''
  
  // Network errors are usually retryable
  if (message.includes('fetch') || message.includes('network') || message.includes('timeout')) {
    return true
  }
  
  // Supabase specific retryable errors
  if (code === 'PGRST301' || code === 'PGRST302' || code === 'PGRST303') {
    return true // Rate limiting, temporary errors
  }
  
  // JWT errors might be retryable if they're temporary
  if (message.includes('JWT') && !message.includes('expired')) {
    return true
  }
  
  return false
}

// Test Supabase connection to diagnose issues
export async function testSupabaseConnection(): Promise<{
  success: boolean
  error?: string
  details?: any
}> {
  try {
    const startTime = Date.now()
    
    // Dynamically import Supabase to avoid build-time issues
    const { supabase } = await import('./supabase')
    
    // Test basic connection with a simple query
    const { data, error } = await supabase
      .from('ongs')
      .select('count')
      .limit(1)
    
    const responseTime = Date.now() - startTime
    
    if (error) {
      return {
        success: false,
        error: 'Falha na conexão com o banco de dados',
        details: { error, responseTime }
      }
    }
    
    return {
      success: true,
      details: { responseTime, data: data ? 'OK' : 'No data' }
    }
  } catch (error: any) {
    return {
      success: false,
      error: 'Erro de conexão com o banco de dados',
      details: { error: error.message }
    }
  }
}