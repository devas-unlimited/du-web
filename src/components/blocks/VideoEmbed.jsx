export default function VideoEmbed({ src, title = 'Video' }) {
  return (
    <div className="du-video">
      <iframe src={src} title={title} loading="lazy" allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowFullScreen />
    </div>
  )
}
