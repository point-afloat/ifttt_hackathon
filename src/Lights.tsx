/** A string of far too many Christmas lights. Purely decorative. */
export default function Lights({ count = 34, className = '' }: { count?: number; className?: string }) {
  return (
    <div className={`lights ${className}`} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <i key={i} className="bulb" />
      ))}
    </div>
  )
}
