import { prepareZXingModule, purgeZXingModule, readBarcodes } from 'zxing-wasm/reader'
import wasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url'

// Served with the app. By default the library would fetch this from someone else's server.
const overrides = { locateFile: (path: string, prefix: string) => (path.endsWith('.wasm') ? wasmUrl : prefix + path) }

/** Waits for the reader, so a failed download shows before the camera looks for anything. */
export async function prepareReader(): Promise<void> {
  try {
    await prepareZXingModule({ overrides, fireImmediately: true })
  } catch (error) {
    // Forgets the failed download, so the next try starts a new one.
    purgeZXingModule()
    throw error
  }
}

/** Finds the product barcode in a picture. iPhones have no reader of their own, so every phone uses this one. */
export async function readBarcode(picture: ImageData): Promise<string | null> {
  const found = await readBarcodes(picture, { formats: ['EAN13', 'EAN8', 'UPCA'], tryHarder: true, maxNumberOfSymbols: 1 })
  return found.find((b) => b.isValid && /^\d{8,13}$/.test(b.text))?.text ?? null
}
