import { useState } from 'react'
import { actions } from '../store/reducer'
import { currentUser } from '../store/selectors'
import { useStore } from '../store/useStore'
import { formValues, validate, without } from '../utils/validate'
import Field from './Field'

const rules = {
  stars: [(v) => /^[1-5]$/.test(v), 'Choose a rating from 1 to 5.'],
  headline: [(v) => v.length >= 3, 'Add a headline (at least 3 characters).'],
  body: [(v) => v.length >= 10, 'Write at least 10 characters.'],
}

export default function ReviewForm({ productId, onDone }) {
  const { state, dispatch } = useStore()
  const [errors, setErrors] = useState({})
  const user = currentUser(state)

  const onSubmit = (e) => {
    e.preventDefault()
    const values = formValues(e.currentTarget)
    const found = validate(rules, values)
    setErrors(found)
    if (Object.keys(found).length) return
    dispatch(actions.saveReview({ productId, email: user.email, name: user.name, stars: Number(values.stars), headline: values.headline, body: values.body, date: new Date().toISOString() }))
    onDone()
  }

  return (
    <form className="form" noValidate onSubmit={onSubmit} onChange={(e) => setErrors((prev) => without(prev, e.target.name))}>
      <h3>Write a review</h3>
      <Field name="stars" label="Rating (1-5)" type="number" min="1" max="5" error={errors.stars} required />
      <Field name="headline" label="Headline" maxLength={80} error={errors.headline} required />
      <label>Your review
        <textarea name="body" rows="4" maxLength={1000} aria-invalid={Boolean(errors.body)} required />
      </label>
      {errors.body && <span className="error" role="alert">{errors.body}</span>}
      <button className="btn buy">Submit review</button>
      <button type="button" className="btn" onClick={onDone}>Cancel</button>
    </form>
  )
}
