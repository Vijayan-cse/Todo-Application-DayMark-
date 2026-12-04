import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlarmClock, Bell, CalendarDays, Check, CheckCircle2, Circle, ClipboardList,
  Clock3, Download, ListTodo, Plus, Repeat, Search, Sparkles, Trash2, Pencil,
  X, AlertTriangle, Star, ArrowUpDown, Palette
} from 'lucide-react'
import { taskApi } from './api'

const IST_TIME_ZONE = 'Asia/Kolkata'

const emptyForm = {
  title: '',
  description: '',
  dueDate: '',
  dueTime: '19:00',
  repeatRule: 'none',
  reminderEnabled: false,
  reminderDate: '',
  reminderTime: '19:00',
  isInMyDay: false
}

const REPEAT_OPTIONS = [
  { value: 'none', label: 'Does not repeat' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekdays', label: 'Weekdays (Mon–Fri)' },
  { value: 'weekly', label: 'Weekend' }
]

const LEAD_TIME_PRESETS = [
  { id: 'at-due', label: 'At due time' },
  { id: '10m', label: '10 mins before' },
  { id: '1h', label: '1 hour before' },
  { id: 'morning-9', label: 'Morning of (9:00 AM)' }
]

const THEMES = [
  { id: 'indigo', label: 'Daylight Indigo' },
  { id: 'dark', label: 'Midnight Dark' },
  { id: 'paper', label: 'Warm Paper' },
  { id: 'sage', label: 'Sage Mint' }
]

function getTodayIst() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: IST_TIME_ZONE }).format(new Date())
}

function getIstDateTimeInput(value) {
  if (!value) return ''
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: IST_TIME_ZONE,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).formatToParts(new Date(value))
  const part = type => parts.find(item => item.type === type)?.value || ''
  return `${part('year')}-${part('month')}-${part('day')}T${part('hour')}:${part('minute')}`
}

function splitIstInput(dateTimeLocal) {
  if (!dateTimeLocal || !dateTimeLocal.includes('T')) return { date: '', time: '19:00' }
  const [date, timeFull] = dateTimeLocal.split('T')
  return { date, time: (timeFull || '19:00').slice(0, 5) }
}

function formatDue(value) {
  if (!value) return 'No due date'
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: IST_TIME_ZONE,
    day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true
  }).format(new Date(value))
}

function getStatus(task) {
  if (task.isCompleted) return 'completed'
  if (!task.dueDate) return 'pending'
  return new Date(task.dueDate) < new Date() ? 'overdue' : 'pending'
}

function getNextOccurrenceIso(isoString, repeatRule) {
  const baseDate = isoString ? new Date(isoString) : new Date()
  const next = new Date(baseDate.getTime())

  if (repeatRule === 'daily') {
    next.setDate(next.getDate() + 1)
  } else if (repeatRule === 'weekly') {
    next.setDate(next.getDate() + 7)
  } else if (repeatRule === 'weekdays') {
    do {
      next.setDate(next.getDate() + 1)
    } while (next.getDay() === 0 || next.getDay() === 6)
  }

  return next.toISOString()
}

function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

function escapeCsv(val) {
  const str = String(val ?? '')
  return `"${str.replace(/"/g, '""')}"`
}

export default function App() {
  const [tasks, setTasks] = useState([]) //first renders
  const [repeatMap, setRepeatMap] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('daymark-repeat-rules') || '{}')
    } catch {
      return {}
    }
  })
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState('my-order')
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    typeof Notification !== 'undefined' && Notification.permission === 'granted'
  )

  const [theme, setTheme] = useState(() => localStorage.getItem('daymark-theme') || 'indigo')
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('daymark-theme', theme)
  }, [theme]) //This runs automatically every time theme changes

  useEffect(() => {
    localStorage.setItem('daymark-repeat-rules', JSON.stringify(repeatMap))
  }, [repeatMap])

  //Initial render
  const loadTasks = useCallback(async () => {
    try {
      setError('')
      setTasks(await taskApi.getAll(sortBy)) //fetches tasks from db via api call
    } catch {
      setError('Could not connect to the API. Check that the .NET backend is running and the database connection is correct.')
    } finally {
      setLoading(false)
    }
  }, [




  ]) //[] - executes one time

  useEffect(() => { loadTasks() }, [loadTasks])

  const todayIst = getTodayIst()

  const enrichedTasks = useMemo(
    () => tasks.map(t => ({ ...t, repeatRule: t.repeatRule || repeatMap[t.id] || 'none' })),
    [tasks, repeatMap]
  )

  const myDayCount = enrichedTasks.filter(
    task => task.isInMyDay && String(task.myDayDate || '').slice(0, 10) === todayIst
  ).length
  const pending = enrichedTasks.filter(t => !t.isCompleted).length
  const completed = enrichedTasks.filter(t => t.isCompleted).length
  const overdue = enrichedTasks.filter(t => getStatus(t) === 'overdue')

  const todayGoalTasks = useMemo(() => {
    return enrichedTasks.filter(t => {
      const dueDay = t.dueDate ? getIstDateTimeInput(t.dueDate).slice(0, 10) : ''
      const myDay = t.isInMyDay && String(t.myDayDate || '').slice(0, 10) === todayIst
      return dueDay === todayIst || myDay
    })
  }, [enrichedTasks, todayIst])

  const goalTotal = todayGoalTasks.length
  const goalDone = todayGoalTasks.filter(t => t.isCompleted).length
  const goalPercent = goalTotal > 0 ? Math.round((goalDone / goalTotal) * 100) : 0

  const visibleTasks = useMemo(() => enrichedTasks.filter(task => {
    const matchesSearch = `${task.title} ${task.description || ''} ${task.repeatRule || ''}`
      .toLowerCase()
      .includes(search.toLowerCase())
    const myDayDate = task.myDayDate ? String(task.myDayDate).slice(0, 10) : ''
    const matchesFilter =
      filter === 'all' ||
      (filter === 'pending' && !task.isCompleted) ||
      (filter === 'completed' && task.isCompleted) ||
      (filter === 'starred' && task.isStarred) ||
      (filter === 'overdue' && getStatus(task) === 'overdue') ||
      (filter === 'myday' && task.isInMyDay && myDayDate === todayIst)
    return matchesSearch && matchesFilter
  }), [enrichedTasks, search, filter, todayIst])

  useEffect(() => {
    if (!notificationsEnabled || !('Notification' in window)) return
    const sendReminders = () => {
      const now = Date.now()
      enrichedTasks.forEach(task => {
        if (task.isCompleted || !task.reminderAt) return
        const reminderTime = new Date(task.reminderAt).getTime()
        const key = `daymark-reminded-${task.id}-${task.reminderAt}`
        if (reminderTime <= now && !localStorage.getItem(key)) {
          new Notification('Daymark reminder', { body: task.title })
          localStorage.setItem(key, 'yes')
        }
      })
    }
    sendReminders()
    const timer = setInterval(sendReminders, 30_000)
    return () => clearInterval(timer)
  }, [enrichedTasks, notificationsEnabled])

  async function enableNotifications() {
    if (!('Notification' in window)) {
      setNotice('This browser does not support notifications.')
      return
    }
    const permission = await Notification.requestPermission()
    setNotificationsEnabled(permission === 'granted')
    setNotice(permission === 'granted' ? 'Browser alerts enabled.' : 'Notification permission was not granted.')
  }

  function applyLeadTimePreset(presetId) {
    const baseDueDate = form.dueDate || todayIst
    const baseDueTime = form.dueTime || '19:00'
    const referenceIso = new Date(`${baseDueDate}T${baseDueTime}:00+05:30`).toISOString()

    const refDate = new Date(referenceIso)
    let targetDate = new Date(refDate.getTime())

    if (presetId === '10m') {
      targetDate = new Date(refDate.getTime() - 10 * 60 * 1000)
    } else if (presetId === '1h') {
      targetDate = new Date(refDate.getTime() - 60 * 60 * 1000)
    } else if (presetId === 'morning-9') {
      const { date } = splitIstInput(getIstDateTimeInput(refDate.toISOString()))
      const morningIso = new Date(`${date || todayIst}T09:00:00+05:30`).toISOString()
      targetDate = new Date(morningIso)
    }

    const { date, time } = splitIstInput(getIstDateTimeInput(targetDate.toISOString()))
    setForm(prev => ({
      ...prev,
      reminderEnabled: true,
      reminderDate: date || todayIst,
      reminderTime: time || '09:00'
    }))
  }

  function openCreate() {
    setEditingId(null)
    setForm(emptyForm)
    setShowForm(true)
  }

  function openEdit(task) {
    setEditingId(task.id)
    const dueParts = splitIstInput(getIstDateTimeInput(task.dueDate))
    setForm({
      title: task.title,
      description: task.description || '',
      dueDate: dueParts.date,
      dueTime: task.dueDate ? dueParts.time : '19:00',
      repeatRule: task.repeatRule || repeatMap[task.id] || 'none',
      reminderEnabled: Boolean(task.reminderAt),
      reminderDate: task.reminderAt ? getIstDateTimeInput(task.reminderAt).slice(0, 10) : '',
      reminderTime: task.reminderAt ? getIstDateTimeInput(task.reminderAt).slice(11, 16) : '19:00',
      isInMyDay: Boolean(task.isInMyDay)
    })
    setShowForm(true)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!form.title.trim()) return

    const dueIso = form.dueDate
      ? new Date(`${form.dueDate}T${form.dueTime || '19:00'}:00+05:30`).toISOString()
      : null

    const payload = {
      title: form.title.trim(),
      description: form.description.trim() || null,
      dueDate: dueIso,
      repeatRule: form.repeatRule,
      reminderAt: form.reminderEnabled && form.reminderDate
        ? new Date(`${form.reminderDate}T${form.reminderTime}:00+05:30`).toISOString()
        : null,
      isInMyDay: form.isInMyDay
    }
    try {
      if (editingId) {
        await taskApi.update(editingId, payload)
        setRepeatMap(prev => ({ ...prev, [editingId]: form.repeatRule }))
      } else {
        const created = await taskApi.create(payload)
        if (created?.id) {
          setRepeatMap(prev => ({ ...prev, [created.id]: form.repeatRule }))
        }
      }
      setShowForm(false)
      setForm(emptyForm)
      setEditingId(null)
      await loadTasks()
    } catch {
      setError('Could not save the task. Please check the API and try again.')
    }
  }

  async function toggleTask(id) {
    const target = enrichedTasks.find(t => t.id === id)
    const willComplete = target ? !target.isCompleted : false

    try {
      await taskApi.toggle(id)
      if (willComplete && target?.repeatRule && target.repeatRule !== 'none') {
        const nextDue = target.dueDate ? getNextOccurrenceIso(target.dueDate, target.repeatRule) : null
        const nextReminder = target.reminderAt ? getNextOccurrenceIso(target.reminderAt, target.repeatRule) : null
        const createdNext = await taskApi.create({
          title: target.title,
          description: target.description || null,
          dueDate: nextDue,
          repeatRule: target.repeatRule,
          reminderAt: nextReminder,
          isInMyDay: Boolean(target.isInMyDay)
        })
        if (createdNext?.id) {
          setRepeatMap(prev => ({ ...prev, [createdNext.id]: target.repeatRule }))
        }
        setNotice(`Scheduled next ${target.repeatRule} occurrence for "${target.title}".`)
      }
      await loadTasks()
    } catch {
      setError('Could not update the task.')
    }
  }

  async function toggleStar(id) {
    try { await taskApi.toggleStar(id); await loadTasks() }
    catch { setError('Could not update the star status.') }
  }

  async function toggleMyDay(id) {
    try { await taskApi.toggleMyDay(id); await loadTasks() }
    catch { setError('Could not update My Day.') }
  }

  async function deleteTask(id) {
    if (!window.confirm('Delete this task?')) return
    try {
      await taskApi.remove(id)
      setRepeatMap(prev => {
        const next = { ...prev }
        delete next[id]
        return next
      })
      await loadTasks()
    } catch {
      setError('Could not delete the task.')
    }
  }

  // function handleExportJson() {
  //   const backup = {
  //     exportedAt: new Date().toISOString(),
  //     theme,
  //     repeatRules: repeatMap,
  //     tasks: enrichedTasks
  //   }
  //   downloadFile(
  //     `daymark-backup-${todayIst}.json`,
  //     JSON.stringify(backup, null, 2),
  //     'application/json'
  //   )
  //   setNotice('Exported tasks and preferences as JSON.')
  // }

  function handleExportCsv() {
    const headers = [
      'Id', 'Title', 'Description', 'Status',
      'RepeatRule', 'DueDate', 'ReminderAt', 'IsInMyDay', 'IsStarred'
    ]
    const rows = enrichedTasks.map(t => [
      escapeCsv(t.id),
      escapeCsv(t.title),
      escapeCsv(t.description || ''),
      escapeCsv(getStatus(t)),
      escapeCsv(t.repeatRule || 'none'),
      escapeCsv(t.dueDate || ''),
      escapeCsv(t.reminderAt || ''),
      escapeCsv(Boolean(t.isInMyDay)),
      escapeCsv(Boolean(t.isStarred))
    ].join(','))
    const csv = [headers.map(escapeCsv).join(','), ...rows].join('\n')
    downloadFile(`daymark-tasks-${todayIst}.csv`, csv, 'text/csv;charset=utf-8;')
    setNotice('Exported tasks as CSV.')
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><Check size={20} strokeWidth={2.6} /></div>
          <span>daymark</span>
        </div>

        <div className="side-label">WORKSPACE</div>


        <button className={`nav-item nav-myday ${filter === 'myday' ? 'active' : ''}`} onClick={() => setFilter('myday')}>
          <Sparkles size={19} /> My Day <span className="nav-count">{myDayCount}</span>
        </button>
        <button className={`nav-item nav-all ${filter === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>
          <ListTodo size={19} /> All tasks <span className="nav-count">{enrichedTasks.length}</span>
        </button>
        <button className={`nav-item nav-pending ${filter === 'pending' ? 'active' : ''}`} onClick={() => setFilter('pending')}>
          <Circle size={19} /> Pending
        </button>
        <button className={`nav-item nav-completed ${filter === 'completed' ? 'active' : ''}`} onClick={() => setFilter('completed')}>
          <CheckCircle2 size={19} /> Completed
        </button>
        <button className={`nav-item nav-starred ${filter === 'starred' ? 'active' : ''}`} onClick={() => setFilter('starred')}>
          <Star size={19} /> Starred <span className="nav-count">{enrichedTasks.filter(task => task.isStarred).length}</span>
        </button>
        <button className={`nav-item nav-overdue ${filter === 'overdue' ? 'active' : ''}`} onClick={() => setFilter('overdue')}>
          <AlarmClock size={19} /> Overdue <span className="nav-count">{overdue.length}</span>
        </button>
        <div className="sidebar-bottom">
          <div className="mini-card">
            <div className="mini-icon"><Sparkles size={18} /></div>
            <strong>Small steps add up.</strong>
            <p>Keep your focus on what matters today.</p>
          </div>
          <div className="profile"><div className="avatar">V</div><div><strong>My workspace</strong><small>Personal planner</small></div></div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="top-search">
            <Search size={18} strokeWidth={2.3} />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search tasks, descriptions..."
              aria-label="Search tasks"
            />
          </div>
          <div className="topbar-actions">
            <label className="theme-control" title="Change theme">
              <Palette size={16} />
              <select value={theme} onChange={e => setTheme(e.target.value)} aria-label="Select theme">
                {THEMES.map(t => (
                  <option key={t.id} value={t.id}>{t.label}</option>
                ))}
              </select>

            </label>
            <button className={`notification-button ${notificationsEnabled ? 'enabled' : ''}`} onClick={enableNotifications}>
              <Bell size={17} /> {notificationsEnabled ? 'Alerts enabled' : 'Enable browser alerts'}
            </button>
          </div>
        </header>

        <section className="welcome">
          <div>
            <div className="eyebrow"><span className="eyebrow-dot" /> YOUR PERSONAL SPACE</div>
            <h1>Make today <em>count.</em></h1>
            <p>A clear mind starts with a clear plan. What will you get done?</p>
          </div>

          <div className="welcome-right">
            <div className="goal-widget" aria-label="Daily goal progress">
              <div className="goal-ring" style={{ '--progress': `${goalPercent}%` }}>
                <span>{goalPercent}%</span>
              </div>
              <div className="goal-details">
                <strong>{goalDone} of {goalTotal} tasks done today</strong>
                <div className="goal-track">
                  <div className="goal-fill" style={{ width: `${goalPercent}%` }} />
                </div>
              </div>
            </div>

            <button className="primary-button" onClick={openCreate}><Plus size={19} strokeWidth={2.5} /> Add a task</button>
          </div>
        </section>

        {error && <div className="error-banner"><AlertTriangle size={18} />{error}<button onClick={loadTasks}>Retry</button></div>}
        {notice && <div className="notice-banner">{notice}<button onClick={() => setNotice('')}><X size={16} /></button></div>}

        <section className="stats">
          <div className="stat-card"><div className="stat-top"><span>Total tasks</span><div className="stat-icon purple"><ClipboardList size={19} /></div></div><strong>{enrichedTasks.length}</strong><small>Across your workspace</small></div>
          <div className="stat-card"><div className="stat-top"><span>To do</span><div className="stat-icon blue"><Clock3 size={19} /></div></div><strong>{pending}</strong><small>Still on your list</small></div>
          <div className="stat-card"><div className="stat-top"><span>Completed</span><div className="stat-icon green"><CheckCircle2 size={19} /></div></div><strong>{completed}</strong><small>Nice work, keep going</small></div>
          <div className="stat-card"><div className="stat-top"><span>Overdue</span><div className="stat-icon orange"><AlarmClock size={19} /></div></div><strong>{overdue.length}</strong><small>Need your attention</small></div>
        </section>

        <section className="task-section">
          <div className="task-header-bar">
            <h2>Your tasks</h2>
            <div className="toolbar-right">
              {/* <button type="button" className="export-button" onClick={handleExportJson} title="Download JSON backup">
                <Download size={15} /> JSON
              </button> */}
              <button type="button" cla
              
              ssName="export-button" onClick={handleExportCsv} title="Download CSV export">
                <Download size={15} /> CSV
              </button>
              <label className="sort-control"><ArrowUpDown size={16} /><span>Sort</span>
                <select value={sortBy} onChange={e => setSortBy(e.target.value)} aria-label="Sort tasks">
                  <option value="my-order">My order</option>
                  <option value="date">Creation Date</option>
                  <option value="dueDate">Due date</option>
                  <option value="starredRecently">Starred recently</option>
                  <option value="title">Alphabetically</option>
                </select>
              </label>
            </div>
          </div>

          {loading ? (
            <div className="empty-state"><div className="empty-icon"><ClipboardList size={26} /></div><strong>Loading your tasks...</strong></div>
          ) : visibleTasks.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon"><ClipboardList size={26} /></div>
              <strong>{search ? 'No matching tasks' : 'Nothing on your list yet'}</strong>
              <p>{search ? 'Try another search term.' : 'Add your first task and make a little progress today.'}</p>
              {!search && <button className="primary-button small" onClick={openCreate}><Plus size={17} /> Create a task</button>}
            </div>
          ) : (
            <div className="task-cards">
              {visibleTasks.map(task => {
                const status = getStatus(task)
                return (
                  <article className={`task-card ${task.isCompleted ? 'is-completed' : ''}`} key={task.id}>
                    <button className={`check-button ${task.isCompleted ? 'checked' : ''}`} onClick={() => toggleTask(task.id)} aria-label="Toggle task">
                      {task.isCompleted && <Check size={16} strokeWidth={2.7} />}
                    </button>
                    <div className="task-content">
                      <div className="task-title-line">
                        <h3>{task.title}</h3>
                        {task.isStarred && <span className="starred-label"><Star size={13} fill="currentColor" /> Important</span>}
                        {status === 'overdue' && <span className="status-pill late">Overdue</span>}
                      </div>
                      {task.description && <p>{task.description}</p>}
                      <div className="task-meta">
                        <CalendarDays size={15} />
                        <span className={status === 'overdue' ? 'late-text' : ''}>{formatDue(task.dueDate)}</span>
                        {task.repeatRule && task.repeatRule !== 'none' && (
                          <span className="repeat-tag"><Repeat size={12} /> {task.repeatRule}</span>
                        )}
                        {task.reminderAt && <span className="reminder-meta"><Bell size={13} /> {formatDue(task.reminderAt)}</span>}
                        {task.isInMyDay && <span className="myday-tag">My Day</span>}
                        {task.isCompleted && <span className="status-pill done">Completed</span>}
                      </div>
                    </div>
                    <div className="task-actions">
                      <button className={`myday-action ${task.isInMyDay ? 'is-added' : ''}`} onClick={() => toggleMyDay(task.id)} title={task.isInMyDay ? 'Remove from My Day' : 'Add to My Day'}><Sparkles size={17} /></button>
                      <button className={`star-action ${task.isStarred ? 'is-starred' : ''}`} onClick={() => toggleStar(task.id)} aria-label={task.isStarred ? 'Remove star' : 'Star task'} title={task.isStarred ? 'Remove star' : 'Mark important'}><Star size={18} fill={task.isStarred ? 'currentColor' : 'none'} /></button>
                      <button onClick={() => openEdit(task)} aria-label="Edit task" title="Edit task"><Pencil size={17} /></button>
                      <button onClick={() => deleteTask(task.id)} aria-label="Delete task" title="Delete task"><Trash2 size={17} /></button>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </section>

        <footer>Made for a more focused day <span>✳</span></footer>
      </main>

      {showForm && (
        <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && setShowForm(false)}>
          <form className="task-modal" onSubmit={handleSubmit}>
            <div className="modal-heading">
              <div><h2>{editingId ? 'Edit task' : 'Create a task'}</h2></div>
              <button type="button" className="close-button" onClick={() => setShowForm(false)}><X size={20} /></button>
            </div>
            <label>Task name <span>*</span>
              <input autoFocus maxLength="100" required placeholder="e.g. Finish project documentation" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
            </label>
            <label>Description <small>Optional</small>
              <textarea rows="3" maxLength="500" placeholder="Add a few details..." value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
            </label>

            <div className="due-picker-box">
              <div className="due-picker-header">
                <label>Due date & time <small>Optional</small></label>
              
                {/* {form.dueDate && (
                  <button
                    type="button"
                    className="clear-link"
                    onClick={() => setForm({ ...form, dueDate: '' })}
                  >
                    Clear
                  </button>
                )} */}
              </div>
              <div className="form-row-2 compact-row">
                <label>Date
                  <input
                    type="date"
                    value={form.dueDate}
                    onChange={e => setForm({ ...form, dueDate: e.target.value })}
                  />
                </label>
                <label>Time
                  <input
                    type="time"
                    value={form.dueTime}
                    disabled={!form.dueDate}
                    onChange={e => setForm({ ...form, dueTime: e.target.value })}
                  />
                </label>
              </div>
            </div>

            <label>Repeat
              <select value={form.repeatRule} onChange={e => setForm({ ...form, repeatRule: e.target.value })}>
                {REPEAT_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </label>
            <label className="check-field">
              <input type="checkbox" checked={form.isInMyDay} onChange={e => setForm({ ...form, isInMyDay: e.target.checked })} /> Add to My Day
            </label>
            <div className="reminder-editor">
              <label className="check-field">
                <input
                  type="checkbox"
                  checked={form.reminderEnabled}
                  onChange={e => setForm({
                    ...form,
                    reminderEnabled: e.target.checked,
                    reminderDate: e.target.checked ? (form.reminderDate || form.dueDate || todayIst) : ''
                  })}
                /> Set a reminder
              </label>
              <div className="preset-pills" role="group" aria-label="Quick reminder presets">
                {LEAD_TIME_PRESETS.map(preset => (
                  <button
                    type="button"
                    key={preset.id}
                    className="preset-pill"
                    onClick={() => applyLeadTimePreset(preset.id)}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              {form.reminderEnabled && (
                <div className="reminder-fields">
                  <label>Reminder date<input type="date" value={form.reminderDate} onChange={e => setForm({ ...form, reminderDate: e.target.value })} /></label>
                  <label>Reminder time
                    <input type="time" step="1800" value={form.reminderTime} onChange={e => setForm({ ...form, reminderTime: e.target.value })} />
                    <small>Choose any time; 30-minute intervals supported.</small>
                  </label>
                </div>
              )}
            </div>
            <div className="modal-note"><Bell size={16} /> Notifications are sent only when you enable browser alerts and the app is running.</div>
            <div className="modal-actions">
              <button type="button" className="cancel-button" onClick={() => setShowForm(false)}>Cancel</button>
              <button className="primary-button" type="submit">{editingId ? 'Save changes' : 'Create task'}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}