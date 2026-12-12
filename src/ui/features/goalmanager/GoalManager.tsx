import { faCalendarAlt } from '@fortawesome/free-regular-svg-icons'
import { faDollarSign, IconDefinition } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { MaterialUiPickersDate } from '@material-ui/pickers/typings/date'
import 'date-fns'
import React, { useEffect, useRef, useState } from 'react'
import styled from 'styled-components'
import { updateGoal as updateGoalApi } from '../../../api/lib'
import { Goal } from '../../../api/types'
import { selectGoalsMap, updateGoal as updateGoalRedux } from '../../../store/goalsSlice'
import { useAppDispatch, useAppSelector } from '../../../store/hooks'
import DatePicker from '../../components/DatePicker'
import { Theme } from '../../components/Theme'

import { BaseEmoji } from 'emoji-mart'
import EmojiPicker from '../../components/EmojiPicker'
import AddIconButton from './AddIconButton'
import GoalIcon from './GoalIcon'

type Props = { goal: Goal }

export function GoalManager(props: Props) {
  // Modal content is a snapshot. Read the latest edits from Redux.
  const goal = useAppSelector(selectGoalsMap)[props.goal.id] ?? props.goal
  return <GoalEditor key={goal.id} goal={goal} />
}

function GoalEditor({ goal }: Props) {
  const dispatch = useAppDispatch()
  const [open, setOpen] = useState(false)
  const [amount, setAmount] = useState(String(goal.targetAmount))
  const [failed, setFailed] = useState(false)
  const latest = useRef<Promise<boolean> | null>(null)
  const picker = useRef<HTMLDivElement>(null)

  useEffect(() => {
    return () => {
      latest.current = null
    }
  }, [])

  useEffect(() => {
    if (!open) return
    const dismiss = (event: MouseEvent) => {
      if (!picker.current?.contains(event.target as Node)) setOpen(false)
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('click', dismiss)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('click', dismiss)
      document.removeEventListener('keydown', escape)
    }
  }, [open])

  const save = async (change: Partial<Goal>) => {
    const updatedGoal: Goal = { ...goal, ...change }
    dispatch(updateGoalRedux(updatedGoal))
    setFailed(false)
    const request = updateGoalApi(goal.id, updatedGoal)
    latest.current = request
    const ok = await request
    if (latest.current === request) setFailed(!ok)
  }

  const togglePicker = (event: React.MouseEvent) => {
    event.stopPropagation()
    setOpen((value) => !value)
  }

  const pickEmojiOnClick = (emoji: BaseEmoji, event: React.MouseEvent) => {
    event.stopPropagation()
    setOpen(false)
    if (emoji.native && emoji.native !== goal.icon) void save({ icon: emoji.native })
  }

  const updateTargetAmountOnChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value
    if (!/^\d*$/.test(value) || !Number.isSafeInteger(Number(value))) return
    setAmount(value)
    if (value !== '') void save({ targetAmount: Number(value) })
  }

  const pickDateOnChange = (date: MaterialUiPickersDate) => {
    if (date && !Number.isNaN(date.getTime())) void save({ targetDate: date })
  }

  return (
    <GoalManagerContainer>
      {goal.icon ? (
        <GoalIcon icon={goal.icon} onClick={togglePicker} />
      ) : (
        <AddIconButton hasIcon={false} onClick={togglePicker} />
      )}
      {open && (
        <PickerPanel ref={picker} onClick={(event) => event.stopPropagation()}>
          <EmojiPicker onClick={pickEmojiOnClick} />
        </PickerPanel>
      )}
      {failed && (
        <div role="alert">
          Changes not saved. <button onClick={() => void save({})}>Retry</button>
        </div>
      )}
      <NameInput
        value={goal.name ?? ''}
        onChange={(event) => void save({ name: event.target.value })}
      />

      <Group>
        <Field name="Target Date" icon={faCalendarAlt} />
        <Value>
          <DatePicker value={goal.targetDate} onChange={pickDateOnChange} />
        </Value>
      </Group>

      <Group>
        <Field name="Target Amount" icon={faDollarSign} />
        <Value>
          <StringInput
            value={amount}
            onBlur={() => setAmount(String(goal.targetAmount))}
            onChange={updateTargetAmountOnChange}
          />
        </Value>
      </Group>

      <Group>
        <Field name="Balance" icon={faDollarSign} />
        <Value>
          <StringValue>{goal.balance}</StringValue>
        </Value>
      </Group>

      <Group>
        <Field name="Date Created" icon={faCalendarAlt} />
        <Value>
          <StringValue>{new Date(goal.created).toLocaleDateString()}</StringValue>
        </Value>
      </Group>
    </GoalManagerContainer>
  )
}

type FieldProps = { name: string; icon: IconDefinition }

const Field = (props: FieldProps) => (
  <FieldContainer>
    <FontAwesomeIcon icon={props.icon} size="2x" />
    <FieldName>{props.name}</FieldName>
  </FieldContainer>
)

const GoalManagerContainer = styled.div`
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  align-items: flex-start;
  height: 100%;
  width: 100%;
  position: relative;
`

const Group = styled.div`
  display: flex;
  flex-direction: row;
  width: 100%;
  margin-top: 1.25rem;
  margin-bottom: 1.25rem;
`
const NameInput = styled.input`
  display: flex;
  background-color: transparent;
  outline: none;
  border: none;
  font-size: 4rem;
  font-weight: bold;
  color: ${({ theme }: { theme: Theme }) => theme.text};
`

const FieldName = styled.h1`
  font-size: 1.8rem;
  margin-left: 1rem;
  color: rgba(174, 174, 174, 1);
  font-weight: normal;
`
const FieldContainer = styled.div`
  display: flex;
  flex-direction: row;
  align-items: center;
  width: 20rem;

  svg {
    color: rgba(174, 174, 174, 1);
  }
`
const StringValue = styled.h1`
  font-size: 1.8rem;
  font-weight: bold;
`
const StringInput = styled.input`
  display: flex;
  background-color: transparent;
  outline: none;
  border: none;
  font-size: 1.8rem;
  font-weight: bold;
  color: ${({ theme }: { theme: Theme }) => theme.text};
`

const Value = styled.div`
  margin-left: 2rem;
`

const PickerPanel = styled.div`
  position: absolute;
  top: 6rem;
  left: 0;
  z-index: 2;
  max-height: 52vh;
  overflow: auto;
  max-width: 100%;
`
