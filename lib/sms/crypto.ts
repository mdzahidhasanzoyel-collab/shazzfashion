import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from "node:crypto"

function getEncryptionKey(): Buffer {
  const secret = process.env.SMS_ENCRYPTION_KEY

  if (!secret) {
    throw new Error("SMS encryption secret is not configured.")
  }

  const key = Buffer.from(secret, "base64")

  if (key.length !== 32) {
    throw new Error("SMS encryption secret must decode to 32 bytes.")
  }

  return key
}

export function encryptSmsSecret(value: string): string {
  if (!value) {
    throw new Error("Cannot encrypt an empty SMS credential.")
  }

  const iv = randomBytes(12)
  const cipher = createCipheriv("aes-256-gcm", getEncryptionKey(), iv)

  const encrypted = Buffer.concat([
    cipher.update(value, "utf8"),
    cipher.final(),
  ])

  const tag = cipher.getAuthTag()

  return [
    "v1",
    iv.toString("base64"),
    tag.toString("base64"),
    encrypted.toString("base64"),
  ].join(".")
}

export function decryptSmsSecret(payload: string): string {
  const [version, ivText, tagText, encryptedText] = payload.split(".")

  if (
    version !== "v1" ||
    !ivText ||
    !tagText ||
    !encryptedText
  ) {
    throw new Error("Stored SMS credential has an invalid format.")
  }

  const decipher = createDecipheriv(
    "aes-256-gcm",
    getEncryptionKey(),
    Buffer.from(ivText, "base64")
  )

  decipher.setAuthTag(Buffer.from(tagText, "base64"))

  return Buffer.concat([
    decipher.update(Buffer.from(encryptedText, "base64")),
    decipher.final(),
  ]).toString("utf8")
}