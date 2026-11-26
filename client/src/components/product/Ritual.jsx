const steps = [
  { title: 'Cleanse with Soap', images: ['soap'],
    text: 'Start with our gentle soap to cleanse your skin and leave it fresh and ready for care.' },
  { title: 'Exfoliate with Turmeric or Charcoal Body Scrub', images: ['turmeric-scrub', 'charcoal-scrub'],
    text: 'Gently buff away dead skin cells to reveal smoother, brighter skin.' },
  { title: 'Nourish with Tissue Oil and Body Lotion', images: ['tissue-oil', 'body-lotion'],
    text: 'Apply tissue oil, then seal it in with body lotion for soft, smooth skin.' },
]

export default function Ritual() {
  return (
    <section className="container">
      <h2 className="ruled">Your ritual</h2>
      <p className="kicker">Three simple steps to radiant skin</p>
      <div className="ritual">
        {steps.map((s, i) => (
          <div className="panel" key={s.title}>
            <span className="num">0{i + 1}</span>
            <div className="ritual-images">
              {s.images.map((img) => <img key={img} src={`/images/${img}.jpg`} alt="" />)}
            </div>
            <h3>{s.title}</h3>
            <p>{s.text}</p>
          </div>
        ))}
      </div>
    </section>
  )
}
