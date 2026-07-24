import React, { useState } from 'react'
import { api } from '../lib/api'

export default function Login({ onLogin }) {
  const [email, setEmail] = useState('test@example.com')
  const [password, setPassword] = useState('password123')
  const [error, setError] = useState('')

  async function submit(e) {
    e.preventDefault()
    setError('')
    try {
      const { token } = await api('/api/auth/login', { method:'POST', body:{ email, password } })
      onLogin(token)
    } catch (e) {
      setError(e.message)
    }
  }

  return (
    <form className="form" onSubmit={submit}>
      <h3>Login</h3>
      {error && <p className="error">{error}</p>}
      <input value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email" />
      <input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Password" />
      <button type="submit">Login</button>
    </form>
  )
}
