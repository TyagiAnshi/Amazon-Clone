// Generated sample reviews, deterministic per product. Not real customer feedback.
const names = ['Aarav Mehta', 'Priya Nair', 'Karan Malhotra', 'Sneha Iyer', 'Vikram Singh', 'Ananya Das', 'Rahul Verma', 'Meera Kapoor', 'Arjun Reddy', 'Divya Joshi']

// [headline, body]; {p} is replaced by the product title
const templates = {
  5: [
    ['Absolutely love it', 'The {p} is exactly what I was looking for. Build quality is excellent and it arrived well packed. Totally worth the price.'],
    ['Excellent purchase', 'Been using the {p} for a few weeks now and it works flawlessly. Highly recommended at this price.'],
    ['Five stars', 'Great product and fast delivery. The {p} looks even better in person than in the photos.'],
  ],
  4: [
    ['Good value for money', 'The {p} does the job well. The packaging could be better, but I am happy with it overall.'],
    ['Pretty good', 'Solid {p}. Works as described and delivery was quick. One star off for the confusing instructions.'],
    ['Happy with the purchase', 'Nice quality for the price. The {p} met most of my expectations.'],
  ],
  3: [
    ['It’s okay', 'The {p} is decent but nothing special. Does what it says, though I expected a slightly better finish.'],
    ['Average', 'Works fine for now. Let’s see how the {p} holds up after a few months of use.'],
    ['Decent, not great', 'Good for the price, but there is room for improvement.'],
  ],
  2: [
    ['Not as expected', 'The {p} looks a bit different from the pictures and the quality feels average.'],
    ['Disappointed', 'Had a few small issues with the {p} in the first week. Customer support was helpful though.'],
  ],
  1: [
    ['Not worth it', 'Unfortunately the {p} did not work well for me. Would not buy again.'],
    ['Poor quality', 'Stopped working properly after a few days. Returning the {p}.'],
  ],
}

export const ratingCount = (id) => 40 + ((id * 397) % 860)

// Percentage of 5, 4, 3, 2, 1 star ratings for a given average (sums to 100)
export function ratingBreakdown(avg) {
  const weights = [5, 4, 3, 2, 1].map((s) => Math.exp(-Math.abs(s - avg) * 1.2))
  const total = weights.reduce((a, b) => a + b, 0)
  const pct = weights.map((w) => Math.round((w / total) * 100))
  pct[pct.indexOf(Math.max(...pct))] += 100 - pct.reduce((a, b) => a + b, 0)
  return pct
}

export function getReviews({ id, title, rating }) {
  const base = Math.round(rating)
  return [0, 1, -1, 0].map((delta, j) => {
    const stars = Math.max(1, Math.min(5, base + delta))
    const pool = templates[stars]
    const [headline, body] = pool[(id + j) % pool.length]
    const date = new Date()
    date.setDate(date.getDate() - (j + 1) * 9 - id)
    return {
      key: j,
      name: names[(id * 3 + j * 7) % names.length],
      stars,
      headline,
      body: body.replaceAll('{p}', () => title),
      date: date.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }),
    }
  })
}
