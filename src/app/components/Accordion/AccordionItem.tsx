import { useState } from "react";
import clsx from "clsx";
import Plus from '../assets/svg/plus.svg?react'

type Props = {
  title: string;
  content: string;
};

const AccordionItem = ({ title, content }: Props) => {
  const [active, setActive] = useState(false);

  return (
    <div
      className={clsx(
        "border rounded-2xl p-5 transition-all duration-300",
        "bg-white hover:shadow-md",
        active && "shadow-lg",
      )}
    >
      <button
        onClick={() => setActive(!active)}
        className="w-full flex items-center justify-between text-left cursor-pointer"
      >
        <span className="text-lg font-semibold">{title}</span>

        <div
          className={clsx(
            "w-6 h-6 flex items-center justify-center rounded-full transition-transform duration-300",
            active && "rotate-45",
          )}
        >
          <Plus style={{ pointerEvents: 'none' }} />
        </div>
      </button>

      <div
        className={clsx(
          "grid transition-all duration-300 ease-in-out",
          active
            ? "grid-rows-[1fr] opacity-100 mt-4"
            : "grid-rows-[0fr] opacity-0",
        )}
      >
        <div className="overflow-hidden">
          <p className="text-md text-gray-600 leading-relaxed">{content}</p>
        </div>
      </div>
    </div>
  );
};

export default AccordionItem;
