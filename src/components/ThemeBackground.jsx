import { useMemo } from 'react'

// Different animated background "fx" per theme
export default function ThemeBackground({ theme }) {
  const items = useMemo(() => buildItems(theme), [theme])
  return (
    <div className="theme-fx" aria-hidden="true">
      {items}
    </div>
  )
}

function rand(min, max) { return Math.random() * (max - min) + min }

function buildItems(theme) {
  switch (theme) {
    case 'space':
    case 'midnight': {
      const stars = Array.from({ length: 80 }, (_, i) => (
        <span key={'st' + i} className="star" style={{
          top: rand(0, 100) + 'vh',
          left: rand(0, 100) + 'vw',
          animationDelay: rand(0, 3) + 's',
          opacity: rand(0.3, 0.9),
        }} />
      ))
      const planet = (
        <span key="p" className="planet" style={{
          width: theme === 'space' ? 220 : 160,
          height: theme === 'space' ? 220 : 160,
          right: '-60px',
          bottom: '-40px',
        }} />
      )
      return [planet, ...stars]
    }
    case 'cherry': {
      return Array.from({ length: 28 }, (_, i) => (
        <span key={i} className="petal" style={{
          top: '-20px',
          left: rand(0, 100) + 'vw',
          animationDuration: rand(8, 16) + 's',
          animationDelay: rand(0, 8) + 's',
        }} />
      ))
    }
    case 'autumn':
    case 'forest': {
      return Array.from({ length: 22 }, (_, i) => (
        <span key={i} className="leaf" style={{
          top: '-20px',
          left: rand(0, 100) + 'vw',
          animationDuration: rand(8, 16) + 's',
          animationDelay: rand(0, 8) + 's',
          transform: `rotate(${rand(0, 360)}deg)`,
        }} />
      ))
    }
    case 'mars':
    case 'jupiter':
    case 'sunset':
    case 'amber': {
      return [
        <span key="r" className="ribbon" />,
        ...Array.from({ length: 24 }, (_, i) => (
          <span key={i} className="ember" style={{
            left: rand(0, 100) + 'vw',
            animationDuration: rand(6, 14) + 's',
            animationDelay: rand(0, 6) + 's',
          }} />
        )),
      ]
    }
    case 'mono':
    case 'neon':
    default: {
      return [
        <span key="g" className="grid" />,
        <span key="r" className="ribbon" />,
      ]
    }
  }
}
