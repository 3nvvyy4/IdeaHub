export default function Logo({ className = 'h-10 w-auto' }) {
  return (
    <img
      src="/logo.png"
      alt="CSCC Tech Department"
      className={className}
      draggable="false"
    />
  )
}
