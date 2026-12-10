'use client'

import { useEffect, useRef, useState } from 'react'

import ArrowLeftDown from '../assets/svg/ArrowLeftDown.svg?react'
import ArrowLeftUp from '../assets/svg/ArrowLeftUp.svg?react'
import ArrowRightUp from '../assets/svg/ArrowRightUp.svg?react'
import ArrowRightDown from '../assets/svg/ArrowRightDown.svg?react'
import clsx from 'clsx'

import { Tile } from './Tile'

export type TCounterItem = {
  id: number
  start: number
  end: number
  before: string
  after: string
  description: string
}

export const CounterCard = () => {

  const items: TCounterItem[] = [
    { id: 1, start: 0, end: 5000, before: '', after: '+', description: 'Актуальных вакансий' },
    { id: 2, start: 0, end: 15000, before: '', after: '', description: 'Соискателей' },
    { id: 3, start: 0, end: 1200, before: '', after: '+', description: 'Компаний-работодателей' },
    { id: 4, start: 0, end: 10, before: '', after: 'лет', description: 'Работы сайта' },
  ]

  const text1 = '100 тысяч'
  const text2 = 'клиентов'
  const leftItems: TCounterItem[] = []
  const rightItems: TCounterItem[] = []

  items.forEach((item, index) => {
    if (index % 2 === 0) leftItems.push(item)
    else rightItems.push(item)
  })

  const sectionRef = useRef<HTMLDivElement>(null)
  const [arrowsVisible, setArrowsVisible] = useState(false)
  const [tilesVisible, setTilesVisible] = useState(false)

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setArrowsVisible(true)

          setTimeout(() => {
            setTilesVisible(true)
          }, 600)
        }
      },
      { threshold: 0.3 },
    )

    if (sectionRef.current) observer.observe(sectionRef.current)

    return () => observer.disconnect()
  }, [])

  return (
    <section
      ref={sectionRef}
      className='relative flex items-center justify-center overflow-hidden py-20'
    >
      
      <div className='hidden grid-cols-3 items-center gap-x-1 md:grid'>
   
        <div className='flex flex-col gap-y-4 text-right lg:gap-y-6'>
          {leftItems.map((item, index) => {
            const isFirstHalf = index < Math.ceil(leftItems.length / 2)
            const ArrowComponent = isFirstHalf ? ArrowLeftUp : ArrowLeftDown

            return (
              <div key={item.id} className='flex items-center justify-end gap-4 lg:gap-6'>
                <Tile data={item} isVisible={tilesVisible} side='left' />
                <ArrowComponent
                  className={clsx(
                    'h-5 w-16.25 transition-all duration-1000',
                    arrowsVisible ? 'translate-x-0 opacity-100' : 'translate-x-45 opacity-0',
                  )}
                />
              </div>
            )
          })}
        </div>

        <div className='bg-gradient-to-r from-red-500 to-orange-500 flex z-10 flex-col justify-center rounded-full px-10 py-6 text-center text-white lg:px-24 lg:py-8'>
          <h2 className='text-sm lg:text-4xl font-extrabold'>{text1}</h2>
          <h2 className='text-sm lg:text-4xl font-extrabold'>{text2}</h2>
        </div>

        <div className='flex flex-col gap-y-4 lg:gap-y-6'>
          {rightItems.map((item, index) => {
            const isFirstHalf = index < Math.ceil(leftItems.length / 2)
            const ArrowComponent = isFirstHalf ? ArrowRightUp : ArrowRightDown

            return (
              <div key={item.id} className='flex items-center gap-4 lg:gap-6'>
                <ArrowComponent
                  className={clsx(
                    'h-5 w-16.25 transition-all duration-1000',
                    arrowsVisible ? 'translate-x-0 opacity-100' : '-translate-x-45 opacity-0',
                  )}
                />
                <Tile data={item} isVisible={tilesVisible} side='right' />
              </div>
            )
          })}
        </div>
      </div>

      <div className='flex w-full flex-col gap-6 px-4 md:hidden'>
        <div className='bg-gradient-to-r from-red-500 to-orange-500 rounded-full py-2 text-center text-white'>
          <h2 className='text-sm font-extrabold uppercase'>{text1}</h2>
          <h2 className='text-sm font-extrabold uppercase'>{text2}</h2>
        </div>

        <div className='grid grid-cols-2 gap-4'>
          {items.map((item) => (
            <Tile key={item.id} data={item} isVisible={tilesVisible} side='mobile' />
          ))}
        </div>
      </div>
    </section>
  )
}