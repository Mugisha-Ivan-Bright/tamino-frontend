import { useState } from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../../store'

export function FileUpload() {
  const fileUploadOpen = useStore((s) => s.fileUploadOpen)
  const setFileUploadOpen = useStore((s) => s.setFileUploadOpen)
  const [uploading, setUploading] = useState(false)
  const [done, setDone] = useState(false)

  if (!fileUploadOpen) return null

  const handleUpload = () => {
    setUploading(true)
    setTimeout(() => {
      setUploading(false)
      setDone(true)
      setTimeout(() => { setDone(false); setFileUploadOpen(false) }, 1500)
    }, 2000)
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: 'rgba(0,6,0,0.88)' }}
      onClick={() => setFileUploadOpen(false)}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-[400px] bg-bg2 border border-border3 rounded p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="border-2 border-dashed border-border3 rounded p-8 text-center mb-4">
          <div className="text-dim text-[10px] mb-2">drag files here or</div>
          <button
            onClick={handleUpload}
            disabled={uploading || done}
            className="border border-p4 text-p1 text-[10px] px-3 py-1 hover:bg-p6 disabled:opacity-30"
          >
            [ browse ]
          </button>
          <div className="text-p5 text-[8px] mt-2">supported: any file type</div>
          <div className="text-p5 text-[8px]">max size: 100mb</div>
        </div>
        {uploading && (
          <div>
            <div className="h-1 bg-bg3 rounded overflow-hidden">
              <motion.div
                className="h-full bg-p1"
                initial={{ width: '0%' }}
                animate={{ width: '100%' }}
                transition={{ duration: 2 }}
              />
            </div>
            <div className="text-p5 text-[9px] mt-1">Uploading...</div>
          </div>
        )}
        {done && (
          <div className="text-p0 text-[10px] text-center">Upload complete ✓</div>
        )}
      </motion.div>
    </motion.div>
  )
}
