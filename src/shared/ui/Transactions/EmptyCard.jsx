export default function EmptyCard({ text }) {
  return (
    <div className="flex flex-col min-h-77.5 items-center justify-center">
      <p className="text-sm text-cyan-950">No transactions yet</p>
      <p className="text-xs text-gray-300 mt-1">{text}</p>
    </div>
  );
}
