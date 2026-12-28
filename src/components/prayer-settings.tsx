import { useId, useMemo } from "react"
import { useI18n } from "@/components/locale-provider"
import { Picker, type PickerGroup } from "@/components/picker"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { updatePrayerSettings, usePrayerState } from "@/hooks/use-prayer"
import {
  ASR_LABELS,
  type AsrMadhab,
  defaultPrayerSettings,
  METHODS,
  type MethodId,
  methodOf,
} from "@/lib/prayer-settings"

/** Calculation method and Asr; on the prayer-times page and in Reader settings. */
export function PrayerSettingsFields() {
  const { t } = useI18n()
  const methodGroups = useMemo<PickerGroup[]>(
    () => [
      {
        key: "methods",
        options: METHODS.map((m) => ({
          value: m.id,
          label: t(m.label, m.labelBn),
          description: t(m.description, m.descriptionBn),
        })),
      },
    ],
    [t]
  )
  const state = usePrayerState()
  const settings = state?.settings ?? defaultPrayerSettings
  const method = methodOf(settings.method)
  const asr = ASR_LABELS[settings.asr]
  const ids = { method: useId(), asr: useId() }
  return (
    <div className="space-y-5">
      <div className="space-y-1.5">
        <label htmlFor={ids.method} className="text-sm font-medium">
          {t("Calculation method", "হিসাব পদ্ধতি")}
        </label>
        <Picker
          id={ids.method}
          value={settings.method}
          groups={methodGroups}
          defaultValue={defaultPrayerSettings.method}
          searchPlaceholder={t("Search methods or countries", "পদ্ধতি বা দেশের নাম খুঁজুন")}
          emptyText={t("No method by that name.", "এই নামে কোনো পদ্ধতি নেই।")}
          onChange={(id) => updatePrayerSettings({ method: id as MethodId })}
          current={{ label: t(method.label, method.labelBn) }}
        />
      </div>
      <div className="space-y-1.5">
        <p id={ids.asr} className="text-sm font-medium">
          {t("Asr time", "আসরের সময়")}
        </p>
        <ToggleGroup
          type="single"
          variant="outline"
          aria-labelledby={ids.asr}
          value={settings.asr}
          onValueChange={(value) => value && updatePrayerSettings({ asr: value as AsrMadhab })}
          className="w-full"
        >
          {(Object.keys(ASR_LABELS) as AsrMadhab[]).map((madhab) => (
            <ToggleGroupItem
              key={madhab}
              value={madhab}
              title={t(ASR_LABELS[madhab].description, ASR_LABELS[madhab].descriptionBn)}
              className="h-9 flex-1"
            >
              {t(ASR_LABELS[madhab].label, ASR_LABELS[madhab].labelBn)}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <p className="text-xs text-muted-foreground">
          {t(`${asr.description}.`, `${asr.descriptionBn}।`)}
        </p>
      </div>
    </div>
  )
}
