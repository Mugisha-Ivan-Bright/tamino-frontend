import { useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'

export function InitiationChallenge() {
  const [signature, setSignature] = useState('')
  const [glitch, setGlitch] = useState(false)
  const [passed, setPassed] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [copied, setCopied] = useState(false)
  const verifiedUser = useAuthStore((s) => s.verifiedUser)
  const authError = useAuthStore((s) => s.error)
  const loading = useAuthStore((s) => s.loading)
  const navigate = useNavigate()

  if (!verifiedUser) {
    return (
      <div className="flex items-center justify-center h-full px-4">
        <div className="border border-border2 rounded p-4 bg-bg2 text-center">
          <div className="text-red text-[10px] mb-2">session error</div>
          <div className="text-p4 text-[10px] mb-3">no identity found — restart authentication</div>
          <button onClick={() => useAuthStore.getState().beginAuth('fingerprint')} className="text-[9px] px-3 py-1 border border-p5 text-p3 hover:border-p3 transition-colors">
            restart
          </button>
        </div>
      </div>
    )
  }

  const [tab, setTab] = useState<'cmd'|'ps'>('cmd')
  const nonce = verifiedUser.nonce
  const cmdCmd = `<nul set /p="${nonce}" | C:\\Windows\\System32\\OpenSSH\\ssh-keygen.exe -Y sign -f "%USERPROFILE%\\.ssh\\id_ed25519" -n tamino-auth`
  const psCmd = `[System.IO.File]::WriteAllText("$env:TEMP\\nonce.txt", "${nonce}"); Get-Content -Raw "$env:TEMP\\nonce.txt" | C:\\Windows\\System32\\OpenSSH\\ssh-keygen.exe -Y sign -f "$env:USERPROFILE\\.ssh\\id_ed25519" -n tamino-auth`

  const activeCmd = tab === 'cmd' ? cmdCmd : psCmd

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(activeCmd)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {}
  }, [activeCmd])

  const handleSubmit = useCallback(async () => {
    const trimmed = signature.trim()
    if (!trimmed) {
      setGlitch(true)
      setErrorMsg('paste your SSH SIGNATURE PEM first')
      setTimeout(() => setGlitch(false), 400)
      return
    }
    if (!trimmed.startsWith('-----BEGIN SSH SIGNATURE-----')) {
      setGlitch(true)
      setErrorMsg('invalid signature format — paste the full PEM block')
      setTimeout(() => setGlitch(false), 400)
      return
    }
    try {
      await useAuthStore.getState().submitChallenge(trimmed)
      setPassed(true)
      setTimeout(() => {
        navigate('/app')
      }, 1500)
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'SIGNATURE VERIFICATION FAILED'
      setGlitch(true)
      setErrorMsg(msg)
      setTimeout(() => setGlitch(false), 400)
      setPassed(false)
    }
  }, [signature, navigate])

  return (
    <div className={`flex items-center justify-center h-full px-4 ${glitch ? 'animate-[glitch_0.3s_ease-in-out]' : ''}`}>
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -20 }}
        className="w-full max-w-lg"
      >
        <div className="border border-border2 rounded p-4 bg-bg2">
          <div className="text-p0 text-[10px] font-bold mb-1">
            PROVE KEY OWNERSHIP · SIGN THE NONCE
          </div>
          <div className="border-t border-border mb-3" />

          <div className="text-dimmer text-[10px] mb-2">
            Sign the challenge with your SSH key:
          </div>

          <div className="flex mb-2 gap-1">
            <button onClick={() => setTab('cmd')} className={`text-[9px] px-2 py-0.5 border transition-colors ${tab === 'cmd' ? 'border-p3 text-p1 bg-p7' : 'border-p5 text-p3 hover:border-p3'}`}>cmd.exe</button>
            <button onClick={() => setTab('ps')} className={`text-[9px] px-2 py-0.5 border transition-colors ${tab === 'ps' ? 'border-p3 text-p1 bg-p7' : 'border-p5 text-p3 hover:border-p3'}`}>PowerShell</button>
          </div>

          <div className="relative mb-3">
            <pre className="text-[10px] text-white bg-bg3 p-3 rounded border border-border2 overflow-x-auto leading-5 pr-8">
              {activeCmd}
            </pre>
            <button
              onClick={handleCopy}
              className="absolute top-1 right-1 text-[9px] px-2 py-0.5 border border-p5 text-p3 hover:border-p3 transition-colors bg-bg2"
            >
              {copied ? 'copied' : 'copy'}
            </button>
          </div>

          <div className="text-dimmer text-[10px] mb-2">
            Then paste the entire <span className="text-p3">-----BEGIN SSH SIGNATURE-----</span> block below:
          </div>

          {!passed && (
            <>
              <div className="border border-border2 rounded overflow-hidden mb-2">
                <textarea
                  value={signature}
                  onChange={(e) => { setSignature(e.target.value); setErrorMsg('') }}
                  rows={6}
                  placeholder="-----BEGIN SSH SIGNATURE-----
..."
                  className="w-full bg-bg3 text-white text-[10px] p-2 outline-none placeholder-dimmer border-0 resize-none font-mono"
                />
              </div>
              {(errorMsg || authError) && (
                <motion.div
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="text-red text-[10px] mb-2"
                >
                  {errorMsg || authError}
                </motion.div>
              )}
              <button
                onClick={handleSubmit}
                disabled={loading}
                className="w-full py-1.5 border border-p4 text-p1 text-[10px] hover:bg-p6 hover:border-p2 transition-colors disabled:opacity-40"
              >
                {loading ? 'VERIFYING...' : 'VERIFY SIGNATURE'}
              </button>
            </>
          )}

          {passed && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center text-p0 text-[13px] font-bold py-4"
            >
              IDENTITY VERIFIED · WELCOME TO TAMINO
            </motion.div>
          )}
        </div>
      </motion.div>
    </div>
  )
}
