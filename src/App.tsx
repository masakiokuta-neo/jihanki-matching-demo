import { useEffect, useMemo, useState } from 'react'
import './App.css'

type Employee = {
  id: number
  name: string
  team: string
  weeklyTouches: number
  touchedToday: boolean
  waiting: boolean
  lastPartnerId?: number
}

type MatchResult = {
  left: Employee
  right: Employee
  matchedAt: string
}

const storageKey = 'jihanki-matching-state'

const initialEmployees: Employee[] = [
  { id: 1, name: '青木', team: '営業', weeklyTouches: 2, touchedToday: false, waiting: true },
  { id: 2, name: '伊藤', team: '開発', weeklyTouches: 1, touchedToday: false, waiting: false },
  { id: 3, name: '上田', team: '人事', weeklyTouches: 3, touchedToday: false, waiting: false },
  { id: 4, name: '大島', team: 'デザイン', weeklyTouches: 0, touchedToday: false, waiting: true },
  { id: 5, name: '加藤', team: '開発', weeklyTouches: 1, touchedToday: true, waiting: false, lastPartnerId: 8 },
  { id: 6, name: '木村', team: '経理', weeklyTouches: 2, touchedToday: false, waiting: false },
  { id: 7, name: '佐藤', team: '営業', weeklyTouches: 0, touchedToday: false, waiting: false },
  { id: 8, name: '高橋', team: '情シス', weeklyTouches: 1, touchedToday: true, waiting: false, lastPartnerId: 5 },
  { id: 9, name: '中村', team: '法務', weeklyTouches: 2, touchedToday: false, waiting: false },
  { id: 10, name: '山本', team: '開発', weeklyTouches: 0, touchedToday: false, waiting: false },
]

const formatTime = (value: Date) =>
  new Intl.DateTimeFormat('ja-JP', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(value)

const getEligibilityReason = (employee: Employee) => {
  if (employee.touchedToday) {
    return '本日はタッチ済み'
  }

  if (employee.weeklyTouches >= 3) {
    return '今週の上限に到達'
  }

  return '参加可能'
}

function App() {
  const [employees, setEmployees] = useState<Employee[]>(() => {
    const saved = window.localStorage.getItem(storageKey)

    if (!saved) {
      return initialEmployees
    }

    try {
      return JSON.parse(saved) as Employee[]
    } catch {
      return initialEmployees
    }
  })
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<number>(initialEmployees[1].id)
  const [lastMatch, setLastMatch] = useState<MatchResult | null>(null)

  useEffect(() => {
    window.localStorage.setItem(storageKey, JSON.stringify(employees))
  }, [employees])

  const selectedEmployee =
    employees.find((employee) => employee.id === selectedEmployeeId) ?? employees[0]

  const availableEmployees = useMemo(
    () => employees.filter((employee) => !employee.touchedToday && employee.weeklyTouches < 3),
    [employees],
  )

  const waitingEmployees = useMemo(
    () => availableEmployees.filter((employee) => employee.waiting),
    [availableEmployees],
  )

  const untouchedEmployees = useMemo(
    () => employees.filter((employee) => !employee.touchedToday),
    [employees],
  )

  const touchedEmployees = useMemo(
    () => employees.filter((employee) => employee.touchedToday),
    [employees],
  )

  const suggestedPartners = useMemo(
    () =>
      employees.filter((employee) => {
        if (employee.id === selectedEmployee?.id) {
          return false
        }

        return !employee.touchedToday && employee.weeklyTouches < 3
      }),
    [employees, selectedEmployee],
  )

  const queuePartner = waitingEmployees.find((employee) => employee.id !== selectedEmployee?.id)

  const updateEmployee = (employeeId: number, updater: (employee: Employee) => Employee) => {
    setEmployees((current) =>
      current.map((employee) => (employee.id === employeeId ? updater(employee) : employee)),
    )
  }

  const joinQueue = () => {
    if (!selectedEmployee) {
      return
    }

    if (selectedEmployee.touchedToday || selectedEmployee.weeklyTouches >= 3) {
      return
    }

    updateEmployee(selectedEmployee.id, (employee) => ({ ...employee, waiting: true }))
  }

  const leaveQueue = () => {
    if (!selectedEmployee) {
      return
    }

    updateEmployee(selectedEmployee.id, (employee) => ({ ...employee, waiting: false }))
  }

  const matchEmployees = (partnerId: number) => {
    if (!selectedEmployee) {
      return
    }

    const partner = employees.find((employee) => employee.id === partnerId)

    if (!partner || partner.touchedToday || partner.weeklyTouches >= 3) {
      return
    }

    const matchedAt = formatTime(new Date())

    setEmployees((current) =>
      current.map((employee) => {
        if (employee.id === selectedEmployee.id || employee.id === partner.id) {
          return {
            ...employee,
            touchedToday: true,
            waiting: false,
            weeklyTouches: Math.min(employee.weeklyTouches + 1, 3),
            lastPartnerId: employee.id === selectedEmployee.id ? partner.id : selectedEmployee.id,
          }
        }

        return employee
      }),
    )

    setLastMatch({
      left: selectedEmployee,
      right: partner,
      matchedAt,
    })
  }

  const resetDay = () => {
    setEmployees((current) =>
      current.map((employee) => ({ ...employee, touchedToday: false, waiting: false })),
    )
    setLastMatch(null)
  }

  const resetWeek = () => {
    setEmployees((current) =>
      current.map((employee) => ({
        ...employee,
        touchedToday: false,
        waiting: false,
        weeklyTouches: 0,
        lastPartnerId: undefined,
      })),
    )
    setLastMatch(null)
  }

  const restoreDemo = () => {
    setEmployees(initialEmployees)
    setSelectedEmployeeId(initialEmployees[1].id)
    setLastMatch(null)
  }

  const selectedEmployeeStatus = selectedEmployee ? getEligibilityReason(selectedEmployee) : ''

  return (
    <main className="app-shell">
      <section className="hero-panel">
        <div className="hero-copy">
          <span className="eyebrow">社内限定 / TypeScript demo</span>
          <h1>奢り自販機の相手を、会話なしで見つける</h1>
          <p>
            今日まだタッチしていない人、今週あと何回いけるか、誰が待機中かを 1 画面で共有します。
          </p>
        </div>

        <div className="hero-stats">
          <article>
            <strong>{untouchedEmployees.length}</strong>
            <span>今日まだ未タッチ</span>
          </article>
          <article>
            <strong>{waitingEmployees.length}</strong>
            <span>いま待機中</span>
          </article>
          <article>
            <strong>{touchedEmployees.length}</strong>
            <span>今日の完了者</span>
          </article>
        </div>
      </section>

      <section className="grid-layout">
        <section className="panel control-panel">
          <div className="panel-heading">
            <div>
              <span className="panel-kicker">あなたの状態</span>
              <h2>マッチングを開始</h2>
            </div>
            <span className="status-badge">{selectedEmployeeStatus}</span>
          </div>

          <label className="field-label" htmlFor="employee-select">
            社員を選択
          </label>
          <select
            id="employee-select"
            value={selectedEmployee?.id ?? ''}
            onChange={(event) => setSelectedEmployeeId(Number(event.target.value))}
          >
            {employees.map((employee) => (
              <option key={employee.id} value={employee.id}>
                {employee.name} / {employee.team}
              </option>
            ))}
          </select>

          {selectedEmployee ? (
            <div className="selected-card">
              <div>
                <h3>
                  {selectedEmployee.name}
                  <small>{selectedEmployee.team}</small>
                </h3>
                <p>今週 {selectedEmployee.weeklyTouches} / 3 回利用済み</p>
              </div>
              <div className="action-row">
                <button type="button" onClick={joinQueue} disabled={selectedEmployee.waiting || selectedEmployeeStatus !== '参加可能'}>
                  待機キューに入る
                </button>
                <button type="button" className="ghost" onClick={leaveQueue} disabled={!selectedEmployee.waiting}>
                  待機をやめる
                </button>
              </div>
            </div>
          ) : null}

          <div className="match-box">
            <div>
              <span className="panel-kicker">即時提案</span>
              <h3>いま組みやすい相手</h3>
            </div>
            {queuePartner ? (
              <div className="suggestion-card">
                <div>
                  <strong>{queuePartner.name}</strong>
                  <p>{queuePartner.team} / 待機中</p>
                </div>
                <button type="button" onClick={() => matchEmployees(queuePartner.id)} disabled={selectedEmployeeStatus !== '参加可能'}>
                  この人と成立
                </button>
              </div>
            ) : (
              <p className="muted">待機中の相手がいなければ、下の候補一覧から直接成立できます。</p>
            )}
          </div>

          {lastMatch ? (
            <aside className="match-result">
              <span className="panel-kicker">直近の成立</span>
              <strong>
                {lastMatch.left.name} × {lastMatch.right.name}
              </strong>
              <p>{lastMatch.matchedAt} に成立しました。両者とも本日のタッチ済みに更新済みです。</p>
            </aside>
          ) : null}
        </section>

        <section className="panel partner-panel">
          <div className="panel-heading">
            <div>
              <span className="panel-kicker">候補一覧</span>
              <h2>まだ組める人</h2>
            </div>
            <span className="status-badge alt">{suggestedPartners.length} 人</span>
          </div>
          <div className="employee-list">
            {suggestedPartners.map((employee) => (
              <article key={employee.id} className="employee-card">
                <div>
                  <h3>
                    {employee.name}
                    <small>{employee.team}</small>
                  </h3>
                  <p>今週 {employee.weeklyTouches} / 3 回</p>
                </div>
                <div className="employee-actions">
                  <span className={employee.waiting ? 'pill pill-live' : 'pill'}>
                    {employee.waiting ? '待機中' : '未待機'}
                  </span>
                  <button type="button" className="ghost" onClick={() => matchEmployees(employee.id)} disabled={selectedEmployeeStatus !== '参加可能'}>
                    この人と成立
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      </section>

      <section className="grid-layout lower-grid">
        <section className="panel status-panel">
          <div className="panel-heading">
            <div>
              <span className="panel-kicker">可視化</span>
              <h2>今日の状況</h2>
            </div>
          </div>
          <div className="status-columns">
            <div>
              <h3>まだやっていない人</h3>
              <ul>
                {untouchedEmployees.map((employee) => (
                  <li key={employee.id}>
                    <span>{employee.name}</span>
                    <small>
                      {employee.team} / 今週 {employee.weeklyTouches} 回
                    </small>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3>もう終わった人</h3>
              <ul>
                {touchedEmployees.map((employee) => (
                  <li key={employee.id}>
                    <span>{employee.name}</span>
                    <small>
                      {employee.team}
                      {employee.lastPartnerId
                        ? ` / 相手 ${employees.find((member) => member.id === employee.lastPartnerId)?.name ?? '-'}`
                        : ''}
                    </small>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="panel admin-panel">
          <div className="panel-heading">
            <div>
              <span className="panel-kicker">デモ操作</span>
              <h2>状態をリセット</h2>
            </div>
          </div>
          <div className="action-stack">
            <button type="button" onClick={resetDay}>
              今日のタッチ状態だけリセット
            </button>
            <button type="button" onClick={resetWeek}>
              週次回数も含めてリセット
            </button>
            <button type="button" className="ghost" onClick={restoreDemo}>
              初期データに戻す
            </button>
          </div>
        </section>
      </section>
    </main>
  )
}

export default App
