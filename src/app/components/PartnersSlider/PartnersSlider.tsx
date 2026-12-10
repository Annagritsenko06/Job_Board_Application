'use client'

import { Autoplay } from 'swiper/modules'
import { Swiper, SwiperSlide } from 'swiper/react'
import 'swiper/css'
import headHunter from '../assets/HeadHunter.png'
import indev from '../assets/indev.jpg'
import kufar from '../assets/kufar.png'
import leverex from '../assets/leverex.png'
import linkedin from '../assets/linkedin.png'
import rabotaby from '../assets/rabota.by.png'
import rabota from '../assets/rabota.jpg'
import yandex from '../assets/yandex-work.png'

import type { FC } from 'react'

interface IPartner {
  id: string
  image: string
  link?: string
}

const DEFAULT_PARTNERS: IPartner[] = [
  { id: '1', image: headHunter, link: 'https://hh.ru' },
  { id: '2', image: indev, link: 'https://indev.by' },
  { id: '3', image: kufar, link: 'https://kufar.by' },
  { id: '4', image: leverex, link: 'https://leverex.com' },
  { id: '5', image: linkedin, link: 'https://linkedin.com' },
  { id: '6', image: rabotaby, link: 'https://rabota.by' },
  { id: '7', image: rabota, link: 'https://rabota.com' },
  { id: '8', image: yandex, link: 'https://yandex.ru/jobs' },
]

export const PartnersSlider: FC = () => {

  return (
        <section className='relative overflow-hidden py-20'>
           <div className="px-[100px] overflow-hidden">
          <Swiper
            modules={[Autoplay]}
            loop
            slidesPerView='auto'
            spaceBetween={40}
            speed={600}
            autoplay={{
              delay: 2000,
              disableOnInteraction: false,
              pauseOnMouseEnter: true,
            }}
            allowTouchMove
            grabCursor
            className='w-full'
          >
            {DEFAULT_PARTNERS.map((partner) => {
              const Element = partner.link ? 'a' : 'div'

              return (
                <SwiperSlide
                  key={partner.id}
                  className='flex !w-auto items-center'
                >
                  <Element
                    href={partner.link ?? '/'}
                    target='_blank'
                    rel='noreferrer'
                    className='flex md:p-2'
                  >
                  <img
                    src={partner.image}
                    alt="partner"
                    className="h-20 w-auto object-contain md:h-26"
                />
                  </Element>
                </SwiperSlide>
              )
            })}
          </Swiper>
          </div>
          <div className="pointer-events-none absolute inset-y-0 left-0 z-20 w-[200px] bg-gradient-to-r from-gray-50 via-gray-50/80 to-gray-50/0 to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-20 w-[200px] bg-gradient-to-l from-gray-50 via-gray-50/80 to-gray-50/0 to-transparent" />
        </section>
  )
}