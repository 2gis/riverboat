import { useState } from 'react'
import type { GazeSettings, GazeZone } from '../types/gaze'
import type { MapSettings } from '../types/mapSettings'

interface SettingsModalProps {
  gazeSettings: GazeSettings
  mapSettings: MapSettings
  onSaveGaze: (settings: GazeSettings) => void
  onSaveMap: (settings: MapSettings) => void
  onClose: () => void
}

function normalizeZones(zones: GazeZone[]): GazeZone[] {
  return [...zones]
    .sort((a, b) => a.radius - b.radius)
    .map((zone) => ({
      ...zone,
      radius: Math.max(0, zone.radius),
      forwardMultiplier: Math.max(0, zone.forwardMultiplier),
      backwardMultiplier: Math.max(0, zone.backwardMultiplier),
    }))
}

type TabId = 'controls' | 'map'

interface Tab {
  id: TabId
  label: string
}

const TABS: Tab[] = [
  { id: 'controls', label: 'Скорость движения' },
  { id: 'map', label: 'Настройки карты' },
]

function NumberInput({
  label,
  value,
  onChange,
  min,
  max,
  step,
}: {
  label: string
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  step?: number
}) {
  return (
    <label className="settings-field">
      <span className="settings-label">{label}</span>
      <input
        className="settings-input"
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  )
}

function ControlTab({
  deadZonePx,
  zones,
  onDeadZoneChange,
  onZonesChange,
}: {
  deadZonePx: number
  zones: GazeZone[]
  onDeadZoneChange: (value: number) => void
  onZonesChange: (zones: GazeZone[]) => void
}) {
  const handleAddZone = () => {
    const lastRadius = zones.length > 0 ? zones[zones.length - 1].radius : deadZonePx
    onZonesChange(
      normalizeZones([
        ...zones,
        {
          radius: lastRadius + 70,
          forwardMultiplier: 1,
          backwardMultiplier: 1,
        },
      ])
    )
  }

  const handleRemoveZone = (index: number) => {
    onZonesChange(normalizeZones(zones.filter((_, i) => i !== index)))
  }

  const updateZone = (index: number, patch: Partial<GazeZone>) => {
    const next = zones.map((zone, i) => (i === index ? { ...zone, ...patch } : zone))
    onZonesChange(normalizeZones(next))
  }

  return (
    <div className="settings-tab-content">
      <NumberInput
        label="Мёртвая зона (px)"
        value={deadZonePx}
        min={0}
        onChange={onDeadZoneChange}
      />

      <div className="settings-zones">
        <h3 className="settings-subtitle">Зоны скорости</h3>
        {zones.length === 0 && (
          <p className="settings-hint">Нет зон — движение будет включаться сразу после мёртвой зоны.</p>
        )}
        {zones.map((zone, index) => {
          const prevRadius = index === 0 ? deadZonePx : zones[index - 1].radius
          return (
            <div key={index} className="settings-zone">
              <div className="settings-zone-header">
                <span className="settings-zone-title">Зона {index + 1}</span>
                <span className="settings-zone-range">{prevRadius} – {zone.radius} px</span>
                <button
                  type="button"
                  className="settings-zone-remove"
                  onClick={() => handleRemoveZone(index)}
                  aria-label="Удалить зону"
                >
                  ×
                </button>
              </div>
              <div className="settings-zone-fields">
                <NumberInput
                  label="Радиус (px)"
                  value={zone.radius}
                  min={0}
                  onChange={(value) => updateZone(index, { radius: value })}
                />
                <NumberInput
                  label="Вперёд ×"
                  value={zone.forwardMultiplier}
                  min={0}
                  step={0.1}
                  onChange={(value) => updateZone(index, { forwardMultiplier: value })}
                />
                <NumberInput
                  label="Назад ×"
                  value={zone.backwardMultiplier}
                  min={0}
                  step={0.1}
                  onChange={(value) => updateZone(index, { backwardMultiplier: value })}
                />
              </div>
            </div>
          )
        })}
        <button type="button" className="settings-add-zone" onClick={handleAddZone}>
          Добавить зону
        </button>
      </div>
    </div>
  )
}

function MapTab({
  settings,
  onChange,
}: {
  settings: MapSettings
  onChange: (settings: MapSettings) => void
}) {
  const update = (patch: Partial<MapSettings>) => {
    onChange({ ...settings, ...patch })
  }

  return (
    <div className="settings-tab-content">
      <p className="settings-hint">
        Карта перезагрузится автоматически после сохранения настроек.
      </p>

      <div className="settings-row">
        <NumberInput
          label="Минимальный Zoom"
          value={settings.minZoom}
          min={1}
          max={22}
          onChange={(value) => update({ minZoom: value })}
        />
        <NumberInput
          label="Максимальный Zoom"
          value={settings.maxZoom}
          min={1}
          max={22}
          onChange={(value) => update({ maxZoom: value })}
        />
      </div>

      <div className="settings-row">
        <NumberInput
          label="Минимальный наклон (°)"
          value={settings.minPitch}
          min={0}
          max={90}
          onChange={(value) => update({ minPitch: value })}
        />
        <NumberInput
          label="Максимальный наклон (°)"
          value={settings.maxPitch}
          min={0}
          max={90}
          onChange={(value) => update({ maxPitch: value })}
        />
      </div>
    </div>
  )
}

export function SettingsModal({
  gazeSettings,
  mapSettings,
  onSaveGaze,
  onSaveMap,
  onClose,
}: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<TabId>('controls')
  const [deadZonePx, setDeadZonePx] = useState(gazeSettings.deadZonePx)
  const [zones, setZones] = useState<GazeZone[]>(() => normalizeZones(gazeSettings.zones))
  const [draftMapSettings, setDraftMapSettings] = useState<MapSettings>(mapSettings)

  const handleSave = () => {
    onSaveGaze({
      deadZonePx: Math.max(0, deadZonePx),
      zones: normalizeZones(zones),
    })
    onSaveMap({
      maxZoom: Math.max(1, draftMapSettings.maxZoom),
      minZoom: Math.max(1, draftMapSettings.minZoom),
      maxPitch: Math.max(0, Math.min(90, draftMapSettings.maxPitch)),
      minPitch: Math.max(0, Math.min(90, draftMapSettings.minPitch)),
    })
    onClose()
  }

  return (
    <div className="settings-overlay" onClick={onClose}>
      <div className="settings-modal" onClick={(event) => event.stopPropagation()}>
        <div className="settings-header">
          <h2 className="settings-title">Настройки</h2>
          <button
            type="button"
            className="settings-close"
            onClick={onClose}
            aria-label="Закрыть настройки"
          >
            ×
          </button>
        </div>

        <div className="settings-tabs">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`settings-tab ${activeTab === tab.id ? 'settings-tab-active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'controls' && (
          <ControlTab
            deadZonePx={deadZonePx}
            zones={zones}
            onDeadZoneChange={setDeadZonePx}
            onZonesChange={setZones}
          />
        )}

        {activeTab === 'map' && (
          <MapTab settings={draftMapSettings} onChange={setDraftMapSettings} />
        )}

        <div className="settings-actions">
          <button type="button" className="settings-save" onClick={handleSave}>
            Сохранить
          </button>
          <button type="button" className="settings-cancel" onClick={onClose}>
            Отмена
          </button>
        </div>
      </div>
    </div>
  )
}
