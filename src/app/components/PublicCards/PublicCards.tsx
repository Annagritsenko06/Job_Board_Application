"use client";

import { motion } from "framer-motion";
import { Fragment, useEffect, useState } from "react";

import AppleIcon from "../assets/svg/li_apple.svg?react";
import BookIcon from "../assets/svg/li_book.svg?react";
import LocationIcon from "../assets/svg/li_location.svg?react";
import PersonIcon from "../assets/svg/li_person.svg?react";

const cards = [
  {
    id: 1,
    icon: AppleIcon,
    title: "Для соискателей",
    list: [
      "Миллионы вакансий по всей Беларуси",
      "Быстрый отклик на резюме",
      "Бесплатный доступ ко всем функциям"
    ],
  },
  {
    id: 2,
    icon: BookIcon,
    title: "Для работодателей",
    list: [
      "Доступ к базе резюме",
      "Умный поиск кандидатов",
      "Автоматизация найма",
      "Аналитика рынка труда"
    ],
  },
  {
    id: 3,
    icon: LocationIcon,
    title: "По всей Беларуси",
    list: [
      "Минск и все областные центры",
      "Удаленная работа",
      "Вакансии в регионах",
      "Международные компании"
    ],
  },
  {
    id: 4,
    icon: PersonIcon,
    title: "Карьерный рост",
    list: [
      "Курсы и вебинары",
      "Помощь в составлении резюме",
      "Советы по собеседованию",
      "Зарплатные обзоры"
    ],
  },
];

export const PublicCards = () => {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 1440);
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return (
    <div id="how-it-works" className="w-full max-w-7xl mx-auto flex flex-col gap-6 px-8 py-20 lg:gap-10">
      <div className="flex flex-col gap-6 md:grid md:grid-cols-[1fr_1px_1fr] lg:grid-cols-4 lg:gap-10">
        {cards.map((card, index) => {
          const IconComponent = card.icon;
          return (
            <Fragment key={card.id}>
              <motion.div
                initial={{
                  opacity: 0,
                  x: isMobile ? 0 : -200 * (index + 1),
                  y: isMobile ? 180 : 0,
                }}
                whileInView={{
                  opacity: 1,
                  x: 0,
                  y: 0,
                  transition: {
                    duration: 0.6,
                    type: "spring",
                    stiffness: 160,
                    damping: 14,
                    delay: isMobile
                      ? index * 0.15
                      : (cards.length - index - 1) * 0.4,
                  },
                }}
                viewport={{ once: true, amount: 0.4 }}
                className={`flex flex-col gap-4 border-b border-gray-300 pb-6 md:min-h-[174px] md:gap-6 md:border-b-0 md:pb-0 ${
                  index !== cards.length - 1 ? "lg:border-r" : ""
                }`}
              >
                <IconComponent className="w-6 h-6 md:w-8 md:h-8 lg:w-10 lg:h-10" />

                <div className="flex flex-col gap-2 md:gap-4">
                  <p className="text-base md:text-lg font-extrabold">
                    {card.title}
                  </p>

                  {card.list?.length > 0 && (
                    <ul className="ml-4 list-disc flex flex-col gap-1 md:gap-2">
                      {card.list.map((text, i) => (
                        <li
                          key={i}
                          className="text-sm md:text-base text-gray-700"
                        >
                          {text}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </motion.div>

              {index % 2 === 0 && index !== cards.length - 1 && (
                <motion.div
                  initial={{
                    opacity: 0,
                    x: isMobile ? 0 : -200 * index,
                    y: isMobile ? 180 : 0,
                  }}
                  whileInView={{
                    opacity: 1,
                    x: 0,
                    y: 0,
                    transition: {
                      duration: 0.6,
                      type: "spring",
                      stiffness: 160,
                      damping: 14,
                      delay: isMobile
                        ? index * 0.15
                        : (cards.length - index - 1) * 0.4,
                    },
                  }}
                  viewport={{ once: true, amount: 0.4 }}
                  className="hidden h-full w-px bg-gray-300 md:block lg:hidden"
                />
              )}
            </Fragment>
          );
        })}
      </div>
    </div>
  );
};