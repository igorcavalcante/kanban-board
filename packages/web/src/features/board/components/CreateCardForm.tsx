import { useState } from 'react'
import { useCreateCard } from '../hooks/useCreateCard'

interface CreateCardFormProps {
  boardId: string
  columnId: string
  onClose: () => void
}

export function CreateCardForm({ boardId, columnId, onClose }: CreateCardFormProps) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState<string | null>(null)
  const createCard = useCreateCard()

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!title.trim()) {
      setError('Title is required')
      return
    }

    createCard.mutate(
      { boardId, title: title.trim(), description: description.trim() || null, columnId },
      {
        onSuccess: () => onClose(),
        onError: (err) => setError(err.message),
      },
    )
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-groovy-lg border-2 border-ctp-surface1 bg-ctp-surface0 p-6 shadow-groovy"
    >
      <h3 className="font-groovy font-bold text-lg mb-4 groovy-gradient-text">
        New Card
      </h3>
      <input
        type="text"
        placeholder="Card title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        className="groovy-input w-full px-4 py-2.5 text-sm font-groovy text-ctp-text"
        autoFocus
      />
      <textarea
        placeholder="Description (optional)"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        className="groovy-input mt-3 w-full px-4 py-2.5 text-sm font-groovy text-ctp-text resize-none"
        rows={3}
      />
      {error && (
        <p className="mt-2 text-xs font-groovy font-semibold text-ctp-red">{error}</p>
      )}
      <div className="mt-4 flex gap-3">
        <button
          type="submit"
          disabled={createCard.isPending}
          className="groovy-btn bg-gradient-to-r from-ctp-mauve to-ctp-pink px-6 py-2.5 text-sm text-white disabled:opacity-50"
        >
          {createCard.isPending ? 'Creating...' : 'Add Card'}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="groovy-btn px-6 py-2.5 text-sm font-groovy text-ctp-subtext0 bg-ctp-surface1 hover:bg-ctp-surface2"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}
