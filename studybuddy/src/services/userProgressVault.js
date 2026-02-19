const STORAGE_KEY = 'studybuddy.userProgressVault.v1'
const isBrowser = typeof window !== 'undefined'
const encoder = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null
const decoder = typeof TextDecoder !== 'undefined' ? new TextDecoder() : null

const toBase64 = (input) => {
  if (!input) return ''
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input)
  let binary = ''
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte)
  })
  if (isBrowser && typeof window.btoa === 'function') {
    return window.btoa(binary)
  }
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(binary, 'binary').toString('base64')
  }
  return binary
}

const fromBase64 = (value) => {
  if (!value) return new Uint8Array()
  let binary = ''
  if (isBrowser && typeof window.atob === 'function') {
    binary = window.atob(value)
  } else if (typeof Buffer !== 'undefined') {
    binary = Buffer.from(value, 'base64').toString('binary')
  } else {
    binary = value
  }
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index)
  }
  return bytes
}

const stringToBase64 = (value = '') => {
  if (isBrowser && typeof window.btoa === 'function') {
    return window.btoa(value)
  }
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(value, 'utf-8').toString('base64')
  }
  return value
}

const base64ToString = (value = '') => {
  if (isBrowser && typeof window.atob === 'function') {
    return window.atob(value)
  }
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(value, 'base64').toString('utf-8')
  }
  return value
}

const supportsWebCrypto = () => {
  if (!isBrowser) return false
  return Boolean(window.crypto?.subtle && encoder && decoder)
}

const readVault = () => {
  if (!isBrowser) return {}
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch (error) {
    console.warn('Unable to parse progress vault', error)
    return {}
  }
}

const persistVault = (payload) => {
  if (!isBrowser) return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
  } catch (error) {
    console.warn('Unable to persist progress vault', error)
  }
}

const importKeyMaterial = async (secret) => {
  if (!supportsWebCrypto()) return null
  try {
    return await window.crypto.subtle.importKey('raw', encoder.encode(secret), 'PBKDF2', false, ['deriveKey'])
  } catch (error) {
    console.warn('Unable to import key material', error)
    return null
  }
}

const deriveAesKey = async (secret, salt) => {
  const keyMaterial = await importKeyMaterial(secret)
  if (!keyMaterial) return null
  try {
    return await window.crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt,
        iterations: 150000,
        hash: 'SHA-256',
      },
      keyMaterial,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt'],
    )
  } catch (error) {
    console.warn('Unable to derive AES key', error)
    return null
  }
}

const encryptPayload = async (secret, snapshot) => {
  if (!secret) return null
  if (!supportsWebCrypto()) {
    try {
      const serialized = typeof snapshot === 'string' ? snapshot : JSON.stringify(snapshot || {})
      return {
        version: 1,
        data: stringToBase64(serialized),
      }
    } catch (error) {
      console.warn('Unable to encode progress payload', error)
      return null
    }
  }

  const salt = window.crypto.getRandomValues(new Uint8Array(16))
  const iv = window.crypto.getRandomValues(new Uint8Array(12))
  const key = await deriveAesKey(secret, salt)
  if (!key) {
    return null
  }

  try {
    const encoded = encoder.encode(typeof snapshot === 'string' ? snapshot : JSON.stringify(snapshot || {}))
    const cipherBuffer = await window.crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded)
    return {
      version: 2,
      iv: toBase64(iv),
      salt: toBase64(salt),
      data: toBase64(new Uint8Array(cipherBuffer)),
    }
  } catch (error) {
    console.warn('Unable to encrypt progress payload', error)
    return null
  }
}

const decryptPayload = async (secret, payload) => {
  if (!secret || !payload) return null
  if (!supportsWebCrypto() || payload.version === 1) {
    try {
      const json = payload.version === 1 ? payload.data : payload
      if (!json) return null
      const decoded = base64ToString(json)
      return JSON.parse(decoded || '{}')
    } catch (error) {
      console.warn('Unable to decode stored progress payload', error)
      return null
    }
  }

  if (!supportsWebCrypto()) {
    return null
  }

  try {
    const salt = fromBase64(payload.salt)
    const iv = fromBase64(payload.iv)
    const data = fromBase64(payload.data)
    const key = await deriveAesKey(secret, salt)
    if (!key) return null
    const decryptedBuffer = await window.crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, data)
    const decoded = decoder.decode(decryptedBuffer)
    return JSON.parse(decoded || '{}')
  } catch (error) {
    console.warn('Unable to decrypt progress payload', error)
    return null
  }
}

export const saveUserProgressSnapshot = async ({ userId, secret, snapshot }) => {
  if (!isBrowser || !userId || !secret) return false
  const vault = readVault()
  const payload = await encryptPayload(secret, snapshot || {})
  if (!payload) return false
  vault[userId] = {
    cipher: payload,
    updatedAt: new Date().toISOString(),
  }
  persistVault(vault)
  return true
}

export const loadUserProgressSnapshot = async ({ userId, secret }) => {
  if (!isBrowser || !userId || !secret) return null
  const vault = readVault()
  const entry = vault[userId]
  if (!entry?.cipher) {
    return null
  }
  return decryptPayload(secret, entry.cipher)
}
