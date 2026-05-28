export function TypingIndicator({ typingUsername }: { typingUsername?: string | null }) {
  if (!typingUsername) return null

  return (
    <div className="text-p4 italic text-[10px] px-3 py-1">
      {typingUsername} is typing<span className="animate-blink">▋</span>
    </div>
  )
}
