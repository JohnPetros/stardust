import dynamic from 'next/dynamic'
import type { LottieRef } from 'lottie-react'

const Lottie = dynamic(() => import('lottie-react'), {
  ssr: false,
})

type Props = {
  lottieRef: LottieRef
  lottieData: unknown | null
  size: number | 'full' | 'fill'
  windowWidth: number
  autoplay: boolean
  loop: boolean
  onDOMLoaded?: () => void
}

export const LottieAnimationView = ({
  lottieRef,
  lottieData,
  size,
  windowWidth,
  autoplay,
  loop,
  onDOMLoaded,
}: Props) => {
  if (size === 'full' && !lottieData) return null

  if (size === 'full')
    return (
      <Lottie
        lottieRef={lottieRef}
        animationData={lottieData}
        style={{
          width: windowWidth,
          top: 0,
          right: 0,
          left: 0,
          bottom: 0,
        }}
        autoplay={autoplay}
        loop={loop}
        onDOMLoaded={onDOMLoaded}
      />
    )

  if (size === 'fill')
    return (
      <div style={{ width: '100%', height: '100%' }}>
        {lottieData ? (
          <Lottie
            lottieRef={lottieRef}
            animationData={lottieData}
            style={{ width: '100%', height: '100%' }}
            autoplay={autoplay}
            loop={loop}
            onDOMLoaded={onDOMLoaded}
          />
        ) : null}
      </div>
    )

  const boxSize = `min(${size}px, 100vw, 100vh)`

  return (
    <div
      style={{ width: boxSize, height: boxSize, maxWidth: '100vw', maxHeight: '100vh' }}
    >
      {lottieData ? (
        <Lottie
          lottieRef={lottieRef}
          animationData={lottieData}
          style={{
            width: boxSize,
            height: boxSize,
            maxWidth: '100vw',
            maxHeight: '100vh',
          }}
          autoplay={autoplay}
          loop={loop}
          onDOMLoaded={onDOMLoaded}
        />
      ) : null}
    </div>
  )
}
