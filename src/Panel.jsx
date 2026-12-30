import { useState } from 'react'
import { snapshots } from './snapshots'
import './panel.scss'

function ColorField({ store, field, value }) {
  const { key, label = key, alphaKey } = field
  const alpha = store(state => alphaKey ? state[alphaKey] : 1)
  const picker = (
    <input
      type='color' aria-label={label} title={label + ' · ' + value} value={value}
      onChange={e => store.setState({ [key]: e.target.value })}
    />
  )
  if (!alphaKey) return picker

  const percent = Math.round(alpha * 100) + '%'
  return (
    <div className='vela__field vela__rgba'>
      <div className='vela__swatch'>
        {picker}
        <span aria-hidden='true' style={{ opacity: 1 - alpha }} />
      </div>
      <input
        type='range' aria-label={label + ' alpha'} aria-valuetext={percent}
        min='0' max='1' step='.01' value={alpha}
        onChange={e => store.setState({ [alphaKey]: e.target.valueAsNumber })}
      />
      <output>{percent}</output>
    </div>
  )
}

function Field({ store, field }) {
  const { key, label = key, min = 0, max = 1, step = .01, type = 'range' } = field
  const value = store(state => state[key])
  if (type === 'color') return <ColorField store={store} field={field} value={value} />
  if (type === 'select') return (
    <label className='vela__field'>
      {label}
      <select aria-label={label} value={value} onChange={e => store.setState({ [key]: e.target.value })}>
        {Object.entries(field.options).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
      </select>
    </label>
  )
  return (
    <label className='vela__field'>
      {label}
      <input
        type='range' aria-label={label} min={min} max={max} step={step} value={value}
        onChange={e => store.setState({ [key]: e.target.valueAsNumber })}
      />
      <output>{value.toFixed(step < .01 ? 3 : 2)}</output>
    </label>
  )
}

function Palettes({ store, fields, palettes }) {
  const [custom, setCustom] = useState(null)
  const keys = fields.filter(field => field.type === 'color').map(field => field.key)
  const presets = Object.entries(palettes).filter(([, values]) => keys.every(key => values[key] != null))
  const active = store(state => presets.find(([, values]) => keys.every(key => values[key] === state[key]))?.[0])
  if (!keys.length || !presets.length) return null
  const pick = values => Object.fromEntries(keys.map(key => [key, values[key]]))
  function apply(values) {
    if (!active) setCustom(pick(store.getState()))
    store.setState(pick(values))
  }
  return (
    <div className='vela__palettes' role='group' aria-label='Palette'>
      {presets.map(([name, values]) => (
        <button key={name} aria-pressed={active === name} onClick={() => apply(values)}>
          <span aria-hidden='true'>{keys.map(key => <i key={key} style={{ backgroundColor: values[key] }} />)}</span>
          {name}
        </button>
      ))}
      {custom && active && <button onClick={() => store.setState(custom)}>Custom</button>}
    </div>
  )
}

export default function Panel({ store, close, storageKey, controls, views, palettes }) {
  const mode = store(state => state.mode)
  const playing = store(state => state.playing)
  const { setState } = store
  const [bank] = useState(() => snapshots(storageKey))
  const [slots, setSlots] = useState(bank.read)
  const [error, setError] = useState('')
  const fields = controls.map(item => typeof item === 'string' ? { key: item } : item)
  // A hidden palette is still part of the look when switching modes or slots.
  const visible = fields.filter(field => !field.hidden)
  const groups = Object.groupBy(visible, field => field.group ?? '')
  const defaults = store.getInitialState()
  // Snapshots saved before a control existed use the host's initial value.
  const channels = fields.filter(field => !field.frameOnly)
    .flatMap(field => field.alphaKey ? [field, { key: field.alphaKey }] : [field])
  const look = data => Object.fromEntries(channels.map(({ key, legacyKey, legacyValue }) => [
    key, data[key] ?? data[legacyKey] ?? legacyValue ?? defaults[key],
  ]))

  function save(slot) {
    setState({ playing: false })
    try {
      setSlots(bank.save(slot, { ...store.getState(), mode: 0 }))
      setError('')
    } catch {
      setError('Storage unavailable')
    }
  }

  return (
    <aside className='vela'>
      <div className='vela__top'>
        <b>Vela</b>
        <button onClick={() => setState({ playing: !playing })}>{playing ? 'Pause' : 'Play'}</button>
        <button onClick={() => setState(look(defaults))}>Reset</button>
        <button onClick={close} aria-label='Close'>×</button>
      </div>
      <label className='vela__view'>
        View
        <select value={mode} onChange={e => setState({ mode: +e.target.value, playing: false })}>
          {views.map((v, i) => <option key={v} value={i}>{v}</option>)}
        </select>
      </label>
      {palettes && <Palettes store={store} fields={visible} palettes={palettes} />}
      <div className='vela__controls'>
        {Object.entries(groups).map(([group, entries]) => (
          <section key={group}>
            {group && <h2>{group}</h2>}
            {entries.map(field => <Field key={field.key} field={field} store={store} />)}
          </section>
        ))}
      </div>
      <div className='vela__slots'>
        {['A', 'B'].map(slot => {
          const data = slots[slot]
          return (
            <div key={slot}>
              <b>{slot}</b>
              <button onClick={() => save(slot)}>Save</button>
              <button disabled={!data} onClick={() => setState({ ...look(data), playing: false })}>Look</button>
              <button disabled={!data} onClick={() => setState({ ...defaults, ...data, ...look(data), playing: false, mode: 0 })}>
                Restore
              </button>
            </div>
          )
        })}
        {error && <p>{error}</p>}
      </div>
    </aside>
  )
}
