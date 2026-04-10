import { useParams } from 'react-router'

export function ClaimDetailPage() {
  const { tip } = useParams<{ tip: string }>()
  return (
    <div className="p-6">
      <h1 className="text-2xl font-semibold text-black dark:text-white">Claim Detail</h1>
      {tip && <p className="mt-2 text-sm text-gray-500 dark:text-gray-400 font-mono">{tip}</p>}
    </div>
  )
}
