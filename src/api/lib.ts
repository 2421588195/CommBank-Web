import axios from 'axios'
import { user } from '../data/user'
import { Goal, Transaction, User } from './types'

export const API_ROOT = process.env.REACT_APP_API_ROOT || 'http://127.0.0.1:5203'

export async function getUser(): Promise<User | null> {
  try {
    const response = await axios.get(`${API_ROOT}/api/User/${user.id}`)
    return response.data
  } catch (error: any) {
    return null
  }
}

export async function getTransactions(): Promise<Transaction[] | null> {
  try {
    const response = await axios.get(`${API_ROOT}/api/Transaction/User/${user.id}`)
    return response.data
  } catch (error: any) {
    return null
  }
}

export async function getGoals(): Promise<Goal[] | null> {
  try {
    const response = await axios.get(`${API_ROOT}/api/Goal/User/${user.id}`)
    return response.data
  } catch (error: any) {
    return null
  }
}

export async function createGoal(): Promise<Goal | null> {
  try {
    const response = await axios.post(`${API_ROOT}/api/Goal`, {
      userId: user.id,
      targetDate: new Date(),
    })
    return response.data
  } catch (error: any) {
    return null
  }
}

// PUT replaces the whole goal. Keep writes ordered even across modal reopens.
const pending = new Map<string, Promise<boolean>>()

export async function updateGoal(goalId: string, updatedGoal: Goal): Promise<boolean> {
  const previous = pending.get(goalId) ?? Promise.resolve(true)
  const save = previous.then(async () => {
    try {
      await axios.put(`${API_ROOT}/api/Goal/${encodeURIComponent(goalId)}`, updatedGoal, {
        timeout: 10000,
      })
      return true
    } catch {
      return false
    }
  })
  pending.set(goalId, save)
  const saved = await save
  if (pending.get(goalId) === save) pending.delete(goalId)
  return saved
}
