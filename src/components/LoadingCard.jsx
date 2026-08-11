import React from 'react'

export default function LoadingCard({ index = 0 }) {
  return (
    <div
      className="card animate-pulse pointer-events-none"
      style={{ animationDelay: `${index * 40}ms` }}
      aria-hidden="true"
    >
      <div className="flex items-center justify-between mb-3">
        <div className="w-10 h-4 bg-ink-100 rounded-md" />
        <div className="w-4 h-4 bg-ink-100 rounded-md" />
      </div>

      <div className="mb-3 -mx-1 rounded-xl aspect-[16/9] bg-ink-100" />

      <div className="space-y-2 mb-3">
        <div className="w-full h-4 bg-ink-100 rounded-md" />
        <div className="w-3/4 h-4 bg-ink-100 rounded-md" />
      </div>

      <div className="space-y-1.5 mb-3">
        <div className="w-full h-3 bg-ink-50 rounded-md" />
        <div className="w-5/6 h-3 bg-ink-50 rounded-md" />
      </div>

      <div className="flex gap-1.5 mb-3">
        <div className="w-14 h-5 bg-ink-100 rounded-md" />
        <div className="w-12 h-5 bg-ink-100 rounded-md" />
      </div>

      <div className="flex items-center justify-between pt-3 border-t border-ink-100">
        <div className="w-20 h-3 bg-ink-100 rounded-md" />
        <div className="w-16 h-3 bg-ink-100 rounded-md" />
      </div>
    </div>
  )
}
