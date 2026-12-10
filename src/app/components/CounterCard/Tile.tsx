'use client'

import { useEffect, useState } from 'react'

import clsx from 'clsx'
import { TCounterItem } from './CounterCard'

type TProps = {
  data: TCounterItem
  isVisible: boolean
  side: 'left' | 'right' | 'mobile'
}

export const Tile = ({ data, isVisible, side }: TProps) => {
  const startValue = data.start
  const endValue = data.end
  const description = data.description

  const [count, setCount] = useState(startValue)

  useEffect(() => {
    if (!isVisible) {
      setCount(startValue)
      return
    }

    const duration = 1500
    const startTime = performance.now()

    const animate = (time: number) => {
      const progress = Math.min((time - startTime) / duration, 1)
      const value = Math.floor(startValue + (endValue - startValue) * progress)

      setCount(value)

      if (progress < 1) {
        requestAnimationFrame(animate)
      }
    }

    requestAnimationFrame(animate)
  }, [isVisible, startValue, endValue])

  return (
    <div
      className={clsx(
        'flex flex-col items-center text-center transition-all duration-1000',
        !isVisible && side === 'left' && '-translate-x-[120vw] opacity-0',
        !isVisible && side === 'right' && 'translate-x-[120vw] opacity-0',
        !isVisible && side === 'mobile' && 'translate-y-10 opacity-0',
        isVisible && 'translate-x-0 translate-y-0 opacity-100',
      )}
    >
      <div className='flex text-lg'>
        <p className='text-accent-500 font-extrabold'>{data.before}</p>
        <p className='text-accent-500 font-extrabold'>{count}</p>
        <p className='ml-1 text-accent-500 font-extrabold'>{data.after}</p>
      </div>
      <p className='text-base'>{data.description}</p>
    </div>
  )
}
