declare module 'swiper/css'
declare module 'swiper/css/*'

declare module '*.svg?react' {
  import * as React from 'react'
  const component: React.FC<React.SVGProps<SVGSVGElement>>
  export default component
}

declare module '*.png' {
  const value: string
  export default value
}

declare module '*.jpg' {
  const value: string
  export default value
}

declare module '*.jpeg' {
  const value: string
  export default value
}