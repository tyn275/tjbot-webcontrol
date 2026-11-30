import type { FC, ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { LED_RGB_CHANNEL, type RgbChannel } from '../led.types'

export interface RgbValues {
  readonly r: number
  readonly g: number
  readonly b: number
}

interface Props {
  readonly values: RgbValues
  readonly onChange: (channel: RgbChannel, val: number) => void
}

interface FieldProps {
  readonly channel: RgbChannel
  readonly label: string
  readonly value: number
  readonly onChange: (c: RgbChannel, v: number) => void
}

const RgbField: FC<FieldProps> = ({ channel, label, value, onChange }) => {
  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const num = Math.max(0, Math.min(255, Number(e.target.value) || 0))
    onChange(channel, num)
  }

  return (
    <div className="input-group input-group-sm flex-nowrap led__rgb-field">
      <span
        className={`input-group-text fw-bold text-white led__rgb-badge led__rgb-badge--${channel}`}
      >
        {label}
      </span>
      <input
        type="number"
        className="form-control text-center led__rgb-input"
        value={value}
        min={0}
        max={255}
        aria-label={label}
        onChange={handleChange}
      />
    </div>
  )
}

export const RgbInputGroup: FC<Props> = ({ values, onChange }) => {
  const { t } = useTranslation()

  return (
    <div className="d-flex gap-2 w-100">
      <RgbField
        channel={LED_RGB_CHANNEL.R}
        label={t('led.channelR')}
        value={values.r}
        onChange={onChange}
      />
      <RgbField
        channel={LED_RGB_CHANNEL.G}
        label={t('led.channelG')}
        value={values.g}
        onChange={onChange}
      />
      <RgbField
        channel={LED_RGB_CHANNEL.B}
        label={t('led.channelB')}
        value={values.b}
        onChange={onChange}
      />
    </div>
  )
}
