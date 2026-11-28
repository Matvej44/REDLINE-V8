import type { Metadata, Viewport } from 'next'
import '@fontsource/barlow-condensed/latin-700.css'
import '@fontsource/barlow-condensed/latin-800.css'
import '@fontsource/ibm-plex-mono/latin-400.css'
import './style.css'
export const metadata: Metadata = { title:'REDLINE V8 — Engineered Beyond Limits', description:'An interactive study of a 4.0-litre twin-turbo V8. Explore the anatomy, combustion cycle and performance of a concept powertrain.' }
export const viewport: Viewport = { width:'device-width', initialScale:1, themeColor:'#080808' }
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}
