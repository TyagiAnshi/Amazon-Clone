import { useState } from 'react'
import Img from './Img'

export default function Gallery({ images, alt }) {
  const [active, setActive] = useState(0)
  return (
    <div className="gallery">
      <div className="thumb-col">
        {images.map((src, i) => (
          <button key={src} className={i === active ? 'on' : ''} aria-label={`Show image ${i + 1}`} onMouseEnter={() => setActive(i)} onClick={() => setActive(i)}>
            <Img src={src} />
          </button>
        ))}
      </div>
      <Img className="main-img" src={images[active]} alt={alt} loading="eager" />
    </div>
  )
}
